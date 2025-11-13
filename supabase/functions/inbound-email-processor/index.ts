import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { Resend } from "https://esm.sh/resend@3.5.0";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
        autoRefreshToken: false,
        persistSession: false,
    }
});

const resend = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405, headers: corsHeaders });
  }
  
  if (!resend) {
      console.error("RESEND_API_KEY not configured.");
      return new Response(JSON.stringify({ error: "Email service not configured" }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
  }

  try {
    const event = await req.json();
    
    if (event.type !== 'email.received') {
        console.log("Ignoring non-received email event:", event.type);
        return new Response(JSON.stringify({ message: "Event type ignored" }), { status: 200, headers: corsHeaders });
    }
    
    const emailId = event.data.email_id;
    console.log(`Processing inbound email with ID: ${emailId}`);
    
    // 1. Buscar o conteúdo completo do e-mail usando a API do Resend
    const emailData = await resend.emails.get({ id: emailId });
    
    if (!emailData || emailData.error) {
        console.error("Failed to fetch email content from Resend:", emailData.error);
        // Retorna 200 para o Resend, mas loga o erro interno
        return new Response(JSON.stringify({ error: "Failed to fetch email content from Resend." }), {
            status: 200, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }
    
    const { from, subject, text } = emailData;
    const senderEmail = from.split('<')[1]?.replace('>', '') || from;
    
    // 2. Inserir no Supabase
    const { error: insertError } = await supabaseAdmin
        .from('inbound_emails')
        .insert({
            resend_email_id: emailId,
            sender_email: senderEmail,
            subject: subject || 'Sem Assunto',
            body_text: text || 'Corpo do e-mail vazio.',
        });

    if (insertError) {
        console.error("Failed to insert inbound email:", insertError);
        // Retorna 200 para o Resend, mas loga o erro interno
        return new Response(JSON.stringify({ error: insertError.message }), {
            status: 200, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }
    
    // 3. Registrar uma notificação de Admin
    await supabaseAdmin
        .from('admin_notifications')
        .insert({
            type: 'inbound_email',
            title: `📧 Novo E-mail Recebido: ${subject || 'Sem Assunto'}`,
            body: `De: ${senderEmail}. Clique para ver o conteúdo.`,
            related_id: emailId, // Usamos o ID do Resend como related_id
        });


    return new Response(JSON.stringify({ success: true, emailId }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error processing inbound email:", error);
    // Retorna 500 se for um erro de execução inesperado (parsing, etc.)
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
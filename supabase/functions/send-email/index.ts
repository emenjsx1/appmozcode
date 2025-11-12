import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from 'https://esm.sh/resend@3.5.0';
import { render } from 'https://esm.sh/@react-email/render@0.0.15';
import OrderConfirmationEmail from './OrderConfirmationEmail.tsx';
import TicketResponseEmail from './TicketResponseEmail.tsx';

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
const resend = new Resend(RESEND_API_KEY);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS', // Adicionado para clareza
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    // Responde ao preflight request com sucesso e headers CORS
    return new Response(null, { 
        headers: corsHeaders,
        status: 204 // Status 204 (No Content) é o padrão para OPTIONS
    });
  }

  try {
    const { type, data, recipientEmail } = await req.json();

    if (!RESEND_API_KEY) {
        throw new Error("RESEND_API_KEY not configured.");
    }
    if (!recipientEmail || !type || !data) {
        return new Response(JSON.stringify({ error: 'Missing required fields: recipientEmail, type, or data.' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }

    let emailHtml: string;
    let subject: string;

    switch (type) {
      case 'order_confirmation':
        emailHtml = render(OrderConfirmationEmail(data));
        subject = `Confirmação de Pedido #${data.orderId.substring(0, 8)} - MozCodes`;
        break;
      case 'ticket_response':
        emailHtml = render(TicketResponseEmail(data));
        subject = `Atualização do Ticket #${data.ticketId.substring(0, 8)} - ${data.subject}`;
        break;
      case 'manual_email':
        // Para e-mails manuais, esperamos { subject, body } em 'data'
        emailHtml = data.body; // O corpo já deve ser HTML ou texto simples
        subject = data.subject;
        break;
      default:
        return new Response(JSON.stringify({ error: 'Invalid email type' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }

    const sendResult = await resend.emails.send({
      from: 'MozCodes <onboarding@resend.dev>', // Use um domínio verificado ou o domínio de teste do Resend
      to: [recipientEmail],
      subject: subject,
      html: emailHtml,
    });

    console.log(`Email sent successfully: ${sendResult.id}`);

    return new Response(JSON.stringify({ success: true, emailId: sendResult.id }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error) {
    console.error('Error processing email request:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
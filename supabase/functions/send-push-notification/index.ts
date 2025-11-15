import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

// A chave de API será injetada como uma variável de ambiente (segredo)
const PUSHALERT_API_KEY = Deno.env.get("PUSHALERT_API_KEY");

const PUSHALERT_API_URL = "https://api.pushalert.co/api/v1/send";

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
  
  if (!PUSHALERT_API_KEY) {
      console.error("PUSHALERT_API_KEY not configured. Check Supabase Secrets.");
      return new Response(JSON.stringify({ error: "PushAlert API Key not configured" }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
  }

  try {
    const { title, message, url, image } = await req.json();
    
    if (!title || !message) {
        return new Response(JSON.stringify({ error: "Title and message are required." }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }
    
    // Payload para a API do PushAlert
    const payload = {
        title: title,
        message: message,
        url: url || "https://mozcodes.space", // URL de destino
        image: image || undefined, // URL da imagem (opcional)
        platform: "all", // Enviar para todas as plataformas
        // Adicione sua chave de API aqui
        auth_token: PUSHALERT_API_KEY, 
    };
    
    console.log("Sending push notification via PushAlert API...");

    const response = await fetch(PUSHALERT_API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
    });

    const result = await response.json();
    
    if (!response.ok || result.status !== 'success') {
        console.error("PushAlert API Error:", result);
        throw new Error(result.message || "Failed to send push notification via PushAlert.");
    }

    return new Response(JSON.stringify({ success: true, result }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error processing push notification:", error);
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
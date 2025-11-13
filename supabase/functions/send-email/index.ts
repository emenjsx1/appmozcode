import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from 'https://esm.sh/resend@3.5.0';
import { render } from 'https://esm.sh/@react-email/render@0.0.15';
// Usando named imports para maior compatibilidade com o bundler Deno
import { OrderConfirmationEmail } from './OrderConfirmationEmail.tsx';
import { TicketResponseEmail } from './TicketResponseEmail.tsx';

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
const resend = new Resend(RESEND_API_KEY);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    // Responde ao preflight request com sucesso e headers CORS
    return new Response(null, { 
        headers: corsHeaders,
        status: 204 // Status 204 (No Content) é crucial para o preflight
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
        // Usando o componente importado via named import
        emailHtml = render(OrderConfirmationEmail(data));
        subject = `Confirmação de Pedido #${data.orderId.substring(0, 8)} - MozCodes`;
        break;
      case 'ticket_response':
        // Usando o componente importado via named import
        emailHtml = render(TicketResponseEmail(data));
        subject = `Atualização do Ticket #${data.ticketId.substring(0, 8)} - ${data.subject}`;
        break;
      case 'manual_email':
        // Para e-mails manuais, esperamos { subject, body } em 'data'
        // Envolve o corpo em um HTML básico para garantir formatação
        emailHtml = `
          <html>
            <head>
              <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 5px; }
                .header { background-color: #6c63ff; color: white; padding: 10px; text-align: center; border-radius: 5px 5px 0 0; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <h2>${data.subject}</h2>
                </div>
                <div style="padding: 20px;">
                  ${data.body}
                </div>
              </div>
            </body>
          </html>
        `;
        subject = data.subject;
        break;
      default:
        return new Response(JSON.stringify({ error: 'Invalid email type' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }

    const sendResult = await resend.emails.send({
      from: 'MozCodes <onboarding@resend.dev>',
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
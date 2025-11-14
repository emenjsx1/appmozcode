import { Resend } from "https://esm.sh/resend@3.5.0";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const resend = new Resend(RESEND_API_KEY);

// Cliente Supabase com Service Role para acesso irrestrito (necessário para ler 'deliverables')
const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
        autoRefreshToken: false,
        persistSession: false,
    }
});

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

// Função para buscar e formatar detalhes do entregável
async function fetchAndFormatDeliverables(items: any[]): Promise<string> {
    let deliverablesHtml = '';
    
    for (const item of items) {
        const { productId, name, quantity, price, planDetails } = item;
        
        // 1. Buscar o Deliverable (Credencial Mestra)
        const { data: deliverable, error } = await supabaseAdmin
            .from('deliverables')
            .select('platform, email, password, rules_text')
            .eq('product_id', productId)
            .single();
            
        if (error && error.code !== 'PGRST116') {
            console.error(`Error fetching deliverable for product ${productId}:`, error);
        }
        
        deliverablesHtml += `
            <div style="margin-top: 20px; padding: 15px; border: 1px solid #eee; border-radius: 5px;">
                <p style="font-size: 1.1em; font-weight: bold; color: #6c63ff;">${name} (Qtd: ${quantity})</p>
                
                ${deliverable ? `
                    <table style="width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 0.9em;">
                        <tr>
                            <td style="padding: 8px; border: 1px solid #ddd; background-color: #f0f0f0; width: 30%;">Plataforma:</td>
                            <td style="padding: 8px; border: 1px solid #ddd;">${deliverable.platform || 'N/A'}</td>
                        </tr>
                        <tr>
                            <td style="padding: 8px; border: 1px solid #ddd; background-color: #f0f0f0;">E-mail da Conta:</td>
                            <td style="padding: 8px; border: 1px solid #ddd; font-family: monospace;">${deliverable.email}</td>
                        </tr>
                        <tr>
                            <td style="padding: 8px; border: 1px solid #ddd; background-color: #f0f0f0;">Senha da Conta:</td>
                            <td style="padding: 8px; border: 1px solid #ddd; font-family: monospace;">${deliverable.password}</td>
                        </tr>
                        ${planDetails ? `
                        <tr>
                            <td style="padding: 8px; border: 1px solid #ddd; background-color: #f0f0f0;">Plano:</td>
                            <td style="padding: 8px; border: 1px solid #ddd;">${planDetails}</td>
                        </tr>
                        ` : ''}
                    </table>
                    <p style="margin-top: 10px; color: #cc0000; font-weight: bold;">ATENÇÃO: Leia as regras de uso na sua área de perfil antes de usar a conta.</p>
                ` : `
                    <p style="color: #cc0000;">⚠️ Credenciais de acesso não configuradas pelo administrador. O link de acesso será disponibilizado em breve na sua área de perfil.</p>
                `}
            </div>
        `;
    }
    
    return deliverablesHtml;
}


// Função para gerar HTML simples para os e-mails
const generateEmailHtml = async (type: string, data: any): Promise<{ html: string; subject: string }> => {
    let subject = "Notificação MozCodes";
    let bodyContent = "";
    
    // Domínio de Produção
    const DOMAIN = "https://mozcodes.space";

    switch (type) {
        case 'order_confirmation':
            subject = `Confirmação de Pedido #${data.orderId.substring(0, 8)} - MozCodes`;
            
            // Busca e formata os detalhes das credenciais
            const deliverablesHtml = await fetchAndFormatDeliverables(data.items);
            
            // O downloadLink é a rota interna (/deliverable/:orderId). Precisamos prefixar com o domínio.
            const fullDownloadLink = data.downloadLink ? `${DOMAIN}${data.downloadLink}` : `${DOMAIN}/profile/orders`;

            bodyContent = `
                <p>Obrigado pela sua compra, ${data.customerName}!</p>
                <p>Seu pedido <strong>#${data.orderId.substring(0, 8)}</strong> foi processado com sucesso.</p>
                <p><strong>Total Pago:</strong> ${data.total}</p>
                
                <h3 style="font-size: 1.2em; margin-top: 25px; border-bottom: 1px solid #eee; padding-bottom: 5px;">Detalhes de Acesso Imediato:</h3>
                
                ${deliverablesHtml}
                
                <p style="margin-top: 20px;">Você pode ver o histórico completo e as regras de uso na sua área de perfil:</p>
                <p><a href="${fullDownloadLink}" style="background-color: #6c63ff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Abrir Produto na Plataforma</a></p>
            `;
            break;
        case 'ticket_response':
            subject = `Atualização do Ticket #${data.ticketId.substring(0, 8)} - ${data.subject}`;
            bodyContent = `
                <p>Olá ${data.customerName},</p>
                <p>Seu ticket <strong>#${data.ticketId.substring(0, 8)}</strong> com o assunto "${data.subject}" foi atualizado.</p>
                <p><strong>Novo Status:</strong> ${data.status}</p>
                <div style="border-left: 4px solid #6c63ff; padding: 10px; background-color: #f9f9f9; margin-top: 15px;">
                    <p><strong>Resposta da Equipe:</strong></p>
                    <p style="white-space: pre-wrap;">${data.adminResponse}</p>
                </div>
                <p>Se o problema persistir, responda a este e-mail.</p>
            `;
            break;
        case 'manual_email':
            subject = data.subject;
            bodyContent = data.body; // Assume que o corpo já é HTML ou texto com <br>
            break;
        case 'welcome_signup': // NOVO TIPO
            subject = `Bem-vindo(a) à MozCodes, ${data.customerName}!`;
            bodyContent = `
                <p>Olá ${data.customerName},</p>
                <p>Sua conta foi criada com sucesso! Estamos muito felizes em tê-lo(a) em nosso marketplace.</p>
                <p>Explore nosso catálogo de produtos digitais e comece a comprar hoje mesmo.</p>
                <p><a href="${DOMAIN}/login" style="background-color: #6c63ff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Começar a Comprar</a></p>
                <p>Se precisar de ajuda, visite nossa Central de Suporte.</p>
            `;
            break;
    }

    const html = `
        <html>
            <head>
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 5px; }
                    .header { background-color: #6c63ff; color: white; padding: 15px; text-align: center; border-radius: 5px 5px 0 0; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h2>MOZCODES</h2>
                    </div>
                    <div style="padding: 20px;">
                        ${bodyContent}
                    </div>
                    <div style="text-align: center; font-size: 12px; color: #999; padding: 10px; border-top: 1px solid #eee;">
                        © ${new Date().getFullYear()} MozCodes.
                    </div>
                </div>
            </body>
        </html>
    `;
    
    return { html, subject };
};


serve(async (req) => {
  // 🟢 1. Lida com o preflight (OPTIONS)
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      status: 200,
      headers: corsHeaders,
    });
  }

  // 🟢 2. Lida com requisições POST
  if (req.method === "POST") {
    try {
      if (!RESEND_API_KEY) {
        throw new Error('RESEND_API_KEY not configured.');
      }
      
      const { type, data, recipientEmail } = await req.json();

      if (!recipientEmail || !type || !data) {
        return new Response(JSON.stringify({ error: 'Missing required fields: recipientEmail, type, or data.' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      
      // A função generateEmailHtml agora é assíncrona
      const { html, subject } = await generateEmailHtml(type, data);

      const sendResult = await resend.emails.send({
        from: "MozCodes <info@mozcodes.space>", // REMETENTE ATUALIZADO
        to: [recipientEmail],
        subject: subject,
        html: html,
      });

      return new Response(JSON.stringify({ success: true, emailId: sendResult.id }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (error) {
      console.error("Erro ao enviar e-mail:", error);
      return new Response(
        JSON.stringify({
          success: false,
          error: (error as Error).message ?? "Erro desconhecido",
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }
  }

  // 🟡 3. Métodos não permitidos
  return new Response("Method Not Allowed", {
    status: 405,
    headers: corsHeaders,
  });
});
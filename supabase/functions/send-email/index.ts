import { Resend } from "https://esm.sh/resend@3.5.0";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const resend = new Resend(RESEND_API_KEY);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

// Função auxiliar para verificar se a string é JSON de credenciais
function tryParseDeliverableJson(link: string | null): any | null {
    if (!link) return null;
    try {
        const data = JSON.parse(link);
        if (data && typeof data === 'object' && 'email' in data && 'password' in data) {
            return data;
        }
        return null;
    } catch (e) {
        return null;
    }
}

// Função para gerar HTML simples para os e-mails
const generateEmailHtml = (type: string, data: any): { html: string; subject: string } => {
    let subject = "Notificação MozCodes";
    let bodyContent = "";

    switch (type) {
        case 'order_confirmation':
            subject = `Confirmação de Pedido #${data.orderId.substring(0, 8)} - MozCodes`;
            
            const deliverableData = tryParseDeliverableJson(data.downloadLink);
            let accessSection = '';

            if (deliverableData) {
                // Se for credenciais
                accessSection = `
                    <p style="font-size: 1.1em; font-weight: bold; color: #6c63ff; margin-top: 20px;">Detalhes de Acesso Imediato:</p>
                    <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
                        <tr>
                            <td style="padding: 8px; border: 1px solid #ddd; background-color: #f0f0f0;">Plataforma:</td>
                            <td style="padding: 8px; border: 1px solid #ddd;">${deliverableData.platform}</td>
                        </tr>
                        <tr>
                            <td style="padding: 8px; border: 1px solid #ddd; background-color: #f0f0f0;">E-mail:</td>
                            <td style="padding: 8px; border: 1px solid #ddd; font-family: monospace;">${deliverableData.email}</td>
                        </tr>
                        <tr>
                            <td style="padding: 8px; border: 1px solid #ddd; background-color: #f0f0f0;">Senha:</td>
                            <td style="padding: 8px; border: 1px solid #ddd; font-family: monospace;">${deliverableData.password}</td>
                        </tr>
                        ${deliverableData.expiry_date ? `
                        <tr>
                            <td style="padding: 8px; border: 1px solid #ddd; background-color: #f0f0f0;">Validade:</td>
                            <td style="padding: 8px; border: 1px solid #ddd;">${new Date(deliverableData.expiry_date).toLocaleDateString()}</td>
                        </tr>
                        ` : ''}
                    </table>
                    <p style="margin-top: 15px; color: #cc0000; font-weight: bold;">ATENÇÃO: Leia as regras de uso na sua área de perfil antes de usar a conta.</p>
                `;
            } else if (data.downloadLink) {
                // Se for URL tradicional
                accessSection = `
                    <p style="margin-top: 20px;">Seu produto está pronto para download:</p>
                    <p><a href="${data.downloadLink}" style="background-color: #6c63ff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Acessar/Baixar Produtos</a></p>
                `;
            } else {
                accessSection = `<p style="margin-top: 20px;">O link de acesso será disponibilizado em breve na sua área de perfil.</p>`;
            }

            bodyContent = `
                <p>Obrigado pela sua compra, ${data.customerName}!</p>
                <p>Seu pedido <strong>#${data.orderId.substring(0, 8)}</strong> foi processado com sucesso.</p>
                <p><strong>Total Pago:</strong> ${data.total}</p>
                <p><strong>Itens:</strong></p>
                <ul>
                    ${data.items.map((item: any) => `<li>${item.quantity}x ${item.name} (${item.price})</li>`).join('')}
                </ul>
                ${accessSection}
                <p style="margin-top: 20px;">Você pode ver o histórico completo na sua área de perfil.</p>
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
                <p><a href="${data.loginLink}" style="background-color: #6c63ff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Começar a Comprar</a></p>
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
      
      const { html, subject } = generateEmailHtml(type, data);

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
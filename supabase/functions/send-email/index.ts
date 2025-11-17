import { Resend } from "https://esm.sh/resend@3.5.0";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const resend = new Resend(RESEND_API_KEY);

// Cliente Supabase com Service Role para acesso irrestrito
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

// Função para buscar e formatar detalhes do entregável (AGORA VERIFICA O STATUS DO PEDIDO)
async function fetchAndFormatDeliverables(orderId: string, items: any[]): Promise<{ html: string, status: string }> {
    let deliverablesHtml = '';
    
    // 1. Buscar o status do pedido
    const { data: order, error: orderError } = await supabaseAdmin
        .from('orders')
        .select('status')
        .eq('id', orderId)
        .single();
        
    if (orderError || !order) {
        console.error(`Error fetching order status for ${orderId}:`, orderError);
        return { html: '<p style="color: #cc0000;">Erro ao verificar o status do pedido.</p>', status: 'Error' };
    }
    
    const status = order.status;
    
    if (status !== 'Completed') {
        // Se o pedido não estiver concluído, NÃO enviamos credenciais.
        return { 
            html: `
                <p style="color: #cc0000; font-weight: bold;">
                    ⚠️ O seu pedido está atualmente com o status: ${status}.
                    Detalhes de acesso não estão disponíveis até que o pagamento seja confirmado e o pedido seja concluído.
                </p>
            `,
            status: status
        };
    }

    // Se estiver concluído, buscamos as credenciais
    for (const item of items) {
        const { productId, name, quantity, planDetails } = item;
        
        // 2. Buscar o Deliverable (Credencial Mestra) - CORREÇÃO: Usando .limit(1)
        const { data: deliverableResult, error: deliverableError } = await supabaseAdmin
            .from('deliverables')
            .select('platform, email, password, rules_text, access_link, delivery_type')
            .eq('product_id', productId)
            .limit(1); // CORREÇÃO APLICADA
            
        if (deliverableError && deliverableError.code !== 'PGRST116') {
            console.error(`Error fetching deliverable for product ${productId}:`, deliverableError);
        }
        
        const deliverable = deliverableResult?.[0]; // Pega o primeiro item do array
        const isLinkDelivery = deliverable?.delivery_type === 'link';
        
        deliverablesHtml += `
            <div style="margin-top: 20px; padding: 15px; border: 1px solid #eee; border-radius: 5px;">
                <p style="font-size: 1.1em; font-weight: bold; color: #6c63ff;">${name} (Qtd: ${quantity})</p>
                
                ${deliverable ? `
                    <table style="width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 0.9em;">
                        <tr>
                            <td style="padding: 8px; border: 1px solid #ddd; background-color: #f0f0f0; width: 30%;">Plataforma:</td>
                            <td style="padding: 8px; border: 1px solid #ddd;">${deliverable.platform || 'N/A'}</td>
                        </tr>
                        ${isLinkDelivery ? `
                        <tr>
                            <td style="padding: 8px; border: 1px solid #ddd; background-color: #f0f0f0;">Link de Acesso:</td>
                            <td style="padding: 8px; border: 1px solid #ddd;"><a href="${deliverable.access_link}" target="_blank" style="color: #6c63ff; word-break: break-all;">${deliverable.access_link}</a></td>
                        </tr>
                        ` : `
                        <tr>
                            <td style="padding: 8px; border: 1px solid #ddd; background-color: #f0f0f0;">E-mail da Conta:</td>
                            <td style="padding: 8px; border: 1px solid #ddd; font-family: monospace;">${deliverable.email}</td>
                        </tr>
                        <tr>
                            <td style="padding: 8px; border: 1px solid #ddd; background-color: #f0f0f0;">Senha da Conta:</td>
                            <td style="padding: 8px; border: 1px solid #ddd; font-family: monospace;">${deliverable.password}</td>
                        </tr>
                        `}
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
    
    return { html: deliverablesHtml, status: status };
}


// Função para gerar HTML simples para os e-mails
const generateEmailHtml = async (type: string, data: any): Promise<{ html: string; subject: string }> => {
    let subject = "Notificação MozCodes";
    let bodyContent = "";
    
    // Domínio de Produção
    const DOMAIN = "https://mozcodes.space";

    switch (type) {
        case 'order_confirmation':
            // Esta função agora lida com pedidos CONCLUÍDOS
            subject = `Confirmação de Pedido #${data.orderId.substring(0, 8)} - Concluído!`;
            
            // Busca e formata os detalhes das credenciais (só se o status for Completed)
            const { html: deliverablesHtml, status: currentStatus } = await fetchAndFormatDeliverables(data.orderId, data.items);
            
            // O downloadLink é a rota interna (/deliverable/:orderId). Precisamos prefixar com o domínio.
            const fullDownloadLink = data.downloadLink ? `${DOMAIN}${data.downloadLink}` : `${DOMAIN}/profile/orders`;
            
            // Condicional para o botão de acesso
            const accessButtonHtml = currentStatus === 'Completed' ? `
                <p style="margin-top: 20px;">Você pode ver o histórico completo e as regras de uso na sua área de perfil:</p>
                <p><a href="${fullDownloadLink}" style="background-color: #6c63ff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Abrir Produto na Plataforma</a></p>
            ` : `
                <p style="margin-top: 20px;">Você pode acompanhar o status na sua área de perfil:</p>
                <p><a href="${DOMAIN}/profile/orders" style="background-color: #6c63ff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Ver Meus Pedidos</a></p>
            `;

            bodyContent = `
                <p>Obrigado pela sua compra, ${data.customerName}!</p>
                <p>Seu pedido <strong>#${data.orderId.substring(0, 8)}</strong> foi processado com sucesso e está <strong>${currentStatus.toUpperCase()}</strong>.</p>
                <p><strong>Total Pago:</strong> ${data.total}</p>
                
                <h3 style="font-size: 1.2em; margin-top: 25px; border-bottom: 1px solid #eee; padding-bottom: 5px;">Detalhes de Acesso Imediato:</h3>
                
                ${deliverablesHtml}
                
                ${accessButtonHtml}
            `;
            break;
            
        case 'order_pending': // NOVO TIPO
            subject = `Seu Pedido #${data.orderId.substring(0, 8)} Está Pendente de Revisão`;
            bodyContent = `
                <p>Olá ${data.customerName},</p>
                <p>Obrigado pelo seu pedido <strong>#${data.orderId.substring(0, 8)}</strong> no valor de ${data.total}.</p>
                <p style="color: #ff9900; font-weight: bold;">
                    ⚠️ O seu pedido foi registrado como PENDENTE e requer análise da administração.
                </p>
                <p>Isso pode ocorrer devido a uma falha na confirmação automática do pagamento ou se o pedido foi reportado manualmente.</p>
                <p>Nossa equipe irá analisar e atualizar o status em breve. Se o status não mudar em 30 minutos, por favor, abra um ticket de suporte ou envie uma mensagem no WhatsApp:</p>
                <p style="margin-top: 15px;">
                    <a href="https://wa.me/258834175268" style="color: #25D366; text-decoration: none; font-weight: bold;">WhatsApp: 258 83 417 5268</a>
                </p>
                <p style="margin-top: 20px;">Você pode acompanhar o status na sua área de perfil:</p>
                <p><a href="${DOMAIN}/profile/orders" style="background-color: #6c63ff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Ver Meus Pedidos</a></p>
            `;
            break;
            
        case 'order_cancelled': // NOVO TIPO
            subject = `Seu Pedido #${data.orderId.substring(0, 8)} Foi Cancelado`;
            bodyContent = `
                <p>Olá ${data.customerName},</p>
                <p>Informamos que o seu pedido <strong>#${data.orderId.substring(0, 8)}</strong> foi CANCELADO.</p>
                <p>Motivo: ${data.reason || 'Cancelado pela administração.'}</p>
                <p>Se você já efetuou o pagamento, por favor, entre em contato imediatamente com o suporte para solicitar o reembolso.</p>
                <p style="margin-top: 20px;">
                    <a href="https://wa.me/258834175268" style="color: #25D366; text-decoration: none; font-weight: bold;">Suporte WhatsApp</a>
                </p>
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
            // Para e-mails manuais (incluindo relatórios), o corpo já é o HTML formatado
            subject = data.subject;
            // O corpo já é HTML formatado (tabela)
            bodyContent = data.body; 
            break;
        case 'welcome_signup': 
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

    // Template HTML profissional com logotipo
    const html = `
        <html>
            <head>
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 5px; }
                    .header { background-color: #6c63ff; color: white; padding: 15px; text-align: center; border-radius: 5px 5px 0 0; }
                    /* Estilos para a tabela de relatório (Garantindo que sejam aplicados) */
                    table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 0.9em; table-layout: auto; }
                    th, td { padding: 10px; border: 1px solid #ddd; text-align: left; vertical-align: top; word-break: break-word; }
                    thead tr { background-color: #f0f0f0; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header" style="background-color: #6c63ff; color: white; padding: 15px; text-align: center; border-radius: 5px 5px 0 0;">
                        <img src="${DOMAIN}/logo.png" alt="MOZCODES Logo" style="height: 50px; width: auto; max-width: 200px; display: block; margin: 0 auto;">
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
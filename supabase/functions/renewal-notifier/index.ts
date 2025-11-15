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

// Função auxiliar para gerar HTML de notificação
const generateRenewalEmailHtml = (customerName: string, productName: string, expiryDate: string) => {
    const DOMAIN = "https://mozcodes.space";
    const subject = `Lembrete: Sua conta ${productName} expira em breve!`;
    const bodyContent = `
        <p>Olá ${customerName},</p>
        <p>Este é um lembrete amigável de que as credenciais de acesso para o produto <strong>${productName}</strong> estão programadas para expirar ou serem renovadas em <strong>${expiryDate}</strong>.</p>
        <p>Se você deseja continuar usando o serviço, por favor, verifique sua área de perfil para instruções de renovação ou entre em contato com o suporte.</p>
        <p style="margin-top: 20px;">Acesse sua conta para gerenciar seus produtos:</p>
        <p><a href="https://mozcodes.space/profile/orders" style="background-color: #6c63ff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Ver Meus Pedidos</a></p>
        <p style="margin-top: 20px;">Obrigado por usar a MozCodes!</p>
    `;
    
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
                    <div class="header" style="background-color: #6c63ff; color: white; padding: 15px; text-align: center; border-radius: 5px 5px 0 0;">
                        <img src="${DOMAIN}/logo.png" alt="MOZCODES Logo" style="height: 30px; width: auto; max-width: 150px; display: block; margin: 0 auto;">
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
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  
  if (!resend) {
      console.error("RESEND_API_KEY not configured. Cannot send emails.");
      return new Response(JSON.stringify({ error: "Email service not configured" }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
  }

  try {
    // 1. Define o intervalo de 7 dias
    const today = new Date();
    const sevenDaysFromNow = new Date();
    sevenDaysFromNow.setDate(today.getDate() + 7);
    
    const todayISO = today.toISOString().split('T')[0]; // YYYY-MM-DD
    const sevenDaysISO = sevenDaysFromNow.toISOString().split('T')[0]; // YYYY-MM-DD

    console.log(`Checking deliverables expiring between ${todayISO} and ${sevenDaysISO}`);

    // 2. Busca deliverables que expiram nos próximos 7 dias
    const { data: deliverables, error: deliverableError } = await supabaseAdmin
        .from('deliverables')
        .select('id, product_id, expiry_date, email')
        .gte('expiry_date', todayISO)
        .lte('expiry_date', sevenDaysISO);

    if (deliverableError) throw deliverableError;
    
    console.log(`Found ${deliverables.length} deliverables expiring soon.`);

    const notificationsSent: string[] = [];
    const adminAlerts: { type: string; title: string; body: string; related_id: string }[] = [];

    for (const deliverable of deliverables) {
        // Etapa B: Encontrar o pedido mais recente para este produto (para obter o user_id)
        const { data: orderItems, error: oiError } = await supabaseAdmin
            .from('order_items')
            .select('order_id')
            .eq('product_id', deliverable.product_id)
            .limit(1); 

        if (oiError || orderItems.length === 0) {
            console.warn(`Could not find order item for product ${deliverable.product_id}. Skipping.`);
            continue;
        }
        
        const orderId = orderItems[0].order_id;
        
        const { data: orderData, error: orderError } = await supabaseAdmin
            .from('orders')
            .select('user_id')
            .eq('id', orderId)
            .single();
            
        if (orderError || !orderData) {
            console.warn(`Could not find order data for order ${orderId}. Skipping.`);
            continue;
        }
        
        const userId = orderData.user_id;

        // Etapa C: Buscar o nome do cliente e o nome do produto
        const { data: profileData } = await supabaseAdmin
            .from('users_profiles')
            .select('full_name')
            .eq('auth_uid', userId)
            .single();
            
        const { data: productData } = await supabaseAdmin
            .from('products')
            .select('title')
            .eq('id', deliverable.product_id)
            .single();

        const customerName = profileData?.full_name || 'Cliente';
        const productName = productData?.title || 'Produto Digital';
        const expiryDateFormatted = new Date(deliverable.expiry_date!).toLocaleDateString('pt-BR');

        // Etapa D: Enviar E-mail
        const { html, subject } = generateRenewalEmailHtml(customerName, productName, expiryDateFormatted);

        await resend.emails.send({
            from: "MozCodes <info@mozcodes.space>",
            to: [deliverable.email], 
            subject: subject,
            html: html,
        });
        
        notificationsSent.push(deliverable.id);
        
        // Etapa E: Registrar Alerta do Admin
        adminAlerts.push({
            type: 'renewal_alert',
            title: `⚠️ Renovação Pendente: ${productName}`,
            body: `O produto ${productName} (E-mail: ${deliverable.email}) expira em ${expiryDateFormatted}. Notificação enviada ao cliente.`,
            related_id: deliverable.id,
        });
    }
    
    // 3. Inserir Alertas do Admin no DB
    if (adminAlerts.length > 0) {
        const { error: insertError } = await supabaseAdmin
            .from('admin_notifications')
            .insert(adminAlerts);
            
        if (insertError) {
            console.error("Error inserting admin notifications:", insertError);
        }
    }

    return new Response(JSON.stringify({ 
        success: true, 
        message: `Renewal check complete. Sent ${notificationsSent.length} emails and logged ${adminAlerts.length} admin alerts.`,
        notifications: notificationsSent
    }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in renewal-notifier:", error);
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import React from 'https://esm.sh/react@18.3.1';
import { Resend } from 'https://esm.sh/resend@3.5.0';
import { render } from 'https://esm.sh/@react-email/render@0.0.15';
import { Html, Head, Body, Container, Section, Text, Button, Hr, Img, Tailwind } from 'https://esm.sh/@react-email/components@0.0.21';

// =================================================================
// Componente OrderConfirmationEmail
// =================================================================

interface OrderConfirmationEmailProps {
  customerName: string;
  orderId: string;
  total: string;
  downloadLink: string | null;
  items: { name: string; quantity: number; price: string }[];
}

const baseUrl = 'https://weguvybnxlujnopqrvsd.supabase.co';

const OrderConfirmationEmail: React.FC<OrderConfirmationEmailProps> = ({
  customerName,
  orderId,
  total,
  downloadLink,
  items,
}) => {
  const shortOrderId = orderId.substring(0, 8);
  
  return (
    <Html>
      <Head />
      <Tailwind>
        <Body style={main}>
          <Container style={container}>
            <Section style={logoContainer}>
              <Text style={logoText}>MOZCODES</Text>
            </Section>
            <Section style={content}>
              <Text style={heading}>Obrigado pela sua compra, {customerName}!</Text>
              <Text style={paragraph}>
                Seu pedido <span style={orderIdStyle}>#{shortOrderId}</span> foi processado com sucesso.
              </Text>
              
              <Hr style={hr} />

              <Text style={subHeading}>Detalhes do Pedido:</Text>
              {items.map((item, index) => (
                <div key={index} style={itemRow}>
                  <Text style={itemText}>{item.quantity}x {item.name}</Text>
                  <Text style={itemPrice}>{item.price}</Text>
                </div>
              ))}
              
              <Hr style={hr} />
              
              <div style={totalRow}>
                <Text style={totalText}>Total Pago:</Text>
                <Text style={totalPrice}>{total}</Text>
              </div>

              {downloadLink && (
                <Section style={buttonContainer}>
                  <Button style={button} href={downloadLink}>
                    Acessar/Baixar Produtos
                  </Button>
                </Section>
              )}
              
              <Text style={paragraph}>
                Você pode ver o histórico completo e acessar seus produtos a qualquer momento na sua área de perfil.
              </Text>
              
              <Text style={paragraph}>
                Se tiver qualquer dúvida, responda a este e-mail ou visite nossa Central de Suporte.
              </Text>
            </Section>
            <Section style={footer}>
              <Text style={footerText}>© {new Date().getFullYear()} MozCodes. Todos os direitos reservados.</Text>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

// --- Estilos OrderConfirmationEmail ---
const main = {
  backgroundColor: '#f6f9fc',
  fontFamily: 'HelveticaNeue,Helvetica,Arial,sans-serif',
};

const container = {
  backgroundColor: '#ffffff',
  margin: '0 auto',
  padding: '20px 0 48px',
  marginBottom: '64px',
  border: '1px solid #eaeaea',
  borderRadius: '4px',
};

const logoContainer = {
  padding: '20px 30px',
  textAlign: 'center' as const,
  backgroundColor: '#6c63ff',
  color: '#ffffff',
  borderTopLeftRadius: '4px',
  borderTopRightRadius: '4px',
};

const logoText = {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#ffffff',
    margin: '0',
};

const content = {
  padding: '20px 30px 0',
};

const heading = {
  fontSize: '24px',
  fontWeight: 'bold',
  color: '#333',
  marginBottom: '15px',
};

const subHeading = {
    fontSize: '18px',
    fontWeight: 'bold',
    color: '#333',
    marginTop: '20px',
    marginBottom: '10px',
};

const paragraph = {
  fontSize: '16px',
  lineHeight: '1.5',
  color: '#555',
  marginBottom: '15px',
};

const orderIdStyle = {
    fontWeight: 'bold',
    color: '#6c63ff',
};

const hr = {
  borderColor: '#e6e6e6',
  margin: '20px 0',
};

const itemRow = {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '14px',
    marginBottom: '5px',
};

const itemText = {
    color: '#555',
    margin: '0',
};

const itemPrice = {
    fontWeight: 'bold',
    color: '#333',
    margin: '0',
};

const totalRow = {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '18px',
    fontWeight: 'bold',
    marginTop: '10px',
    paddingTop: '10px',
    borderTop: '2px solid #6c63ff',
};

const totalText = {
    color: '#333',
    margin: '0',
};

const totalPrice = {
    color: '#6c63ff',
    margin: '0',
};

const buttonContainer = {
  textAlign: 'center' as const,
  margin: '30px 0',
};

const button = {
  backgroundColor: '#6c63ff',
  borderRadius: '5px',
  color: '#fff',
  fontSize: '16px',
  fontWeight: 'bold',
  textDecoration: 'none',
  textAlign: 'center' as const,
  display: 'inline-block',
  padding: '10px 20px',
};

const footer = {
  textAlign: 'center' as const,
  padding: '20px 30px',
  borderTop: '1px solid #eaeaea',
  marginTop: '20px',
};

const footerText = {
  fontSize: '12px',
  color: '#999',
  margin: '0',
};


// =================================================================
// Componente TicketResponseEmail
// =================================================================

interface TicketResponseEmailProps {
  customerName: string;
  ticketId: string;
  subject: string;
  status: string;
  adminResponse: string;
}

const TicketResponseEmail: React.FC<TicketResponseEmailProps> = ({
  customerName,
  ticketId,
  subject,
  status,
  adminResponse,
}) => {
  const shortTicketId = ticketId.substring(0, 8);
  
  return (
    <Html>
      <Head />
      <Tailwind>
        <Body style={mainTicket}>
          <Container style={containerTicket}>
            <Section style={logoContainerTicket}>
              <Text style={logoTextTicket}>MOZCODES Suporte</Text>
            </Section>
            <Section style={contentTicket}>
              <Text style={headingTicket}>Atualização do seu Ticket de Suporte</Text>
              <Text style={paragraphTicket}>Olá {customerName},</Text>
              
              <Text style={paragraphTicket}>
                Seu ticket <span style={ticketIdStyleTicket}>#{shortTicketId}</span> com o assunto "{subject}" foi atualizado.
              </Text>
              
              <Section style={statusBoxTicket}>
                  <Text style={statusTextTicket}>Novo Status: <span style={statusValueTicket}>{status}</span></Text>
              </Section>

              <Text style={subHeadingTicket}>Resposta da Equipe:</Text>
              <Section style={responseBoxTicket}>
                  <Text style={responseTextTicket}>{adminResponse}</Text>
              </Section>
              
              <Text style={paragraphTicket}>
                Se o problema persistir ou se precisar de mais ajuda, por favor, responda a este e-mail ou acesse sua área de perfil.
              </Text>
              
              <Section style={buttonContainerTicket}>
                <Button style={buttonTicket} href="[LINK_PARA_PERFIL_TICKETS]">
                  Ver Histórico de Tickets
                </Button>
              </Section>
            </Section>
            <Section style={footerTicket}>
              <Text style={footerTextTicket}>© {new Date().getFullYear()} MozCodes. Central de Suporte.</Text>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

// --- Estilos TicketResponseEmail ---
const mainTicket = {
  backgroundColor: '#f6f9fc',
  fontFamily: 'HelveticaNeue,Helvetica,Arial,sans-serif',
};

const containerTicket = {
  backgroundColor: '#ffffff',
  margin: '0 auto',
  padding: '20px 0 48px',
  marginBottom: '64px',
  border: '1px solid #eaeaea',
  borderRadius: '4px',
};

const logoContainerTicket = {
  padding: '20px 30px',
  textAlign: 'center' as const,
  backgroundColor: '#6c63ff',
  color: '#ffffff',
  borderTopLeftRadius: '4px',
  borderTopRightRadius: '4px',
};

const logoTextTicket = {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#ffffff',
    margin: '0',
};

const contentTicket = {
  padding: '20px 30px 0',
};

const headingTicket = {
  fontSize: '24px',
  fontWeight: 'bold',
  color: '#333',
  marginBottom: '15px',
};

const subHeadingTicket = {
    fontSize: '18px',
    fontWeight: 'bold',
    color: '#333',
    marginTop: '20px',
    marginBottom: '10px',
};

const paragraphTicket = {
  fontSize: '16px',
  lineHeight: '1.5',
  color: '#555',
  marginBottom: '15px',
};

const ticketIdStyleTicket = {
    fontWeight: 'bold',
    color: '#6c63ff',
};

const statusBoxTicket = {
    backgroundColor: '#f0f8ff',
    border: '1px solid #6c63ff',
    padding: '10px',
    borderRadius: '4px',
    marginBottom: '15px',
};

const statusTextTicket = {
    fontSize: '16px',
    fontWeight: 'bold',
    color: '#333',
    margin: '0',
};

const statusValueTicket = {
    color: '#6c63ff',
};

const responseBoxTicket = {
    backgroundColor: '#f9f9f9',
    borderLeft: '4px solid #6c63ff',
    padding: '15px',
    borderRadius: '0 4px 4px 0',
    marginBottom: '20px',
};

const responseTextTicket = {
    fontSize: '15px',
    lineHeight: '1.6',
    color: '#333',
    margin: '0',
    whiteSpace: 'pre-wrap' as const,
};

const buttonContainerTicket = {
  textAlign: 'center' as const,
  margin: '30px 0',
};

const buttonTicket = {
  backgroundColor: '#6c63ff',
  borderRadius: '5px',
  color: '#fff',
  fontSize: '16px',
  fontWeight: 'bold',
  textDecoration: 'none',
  textAlign: 'center' as const,
  display: 'inline-block',
  padding: '10px 20px',
};

const footerTicket = {
  textAlign: 'center' as const,
  padding: '20px 30px',
  borderTop: '1px solid #eaeaea',
  marginTop: '20px',
};

const footerTextTicket = {
  fontSize: '12px',
  color: '#999',
  margin: '0',
};


// =================================================================
// Edge Function Main Handler
// =================================================================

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
        return new Response(JSON.stringify({ error: 'RESEND_API_KEY not configured.' }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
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
        emailHtml = render(OrderConfirmationEmail(data as OrderConfirmationEmailProps));
        subject = `Confirmação de Pedido #${data.orderId.substring(0, 8)} - MozCodes`;
        break;
      case 'ticket_response':
        emailHtml = render(TicketResponseEmail(data as TicketResponseEmailProps));
        subject = `Atualização do Ticket #${data.ticketId.substring(0, 8)} - ${data.subject}`;
        break;
      case 'manual_email':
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
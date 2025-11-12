import * as React from 'react';
import { Html, Head, Body, Container, Section, Text, Button, Hr, Img, Preview, Tailwind } from 'https://esm.sh/@react-email/components@0.0.21';

interface OrderConfirmationEmailProps {
  customerName: string;
  orderId: string;
  total: string;
  downloadLink: string | null;
  items: { name: string; quantity: number; price: string }[];
}

const baseUrl = 'https://weguvybnxlujnopqrvsd.supabase.co'; // Usando o URL do projeto Supabase

export const OrderConfirmationEmail: React.FC<OrderConfirmationEmailProps> = ({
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
      <Preview>Seu pedido #{shortOrderId} foi confirmado!</Preview>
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

export default OrderConfirmationEmail;

// --- Estilos (Tailwind/Inline) ---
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
import * as React from 'react';
import { Html, Head, Body, Container, Section, Text, Button, Hr, Preview, Tailwind } from 'https://esm.sh/@react-email/components@0.0.21';

interface TicketResponseEmailProps {
  customerName: string;
  ticketId: string;
  subject: string;
  status: string;
  adminResponse: string;
}

export const TicketResponseEmail: React.FC<TicketResponseEmailProps> = ({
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
      <Preview>Atualização do seu ticket de suporte #{shortTicketId}</Preview>
      <Tailwind>
        <Body style={main}>
          <Container style={container}>
            <Section style={logoContainer}>
              <Text style={logoText}>MOZCODES Suporte</Text>
            </Section>
            <Section style={content}>
              <Text style={heading}>Atualização do seu Ticket de Suporte</Text>
              <Text style={paragraph}>Olá {customerName},</Text>
              
              <Text style={paragraph}>
                Seu ticket <span style={ticketIdStyle}>#{shortTicketId}</span> com o assunto "{subject}" foi atualizado.
              </Text>
              
              <Section style={statusBox}>
                  <Text style={statusText}>Novo Status: <span style={statusValue}>{status}</span></Text>
              </Section>

              <Text style={subHeading}>Resposta da Equipe:</Text>
              <Section style={responseBox}>
                  <Text style={responseText}>{adminResponse}</Text>
              </Section>
              
              <Text style={paragraph}>
                Se o problema persistir ou se precisar de mais ajuda, por favor, responda a este e-mail ou acesse sua área de perfil.
              </Text>
              
              <Section style={buttonContainer}>
                <Button style={button} href="[LINK_PARA_PERFIL_TICKETS]">
                  Ver Histórico de Tickets
                </Button>
              </Section>
            </Section>
            <Section style={footer}>
              <Text style={footerText}>© {new Date().getFullYear()} MozCodes. Central de Suporte.</Text>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

export default TicketResponseEmail;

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

const ticketIdStyle = {
    fontWeight: 'bold',
    color: '#6c63ff',
};

const statusBox = {
    backgroundColor: '#f0f8ff',
    border: '1px solid #6c63ff',
    padding: '10px',
    borderRadius: '4px',
    marginBottom: '15px',
};

const statusText = {
    fontSize: '16px',
    fontWeight: 'bold',
    color: '#333',
    margin: '0',
};

const statusValue = {
    color: '#6c63ff',
};

const responseBox = {
    backgroundColor: '#f9f9f9',
    borderLeft: '4px solid #6c63ff',
    padding: '15px',
    borderRadius: '0 4px 4px 0',
    marginBottom: '20px',
};

const responseText = {
    fontSize: '15px',
    lineHeight: '1.6',
    color: '#333',
    margin: '0',
    whiteSpace: 'pre-wrap' as const,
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
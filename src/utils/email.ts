import { toast } from "sonner";

// ⚠️ ARQUIVO PROTEGIDO - NÃO EDITAR MANUALMENTE
// URL da Edge Function carregada de variável de ambiente
const EDGE_FUNCTION_BASE_URL = import.meta.env.VITE_SUPABASE_EDGE_FUNCTION_BASE_URL || "https://weguvybnxlujnopqrvsd.supabase.co/functions/v1";
const EDGE_FUNCTION_URL = `${EDGE_FUNCTION_BASE_URL}/send-email`;

interface OrderEmailData {
  customerName: string;
  orderId: string;
  total: string; // Formatado
  downloadLink: string | null;
  items: { name: string; quantity: number; price: string; productId: string; planDetails: string | null }[]; // Adicionado productId e planDetails
}

interface OrderPendingData {
    customerName: string;
    orderId: string;
    total: string;
}

interface OrderCancelledData {
    customerName: string;
    orderId: string;
    reason: string;
}

interface TicketEmailData {
  customerName: string;
  ticketId: string;
  subject: string;
  status: string;
  adminResponse: string;
}

interface ManualEmailData {
    subject: string;
    body: string;
}

// NOVO TIPO
interface WelcomeSignupData {
    customerName: string;
    loginLink: string;
}

type EmailType = 'order_confirmation' | 'order_pending' | 'order_cancelled' | 'ticket_response' | 'manual_email' | 'welcome_signup'; // Adicionando novos tipos

interface SendEmailPayload {
  type: EmailType;
  data: OrderEmailData | OrderPendingData | OrderCancelledData | TicketEmailData | ManualEmailData | WelcomeSignupData;
  recipientEmail: string;
}

export const sendEmailNotification = async (payload: SendEmailPayload) => {
  console.log(`[Email] Attempting to send ${payload.type} to ${payload.recipientEmail}`);
  
  try {
    const response = await fetch(EDGE_FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();

    if (!response.ok || result.error) {
      console.error(`[Email Error] Failed to send ${payload.type}:`, result.error);
      // Não mostramos um erro fatal ao usuário, mas logamos para o desenvolvedor
      return false;
    }

    console.log(`[Email Success] ${payload.type} sent.`);
    return true;

  } catch (error) {
    console.error(`[Email Network Error] Failed to send ${payload.type}:`, error);
    // Lançar o erro para que o componente chamador possa lidar com o estado de carregamento/submissão
    throw error; 
  }
};
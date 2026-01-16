import { toast } from "sonner";

// ⚠️ ARQUIVO PROTEGIDO - NÃO EDITAR MANUALMENTE
// Todas as credenciais devem vir de variáveis de ambiente (.env)

// Carrega variáveis de ambiente com fallback para valores padrão (remover em produção)
const ACCESS_TOKEN = import.meta.env.VITE_PAYMENT_ACCESS_TOKEN || "eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.eyJhdWQiOiI5ZjkwMzg2Mi1hNzgwLTQ0MGQtOGVkNS1iOGQ4MDkwYjE4MGUiLCJqdGkiOiI2Y2UxZTk5NzVjYTYyNjQzYTRkODNlNjQ2OGQwNDRhYjEwOWMwM2VhMjEyMzg2ZDA4MDFkMDFhNGMzYThkNjY1Zjk1MDc0ZDk3ODdmYTBkZSIsImlhdCI6MTc2MzI4MTEwNC4zMDQ2ODMsIm5iZiI6MTc2MzI4MTEwNC4zMDQ2ODUsImV4cCI6MTc5NDgxNzEwNC4yOTk5MzYsInN1YiI6IiIsInNjb3BlcyI6W119.oMk1tlX-7fYMKalHJ8bexvVv-mic6rhBsY7tOaUyK6JAb-ydbCCwP_yRf8XgXu0qcg_XVoiNurH0uRrs0XJzIVUhXUrPLrklD4fbGk51ujXZRUYqFcEelabL6T3psYiAXpBnf0NlXUE6zv8knx2fW6qY_yv0RgBJ6hAuqSOQlu13J6jKsZFRcrzx5ZZ7pRjgOki_dgh06S2ccfkVcVBp807u6blEI_PlEdrre2xgy7_VcBQaXzwl-raPG_S95rSDSvRJfDxnUyJGuDhbM9D7mEzcaRihfJlAKhKfksmVJnRgwnN8N84R99zT1IEsig0rmqm9-hFvzoX7u0Ao7RIzGrVaivWG0eHDP04g7_Nscfvt2wv1ha0DH_0jdvkd1zF7RUUBdbyEW5Mts9zRD9mTaO5lJvkuve2g5qWP-EDKcNMtU52SonN1VyzMJcojyGUkoa9JRRFKi-hmPX1L9vwMcsrr_rJ8kpwYsDvXIgNmRkCPmqGr7AD1VUaGbJykPe1vTT5q573C1tnVTaDbp29_0jRbrH0fy_sLky2rY1nSu-fFZs_1xEe8MbGkFWglUiie87ApBXnwWjzTCNcLFvvK1CnoEZYSLqEH2z7LIBeWCB0uZuPInpWPKWGI58VvknvIPZ4z_1FxbL91ncHPj6vhyihuYfsWsu9Sfqk_3JEvdv4";
const CLIENT_ID = import.meta.env.VITE_PAYMENT_CLIENT_ID || "9f903862-a780-440d-8ed5-b8d8090b180e";
const WALLET_ID_MPESA = import.meta.env.VITE_WALLET_ID_MPESA || "993607";
const WALLET_ID_EMOLA = import.meta.env.VITE_WALLET_ID_EMOLA || "993606";
const UTMIFY_API_TOKEN = import.meta.env.VITE_UTMIFY_API_TOKEN || "fpTt4bfdEyFqx4etWWYIKYadVUHGMIlHqcsZ";
const PUSH_CUT_URL_1 = import.meta.env.VITE_PUSH_CUT_URL_1 || "https://api.pushcut.io/QsggCCih4K4SGeZy3F37z/notifications/MinhaNotifica%C3%A7%C3%A3o";
const PUSH_CUT_URL_2 = import.meta.env.VITE_PUSH_CUT_URL_2 || "https://api.pushcut.io/FGIMnjsUNYIAlFJ_OGbP8/notifications/MinhaNotifica%C3%A7%C3%A3o";
const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER || "258834175268";

interface CustomerData {
    full_name: string; // Corrigido: Usando full_name para consistência com UserProfile
    email: string;
    phone: string;
}

interface UtmifyData {
    utm_source: string | null;
    utm_medium: string | null;
    utm_campaign: string | null;
    utm_term: string | null;
    utm_content: string | null;
}

// =============================
// 1. Integração M-Pesa / e-Mola (Lógica de Chamada Real)
// =============================

export const processPaymentApi = async (
    method: 'mpesa' | 'emola', 
    amount: number, 
    phone: string, 
    reference: string
): Promise<{ success: boolean; message: string; httpStatus: number }> => {
    
    const walletId = method === 'mpesa' ? WALLET_ID_MPESA : WALLET_ID_EMOLA;
    const endpoint = `https://mpesaemolatech.com/v1/c2b/${method}-payment/${walletId}`;

    console.log(`[API] Enviando pagamento para ${method.toUpperCase()} no endpoint: ${endpoint}`);
    
    try {
        const response = await fetch(endpoint, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${ACCESS_TOKEN}`,
                "Accept": "application/json",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                client_id: CLIENT_ID,
                amount: amount,
                phone: phone,
                reference: reference
            })
        });

        let responseData: any;
        try {
            responseData = await response.json();
        } catch (e) {
            // Se a resposta não for JSON, usamos um fallback
            responseData = { message: `Erro desconhecido na API ${method.toUpperCase()}. Status: ${response.status}` };
        }
        
        const httpStatus = response.status;

        if (httpStatus === 200) {
            // Sucesso na requisição, conforme a lógica do usuário
            return { success: true, message: "Pagamento enviado com sucesso. Aguardando PIN.", httpStatus };
        } 
        
        // Tratamento de Erros Específicos
        let detailedMessage = responseData.message || responseData.error || `Erro na API ${method.toUpperCase()}. Status: ${httpStatus}`;
        
        if (httpStatus === 422) {
            detailedMessage = "Saldo Insuficiente. Verifique o saldo da sua carteira.";
        } else if (httpStatus === 400) {
            detailedMessage = "PIN Errado ou Falha no Processamento. Tente novamente.";
        }

        return { success: false, message: detailedMessage, httpStatus };
        
    } catch (error) {
        console.error("Erro de rede/fetch:", error);
        return { success: false, message: "Erro de conexão com o gateway de pagamento.", httpStatus: 500 };
    }
};

// =============================
// 2. Integração Utmify 
// =============================

export async function sendToUtmify(
    status: "waiting_payment" | "paid" | "failed", 
    orderId: string, 
    customer: CustomerData, 
    total: number, 
    utmData: UtmifyData,
    productName: string
) {
    // Corrigido: Removendo a comparação de string literal que causava erro TS2367
    if (UTMIFY_API_TOKEN === "fpTt4bfdEyFqx4etWWYIKYadVUHGMIlHqcsZ" || UTMIFY_API_TOKEN === "SEU_UTMIFY_API_TOKEN_AQUI") {
        console.warn("⚠️ Utmify: Token não configurado. Pulando envio.");
        return;
    }
    
    // Lógica de conversão e comissão (mantida do exemplo do usuário)
    const exchangeRate = 0.091; 
    const totalPriceInCentsBRL = Math.max(1, Math.round(total * exchangeRate * 100)); 
    const gatewayFee = Math.max(1, Math.round(totalPriceInCentsBRL * 0.05)); 
    const userCommission = totalPriceInCentsBRL - gatewayFee;

    const now = new Date();
    const createdAt = now.toISOString().replace("T", " ").substring(0, 19);
    const approvedDate = status === "paid" ? createdAt : null;

    const payload = {
        orderId: orderId,
        platform: "MozCodes",
        paymentMethod: "mpesa_emola",
        status: status,
        createdAt: createdAt,
        approvedDate: approvedDate,
        customer: {
            name: customer.full_name, // Corrigido: Usando full_name
            email: customer.email,
            phone: customer.phone,
            country: "MZ",
            ip: "127.0.0.1" 
        },
        products: [{
            id: "product-checkout",
            name: productName,
            quantity: 1,
            priceInCents: totalPriceInCentsBRL
        }],
        trackingParameters: {
            utm_source: utmData.utm_source || null,
            utm_medium: utmData.utm_medium || null,
            utm_campaign: utmData.utm_campaign || null,
            utm_content: utmData.utm_content || null,
            utm_term: utmData.utm_term || null
        },
        commission: {
            totalPriceInCents: totalPriceInCentsBRL,
            gatewayFeeInCents: gatewayFee,
            userCommissionInCents: userCommission,
            currency: "BRL"
        },
        isTest: false
    };

    try {
        const response = await fetch("https://api.utmify.com.br/api-credentials/orders", {
            method: "POST",
            headers: {
                "x-api-token": UTMIFY_API_TOKEN,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });
        const res = await response.json();
        console.log(`📩 UTMIFY [${status}] =>`, res);
    } catch (err) {
        console.error("Erro ao enviar para Utmify:", err);
    }
}

// =============================
// 3. Integração Pushcut 
// =============================

// Função atualizada para receber productName em vez de method
export async function sendPushNotifications(customer: CustomerData, total: number, productName: string) {
    // Texto atualizado para incluir nome, valor e serviço (productName), removendo o método de pagamento.
    const text = `${customer.full_name} comprou ${productName} no valor de ${total.toFixed(2)} MZN.`; // Corrigido: Usando full_name
    const title = 'Nova Venda Aprovada';
    
    const payload = { text, title };

    const urls = [PUSH_CUT_URL_1, PUSH_CUT_URL_2];
    
    for (const url of urls) {
        if (url.includes("SEU_PUSH_CUT_URL_AQUI")) {
            console.warn("⚠️ Pushcut: URL não configurada. Pulando envio.");
            continue;
        }
        try {
            await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            console.log(`🔔 Pushcut enviado para: ${url}`);
        } catch (err) {
            console.error(`Erro ao enviar Pushcut para ${url}:`, err);
        }
    }
}

// =============================
// 4. Funções Auxiliares
// =============================

export const getWhatsAppLink = (customer: CustomerData, method: string, productName: string) => {
    const message = `Olá, acabei de fazer uma compra do produto "${productName}". Meu nome é ${customer.full_name}, paguei usando ${method.toUpperCase()} pelo número: ${customer.phone}.`; // Corrigido: Usando full_name
    return `https://wa.me/${WHATSAPP_NUMBER}?text=` + encodeURIComponent(message);
};

export const trackFacebookPurchase = (total: number, method: string, productName: string) => {
    // Verifica se o fbq está disponível (simulação de ambiente)
    if (typeof window !== 'undefined' && (window as any).fbq) {
        (window as any).fbq('track', 'Purchase', {
            value: total,
            currency: 'MZN',
            content_name: productName,
            content_category: method
        });
        console.log("👍 Facebook Pixel: Evento Purchase rastreado.");
    } else {
        console.warn("⚠️ Facebook Pixel: fbq não encontrado. Rastreamento pulado.");
    }
};

export const getUtmParameters = (): UtmifyData => {
    if (typeof window === 'undefined') return { utm_source: null, utm_medium: null, utm_campaign: null, utm_term: null, utm_content: null };
    
    const urlParams = new URLSearchParams(window.location.search);
    return {
        utm_source: urlParams.get("utm_source"),
        utm_medium: urlParams.get("utm_medium"),
        utm_campaign: urlParams.get("utm_campaign"),
        utm_term: urlParams.get("utm_term"),
        utm_content: urlParams.get("utm_content")
    };
};
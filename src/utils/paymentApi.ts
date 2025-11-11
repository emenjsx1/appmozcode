import { toast } from "sonner";

// =================================================================
// ⚠️ AVISO DE SEGURANÇA: ESTAS FUNÇÕES SÃO MOCKADAS/SIMULADAS.
// Para uso real, você deve substituir a lógica de simulação (setTimeout)
// pela chamada real à API e configurar as variáveis de ambiente.
// NUNCA armazene tokens de acesso diretamente no código fonte.
// =================================================================

// Variáveis de ambiente simuladas (DEVE SER CONFIGURADO PELO USUÁRIO)
const ACCESS_TOKEN = "eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.eyJhdWQiOiI5ZjkwMzg2Mi1hNzgwLTQ0MGQtOGVkNS1iOGQ4MDkwYjE4MGUiLCJqdGkiOiIxNTdmMTM4NDZiNjUwMDUxYzg3ODQ1NDc5ZjQ4NmQwNGU5MDIxMTBmOWNjNDJlNWNlMmQxOTg3ZjQ0Y2MzOThiM2VmYjYyYmI4OWNiYjk5NSIsImlhdCI6MTc1NDg2MzIzMS41MjQ0NDksIm5iZiI6MTc1NDg2MzIzMS41MjQ0NTEsImV4cCI6MTc4NjM5OTIzMS41MjE1MDMsInN1YiI6IiIsInNjb3BlcyI6W119.sSGP5ncLSw-OOp3hW7YQpFtXcXqnheEIAt1G3Nn8-v-ajgtyV8EE9yrbV_rLlTHvMZfs7p-0VNe8yrWXLwWj8CPgyVFzutX918uEdPHODz-osU8ROYWE5-IMrADwuQ8JA1IHQZKXp9jj41bxVhYqcvMmBrH_Tt2tKKa4JHunYlD_xgjWgNLmHArq31J5iyC8_jNR6LWDTqx7ohWX0LIuQ3mXfl8WKFAmx06YzWHWG4kNFLZZzsd1e-UVP_WqmTQ-ptX_nOA3AelV5xFJGM_i__cghWM3TQUX6Wx4JD3YolHyU3C7G7Z6HtFQ-_Jb2JE4kHZGMmu-85NJgcQS6FbVIkI6ZWSoWI_DsjtdkYMo-Sbz4m-9rYPRXVocsz0rSAMeV-BQkm6Vh-ux7a5j677eumdvz6Osdp08BjpkJ25ZHN6wQru0JCjSCiTasfY7BPYxdWi4JWD4Xec4Ssvi1XzD2M7_pQ_QJ0JGaWyU3jez4IpYyFjw7CZO7aWi-SAFZPNuXZ04V0qXqmpVH-2Q5w7O29-zdkEYwvmJfPcokFGzRJpvseXxfxnOSjHuZxOAJ_J8aBXRyswXfz0ID3xqWjzj53wvVOCjowzMBrfMYJeR4u72ODxO2zey0E3Lux7zdTBCbqLB5J45DmACfWmXY1G9--bIbBq4lSTIcqwrkXbV9pM"; // Ex: eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9...
const CLIENT_ID = "9f903862-a780-440d-8ed5-b8d8090b180e"; // Ex: 9f903862-a780-440d-8ed5-b8d8090b180e
const WALLET_ID_MPESA = "993607"; // ID da carteira M-Pesa
const WALLET_ID_EMOLA = "993606"; // ID da carteira e-Mola
const UTMIFY_API_TOKEN = "fpTt4bfdEyFqx4etWWYIKYadVUHGMIlHqcsZ"; // Ex: fpTt4bfdEyFqx4etWWYIKYadVUHGMIlHqcsZ
const PUSH_CUT_URL_1 = "https://api.pushcut.io/QsggCCih4K4SGeZy3F37z/notifications/MinhaNotifica%C3%A7%C3%A3o";
const PUSH_CUT_URL_2 = "https://api.pushcut.io/FGIMnjsUNYIAlFJ_OGbP8/notifications/MinhaNotifica%C3%A7%C3%A3o";
const WHATSAPP_NUMBER = "258824342006"; // Número de suporte para WhatsApp

interface CustomerData {
    nome: string;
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
// 1. Integração M-Pesa / e-Mola (MOCKADA)
// =============================

export const processPaymentApi = async (
    method: 'mpesa' | 'emola', 
    amount: number, 
    phone: string, 
    reference: string
): Promise<{ success: boolean; message: string }> => {
    
    const walletId = method === 'mpesa' ? WALLET_ID_MPESA : WALLET_ID_EMOLA;
    const endpoint = `https://mpesaemolatech.com/v1/c2b/${method}-payment/${walletId}`;

    // --- SIMULAÇÃO DE CHAMADA API REAL ---
    console.log(`[MOCK API] Enviando pagamento para ${method.toUpperCase()}...`);
    
    // Em um ambiente real, você faria:
    /*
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

    if (response.status === 200) {
        return { success: true, message: "Pagamento enviado com sucesso. Aguardando PIN." };
    } else {
        const errorData = await response.json();
        return { success: false, message: errorData.message || "Erro desconhecido na API de pagamento." };
    }
    */

    // Simulação de sucesso/falha após 3 segundos
    return new Promise((resolve) => {
        setTimeout(() => {
            // Simula sucesso na maioria das vezes
            if (Math.random() > 0.1) { 
                resolve({ success: true, message: "Pagamento enviado com sucesso. Aguardando PIN." });
            } else {
                resolve({ success: false, message: "Falha na comunicação com o gateway. Tente novamente." });
            }
        }, 3000);
    });
};

// =============================
// 2. Integração Utmify (MOCKADA)
// =============================

export async function sendToUtmify(
    status: "waiting_payment" | "paid" | "failed", 
    orderId: string, 
    customer: CustomerData, 
    total: number, 
    utmData: UtmifyData,
    productName: string
) {
    if (UTMIFY_API_TOKEN === "SEU_UTMIFY_API_TOKEN_AQUI") {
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
            name: customer.nome,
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
        // --- SIMULAÇÃO DE CHAMADA API REAL ---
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
// 3. Integração Pushcut (MOCKADA)
// =============================

export async function sendPushNotifications(customer: CustomerData, total: number, method: string) {
    const text = `${customer.nome} pagou ${total.toFixed(2)} MZN via ${method.toUpperCase()}.`;
    const title = 'Nova Venda Aprovada';
    
    const payload = { text, title };

    const urls = [PUSH_CUT_URL_1, PUSH_CUT_URL_2];
    
    for (const url of urls) {
        if (url.includes("SEU_PUSH_CUT_URL_AQUI")) {
            console.warn("⚠️ Pushcut: URL não configurada. Pulando envio.");
            continue;
        }
        try {
            // --- SIMULAÇÃO DE CHAMADA API REAL ---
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
    const message = `Olá, acabei de fazer uma compra do produto "${productName}". Meu nome é ${customer.nome}, paguei usando ${method.toUpperCase()} pelo número: ${customer.phone}.`;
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
        utm_medium: urlParams.get("utm_medium"),
        utm_content: urlParams.get("utm_content")
    };
};
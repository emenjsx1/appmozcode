import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SEND_EMAIL_URL = `${SUPABASE_URL}/functions/v1/send-email`;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Função auxiliar para formatar dados para o corpo do e-mail (agora mais limpa)
const formatDataForEmail = (data: any[], dateRange: string, reportName: string) => {
    // Estilos inline para máxima compatibilidade com clientes de e-mail
    let html = `
        <p style="font-size: 14px; color: #333;">Prezado Administrador,</p>
        <p style="font-size: 14px; color: #333;">Segue o relatório <strong>${reportName}</strong>, gerado em ${new Date().toLocaleDateString('pt-BR')} para o período: <strong>${dateRange}</strong>.</p>
        
        <h3 style="font-size: 1.2em; margin-top: 25px; border-bottom: 1px solid #eee; padding-bottom: 5px;">Dados do Relatório:</h3>
        
        <div style="overflow-x: auto;">
            <table style="width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 0.85em; table-layout: auto;">
                <thead>
                    <tr style="background-color: #f0f0f0;">
                        ${Object.keys(data[0] || {}).map(header => `<th style="padding: 10px; border: 1px solid #ddd; text-align: left; font-weight: bold; color: #333;">${header.toUpperCase().replace(/_/g, ' ')}</th>`).join('')}
                    </tr>
                </thead>
                <tbody>
                    ${data.map((row: any) => `
                        <tr>
                            ${Object.values(row).map((val: any) => `<td style="padding: 10px; border: 1px solid #ddd; vertical-align: top; word-break: break-word;">${String(val)}</td>`).join('')}
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
    return html;
};


serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405, headers: corsHeaders });
  }
  
  try {
    const { reportName, format, data, dateRange, adminEmail } = await req.json();
    
    if (!reportName || !format || !data || !adminEmail) {
        return new Response(JSON.stringify({ error: "Missing required fields: reportName, format, data, or adminEmail." }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }
    
    let fileContent: string;
    let contentType: string;
    
    if (format === 'csv') {
        // Geração de CSV (mantida)
        const headers = Object.keys(data[0] || {}).join(',');
        const rows = data.map((row: any) => Object.values(row).map(val => {
            const strVal = String(val);
            if (strVal.includes(',') || strVal.includes('\n') || strVal.includes('"')) {
                return `"${strVal.replace(/"/g, '""')}"`;
            }
            return strVal;
        }).join(',')).join('\n');
        
        fileContent = headers + '\n' + rows;
        contentType = 'text/csv';
        
        return new Response(fileContent, {
            status: 200,
            headers: { 
                ...corsHeaders, 
                "Content-Type": contentType,
            },
        });
        
    } else if (format === 'pdf') {
        // 1. Formata os dados em HTML para o corpo do e-mail
        const htmlBody = formatDataForEmail(data, dateRange, reportName);
        
        // 2. Chama a Edge Function 'send-email' usando o Service Role Key
        const emailPayload = {
            type: 'manual_email',
            data: {
                subject: `📄 Relatório PDF: ${reportName} (${dateRange})`,
                body: htmlBody,
            },
            recipientEmail: adminEmail,
        };
        
        const emailResponse = await fetch(SEND_EMAIL_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`, 
            },
            body: JSON.stringify(emailPayload),
        });
        
        if (!emailResponse.ok) {
            const emailError = await emailResponse.json();
            console.error("Error calling send-email function:", emailError);
            throw new Error(`Falha ao enviar e-mail de relatório: ${emailError.error || 'Erro desconhecido'}`);
        }

        // Retorna sucesso para o frontend
        return new Response(JSON.stringify({ 
            success: true, 
            message: `Relatório PDF enviado para ${adminEmail}.` 
        }), {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    } else {
        return new Response(JSON.stringify({ error: "Invalid format specified." }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }
  } catch (error) {
    console.error("Error processing export request:", error);
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
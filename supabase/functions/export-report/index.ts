import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405, headers: corsHeaders });
  }
  
  try {
    const { reportName, format, data, dateRange } = await req.json();
    
    if (!reportName || !format || !data) {
        return new Response(JSON.stringify({ error: "Missing required fields: reportName, format, data." }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }
    
    let fileContent: string;
    let contentType: string;
    
    // Simulação de Geração de Conteúdo
    if (format === 'csv') {
        // Geração de CSV simples
        const headers = Object.keys(data[0] || {}).join(',');
        const rows = data.map((row: any) => Object.values(row).map(val => {
            // Envolve valores com vírgulas ou quebras de linha em aspas
            const strVal = String(val);
            if (strVal.includes(',') || strVal.includes('\n') || strVal.includes('"')) {
                return `"${strVal.replace(/"/g, '""')}"`;
            }
            return strVal;
        }).join(',')).join('\n');
        
        fileContent = headers + '\n' + rows;
        contentType = 'text/csv';
        
        // Retorna o CSV como texto puro (o frontend fará o download)
        return new Response(fileContent, {
            status: 200,
            headers: { 
                ...corsHeaders, 
                "Content-Type": contentType,
            },
        });
        
    } else if (format === 'pdf') {
        // Simulação de PDF: Retorna JSON de sucesso para o frontend acionar o envio de e-mail
        fileContent = JSON.stringify({ 
            message: `PDF gerado com sucesso para ${reportName}. Será enviado por e-mail.`,
            reportName: reportName,
            dateRange: dateRange,
            // Simulação de dados para o e-mail
            pdfData: data.slice(0, 5), 
        });
        contentType = 'application/json';
        
        return new Response(fileContent, {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': contentType },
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
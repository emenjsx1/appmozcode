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
    let fileExtension: string;
    
    // Simulação de Geração de Conteúdo
    if (format === 'csv') {
        // Geração de CSV simples (apenas cabeçalhos e algumas linhas)
        const headers = Object.keys(data[0] || {}).join(',');
        const rows = data.map((row: any) => Object.values(row).join(',')).join('\n');
        fileContent = headers + '\n' + rows;
        contentType = 'text/csv';
        fileExtension = 'csv';
    } else if (format === 'pdf') {
        // Simulação de PDF: Retorna um JSON que o frontend usará para gerar o PDF (ou um link para um PDF pré-gerado)
        // Para simplificar, vamos retornar um link simulado para o frontend baixar.
        fileContent = JSON.stringify({ 
            message: `PDF gerado com sucesso para ${reportName}.`,
            downloadUrl: `https://mozcodes.space/reports/download/${reportName.replace(/\s/g, '_')}_${Date.now()}.pdf`,
            reportData: data,
            reportName: reportName,
            dateRange: dateRange,
        });
        contentType = 'application/json';
        fileExtension = 'json'; // Retorna JSON para o frontend processar
    } else {
        return new Response(JSON.stringify({ error: "Invalid format specified." }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }

    return new Response(fileContent, {
      status: 200,
      headers: { 
          ...corsHeaders, 
          "Content-Type": contentType,
          // Se for CSV, adicionamos o header de download
          ...(format === 'csv' && { 'Content-Disposition': `attachment; filename="${reportName.replace(/\s/g, '_')}.${fileExtension}"` })
      },
    });
  } catch (error) {
    console.error("Error processing export request:", error);
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
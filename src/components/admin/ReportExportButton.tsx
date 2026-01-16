import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Download, FileText, FileType, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { DateRange } from 'react-day-picker';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { saveAs } from 'file-saver';
import { useMarketplace } from '@/context/MarketplaceContext';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

// ⚠️ ARQUIVO PROTEGIDO - NÃO EDITAR MANUALMENTE
// URL da Edge Function carregada de variável de ambiente
const EDGE_FUNCTION_BASE_URL = import.meta.env.VITE_SUPABASE_EDGE_FUNCTION_BASE_URL || "https://weguvybnxlujnopqrvsd.supabase.co/functions/v1";
const EDGE_FUNCTION_URL = `${EDGE_FUNCTION_BASE_URL}/export-report`;

interface ReportExportButtonProps {
  reportName: string;
  data: any[]; // Dados da tabela a serem exportados
  dateRange?: DateRange | undefined;
}

const ReportExportButton: React.FC<ReportExportButtonProps> = ({ reportName, data, dateRange }) => {
  const { currentUser } = useMarketplace();
  const [isExporting, setIsExporting] = useState(false);

  const formatDateRange = (range: DateRange | undefined) => {
    if (!range?.from) return "Todo o Período";
    const from = format(range.from, "dd/MM/yyyy", { locale: ptBR });
    const to = range.to ? format(range.to, "dd/MM/yyyy", { locale: ptBR }) : 'Hoje';
    return `${from} - ${to}`;
  };
  
  const generatePdfAndDownload = (reportName: string, data: any[], dateRangeString: string) => {
    const doc = new jsPDF('p', 'mm', 'a4');
    const margin = 10;
    let y = margin;
    
    // Título
    doc.setFontSize(16);
    doc.text(`Relatório: ${reportName}`, margin, y);
    y += 8;
    
    doc.setFontSize(10);
    doc.text(`Período: ${dateRangeString}`, margin, y);
    y += 10;
    
    // Prepara dados para a tabela
    const headers = Object.keys(data[0] || {}).map(h => h.toUpperCase().replace(/_/g, ' '));
    const body = data.map(row => Object.values(row).map(val => String(val)));

    // @ts-ignore - AutoTable é um plugin comum do jspdf, mas precisa ser importado/usado via CDN ou plugin
    // Como não podemos instalar plugins jspdf, vamos usar a função nativa autoTable se estiver disponível,
    // ou fallback para texto simples.
    
    // Fallback para texto simples (garantindo que funcione sem plugins)
    doc.setFontSize(8);
    doc.text("--- Dados Detalhados ---", margin, y);
    y += 5;
    
    headers.forEach((header, index) => {
        doc.text(header, margin + index * 30, y);
    });
    y += 5;
    
    data.slice(0, 20).forEach((row, rowIndex) => {
        Object.values(row).forEach((val, colIndex) => {
            doc.text(String(val).substring(0, 25), margin + colIndex * 30, y);
        });
        y += 5;
        if (y > 280) { // Nova página
            doc.addPage();
            y = margin;
        }
    });
    
    doc.save(`${reportName.replace(/\s/g, '_')}_${format(new Date(), 'yyyyMMdd')}.pdf`);
  };


  const handleExport = async (format: 'csv' | 'pdf') => {
    if (data.length === 0) {
        toast.warning("Não há dados para exportar.");
        return;
    }
    
    const adminEmail = currentUser?.email;
    const dateRangeString = formatDateRange(dateRange);
    
    setIsExporting(true);
    const loadingToastId = toast.loading(`Preparando exportação para ${format.toUpperCase()}...`);
    
    // Mapeia os dados para um formato simples (removendo objetos aninhados complexos)
    const simpleData = data.map(row => {
        const simpleRow: Record<string, any> = {};
        for (const key in row) {
            if (typeof row[key] !== 'object' || row[key] === null || Array.isArray(row[key])) {
                simpleRow[key] = row[key];
            } else if (row[key].full_name) {
                simpleRow[key] = row[key].full_name;
            } else if (row[key].title) {
                simpleRow[key] = row[key].title;
            } else {
                simpleRow[key] = String(row[key]);
            }
        }
        return simpleRow;
    });

    try {
        if (format === 'csv') {
            // Fluxo CSV (Download Direto via Edge Function)
            const payload = {
                reportName,
                format: 'csv',
                data: simpleData,
                dateRange: dateRangeString,
                adminEmail: adminEmail,
            };
            
            const response = await fetch(EDGE_FUNCTION_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            if (!response.ok) throw new Error(`Erro HTTP ${response.status}`);

            const csvContent = await response.text();
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            saveAs(blob, `${reportName.replace(/\s/g, '_')}_${format(new Date(), 'yyyyMMdd')}.csv`);
            
            toast.dismiss(loadingToastId);
            toast.success("Relatório CSV exportado com sucesso!");
            
        } else if (format === 'pdf') {
            if (!adminEmail) throw new Error("E-mail do administrador não encontrado.");
            
            // 1. Download Direto (Gerado no Frontend)
            generatePdfAndDownload(reportName, simpleData, dateRangeString);
            
            // 2. Envio por E-mail (Via Edge Function)
            const emailPayload = {
                reportName,
                format: 'pdf', // Edge Function usará isso para formatar o HTML
                data: simpleData,
                dateRange: dateRangeString,
                adminEmail: adminEmail,
            };
            
            const emailResponse = await fetch(EDGE_FUNCTION_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(emailPayload),
            });
            
            if (!emailResponse.ok) {
                console.error("Falha no envio do e-mail PDF.");
                toast.warning("O download foi concluído, mas falhamos ao enviar o e-mail de notificação.");
            } else {
                toast.dismiss(loadingToastId);
                toast.success("Relatório PDF baixado e enviado por e-mail!", {
                    description: `O arquivo foi baixado e uma cópia formatada foi enviada para ${adminEmail}.`,
                    duration: 8000,
                });
            }
        }

    } catch (error) {
        toast.dismiss(loadingToastId);
        toast.error("Falha na exportação: " + (error as Error).message);
    } finally {
        setIsExporting(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" disabled={isExporting}>
          {isExporting ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Download className="mr-2 h-4 w-4" />
          )}
          Exportar Dados
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Selecione o Formato</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => handleExport('csv')} disabled={isExporting}>
          <FileType className="mr-2 h-4 w-4" /> Exportar CSV
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleExport('pdf')} disabled={isExporting}>
          <FileText className="mr-2 h-4 w-4" /> Exportar PDF (Download + Email)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default ReportExportButton;
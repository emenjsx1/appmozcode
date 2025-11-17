import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Download, FileText, FileType, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { DateRange } from 'react-day-picker';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { saveAs } from 'file-saver';
import { useMarketplace } from '@/context/MarketplaceContext'; // Importado
import { sendEmailNotification } from '@/utils/email'; // Importado

// URL da Edge Function
const EDGE_FUNCTION_URL = "https://weguvybnxlujnopqrvsd.supabase.co/functions/v1/export-report";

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

  const handleExport = async (format: 'csv' | 'pdf') => {
    if (data.length === 0) {
        toast.warning("Não há dados para exportar.");
        return;
    }
    
    if (format === 'pdf' && (!currentUser || !currentUser.email)) {
        toast.error("E-mail do administrador não encontrado para envio do PDF.");
        return;
    }
    
    setIsExporting(true);
    const loadingToastId = toast.loading(`Preparando exportação para ${format.toUpperCase()}...`);
    
    // Mapeia os dados para um formato simples (removendo objetos aninhados complexos)
    const simpleData = data.map(row => {
        const simpleRow: Record<string, any> = {};
        for (const key in row) {
            if (typeof row[key] !== 'object' || row[key] === null || Array.isArray(row[key])) {
                simpleRow[key] = row[key];
            } else if (row[key].full_name) {
                // Trata objetos de perfil de usuário
                simpleRow[key] = row[key].full_name;
            } else if (row[key].title) {
                // Trata objetos de produto
                simpleRow[key] = row[key].title;
            } else {
                // Ignora outros objetos complexos
                simpleRow[key] = JSON.stringify(row[key]);
            }
        }
        return simpleRow;
    });

    try {
        const payload = {
            reportName,
            format,
            data: simpleData,
            dateRange: formatDateRange(dateRange),
        };
        
        const response = await fetch(EDGE_FUNCTION_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            // Tenta ler o corpo do erro se for JSON
            let errorBody;
            try {
                errorBody = await response.json();
            } catch {
                errorBody = { error: `Erro HTTP ${response.status}` };
            }
            throw new Error(errorBody.error || `Erro HTTP ${response.status}`);
        }

        if (format === 'csv') {
            // Para CSV, a Edge Function retorna o conteúdo bruto (texto)
            const csvContent = await response.text();
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            saveAs(blob, `${reportName.replace(/\s/g, '_')}_${format(new Date(), 'yyyyMMdd')}.csv`);
            toast.dismiss(loadingToastId);
            toast.success("Relatório CSV exportado com sucesso!");
        } else if (format === 'pdf') {
            // Para PDF, a Edge Function retorna um JSON de sucesso
            const result = await response.json();
            
            // 1. Simulação de Geração de PDF (Notificação de E-mail)
            const adminEmail = currentUser!.email;
            
            await sendEmailNotification({
                type: 'manual_email',
                data: {
                    subject: `✅ Relatório Solicitado: ${reportName} (${formatDateRange(dateRange)})`,
                    body: `Olá Administrador,\n\nO relatório "${reportName}" no formato PDF foi solicitado e está sendo processado.\n\n**Simulação de Conteúdo:**\n\n${JSON.stringify(result.pdfData, null, 2)}\n\nO PDF final com design profissional e logotipo será anexado em um e-mail separado (Simulação).`,
                },
                recipientEmail: adminEmail,
            });
            
            toast.dismiss(loadingToastId);
            toast.success("Relatório PDF solicitado!", {
                description: `O relatório será enviado para o seu e-mail (${adminEmail}) em breve.`,
                duration: 8000,
            });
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
          <FileText className="mr-2 h-4 w-4" /> Exportar PDF (E-mail)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default ReportExportButton;
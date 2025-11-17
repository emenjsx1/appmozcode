import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Button } from '@/components/ui/button';
import { Download, DollarSign, CheckCircle, XCircle, Clock, Percent, Filter } from 'lucide-react';
import { toast } from 'sonner';
import { formatMetical } from '@/lib/formatters';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Order } from '@/types/data';
import { cn } from '@/lib/utils';
import DateRangePicker from '../DateRangePicker';
import { DateRange } from 'react-day-picker';
import { isWithinInterval, startOfDay, endOfDay, subDays } from 'date-fns';
import ReportExportButton from '../ReportExportButton'; // Importado

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ElementType;
  description: string;
  colorClass: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon: Icon, description, colorClass }) => (
  <Card className="hover:scale-[1.02] transition-transform duration-200 shadow-md">
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      <Icon className={cn("h-4 w-4", colorClass)} />
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold text-foreground">{value}</div>
      <p className="text-xs text-muted-foreground mt-1">{description}</p>
    </CardContent>
  </Card>
);

const getStatusBadge = (status: Order['status']) => {
  switch (status) {
    case 'Completed':
      return <Badge className="bg-green-500 hover:bg-green-500/90">Concluído</Badge>;
    case 'Pending':
      return <Badge variant="secondary" className="bg-yellow-500 hover:bg-yellow-500/90 text-black">Pendente</Badge>;
    case 'Cancelled':
    case 'Refunded':
      return <Badge variant="destructive">Cancelado/Reembolsado</Badge>;
    default:
      return <Badge variant="outline">Desconhecido</Badge>;
  }
};

interface PaymentMetric {
    method: string;
    totalAttempts: number;
    successCount: number;
    failureCount: number;
    approvalRate: number;
    totalRevenue: number;
}

const PaymentReports: React.FC = () => {
  const { orders } = useMarketplace();
  const [dateRange, setDateRange] = useState<DateRange | undefined>({ from: subDays(new Date(), 29), to: new Date() });

  // Filtra pedidos pelo intervalo de data
  const filteredOrders = useMemo(() => {
    if (!dateRange?.from) return orders;
    
    const start = dateRange.from;
    const end = dateRange.to || new Date(); 
    
    return orders.filter(order => 
        isWithinInterval(new Date(order.created_at), { start: startOfDay(start), end: endOfDay(end) })
    );
  }, [orders, dateRange]);
  
  // 1. Agregação de Dados por Método de Pagamento
  const paymentMetrics = useMemo(() => {
    const metrics: Record<string, PaymentMetric> = {};

    filteredOrders.forEach(order => {
        const method = order.payment_method || 'N/A';
        
        if (!metrics[method]) {
            metrics[method] = {
                method,
                totalAttempts: 0,
                successCount: 0,
                failureCount: 0,
                approvalRate: 0,
                totalRevenue: 0,
            };
        }
        
        metrics[method].totalAttempts += 1;
        
        if (order.status === 'Completed') {
            metrics[method].successCount += 1;
            metrics[method].totalRevenue += order.total;
        } else if (order.status === 'Cancelled' || order.status === 'Refunded') {
            metrics[method].failureCount += 1;
        }
    });
    
    // Calcula a taxa de aprovação
    Object.values(metrics).forEach(m => {
        m.approvalRate = m.totalAttempts > 0 ? (m.successCount / m.totalAttempts) * 100 : 0;
    });

    return Object.values(metrics).sort((a, b) => b.totalAttempts - a.totalAttempts);
  }, [filteredOrders]);

  // 2. KPIs
  const totalAttempts = paymentMetrics.reduce((sum, m) => sum + m.totalAttempts, 0);
  const overallSuccessRate = totalAttempts > 0 
    ? (paymentMetrics.reduce((sum, m) => sum + m.successCount, 0) / totalAttempts) * 100 
    : 0;
  
  const topMethod = paymentMetrics[0]?.method || 'N/A';

  const stats = [
    { title: "Total de Tentativas (Período)", value: totalAttempts, icon: DollarSign, description: "Total de pedidos processados.", colorClass: "text-blue-500" },
    { title: "Taxa de Aprovação Geral (Período)", value: `${overallSuccessRate.toFixed(1)}%`, icon: Percent, description: "Pedidos concluídos / Tentativas totais.", colorClass: "text-green-500" },
    { title: "Método Mais Usado (Período)", value: topMethod, icon: CheckCircle, description: "Método com maior volume de transações.", colorClass: "text-purple-500" },
    { title: "Tempo Médio Confirmação", value: "5 segundos (Simulado)", icon: Clock, description: "Latência média da API de pagamento.", colorClass: "text-teal-500" },
  ];

  // Dados para exportação (Métricas por Método)
  const exportData = useMemo(() => paymentMetrics.map(m => ({
      metodo: m.method,
      tentativas: m.totalAttempts,
      sucesso: m.successCount,
      falhas: m.failureCount,
      receita: m.totalRevenue,
      aprovacao_percent: m.approvalRate,
  })), [paymentMetrics]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-2xl font-bold">Relatórios de Pagamentos</h3>
        <ReportExportButton reportName="Relatório de Pagamentos" data={exportData} dateRange={dateRange} />
      </div>
      
      {/* Filtro de Data */}
      <Card>
        <CardContent className="p-4 flex flex-wrap gap-4 items-center">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <DateRangePicker date={dateRange} setDate={setDateRange} />
        </CardContent>
      </Card>
      
      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </div>

      {/* Tabela de Performance por Método */}
      <Card>
        <CardHeader>
          <CardTitle>Performance por Método de Pagamento (Período)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Método</TableHead>
                  <TableHead>Tentativas</TableHead>
                  <TableHead>Sucesso</TableHead>
                  <TableHead>Falhas</TableHead>
                  <TableHead>Receita</TableHead>
                  <TableHead>Aprovação %</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paymentMetrics.map((metric) => (
                  <TableRow key={metric.method}>
                    <TableCell className="font-medium uppercase">{metric.method}</TableCell>
                    <TableCell>{metric.totalAttempts}</TableCell>
                    <TableCell className="text-green-600 font-semibold">{metric.successCount}</TableCell>
                    <TableCell className="text-destructive font-semibold">{metric.failureCount}</TableCell>
                    <TableCell>{formatMetical(metric.totalRevenue)}</TableCell>
                    <TableCell>
                        <Badge variant="secondary" className={metric.approvalRate > 80 ? "bg-green-500 text-white" : "bg-yellow-500 text-black"}>
                            {metric.approvalRate.toFixed(1)}%
                        </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      
      {/* Logs de Transações (Filtrado) */}
      <Card>
        <CardHeader>
          <CardTitle>Logs de Transações Recentes (Filtrado por Período)</CardTitle>
        </CardHeader>
        <CardContent>
            <div className="overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>ID Pedido</TableHead>
                            <TableHead>Método</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Data</TableHead>
                            <TableHead className="text-right">Valor</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredOrders.slice(0, 10).map((order) => (
                            <TableRow key={order.id}>
                                <TableCell className="font-mono text-xs">{order.id.substring(0, 8)}...</TableCell>
                                <TableCell className="uppercase text-xs">{order.payment_method || 'N/A'}</TableCell>
                                <TableCell>{getStatusBadge(order.status)}</TableCell>
                                <TableCell>{new Date(order.created_at).toLocaleString()}</TableCell>
                                <TableCell className="text-right">{formatMetical(order.total)}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PaymentReports;
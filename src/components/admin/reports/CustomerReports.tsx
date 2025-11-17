import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Button } from '@/components/ui/button';
import { Download, Users, DollarSign, ShoppingCart, Clock, AlertTriangle, Filter } from 'lucide-react';
import { toast } from 'sonner';
import { formatMetical } from '@/lib/formatters';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { UserProfile } from '@/types/data';
import { format, isWithinInterval, subDays, startOfDay, endOfDay } from 'date-fns';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import DateRangePicker from '../DateRangePicker';
import { DateRange } from 'react-day-picker';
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

interface CustomerMetric {
    user: UserProfile;
    totalSpent: number;
    totalOrders: number;
    lastOrderDate: Date | null;
    failedPaymentsCount: number;
    pendingDeliveriesCount: number;
}

const CustomerReports: React.FC = () => {
  const { users, orders, refunds } = useMarketplace();
  const [sortKey, setSortKey] = useState<'spent' | 'orders' | 'new' | 'failed'>('spent');
  const [dateRange, setDateRange] = useState<DateRange | undefined>({ from: subDays(new Date(), 29), to: new Date() });
  const now = new Date();

  // Filtra pedidos e reembolsos pelo intervalo de data
  const filteredOrders = useMemo(() => {
    if (!dateRange?.from) return orders;
    
    const start = dateRange.from;
    const end = dateRange.to || new Date(); 
    
    return orders.filter(order => 
        isWithinInterval(new Date(order.created_at), { start: startOfDay(start), end: endOfDay(end) })
    );
  }, [orders, dateRange]);

  // 1. Agregação de Dados por Cliente
  const customerMetrics = useMemo(() => {
    const metrics: Record<string, CustomerMetric> = {};

    // Inicializa métricas
    users.forEach(u => {
        if (u.auth_uid) {
            metrics[u.auth_uid] = {
                user: u,
                totalSpent: 0,
                totalOrders: 0,
                lastOrderDate: null,
                failedPaymentsCount: 0,
                pendingDeliveriesCount: 0,
            };
        }
    });

    // Processa Pedidos (Filtrado por Data)
    filteredOrders.forEach(order => {
        if (order.user_id && metrics[order.user_id]) {
            metrics[order.user_id].totalOrders += 1;
            
            if (order.status === 'Completed') {
                metrics[order.user_id].totalSpent += order.total;
            }
            
            if (order.status === 'Pending') {
                metrics[order.user_id].pendingDeliveriesCount += 1;
            }
            
            // Simulação de pagamentos falhados (usando status Cancelled/Refunded como proxy)
            if (order.status === 'Cancelled' || order.status === 'Refunded') {
                metrics[order.user_id].failedPaymentsCount += 1;
            }
            
            const orderDate = new Date(order.created_at);
            // Atualiza a última data de pedido APENAS se for mais recente
            if (!metrics[order.user_id].lastOrderDate || orderDate > metrics[order.user_id].lastOrderDate!) {
                metrics[order.user_id].lastOrderDate = orderDate;
            }
        }
    });

    return Object.values(metrics);
  }, [users, filteredOrders]);

  // 2. Ordenação
  const sortedCustomers = useMemo(() => {
    return [...customerMetrics].sort((a, b) => {
      switch (sortKey) {
        case 'spent':
          return b.totalSpent - a.totalSpent;
        case 'orders':
          return b.totalOrders - a.totalOrders;
        case 'new':
          return new Date(b.user.created_at).getTime() - new Date(a.user.created_at).getTime();
        case 'failed':
          return b.failedPaymentsCount - a.failedPaymentsCount;
        default:
          return 0;
      }
    });
  }, [customerMetrics, sortKey]);
  
  // 3. KPIs (Alguns KPIs são gerais, outros são filtrados)
  const newCustomersLast7Days = users.filter(u => 
    isWithinInterval(new Date(u.created_at), { start: subDays(now, 6), end: now })
  ).length;
  
  // KPIs baseados nos dados filtrados
  const frequentBuyers = customerMetrics.filter(m => m.totalOrders >= 3).length;
  const highSpenders = customerMetrics.filter(m => m.totalSpent > 5000).length; // Simulação > 5000 MT

  const stats = [
    { title: "Novos Clientes (7 dias)", value: newCustomersLast7Days, icon: Users, description: "Contas criadas na última semana (Geral).", colorClass: "text-green-500" },
    { title: "Compradores Frequentes", value: frequentBuyers, icon: ShoppingCart, description: "Clientes com 3+ pedidos no período.", colorClass: "text-blue-500" },
    { title: "Clientes High Spender", value: highSpenders, icon: DollarSign, description: "Clientes que gastaram > 5000 MT no período.", colorClass: "text-purple-500" },
    { title: "Entregas Pendentes", value: customerMetrics.reduce((sum, m) => sum + m.pendingDeliveriesCount, 0), icon: AlertTriangle, description: "Total de pedidos pendentes de entrega no período.", colorClass: "text-red-500" },
  ];

  // Dados para exportação
  const exportData = useMemo(() => sortedCustomers.map(m => ({
      nome: m.user.full_name,
      email: m.user.email,
      gasto_total: m.totalSpent,
      total_pedidos: m.totalOrders,
      ultimo_pedido: m.lastOrderDate ? format(m.lastOrderDate, 'dd/MM/yyyy') : 'N/A',
      data_registro: format(new Date(m.user.created_at), 'dd/MM/yyyy'),
      falhas_pendentes: m.failedPaymentsCount + m.pendingDeliveriesCount,
  })), [sortedCustomers]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-2xl font-bold">Relatórios de Clientes</h3>
        <ReportExportButton reportName="Relatório de Clientes" data={exportData} dateRange={dateRange} />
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

      {/* Tabela de Clientes */}
      <Card>
        <CardHeader>
          <CardTitle>Métricas por Cliente ({users.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cliente</TableHead>
                  <TableHead className="cursor-pointer" onClick={() => setSortKey('spent')}>Gasto Total (Período) <DollarSign className="h-3 w-3 inline ml-1" /></TableHead>
                  <TableHead className="cursor-pointer" onClick={() => setSortKey('orders')}>Total Pedidos (Período) <ShoppingCart className="h-3 w-3 inline ml-1" /></TableHead>
                  <TableHead>Último Pedido (Geral)</TableHead>
                  <TableHead className="cursor-pointer" onClick={() => setSortKey('failed')}>Falhas/Pendentes (Período)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedCustomers.map((metric) => (
                  <TableRow key={metric.user.id}>
                    <TableCell className="font-medium">
                        {metric.user.full_name}
                        <p className="text-xs text-muted-foreground">{metric.user.email}</p>
                    </TableCell>
                    <TableCell className="font-semibold">{formatMetical(metric.totalSpent)}</TableCell>
                    <TableCell>{metric.totalOrders}</TableCell>
                    <TableCell>
                        {metric.lastOrderDate ? format(metric.lastOrderDate, 'dd/MM/yyyy') : 'N/A'}
                    </TableCell>
                    <TableCell>
                        {metric.failedPaymentsCount > 0 && (
                            <Badge variant="destructive" className="mr-1">{metric.failedPaymentsCount} Falhas</Badge>
                        )}
                        {metric.pendingDeliveriesCount > 0 && (
                            <Badge className="bg-yellow-500 hover:bg-yellow-500/90 text-black">{metric.pendingDeliveriesCount} Pendentes</Badge>
                        )}
                        {metric.failedPaymentsCount === 0 && metric.pendingDeliveriesCount === 0 && 'N/A'}
                    </TableCell>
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

export default CustomerReports;
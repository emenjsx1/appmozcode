import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Button } from '@/components/ui/button';
import { Download, Users, DollarSign, ShoppingCart, Clock, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { formatMetical } from '@/lib/formatters';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { UserProfile } from '@/types/data';
import { format, isWithinInterval, subDays } from 'date-fns';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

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
  const now = new Date();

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

    // Processa Pedidos
    orders.forEach(order => {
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
            if (!metrics[order.user_id].lastOrderDate || orderDate > metrics[order.user_id].lastOrderDate!) {
                metrics[order.user_id].lastOrderDate = orderDate;
            }
        }
    });

    return Object.values(metrics);
  }, [users, orders, refunds]);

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
  
  // 3. KPIs
  const newCustomersLast7Days = users.filter(u => 
    isWithinInterval(new Date(u.created_at), { start: subDays(now, 6), end: now })
  ).length;
  
  const frequentBuyers = customerMetrics.filter(m => m.totalOrders >= 3).length;
  const highSpenders = customerMetrics.filter(m => m.totalSpent > 5000).length; // Simulação > 5000 MT

  const stats = [
    { title: "Novos Clientes (7 dias)", value: newCustomersLast7Days, icon: Users, description: "Contas criadas na última semana.", colorClass: "text-green-500" },
    { title: "Compradores Frequentes", value: frequentBuyers, icon: ShoppingCart, description: "Clientes com 3 ou mais pedidos.", colorClass: "text-blue-500" },
    { title: "Clientes High Spender", value: highSpenders, icon: DollarSign, description: "Clientes que gastaram mais de 5000 MT.", colorClass: "text-purple-500" },
    { title: "Entregas Pendentes", value: customerMetrics.reduce((sum, m) => sum + m.pendingDeliveriesCount, 0), icon: AlertTriangle, description: "Total de pedidos pendentes de entrega.", colorClass: "text-red-500" },
  ];

  const handleExport = () => {
    toast.success(`Relatório de Clientes exportado com sucesso! (Simulação)`);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-2xl font-bold">Relatórios de Clientes</h3>
        <Button variant="outline" onClick={handleExport}>
          <Download className="mr-2 h-4 w-4" /> Exportar Tabela
        </Button>
      </div>
      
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
                  <TableHead className="cursor-pointer" onClick={() => setSortKey('spent')}>Gasto Total <DollarSign className="h-3 w-3 inline ml-1" /></TableHead>
                  <TableHead className="cursor-pointer" onClick={() => setSortKey('orders')}>Total Pedidos <ShoppingCart className="h-3 w-3 inline ml-1" /></TableHead>
                  <TableHead>Último Pedido</TableHead>
                  <TableHead className="cursor-pointer" onClick={() => setSortKey('failed')}>Falhas/Pendentes</TableHead>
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
import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Button } from '@/components/ui/button';
import { Download, Filter, DollarSign, ShoppingCart, TrendingUp, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { formatMetical } from '@/lib/formatters';
import { Order } from '@/types/data';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import DateRangePicker from '../DateRangePicker';
import { DateRange } from 'react-day-picker';
import { isWithinInterval, startOfDay, endOfDay, subDays } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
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

const SalesReports: React.FC = () => {
  const { orders, products } = useMarketplace();
  const [dateRange, setDateRange] = useState<DateRange | undefined>({ from: subDays(new Date(), 29), to: new Date() });
  const [productFilter, setProductFilter] = useState<'all' | string>('all');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<'all' | string>('all');

  const completedOrders = useMemo(() => orders.filter(o => o.status === 'Completed'), [orders]);

  const filteredOrders = useMemo(() => {
    let filtered = [...completedOrders];

    // 1. Filtragem por Data
    if (dateRange?.from) {
      const start = dateRange.from;
      const end = dateRange.to || new Date(); 
      
      filtered = filtered.filter(order => {
        const orderDate = new Date(order.created_at);
        return isWithinInterval(orderDate, { start: startOfDay(start), end: endOfDay(end) });
      });
    }

    // 2. Filtragem por Produto
    if (productFilter !== 'all') {
        filtered = filtered.filter(order => 
            order.order_items?.some(item => item.product_id === productFilter)
        );
    }

    // 3. Filtragem por Método de Pagamento
    if (paymentMethodFilter !== 'all') {
        filtered = filtered.filter(order => order.payment_method === paymentMethodFilter);
    }

    // 4. Ordenação (mais recente primeiro)
    return filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [completedOrders, dateRange, productFilter, paymentMethodFilter]);

  // --- KPIs do Relatório ---
  const totalRevenue = filteredOrders.reduce((sum, order) => sum + order.total, 0);
  const totalSales = filteredOrders.length;
  const averageTicket = totalSales > 0 ? totalRevenue / totalSales : 0;
  
  const topPaymentMethod = useMemo(() => {
    const methodCounts = filteredOrders.reduce((acc, order) => {
        const method = order.payment_method || 'N/A';
        acc[method] = (acc[method] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);
    
    const sortedMethods = Object.entries(methodCounts).sort(([, a], [, b]) => b - a);
    return sortedMethods[0]?.[0] || 'N/A';
  }, [filteredOrders]);

  const topProduct = useMemo(() => {
    const productCounts: { [key: string]: { title: string; count: number } } = {};
    
    filteredOrders.forEach(order => {
      order.order_items?.forEach(item => {
        const title = item.product_name;
        if (!productCounts[title]) {
          productCounts[title] = { title, count: 0 };
        }
        productCounts[title].count += item.quantity;
      });
    });
    
    const sortedProducts = Object.values(productCounts).sort((a, b) => b.count - a.count);
    return sortedProducts[0]?.title || 'N/A';
  }, [filteredOrders]);

  // Dados para exportação
  const exportData = useMemo(() => filteredOrders.map(o => ({
      id: o.id,
      data: new Date(o.created_at).toLocaleDateString(),
      cliente: o.user_full_name,
      total: o.total,
      status: o.status,
      metodo_pagamento: o.payment_method,
      itens: o.order_items?.map(i => `${i.quantity}x ${i.product_name}`).join('; ')
  })), [filteredOrders]);


  const stats = [
    { title: "Receita Total", value: formatMetical(totalRevenue), icon: DollarSign, description: "Receita total dos pedidos concluídos no período.", colorClass: "text-green-500" },
    { title: "Número de Vendas", value: totalSales, icon: ShoppingCart, description: "Total de pedidos concluídos no período.", colorClass: "text-blue-500" },
    { title: "Ticket Médio", value: formatMetical(averageTicket), icon: TrendingUp, description: "Valor médio por pedido concluído.", colorClass: "text-teal-500" },
    { title: "Método Mais Usado", value: topPaymentMethod, icon: RefreshCw, description: "Método de pagamento mais frequente.", colorClass: "text-purple-500" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-2xl font-bold">Relatórios de Vendas</h3>
        <ReportExportButton reportName="Relatório de Vendas" data={exportData} dateRange={dateRange} />
      </div>
      
      {/* Filtros */}
      <Card>
        <CardContent className="p-4 flex flex-wrap gap-4 items-center">
            <DateRangePicker date={dateRange} setDate={setDateRange} />
            
            <Select value={productFilter} onValueChange={setProductFilter}>
                <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Filtrar por Produto" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">Todos os Produtos</SelectItem>
                    <Separator />
                    {products.map(p => (
                        <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
            
            <Select value={paymentMethodFilter} onValueChange={setPaymentMethodFilter}>
                <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Filtrar por Pagamento" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">Todos os Métodos</SelectItem>
                    <SelectItem value="mpesa">M-Pesa</SelectItem>
                    <SelectItem value="emola">e-Mola</SelectItem>
                </SelectContent>
            </Select>
        </CardContent>
      </Card>
      
      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </div>

      {/* Tabela de Vendas Detalhadas */}
      <Card>
        <CardHeader>
          <CardTitle>Vendas Concluídas ({filteredOrders.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {filteredOrders.length === 0 ? (
            <p className="text-muted-foreground">Nenhuma venda concluída no período selecionado.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID Pedido</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Produto(s)</TableHead>
                    <TableHead>Método</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-medium">{order.id.substring(0, 8)}...</TableCell>
                      <TableCell>{order.user_full_name || 'N/A'}</TableCell>
                      <TableCell className="max-w-[200px] truncate text-sm">
                        {order.order_items?.map(item => `${item.quantity}x ${item.product_name}`).join(', ') || 'N/A'}
                      </TableCell>
                      <TableCell className="uppercase text-xs">{order.payment_method || 'N/A'}</TableCell>
                      <TableCell>{new Date(order.created_at).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right font-semibold text-primary">{formatMetical(order.total)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default SalesReports;
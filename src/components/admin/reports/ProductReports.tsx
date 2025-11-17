import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Button } from '@/components/ui/button';
import { Download, Package, TrendingUp, RefreshCw, DollarSign, AlertTriangle, Filter } from 'lucide-react';
import { toast } from 'sonner';
import { formatMetical } from '@/lib/formatters';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Product } from '@/types/data';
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

const getStatusBadge = (status: Product['status']) => {
    switch (status) {
        case 'Active':
            return <Badge className="bg-green-500 hover:bg-green-500/90">Ativo</Badge>;
        case 'Paused':
            return <Badge variant="secondary" className="bg-yellow-500 hover:bg-yellow-500/90 text-black">Pausado</Badge>;
        case 'Removed':
            return <Badge variant="destructive">Removido</Badge>;
        default:
            return <Badge variant="outline">N/A</Badge>;
    }
};

const ProductReports: React.FC = () => {
  const { products, orders, refunds, productItems } = useMarketplace();
  const [sortKey, setSortKey] = useState<'sales' | 'revenue' | 'stock' | 'refunds'>('sales');
  const [dateRange, setDateRange] = useState<DateRange | undefined>({ from: subDays(new Date(), 29), to: new Date() });

  // Filtra pedidos concluídos e reembolsos pelo intervalo de data
  const filteredCompletedOrders = useMemo(() => {
    if (!dateRange?.from) return orders.filter(o => o.status === 'Completed');
    
    const start = dateRange.from;
    const end = dateRange.to || new Date(); 
    
    return orders.filter(order => 
        order.status === 'Completed' && 
        isWithinInterval(new Date(order.created_at), { start: startOfDay(start), end: endOfDay(end) })
    );
  }, [orders, dateRange]);
  
  const filteredRefunds = useMemo(() => {
    if (!dateRange?.from) return refunds;
    
    const start = dateRange.from;
    const end = dateRange.to || new Date(); 
    
    return refunds.filter(refund => 
        isWithinInterval(new Date(refund.created_at), { start: startOfDay(start), end: endOfDay(end) })
    );
  }, [refunds, dateRange]);


  // 1. Agregação de Dados
  const productMetrics = useMemo(() => {
    const metrics: Record<string, {
        product: Product;
        salesCount: number;
        totalRevenue: number;
        refundCount: number;
        currentStock: number;
    }> = {};

    // Inicializa métricas e calcula estoque real (para modelo 'unit')
    products.forEach(p => {
        const items = productItems.filter(item => item.product_id === p.id && item.is_available);
        const stock = p.delivery_model === 'unit' ? items.length : p.stock;
        
        metrics[p.id] = {
            product: p,
            salesCount: 0,
            totalRevenue: 0,
            refundCount: 0,
            currentStock: stock,
        };
    });

    // Calcula Vendas e Receita (Filtrado por Data)
    filteredCompletedOrders.forEach(order => {
        order.order_items?.forEach(item => {
            if (item.product_id && metrics[item.product_id]) {
                metrics[item.product_id].salesCount += item.quantity;
                metrics[item.product_id].totalRevenue += item.price * item.quantity;
            }
        });
    });
    
    // Calcula Reembolsos (Filtrado por Data)
    filteredRefunds.forEach(refund => {
        const refundedOrder = orders.find(o => o.id === refund.order_id);
        refundedOrder?.order_items?.forEach(item => {
            if (item.product_id && metrics[item.product_id]) {
                metrics[item.product_id].refundCount += item.quantity;
            }
        });
    });

    return Object.values(metrics);
  }, [products, orders, filteredCompletedOrders, filteredRefunds, productItems]);

  // 2. Ordenação
  const sortedProducts = useMemo(() => {
    return [...productMetrics].sort((a, b) => {
      switch (sortKey) {
        case 'sales':
          return b.salesCount - a.salesCount;
        case 'revenue':
          return b.totalRevenue - a.totalRevenue;
        case 'stock':
          return a.currentStock - b.currentStock; // Menor estoque primeiro
        case 'refunds':
          return b.refundCount - a.refundCount;
        default:
          return 0;
      }
    });
  }, [productMetrics, sortKey]);

  // Dados para exportação
  const exportData = useMemo(() => sortedProducts.map(m => ({
      produto: m.product.title,
      vendas: m.salesCount,
      receita: m.totalRevenue,
      estoque_atual: m.currentStock,
      reembolsos: m.refundCount,
      status: m.product.status,
      modelo_entrega: m.product.delivery_model,
  })), [sortedProducts]);
  
  // KPIs do Relatório
  const totalSales = filteredCompletedOrders.length;
  const totalRevenue = filteredCompletedOrders.reduce((sum, order) => sum + order.total, 0);
  const totalRefunds = filteredRefunds.length;

  const stats = [
    { title: "Vendas no Período", value: totalSales, icon: TrendingUp, description: "Total de pedidos concluídos.", colorClass: "text-blue-500" },
    { title: "Receita no Período", value: formatMetical(totalRevenue), icon: DollarSign, description: "Receita total gerada.", colorClass: "text-green-500" },
    { title: "Total de Reembolsos", value: totalRefunds, icon: RefreshCw, description: "Solicitações de reembolso no período.", colorClass: "text-red-500" },
    { title: "Produtos Cadastrados", value: products.length, icon: Package, description: "Total de produtos no catálogo (Geral).", colorClass: "text-purple-500" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-2xl font-bold">Relatórios de Produtos</h3>
        <ReportExportButton reportName="Relatório de Produtos" data={exportData} dateRange={dateRange} />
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

      {/* Tabela de Métricas */}
      <Card>
        <CardHeader>
          <CardTitle>Métricas Detalhadas por Produto</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produto</TableHead>
                  <TableHead className="cursor-pointer" onClick={() => setSortKey('sales')}>Vendas <TrendingUp className="h-3 w-3 inline ml-1" /></TableHead>
                  <TableHead className="cursor-pointer" onClick={() => setSortKey('revenue')}>Receita <DollarSign className="h-3 w-3 inline ml-1" /></TableHead>
                  <TableHead className="cursor-pointer" onClick={() => setSortKey('stock')}>Estoque <AlertTriangle className="h-3 w-3 inline ml-1" /></TableHead>
                  <TableHead className="cursor-pointer" onClick={() => setSortKey('refunds')}>Reembolsos</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedProducts.map((metric) => (
                  <TableRow key={metric.product.id}>
                    <TableCell className="font-medium">{metric.product.title}</TableCell>
                    <TableCell>{metric.salesCount}</TableCell>
                    <TableCell>{formatMetical(metric.totalRevenue)}</TableCell>
                    <TableCell className={metric.currentStock <= 5 ? "text-destructive font-semibold" : ""}>
                        {metric.currentStock}
                    </TableCell>
                    <TableCell>{metric.refundCount}</TableCell>
                    <TableCell>{getStatusBadge(metric.product.status)}</TableCell>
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

export default ProductReports;
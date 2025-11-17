import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Button } from '@/components/ui/button';
import { Download, Package, TrendingUp, RefreshCw, DollarSign, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { formatMetical } from '@/lib/formatters';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Product } from '@/types/data';
import { cn } from '@/lib/utils';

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

    // Calcula Vendas e Receita
    orders.filter(o => o.status === 'Completed').forEach(order => {
        order.order_items?.forEach(item => {
            if (item.product_id && metrics[item.product_id]) {
                metrics[item.product_id].salesCount += item.quantity;
                metrics[item.product_id].totalRevenue += item.price * item.quantity;
            }
        });
    });
    
    // Calcula Reembolsos
    refunds.forEach(refund => {
        const refundedOrder = orders.find(o => o.id === refund.order_id);
        refundedOrder?.order_items?.forEach(item => {
            if (item.product_id && metrics[item.product_id]) {
                metrics[item.product_id].refundCount += item.quantity;
            }
        });
    });

    return Object.values(metrics);
  }, [products, orders, refunds, productItems]);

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

  const handleExport = () => {
    toast.success(`Relatório de Produtos exportado com sucesso! (Simulação)`);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-2xl font-bold">Relatórios de Produtos</h3>
        <Button variant="outline" onClick={handleExport}>
          <Download className="mr-2 h-4 w-4" /> Exportar Tabela
        </Button>
      </div>
      
      {/* Ranking Cards (Simulado) */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Mais Vendido</CardTitle></CardHeader>
          <CardContent>
            <div className="text-xl font-bold line-clamp-1">{sortedProducts[0]?.product.title || 'N/A'}</div>
            <p className="text-xs text-muted-foreground">{sortedProducts[0]?.salesCount || 0} unidades</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Maior Receita</CardTitle></CardHeader>
          <CardContent>
            <div className="text-xl font-bold line-clamp-1">{sortedProducts.sort((a, b) => b.totalRevenue - a.totalRevenue)[0]?.product.title || 'N/A'}</div>
            <p className="text-xs text-muted-foreground">{formatMetical(sortedProducts[0]?.totalRevenue || 0)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Menor Estoque</CardTitle></CardHeader>
          <CardContent>
            <div className="text-xl font-bold line-clamp-1">{sortedProducts.sort((a, b) => a.currentStock - b.currentStock)[0]?.product.title || 'N/A'}</div>
            <p className="text-xs text-muted-foreground">{sortedProducts[0]?.currentStock || 0} unidades</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Mais Reembolsado</CardTitle></CardHeader>
          <CardContent>
            <div className="text-xl font-bold line-clamp-1">{sortedProducts.sort((a, b) => b.refundCount - a.refundCount)[0]?.product.title || 'N/A'}</div>
            <p className="text-xs text-muted-foreground">{sortedProducts[0]?.refundCount || 0} reembolsos</p>
          </CardContent>
        </Card>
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
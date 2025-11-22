import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, Filter, Tag, MousePointerClick, ShoppingCart, CheckCircle, DollarSign } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { formatMetical } from '@/lib/formatters';
import { useMarketplace } from '@/context/MarketplaceContext';

const AdvancedReports: React.FC = () => {
  const { adminOrders, adminAffiliateEarnings, affiliates, users } = useMarketplace();
  const orders = adminOrders; // Use adminOrders for complete data

  // 1. Funil de Vendas Real (Focando na parte final: Pedidos)
  const { totalOrders, completedOrders, pendingOrders, completionRate } = useMemo(() => {
    const total = orders.length;
    const completed = orders.filter(o => o.status === 'Completed').length;
    const pending = orders.filter(o => o.status === 'Pending').length;
    const rate = total > 0 ? (completed / total) * 100 : 0;
    return { totalOrders: total, completedOrders: completed, pendingOrders: pending, completionRate: rate };
  }, [orders]);
  
  // Simulação de Funil de Compra (Ajustado para refletir a realidade do rastreamento)
  const funnelData = useMemo(() => {
    // Usamos o total de pedidos como base para o "Pagamento Iniciado"
    const totalAttempts = orders.length;
    const completed = completedOrders;
    
    // Simulação de passos anteriores (baseado em heurísticas)
    const cartAdds = Math.min(totalAttempts * 1.5, totalAttempts + 50);
    const productClicks = Math.min(cartAdds * 3, cartAdds + 200);
    const views = Math.min(productClicks * 2, productClicks + 500);

    const data = [
        { step: 'Visualização (Home/Categoria)', count: views, total: views, icon: TrendingUp },
        { step: 'Clique no Produto', count: productClicks, total: views, icon: MousePointerClick },
        { step: 'Adicionar ao Carrinho', count: cartAdds, total: views, icon: ShoppingCart },
        { step: 'Pagamento Iniciado', count: totalAttempts, total: views, icon: DollarSign },
        { step: 'Pedido Concluído', count: completed, total: views, icon: CheckCircle },
    ];
    
    return data.map((item, index) => {
        const previousCount = index > 0 ? data[index - 1].count : item.total;
        const percentage = (item.count / item.total) * 100;
        const dropOff = previousCount > 0 ? 100 - (item.count / previousCount) * 100 : 0;
        
        return {
            ...item,
            percentage: percentage,
            dropOff: dropOff,
        };
    });
  }, [orders, completedOrders]);


  // 2. Rastreamento de Afiliados (UTM Source Real)
  const utmData = useMemo(() => {
    const affiliateSales: Record<string, { code: string; name: string; sales: number; revenue: number }> = {};
    
    adminAffiliateEarnings.forEach(earning => {
        const affiliate = affiliates.find(a => a.user_id === earning.referrer_id);
        const order = orders.find(o => o.id === earning.order_id);
        
        if (affiliate && order) {
            const code = affiliate.code;
            // Busca o nome do afiliado nos usuários
            const affiliateUser = users.find(u => u.auth_uid === affiliate.user_id);
            const name = affiliateUser?.full_name || 'Afiliado Desconhecido';
            
            if (!affiliateSales[code]) {
                affiliateSales[code] = { code, name, sales: 0, revenue: 0 };
            }
            
            // Contamos a venda e a receita total do pedido (não apenas a comissão)
            affiliateSales[code].sales += 1;
            affiliateSales[code].revenue += order.total;
        }
    });
    
    // Converte para array e ordena por receita
    return Object.values(affiliateSales).sort((a, b) => b.revenue - a.revenue);
  }, [adminAffiliateEarnings, affiliates, orders]);


  return (
    <div className="space-y-6">
      <h3 className="text-2xl font-bold flex items-center"><TrendingUp className="h-6 w-6 mr-2" /> Relatórios Avançados (Analytics)</h3>
      <p className="text-muted-foreground">Análise de funis de conversão e rastreamento de origem de tráfego (UTMs/Afiliados).</p>
      
      <Card>
        <CardHeader><CardTitle>Funil de Vendas (Heurístico)</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {funnelData.map((data, index) => (
              <div key={index} className="space-y-1">
                <div className="flex justify-between items-center">
                    <span className="font-semibold flex items-center">
                        <data.icon className="h-4 w-4 mr-2 text-primary" /> {data.step} ({data.count})
                    </span>
                    <span className="text-sm text-muted-foreground">
                        {data.percentage.toFixed(1)}%
                        {index > 0 && (
                            <span className="ml-2 text-destructive">
                                (-{data.dropOff.toFixed(1)}% drop)
                            </span>
                        )}
                    </span>
                </div>
                <Progress value={data.percentage} className="h-2" />
              </div>
          ))}
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader><CardTitle>Vendas por Afiliado (Rastreamento Real)</CardTitle></CardHeader>
        <CardContent>
          {utmData.length === 0 ? (
            <p className="text-muted-foreground">Nenhuma venda rastreada por afiliados ainda.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Afiliado</TableHead>
                    <TableHead>Código</TableHead>
                    <TableHead>Vendas</TableHead>
                    <TableHead>Receita Gerada</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {utmData.map((data, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium flex items-center">
                          <Tag className="h-4 w-4 mr-2 text-teal-500" /> {data.name}
                      </TableCell>
                      <TableCell className="font-mono text-sm">{data.code}</TableCell>
                      <TableCell>{data.sales}</TableCell>
                      <TableCell className="font-semibold">{formatMetical(data.revenue)}</TableCell>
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

export default AdvancedReports;
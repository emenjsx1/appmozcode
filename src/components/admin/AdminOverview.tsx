import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, Users, Package, ShoppingCart, RefreshCw, TrendingUp } from 'lucide-react';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Separator } from '@/components/ui/separator';
import { formatMetical } from '@/lib/formatters';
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


const AdminOverview = () => {
  const { users, products, orders, refunds } = useMarketplace();

  const completedOrders = orders.filter(o => o.status === 'Completed');
  const totalRevenue = completedOrders.reduce((sum, order) => sum + order.total, 0);
  const activeProducts = products.filter(p => p.status === 'Active').length;
  const totalUsers = users.length;
  const pendingRefunds = refunds.filter(r => r.status === 'Pending').length;
  
  const recentOrders = [...orders].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);

  const stats = [
    { title: "Faturamento Total", value: formatMetical(totalRevenue), icon: DollarSign, description: "Receita total de vendas concluídas.", colorClass: "text-green-500" },
    { title: "Produtos Ativos", value: activeProducts, icon: Package, description: "Itens disponíveis no marketplace.", colorClass: "text-blue-500" },
    { title: "Usuários Registrados", value: totalUsers, icon: Users, description: "Total de contas criadas.", colorClass: "text-purple-500" },
    { title: "Reembolsos Pendentes", value: pendingRefunds, icon: RefreshCw, description: "Solicitações aguardando aprovação.", colorClass: "text-red-500" },
  ];

  return (
    <div className="space-y-8">
      <h2 className="text-3xl font-bold text-foreground">Painel Principal</h2>
      
      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Vendas Recentes */}
        <Card>
          <CardHeader>
            <CardTitle>Vendas Recentes ({recentOrders.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {recentOrders.length > 0 ? (
              <div className="space-y-3">
                {recentOrders.map(order => (
                  <div key={order.id} className="flex justify-between items-center border-b pb-2 last:border-b-0 last:pb-0">
                    <div>
                      <p className="font-medium text-sm">{order.userName}</p>
                      <p className="text-xs text-muted-foreground">{order.date}</p>
                    </div>
                    <span className="font-bold text-primary">{formatMetical(order.total)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground">Nenhuma venda recente.</p>
            )}
          </CardContent>
        </Card>
        
        {/* Produtos Mais Vendidos (Simulado) */}
        <Card>
          <CardHeader>
            <CardTitle>Produtos Mais Vendidos</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">Lista dos produtos mais populares (a ser implementada).</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminOverview;
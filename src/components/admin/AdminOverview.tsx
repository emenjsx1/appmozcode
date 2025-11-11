import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, Users, Package, ShoppingCart } from 'lucide-react';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Separator } from '@/components/ui/separator';
import { formatMetical } from '@/lib/formatters';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ElementType;
  description: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon: Icon, description }) => (
  <Card className="bg-sidebar-accent text-sidebar-foreground hover:scale-[1.02] transition-transform duration-200 shadow-lg border-sidebar-border">
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium">{title}</CardTitle>
      <Icon className="h-4 w-4 text-sidebar-primary" />
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold text-sidebar-primary">{value}</div>
      <p className="text-xs text-muted-foreground mt-1">{description}</p>
    </CardContent>
  </Card>
);


const AdminOverview = () => {
  const { users, products, orders } = useMarketplace();

  const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0);
  const totalSales = orders.length;
  const activeProducts = products.length;
  const totalUsers = users.length;
  
  const recentOrders = orders.slice(0, 5); // Últimas 5 vendas

  const stats = [
    { title: "Faturamento Simulado", value: formatMetical(totalRevenue), icon: DollarSign, description: "Baseado em pedidos concluídos." },
    { title: "Total de Vendas", value: totalSales, icon: ShoppingCart, description: "Número total de pedidos." },
    { title: "Produtos Ativos", value: activeProducts, icon: Package, description: "Itens disponíveis no marketplace." },
    { title: "Usuários Registrados", value: totalUsers, icon: Users, description: "Total de contas criadas." },
  ];

  return (
    <div className="space-y-8">
      <h2 className="text-3xl font-bold text-sidebar-foreground">Visão Geral do Marketplace</h2>
      
      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Vendas Recentes */}
        <Card className="bg-sidebar-accent text-sidebar-foreground border-sidebar-border">
          <CardHeader>
            <CardTitle>Vendas Recentes (Simuladas)</CardTitle>
          </CardHeader>
          <CardContent>
            {recentOrders.length > 0 ? (
              <div className="space-y-3">
                {recentOrders.map(order => (
                  <div key={order.id} className="flex justify-between items-center border-b border-sidebar-border pb-2 last:border-b-0 last:pb-0">
                    <div>
                      <p className="font-medium text-sm">{order.userName}</p>
                      <p className="text-xs text-muted-foreground">{order.date}</p>
                    </div>
                    <span className="font-bold text-sidebar-primary">{formatMetical(order.total)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground">Nenhuma venda recente.</p>
            )}
          </CardContent>
        </Card>
        
        {/* Produtos Mais Vendidos */}
        <Card className="bg-sidebar-accent text-sidebar-foreground border-sidebar-border">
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
import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import BarChartCard from '../BarChartCard';
import PieChartCard from '../PieChartCard';
import { Button } from '@/components/ui/button';
import { Download, DollarSign, ShoppingCart, Users, TrendingUp, RefreshCw, Percent } from 'lucide-react';
import { toast } from 'sonner';
import { formatMetical } from '@/lib/formatters';
import { Order } from '@/types/data';
import { startOfDay, subDays, isWithinInterval, startOfMonth, endOfMonth, endOfDay } from 'date-fns';
import { cn } from '@/lib/utils';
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

const GeneralDashboard: React.FC = () => {
  const { orders, users, products, refetchAllData } = useMarketplace();
  const now = new Date();

  // Filtra pedidos concluídos
  const completedOrders = useMemo(() => orders.filter(o => o.status === 'Completed'), [orders]);
  const allOrders = orders;

  // --- Funções de Cálculo de KPI ---
  const calculateKPIs = (orders: Order[], start: Date, end: Date) => {
    const filtered = orders.filter(order => 
      isWithinInterval(new Date(order.created_at), { start: startOfDay(start), end: endOfDay(end) })
    );
    const revenue = filtered.reduce((sum, order) => sum + order.total, 0);
    return { count: filtered.length, revenue };
  };

  // Receita do Dia
  const today = calculateKPIs(completedOrders, now, now);
  // Receita dos Últimos 7 Dias
  const last7DaysStart = subDays(now, 6);
  const last7Days = calculateKPIs(completedOrders, last7DaysStart, now);
  // Receita do Mês
  const currentMonthStart = startOfMonth(now);
  const currentMonth = calculateKPIs(completedOrders, currentMonthStart, now);
  // Receita Total Acumulada
  const totalRevenue = completedOrders.reduce((sum, order) => sum + order.total, 0);
  
  // Ticket Médio (Geral)
  const averageTicket = completedOrders.length > 0 ? totalRevenue / completedOrders.length : 0;
  
  // Taxa de Conversão (Simulada: Pedidos Concluídos / Usuários Registrados)
  const conversionRate = users.length > 0 ? (completedOrders.length / users.length) * 100 : 0;

  // Pedidos do Dia (Todos os status)
  const todayOrders = allOrders.filter(order => 
    isWithinInterval(new Date(order.created_at), { start: startOfDay(now), end: endOfDay(now) })
  ).length;

  // --- Dados para Gráficos ---
  
  // 1. Status dos Pedidos (Gráfico de Pizza)
  const orderStatusData = useMemo(() => {
    const counts = allOrders.reduce((acc, order) => {
      acc[order.status] = (acc[order.status] || 0) + 1;
      return acc;
    }, {} as Record<Order['status'], number>);
    
    return [
      { name: "Concluído", value: counts.Completed || 0, color: 'hsl(158 100% 38%)' }, // Green
      { name: "Pendente", value: counts.Pending || 0, color: 'hsl(45 100% 50%)' }, // Yellow
      { name: "Reembolsado", value: counts.Refunded || 0, color: 'hsl(0 84.2% 60.2%)' }, // Red
      { name: "Cancelado", value: counts.Cancelled || 0, color: 'hsl(217.2 32.6% 17.5%)' }, // Dark Gray
    ];
  }, [allOrders]);

  // 2. Produtos Mais Vendidos (Gráfico de Barras)
  const topProductsData = useMemo(() => {
    const productSales: { [key: string]: { title: string; count: number } } = {};
    
    completedOrders.forEach(order => {
      order.order_items?.forEach(item => {
        const title = item.product_name;
        if (!productSales[title]) {
          productSales[title] = { title, count: 0 };
        }
        productSales[title].count += item.quantity;
      });
    });
    
    return Object.values(productSales)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
      .map(p => ({ name: p.title, value: p.count }));
  }, [completedOrders]);

  // Dados para exportação (usamos todos os pedidos para o dashboard geral)
  const exportData = useMemo(() => allOrders.map(o => ({
      id: o.id,
      data: new Date(o.created_at).toLocaleDateString(),
      cliente: o.user_full_name,
      total: o.total,
      status: o.status,
      metodo_pagamento: o.payment_method,
      itens: o.order_items?.map(i => `${i.quantity}x ${i.product_name}`).join('; ')
  })), [allOrders]);


  const stats = [
    { title: "Receita do Dia", value: formatMetical(today.revenue), icon: DollarSign, description: `${today.count} pedidos concluídos hoje.`, colorClass: "text-green-500" },
    { title: "Receita do Mês", value: formatMetical(currentMonth.revenue), icon: TrendingUp, description: `${currentMonth.count} pedidos concluídos este mês.`, colorClass: "text-blue-500" },
    { title: "Total Acumulado", value: formatMetical(totalRevenue), icon: DollarSign, description: `Total de ${completedOrders.length} pedidos concluídos.`, colorClass: "text-purple-500" },
    { title: "Pedidos do Dia", value: todayOrders, icon: ShoppingCart, description: `Pedidos em todos os status hoje.`, colorClass: "text-yellow-500" },
    { title: "Total de Pedidos", value: allOrders.length, icon: ShoppingCart, description: `Pedidos em todos os status (Geral).`, colorClass: "text-indigo-500" },
    { title: "Ticket Médio", value: formatMetical(averageTicket), icon: DollarSign, description: `Valor médio por pedido concluído.`, colorClass: "text-teal-500" },
    { title: "Taxa de Conversão", value: `${conversionRate.toFixed(2)}%`, icon: Percent, description: `Pedidos concluídos / Usuários registrados.`, colorClass: "text-pink-500" },
    { title: "Total de Usuários", value: users.length, icon: Users, description: `Total de contas registradas.`, colorClass: "text-orange-500" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-2xl font-bold">Dashboard Geral</h3>
        <ReportExportButton reportName="Dashboard Geral" data={exportData} />
      </div>
      
      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Produtos Mais Vendidos */}
        <BarChartCard 
          title="Top 5 Produtos Mais Vendidos (Unidades)"
          data={topProductsData}
          dataKey="value"
          barColor="hsl(var(--primary))"
        />
        
        {/* Status dos Pedidos */}
        <PieChartCard
          title="Distribuição de Status dos Pedidos"
          data={orderStatusData}
        />
      </div>
      
      {/* Placeholder para Relatórios Avançados */}
      <Card>
        <CardHeader>
          <CardTitle>Relatórios Avançados</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Use o menu lateral para acessar relatórios detalhados de Vendas, Clientes e Afiliados.</p>
        </CardContent>
      </Card>
    </div>
  );
};

export default GeneralDashboard;
import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import BarChartCard from './BarChartCard';
import PieChartCard from './PieChartCard';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { formatMetical } from '@/lib/formatters';

const AdminReports = () => {
  const { orders, categories, users } = useMarketplace();

  // 1. Relatório de Vendas por Categoria (Simulado)
  const salesByCategoryData = useMemo(() => {
    const categorySales: { [key: string]: number } = {};

    // Adicionando verificação de orders
    (orders || []).forEach(order => {
      // Adicionando verificação de order_items
      (order.order_items || []).forEach(item => {
        // Simulação: Encontrar a categoria do produto (isso seria mais fácil com um lookup table real)
        // Nota: O item do pedido não tem category_id, então a simulação abaixo é mantida
        // mas o lookup de categoria deve ser feito pelo product_id se possível.
        
        let categoryName = "Outros";
        if (item.product_name.includes("Netflix") || item.product_name.includes("Disney")) {
            categoryName = "Streaming";
        } else if (item.product_name.includes("ChatGPT")) {
            categoryName = "Softwares & IA";
        } else if (item.product_name.includes("Gift Card")) {
            categoryName = "Gift Cards";
        } else if (item.product_name.includes("Credits")) {
            categoryName = "Créditos Premium";
        }

        categorySales[categoryName] = (categorySales[categoryName] || 0) + item.price * item.quantity;
      });
    });

    return Object.entries(categorySales).map(([name, value]) => ({
      name,
      value: parseFloat(value.toFixed(2)), // Corrigido: Usando 'value' em vez de 'Receita'
    }));
  }, [orders, categories]);

  // 2. Relatório de Usuários por Status (Simulado)
  const userStatusData = useMemo(() => {
    const activeUsers = users.filter(u => u.is_active).length;
    const inactiveUsers = users.filter(u => !u.is_active).length;
    
    return [
      { name: "Ativos", value: activeUsers },
      { name: "Inativos", value: inactiveUsers },
    ];
  }, [users]);
  
  // 3. Relatório de Usuários por Função (Admin vs User)
  const userRoleData = useMemo(() => {
    const adminCount = users.filter(u => u.role === 'admin').length;
    const userCount = users.filter(u => u.role === 'user').length;
    
    return [
      { name: "Administradores", value: adminCount, color: 'hsl(var(--primary))' },
      { name: "Clientes", value: userCount, color: 'hsl(var(--secondary))' },
    ];
  }, [users]);
  
  const handleExport = (reportName: string) => {
    toast.success(`Relatório "${reportName}" exportado com sucesso! (Simulação)`);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold">Relatórios e Estatísticas</h2>
        <Button variant="outline" onClick={() => handleExport("Geral")}>
          <Download className="mr-2 h-4 w-4" /> Exportar Relatório Geral
        </Button>
      </div>
      
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Gráfico de Vendas por Categoria */}
        <BarChartCard 
          title="Receita por Categoria (Simulado)"
          data={salesByCategoryData}
          dataKey="value" // Corrigido: Usando 'value'
          barColor="hsl(var(--primary))"
        />

        {/* Gráfico de Status de Usuários */}
        <BarChartCard 
          title="Status de Usuários (Simulado)"
          data={userStatusData} // Corrigido: Usando userStatusData diretamente
          dataKey="value" // Corrigido: Usando 'value'
          barColor="hsl(var(--secondary))"
        />
        
        {/* Gráfico de Função de Usuários (NOVO) */}
        <PieChartCard
          title="Usuários por Função"
          data={userRoleData}
        />
      </div>

      {/* Relatórios Detalhados (Simulados) */}
      <Card>
        <CardHeader>
          <CardTitle>Relatório Detalhado de Vendas</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground">
            Aqui seria exibida a lista completa de transações com filtros avançados.
          </p>
          <Button size="sm" onClick={() => handleExport("Vendas Detalhadas")}>
            <Download className="mr-2 h-4 w-4" /> Exportar Tabela de Vendas
          </Button>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>Métricas de Engajamento (Wishlist/Reviews)</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Exibição de produtos mais favoritados e média de reviews por produto.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminReports;
import React, { useState } from 'react';
import { Link, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { Menu, LogOut, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import AdminOverview from '@/components/admin/AdminOverview';
import AdminProducts from '@/components/admin/AdminProducts';
import AdminUsers from '@/components/admin/AdminUsers';
import AdminReviews from '@/components/admin/AdminReviews';
import AdminReportsLayout from '@/components/admin/reports/AdminReportsLayout'; // Importado
import AdminOrders from '@/components/admin/AdminOrders';
import AdminRefunds from '@/components/admin/AdminRefunds';
import AdminSettings from '@/components/admin/AdminSettings';
import AdminSidebar from '@/components/admin/AdminSidebar';
import AdminCategories from '@/components/admin/AdminCategories';
import AdminTickets from '@/components/admin/AdminTickets';
import AdminDeliverables from '@/components/admin/AdminDeliverables';
import AdminNotificationsPage from '@/components/admin/AdminNotificationsPage';
import AdminInboundEmails from '@/components/admin/AdminInboundEmails';
import AdminCommunication from '@/components/admin/AdminCommunication';
import AdminCoupons from '@/components/admin/AdminCoupons';
import AdminWithdrawals from '@/components/admin/AdminWithdrawals';
import AdminAffiliates from '@/components/admin/AdminAffiliates';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { useMarketplace } from '@/context/MarketplaceContext';
import NotFound from '@/pages/NotFound';
import ThemeToggle from '@/components/ThemeToggle';

const AdminDashboard = () => {
  const { logout, refetchAllData, enableAdminDataFetching, disableAdminDataFetching } = useMarketplace(); // Adicionado hooks de controle
  const navigate = useNavigate();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isRefetching, setIsRefetching] = useState(false);
  const location = useLocation();

  // Enable admin data fetching when dashboard mounts
  React.useEffect(() => {
    enableAdminDataFetching();
    return () => {
      disableAdminDataFetching();
    };
  }, [enableAdminDataFetching, disableAdminDataFetching]);

  const toggleCollapse = () => {
    setIsCollapsed(!isCollapsed);
  };

  const handleRefetch = async () => {
    setIsRefetching(true);
    await refetchAllData();
    setIsRefetching(false);
  };

  // Função de logout que redireciona
  const handleLogout = async () => {
    await logout();
    navigate('/'); // Redireciona para a home após o logout
  };

  // Function to close mobile menu after navigation
  React.useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  // Determina o título da página com base na rota
  const getPageTitle = () => {
    const path = location.pathname.split('/').pop();
    switch (path) {
      case 'admin':
      case 'dashboard':
        return 'Visão Geral';
      case 'inbox':
        return 'E-mails Recebidos';
      case 'notifications':
        return 'Notificações do Sistema';
      case 'communication':
        return 'Ferramentas de Comunicação';
      case 'orders':
        return 'Pedidos e Vendas';
      case 'products':
        return 'Gerenciamento de Produtos';
      case 'categories':
        return 'Gerenciamento de Categorias';
      case 'coupons':
        return 'Gerenciamento de Cupons';
      case 'users':
        return 'Gerenciamento de Usuários';
      case 'reviews':
        return 'Moderação de Reviews';
      case 'tickets':
        return 'Gerenciamento de Tickets';
      case 'deliverables':
        return 'Gerenciamento de Entregáveis';
      case 'reports':
        return 'Relatórios e Estatísticas';
      case 'refunds':
        return 'Reembolsos';
      case 'affiliates':
        return 'Gerenciamento de Afiliados';
      case 'withdrawals':
        return 'Saques de Afiliados';
      case 'settings':
        return 'Configurações do Sistema';
      default:
        return 'Painel de Administração';
    }
  };

  return (
    <div className="min-h-screen flex bg-background dark:bg-sidebar">
      {/* Sidebar Desktop */}
      <AdminSidebar isCollapsed={isCollapsed} toggleCollapse={toggleCollapse} />

      {/* Main Content Area */}
      <div className={cn("flex flex-col flex-grow transition-all duration-300", isCollapsed ? "lg:ml-16" : "lg:ml-0")}>

        {/* Header */}
        <header className="sticky top-0 z-40 flex h-16 items-center gap-4 border-b bg-card px-6 justify-between shadow-md">

          {/* Mobile Menu Trigger / Desktop Toggle */}
          <div className="flex items-center space-x-4">
            {/* Desktop Toggle (Menu Hambúrguer) */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleCollapse}
              className="hidden lg:inline-flex text-foreground hover:bg-accent"
              title={isCollapsed ? "Expandir Menu" : "Recolher Menu"}
            >
              <Menu className="h-6 w-6" />
            </Button>

            {/* Mobile Menu Trigger */}
            <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
              <SheetTrigger asChild className="lg:hidden">
                <Button variant="ghost" size="icon">
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0 bg-sidebar-background border-r-sidebar-border">
                {/* Reutiliza a sidebar, mas forçada a ser expandida no mobile */}
                <AdminSidebar isCollapsed={false} toggleCollapse={() => setIsMobileMenuOpen(false)} />
              </SheetContent>
            </Sheet>

            <h1 className="text-xl font-semibold text-foreground">{getPageTitle()}</h1>
          </div>

          {/* Actions */}
          <div className="flex items-center space-x-4">
            <ThemeToggle /> {/* Toggle de Tema */}

            {/* Botão de Atualizar Dados */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefetch}
              disabled={isRefetching}
              className={cn("rounded-2xl", isRefetching && "animate-pulse")}
              title="Atualizar todos os dados do Supabase"
            >
              <RefreshCw className={cn("h-4 w-4", isRefetching && "animate-spin")} />
              <span className="hidden sm:inline ml-2">{isRefetching ? "Atualizando..." : "Atualizar Dados"}</span>
            </Button>

            <Link to="/">
              <Button variant="outline" size="sm" className="rounded-2xl hidden sm:inline-flex">Voltar ao Site</Button>
            </Link>
            <Button onClick={handleLogout} variant="destructive" size="sm" className="rounded-2xl">
              <LogOut className="h-4 w-4 mr-2" /> Sair
            </Button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-6 overflow-auto bg-background dark:bg-sidebar-accent">
          <Routes>
            <Route path="/" element={<AdminOverview />} />
            <Route path="/dashboard" element={<AdminOverview />} />
            <Route path="/inbox" element={<AdminInboundEmails />} />
            <Route path="/notifications" element={<AdminNotificationsPage />} />
            <Route path="/communication" element={<AdminCommunication />} />
            <Route path="/orders" element={<AdminOrders />} />
            <Route path="/products" element={<AdminProducts />} />
            <Route path="/deliverables" element={<AdminDeliverables />} />
            <Route path="/categories" element={<AdminCategories />} />
            <Route path="/coupons" element={<AdminCoupons />} />
            <Route path="/users" element={<AdminUsers />} />
            <Route path="/reviews" element={<AdminReviews />} />
            <Route path="/tickets" element={<AdminTickets />} />
            <Route path="/refunds" element={<AdminRefunds />} />
            <Route path="/affiliates" element={<AdminAffiliates />} />
            <Route path="/withdrawals" element={<AdminWithdrawals />} />
            <Route path="/reports/*" element={<AdminReportsLayout />} /> {/* Rota aninhada para relatórios */}
            <Route path="/settings" element={<AdminSettings />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

export default AdminDashboard;
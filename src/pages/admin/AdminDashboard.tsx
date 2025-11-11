import React from 'react';
import { Link, Routes, Route, useLocation } from 'react-router-dom';
import { LayoutDashboard, Package, Users, ListChecks, Settings, BarChart3, LogOut, ShoppingBag } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import AdminOverview from '@/components/admin/AdminOverview';
import AdminProducts from '@/components/admin/AdminProducts';
import AdminUsers from '@/components/admin/AdminUsers';
import AdminReviews from '@/components/admin/AdminReviews';
import AdminReports from '@/components/admin/AdminReports';
import AdminOrders from '@/components/admin/AdminOrders'; // Importando o novo componente
import { Button } from '@/components/ui/button';
import { useMarketplace } from '@/context/MarketplaceContext';
import NotFound from '@/pages/NotFound';

const AdminSidebar = () => {
  const location = useLocation();
  const navItems = [
    { name: 'Visão Geral', path: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Pedidos', path: '/admin/orders', icon: ShoppingBag }, // Novo item
    { name: 'Produtos', path: '/admin/products', icon: Package },
    { name: 'Usuários', path: '/admin/users', icon: Users },
    { name: 'Reviews', path: '/admin/reviews', icon: ListChecks },
    { name: 'Relatórios', path: '/admin/reports', icon: BarChart3 },
  ];

  // Determina se o item está ativo, tratando /admin e /admin/dashboard como o mesmo
  const isActive = (path: string) => {
    if (path === '/admin/dashboard' && location.pathname === '/admin') return true;
    return location.pathname.startsWith(path);
  };

  return (
    <div className="flex flex-col space-y-2 p-4 border-r h-full bg-sidebar">
      <Link to="/" className="text-xl font-bold text-sidebar-foreground mb-4 hover:text-sidebar-primary transition-colors">
        MOZCODES
      </Link>
      <Separator className="bg-sidebar-border" />
      <nav className="flex flex-col space-y-1 pt-4">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sidebar-foreground transition-all hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              isActive(item.path)
                ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                : ""
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.name}
          </Link>
        ))}
      </nav>
    </div>
  );
};

const AdminDashboard = () => {
  const { logout } = useMarketplace();
  
  return (
    <div className="min-h-screen grid lg:grid-cols-[250px_1fr] bg-background">
      <AdminSidebar />
      <div className="flex flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-4 border-b bg-background px-6 justify-between">
          <h1 className="text-2xl font-semibold">Painel de Administração</h1>
          <div className="flex items-center space-x-4">
            <Link to="/">
              <Button variant="outline" size="sm">Voltar ao Site</Button>
            </Link>
            <Button onClick={logout} variant="destructive" size="sm">
              <LogOut className="h-4 w-4 mr-2" /> Sair Admin
            </Button>
          </div>
        </header>
        <main className="flex-1 p-6 overflow-auto">
          <Routes>
            <Route path="/" element={<AdminOverview />} />
            <Route path="/dashboard" element={<AdminOverview />} />
            <Route path="/orders" element={<AdminOrders />} /> {/* Nova Rota */}
            <Route path="/products" element={<AdminProducts />} />
            <Route path="/users" element={<AdminUsers />} />
            <Route path="/reviews" element={<AdminReviews />} />
            <Route path="/reports" element={<AdminReports />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

export default AdminDashboard;
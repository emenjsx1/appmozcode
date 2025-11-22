import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Package, Users, ListChecks, BarChart3, ShoppingBag, Settings, LogOut, Menu, X, DollarSign, RefreshCw, Tag, MessageSquare, Mailbox, Key, Bell, MessageCircle, Ticket, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { useMarketplace } from '@/context/MarketplaceContext';

interface AdminSidebarProps {
  isCollapsed: boolean;
  toggleCollapse: () => void;
}

const navItems = [
  { name: 'Visão Geral', path: '/admin/dashboard', icon: LayoutDashboard },
  { name: 'Notificações', path: '/admin/notifications', icon: Bell }, 
  { name: 'E-mails Recebidos', path: '/admin/inbox', icon: Mailbox },
  { name: 'Comunicação', path: '/admin/communication', icon: MessageCircle }, 
  { name: 'Pedidos e Vendas', path: '/admin/orders', icon: ShoppingBag },
  { name: 'Produtos', path: '/admin/products', icon: Package },
  { name: 'Entregáveis', path: '/admin/deliverables', icon: Key }, 
  { name: 'Categorias', path: '/admin/categories', icon: Tag }, 
  { name: 'Cupons', path: '/admin/coupons', icon: Ticket }, 
  { name: 'Usuários', path: '/admin/users', icon: Users },
  { name: 'Reviews', path: '/admin/reviews', icon: ListChecks },
  { name: 'Tickets', path: '/admin/tickets', icon: MessageSquare }, 
  { name: 'Reembolsos', path: '/admin/refunds', icon: RefreshCw }, // Ajustado ícone
  { name: 'Afiliados', path: '/admin/affiliates', icon: Zap }, // NOVO ITEM
  { name: 'Saques Afiliados', path: '/admin/withdrawals', icon: DollarSign }, // NOVO ITEM
  { name: 'Relatórios', path: '/admin/reports', icon: BarChart3 },
  { name: 'Configurações', path: '/admin/settings', icon: Settings },
];

const AdminSidebar: React.FC<AdminSidebarProps> = ({ isCollapsed, toggleCollapse }) => {
  const location = useLocation();
  const { logout, adminNotifications } = useMarketplace();
  
  const unreadCount = adminNotifications.filter(n => !n.is_read).length;

  // Determina se o item está ativo, tratando /admin e /admin/dashboard como o mesmo
  const isActive = (path: string) => {
    if (path === '/admin/dashboard' && location.pathname === '/admin') return true;
    return location.pathname.startsWith(path);
  };

  return (
    <div 
      className={cn(
        "flex flex-col h-screen transition-all duration-300 ease-in-out bg-sidebar-background text-sidebar-foreground border-r border-sidebar-border fixed lg:relative z-50 shadow-xl",
        isCollapsed ? "w-16" : "w-64",
        // Mobile: Hidden by default, shown via Sheet/Drawer logic in AdminDashboard
        "hidden lg:flex" 
      )}
    >
      {/* Header / Toggle */}
      <div className={cn("flex items-center p-4 h-16", isCollapsed ? "justify-center" : "justify-between")}>
        {!isCollapsed && (
          <Link to="/" className="transition-colors">
            {/* SUBSTITUÍDO: Texto MOZCODES pela imagem da logo */}
            <img src="/logo.png" alt="MOZCODES Logo" className="h-8 w-auto" />
          </Link>
        )}
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={toggleCollapse}
          className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-primary"
        >
          {isCollapsed ? <Menu className="h-5 w-5" /> : <X className="h-5 w-5" />}
        </Button>
      </div>

      <Separator className="bg-sidebar-border" />

      {/* Navigation Links */}
      <nav className="flex flex-col space-y-1 p-2 flex-grow overflow-y-auto">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 transition-all duration-200 relative",
              isActive(item.path)
                ? "bg-sidebar-accent text-sidebar-primary font-semibold shadow-inner"
                : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-primary",
              isCollapsed ? "justify-center" : ""
            )}
            title={item.name}
          >
            <item.icon className="h-5 w-5 flex-shrink-0" />
            {!isCollapsed && <span className="whitespace-nowrap">{item.name}</span>}
            
            {/* Badge de Notificações */}
            {item.path === '/admin/notifications' && unreadCount > 0 && (
                <span className={cn(
                    "absolute right-2 top-1/2 transform -translate-y-1/2 px-2 py-0.5 text-xs font-bold text-white bg-red-500 rounded-full",
                    isCollapsed ? "right-1 top-1" : "right-2"
                )}>
                    {unreadCount}
                </span>
            )}
          </Link>
        ))}
      </nav>
      
      {/* Footer / Logout */}
      <div className="p-4 border-t border-sidebar-border">
        <Button 
          onClick={logout} 
          variant="destructive" 
          className={cn("w-full transition-all duration-200", isCollapsed ? "p-0 h-10 w-10" : "")}
          title="Sair"
        >
          <LogOut className={cn("h-5 w-5", !isCollapsed && "mr-2")} />
          {!isCollapsed && "Sair"}
        </Button>
      </div>
    </div>
  );
};

export default AdminSidebar;
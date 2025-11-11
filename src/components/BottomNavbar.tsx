import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Search, ShoppingBag, User, LifeBuoy } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useMarketplace } from '@/context/MarketplaceContext';

const navItems = [
  { name: 'Home', path: '/', icon: Home },
  { name: 'Buscar', path: '/search', icon: Search },
  { name: 'Pedidos', path: '/profile/orders', icon: ShoppingBag },
  { name: 'Perfil', path: '/profile', icon: User },
  { name: 'Suporte', path: '/support', icon: LifeBuoy },
];

const BottomNavbar = () => {
  const location = useLocation();
  const { currentUser } = useMarketplace();

  // Ocultar se estiver no admin, checkout, ou se o QuickCheckoutCTA estiver ativo (embora o QuickCheckoutCTA se esconda no checkout)
  if (location.pathname.startsWith('/admin') || location.pathname.startsWith('/checkout')) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-background border-t shadow-lg lg:hidden">
      <nav className="flex justify-around h-14">
        {navItems.map((item) => {
          // Adjust path for profile/login
          let targetPath = item.path;
          if (item.name === 'Perfil' && !currentUser) {
            targetPath = '/login';
          }
          
          const isActive = location.pathname === item.path || (item.path === '/profile' && location.pathname.startsWith('/profile'));

          return (
            <Link
              key={item.name}
              to={targetPath}
              className={cn(
                "flex flex-col items-center justify-center text-xs transition-colors duration-200 w-full px-1", // Adicionando px-1 para reduzir padding horizontal
                isActive ? "text-primary font-semibold" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <item.icon className="h-5 w-5 mb-0.5" />
              {item.name}
            </Link>
          );
        })}
      </nav>
    </div>
  );
};

export default BottomNavbar;
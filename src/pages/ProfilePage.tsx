import React from 'react';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Link, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { User, ShoppingBag, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';

// Sub-componentes do Perfil
const ProfileOverview = () => {
  const { currentUser } = useMarketplace();
  if (!currentUser) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Informações do Perfil</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p><strong>Nome:</strong> {currentUser.name}</p>
        <p><strong>E-mail:</strong> {currentUser.email}</p>
        <p><strong>Função:</strong> {currentUser.role === 'admin' ? 'Administrador' : 'Cliente'}</p>
        <p className="text-sm text-muted-foreground">
          *Esta é uma área simulada. Edição de perfil e senha não estão implementadas.
        </p>
      </CardContent>
    </Card>
  );
};

const OrderHistory = () => {
  const { orders, currentUser } = useMarketplace();
  
  const userOrders = orders.filter(o => o.userId === currentUser?.id);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Histórico de Compras</CardTitle>
      </CardHeader>
      <CardContent>
        {userOrders.length === 0 ? (
          <p className="text-muted-foreground">Você ainda não fez nenhuma compra.</p>
        ) : (
          <div className="space-y-4">
            {userOrders.map(order => (
              <div key={order.id} className="border p-4 rounded-lg">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-semibold">Pedido #{order.id}</span>
                  <span className={cn("px-2 py-1 text-xs font-medium rounded-full", 
                    order.status === "Completed" ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"
                  )}>
                    {order.status}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">Data: {order.date}</p>
                <p className="text-xl font-bold mt-1">Total: ${order.total.toFixed(2)}</p>
                <ul className="text-sm mt-2 space-y-1">
                  {order.items.map((item, index) => (
                    <li key={index} className="text-muted-foreground">
                      {item.quantity}x {item.name} (${item.price.toFixed(2)})
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const ProfileSettings = () => (
  <Card>
    <CardHeader>
      <CardTitle>Configurações</CardTitle>
    </CardHeader>
    <CardContent>
      <p className="text-muted-foreground">Configurações de notificação e segurança (simuladas).</p>
    </CardContent>
  </Card>
);


const ProfilePage = () => {
  const location = useLocation();
  const { currentUser } = useMarketplace();

  if (!currentUser) return <Navigate to="/login" replace />;

  const navItems = [
    { name: 'Visão Geral', path: '/profile', icon: User },
    { name: 'Histórico de Compras', path: '/profile/orders', icon: ShoppingBag },
    { name: 'Configurações', path: '/profile/settings', icon: Settings },
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-4xl font-bold">Área do Usuário</h1>
      
      <div className="grid lg:grid-cols-[250px_1fr] gap-8">
        {/* Sidebar de Navegação */}
        <Card className="h-fit">
          <CardContent className="p-4">
            <nav className="flex flex-col space-y-1">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 transition-all hover:bg-accent",
                    location.pathname === item.path || (location.pathname === '/profile' && item.path === '/profile')
                      ? "bg-accent font-semibold text-primary"
                      : "text-muted-foreground"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.name}
                </Link>
              ))}
            </nav>
          </CardContent>
        </Card>

        {/* Conteúdo Principal */}
        <div>
          <Routes>
            <Route path="/" element={<ProfileOverview />} />
            <Route path="/orders" element={<OrderHistory />} />
            <Route path="/settings" element={<ProfileSettings />} />
            <Route path="*" element={<Navigate to="/profile" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
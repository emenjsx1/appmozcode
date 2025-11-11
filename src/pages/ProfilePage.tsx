import React from 'react';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Link, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { User, ShoppingBag, Settings, Heart, HelpCircle, Download, Key, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import ProductCard from '@/components/ProductCard';
import { Button } from '@/components/ui/button';
import { formatMetical } from '@/lib/formatters';
import { toast } from 'sonner';

// Sub-componentes do Perfil

const ProfileOverview = () => {
  const { currentUser, orders, favorites } = useMarketplace();
  if (!currentUser) return null;

  const userOrders = orders.filter(o => o.userId === currentUser.id);

  return (
    <div className="space-y-6">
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
      
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Pedidos</CardTitle>
            <ShoppingBag className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{userOrders.length}</div>
            <p className="text-xs text-muted-foreground">Compras realizadas</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Produtos Favoritos</CardTitle>
            <Heart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{favorites.length}</div>
            <p className="text-xs text-muted-foreground">Itens salvos na sua lista</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

const AccessButton: React.FC<{ itemName: string }> = ({ itemName }) => {
  const handleAccess = () => {
    if (itemName.includes("Gift Card") || itemName.includes("Credits")) {
      toast.info(`Simulação: Chave/Código para "${itemName}" copiado para a área de transferência!`);
    } else if (itemName.includes("Netflix") || itemName.includes("Disney")) {
      toast.info(`Simulação: Detalhes de acesso para "${itemName}" enviados para ${useMarketplace().currentUser?.email}.`);
    } else {
      toast.info(`Simulação: Download do arquivo para "${itemName}" iniciado.`);
    }
  };

  const getIcon = () => {
    if (itemName.includes("Gift Card") || itemName.includes("Credits")) return <Key className="h-4 w-4 mr-2" />;
    if (itemName.includes("Netflix") || itemName.includes("Disney")) return <ExternalLink className="h-4 w-4 mr-2" />;
    return <Download className="h-4 w-4 mr-2" />;
  };

  const getLabel = () => {
    if (itemName.includes("Gift Card") || itemName.includes("Credits")) return "Ver Chave/Código";
    if (itemName.includes("Netflix") || itemName.includes("Disney")) return "Acessar Conta";
    return "Fazer Download";
  };

  return (
    <Button variant="secondary" size="sm" onClick={handleAccess}>
      {getIcon()}
      {getLabel()}
    </Button>
  );
};


const OrderHistory = () => {
  const { orders, currentUser } = useMarketplace();
  
  const userOrders = orders.filter(o => o.userId === currentUser?.id).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <Card>
      <CardHeader>
        <CardTitle>Histórico de Compras</CardTitle>
      </CardHeader>
      <CardContent>
        {userOrders.length === 0 ? (
          <p className="text-muted-foreground">Você ainda não fez nenhuma compra.</p>
        ) : (
          <div className="space-y-6">
            {userOrders.map(order => (
              <div key={order.id} className="border p-4 rounded-lg shadow-sm">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-semibold">Pedido #{order.id}</span>
                  <span className={cn("px-2 py-1 text-xs font-medium rounded-full", 
                    order.status === "Completed" ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300" : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300"
                  )}>
                    {order.status}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">Data: {order.date}</p>
                <p className="text-xl font-bold mt-1">Total: {formatMetical(order.total)}</p>
                
                <Separator className="my-3" />

                <h4 className="font-medium mb-2">Itens Comprados:</h4>
                <ul className="text-sm space-y-2">
                  {order.items.map((item, index) => (
                    <li key={index} className="flex justify-between items-center">
                      <span className="text-muted-foreground">
                        {item.quantity}x {item.name}
                      </span>
                      <AccessButton itemName={item.name} />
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

const ProfileFavorites = () => {
  const { favorites, products } = useMarketplace();
  
  const favoriteProducts = products.filter(p => favorites.includes(p.id));

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Meus Favoritos</h2>
      
      {favoriteProducts.length === 0 ? (
        <div className="text-center py-12 border rounded-lg bg-muted/50">
          <p className="text-lg text-muted-foreground">Você ainda não adicionou nenhum produto aos favoritos.</p>
          <Link to="/" className="mt-4 inline-block">
            <Button>Explorar Produtos</Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {favoriteProducts.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};

const ProfileSettings = () => (
  <Card>
    <CardHeader>
      <CardTitle>Configurações da Conta</CardTitle>
    </CardHeader>
    <CardContent className="space-y-4">
      <p className="text-muted-foreground">
        Aqui você poderia editar informações pessoais, alterar senha e gerenciar preferências de notificação.
      </p>
      <Button variant="outline" disabled>Editar Perfil (Simulado)</Button>
      <Button variant="destructive" disabled>Deletar Conta (Simulado)</Button>
    </CardContent>
  </Card>
);

const ProfileSupport = () => (
  <Card>
    <CardHeader>
      <CardTitle>Suporte e Ajuda</CardTitle>
    </CardHeader>
    <CardContent className="space-y-4">
      <p className="text-muted-foreground">
        Precisa de ajuda com um pedido ou produto? Entre em contato.
      </p>
      <Button disabled>Abrir Chat de Suporte (Simulado)</Button>
      <Separator />
      <h4 className="font-semibold">FAQ Rápido</h4>
      <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
        <li>Como recebo meu produto digital? (Resposta simulada: Enviado por e-mail após a confirmação do pagamento.)</li>
        <li>Posso cancelar um pedido? (Resposta simulada: Apenas pedidos pendentes podem ser cancelados.)</li>
      </ul>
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
    { name: 'Favoritos', path: '/profile/favorites', icon: Heart },
    { name: 'Configurações', path: '/profile/settings', icon: Settings },
    { name: 'Suporte', path: '/profile/support', icon: HelpCircle },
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
            <Route path="/favorites" element={<ProfileFavorites />} />
            <Route path="/settings" element={<ProfileSettings />} />
            <Route path="/support" element={<ProfileSupport />} />
            <Route path="*" element={<Navigate to="/profile" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
import React, { useState } from 'react';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Link, Routes, Route, useLocation, Navigate, useNavigate } from 'react-router-dom';
import { User, ShoppingBag, Settings, Heart, HelpCircle, Download, Key, ExternalLink, Camera, LayoutDashboard, MessageSquare, CheckCircle, Send, AlertTriangle, Zap, Image as ImageIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import ProductCard from '@/components/ProductCard';
import { Button } from '@/components/ui/button';
import { formatMetical } from '@/lib/formatters'; // Importação garantida
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Ticket as TicketType } from '@/types/data';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import TicketChat from '@/components/TicketChat'; 
import ProfileAffiliate from './profile/ProfileAffiliate'; // Importado
import { takePicture, NativeFeatureException, NativeFeatureError } from '@/services/nativeFeatures';
import { isRunningInApp } from '@/utils/platform';

// Sub-componentes do Perfil

const ProfileOverview = () => {
  const { currentUser, orders, favorites, updateUserProfile, affiliates } = useMarketplace();
  if (!currentUser) return null;

  const [formData, setFormData] = useState({
    full_name: currentUser.full_name,
    phone: currentUser.phone || '',
    payment_number: currentUser.payment_number || '',
  });
  const [isEditing, setIsEditing] = useState(false);
  const [profileImage, setProfileImage] = useState(currentUser.avatar_url || '');
  const [showImageOptions, setShowImageOptions] = useState(false);
  const isNativeApp = isRunningInApp();
  
  const isAffiliate = affiliates.some(a => a.user_id === currentUser?.auth_uid);

  // Filtra pedidos do usuário logado (RLS já deve fazer isso, mas filtramos por segurança/UI)
  const userOrders = orders.filter(o => o.user_id === currentUser.auth_uid);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };
  
  const handleTakePhoto = async () => {
    try {
      const photoUrl = await takePicture({
        quality: 80,
        allowEditing: true,
        resultType: 'uri',
        source: 'camera',
      });
      setProfileImage(photoUrl);
      setShowImageOptions(false);
      
      // Update profile with new image
      try {
        await updateUserProfile({ avatar_url: photoUrl });
        toast.success('Imagem de perfil atualizada!');
      } catch (error) {
        setProfileImage(currentUser.avatar_url || '');
        toast.error('Falha ao salvar imagem de perfil.');
      }
    } catch (error) {
      if (error instanceof NativeFeatureException) {
        if (error.code === NativeFeatureError.PERMISSION_DENIED) {
          toast.error('Permissão de câmera negada. Por favor, habilite nas configurações.');
        } else if (error.code === NativeFeatureError.USER_CANCELLED) {
          // User cancelled, no need to show error
        } else {
          toast.error('Erro ao capturar foto: ' + error.message);
        }
      } else {
        toast.error('Erro ao capturar foto');
      }
    }
  };

  const handleSelectPhoto = async () => {
    try {
      const photoUrl = await takePicture({
        quality: 80,
        allowEditing: true,
        resultType: 'uri',
        source: 'photos',
      });
      setProfileImage(photoUrl);
      setShowImageOptions(false);
      
      // Update profile with new image
      try {
        await updateUserProfile({ avatar_url: photoUrl });
        toast.success('Imagem de perfil atualizada!');
      } catch (error) {
        setProfileImage(currentUser.avatar_url || '');
        toast.error('Falha ao salvar imagem de perfil.');
      }
    } catch (error) {
      if (error instanceof NativeFeatureException) {
        if (error.code === NativeFeatureError.PERMISSION_DENIED) {
          toast.error('Permissão de galeria negada. Por favor, habilite nas configurações.');
        } else if (error.code === NativeFeatureError.USER_CANCELLED) {
          // User cancelled, no need to show error
        } else {
          toast.error('Erro ao selecionar foto: ' + error.message);
        }
      } else {
        toast.error('Erro ao selecionar foto');
      }
    }
  };
  
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const newImageUrl = reader.result as string;
        setProfileImage(newImageUrl);
        setShowImageOptions(false);
        
        // Tenta atualizar o perfil com o novo URL (mesmo que seja um data URL temporário)
        try {
            await updateUserProfile({ avatar_url: newImageUrl });
            toast.success("Imagem de perfil atualizada!");
        } catch (error) {
            // Se falhar, reverte o preview e mostra erro
            setProfileImage(currentUser.avatar_url || '');
            toast.error("Falha ao salvar imagem de perfil.");
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    // Mapeia campos vazios para null para o Supabase
    const fieldsToSave = {
        full_name: formData.full_name,
        phone: formData.phone.trim() === '' ? null : formData.phone.trim(),
        payment_number: formData.payment_number.trim() === '' ? null : formData.payment_number.trim(),
    };
    
    if (!fieldsToSave.full_name) {
        toast.error("O nome completo é obrigatório.");
        return;
    }

    try {
        await updateUserProfile(fieldsToSave);
        setIsEditing(false);
    } catch (e) {
        // Erro já tratado dentro de updateUserProfile
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Informações do Perfil</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          
          {/* Imagem de Perfil */}
          <div className="flex items-center space-x-4">
            <Avatar className="h-20 w-20">
              <AvatarImage src={profileImage} alt={currentUser.full_name} />
              <AvatarFallback>{currentUser.full_name.charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="relative">
              {isNativeApp ? (
                <div className="space-y-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setShowImageOptions(!showImageOptions)}
                  >
                    <Camera className="h-4 w-4 mr-2" /> Alterar Imagem
                  </Button>
                  {showImageOptions && (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleTakePhoto}
                      >
                        <Camera className="h-4 w-4 mr-2" />
                        Tirar Foto
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleSelectPhoto}
                      >
                        <ImageIcon className="h-4 w-4 mr-2" />
                        Galeria
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <Button variant="outline" size="sm" onClick={() => document.getElementById('profileImageUpload')?.click()}>
                    <Camera className="h-4 w-4 mr-2" /> Alterar Imagem
                  </Button>
                  <Input 
                    id="profileImageUpload" 
                    type="file" 
                    accept="image/*" 
                    onChange={handleImageUpload} 
                    className="hidden"
                  />
                </>
              )}
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="full_name">Nome Completo</Label>
                <Input id="full_name" name="full_name" value={formData.full_name} onChange={handleChange} disabled={!isEditing} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">E-mail</Label>
                <Input id="email" value={currentUser.email} disabled />
              </div>
            </div>
            
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Telefone (Para Pedidos)</Label>
                <Input id="phone" name="phone" type="tel" value={formData.phone} onChange={handleChange} disabled={!isEditing} placeholder="84 XXX XXXX" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="payment_number">Nº para Receber Saques (M-Pesa/e-Mola)</Label>
                <Input id="payment_number" name="payment_number" type="tel" value={formData.payment_number} onChange={handleChange} disabled={!isEditing} placeholder="84 XXX XXXX" />
                <p className="text-xs text-muted-foreground">Este número será usado para pagar suas comissões de afiliado.</p>
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="role">Função</Label>
              <Input id="role" value={currentUser.role === 'admin' ? 'Administrador' : (isAffiliate ? 'Afiliado' : 'Cliente')} disabled />
            </div>
          </div>

          <div className="pt-4">
            {isEditing ? (
              <div className="flex space-x-2">
                <Button onClick={handleSave}>Salvar Alterações</Button>
                <Button variant="outline" onClick={() => setIsEditing(false)}>Cancelar</Button>
              </div>
            ) : (
              <Button onClick={() => setIsEditing(true)} variant="secondary">Editar Perfil</Button>
            )}
          </div>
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

const AccessButton: React.FC<{ itemName: string, downloadLink: string | null, orderId: string, navigate: ReturnType<typeof useNavigate> }> = ({ itemName, downloadLink, orderId, navigate }) => {
  
  // 1. Verifica se o link é a rota interna de credenciais
  const isInternalDeliverable = !!downloadLink && downloadLink.startsWith('/deliverable/');
  
  // 2. Se o link for o placeholder, inferimos o link final
  const isPlaceholder = downloadLink === 'internal_deliverable';
  
  const finalLink = isPlaceholder ? `/deliverable/${orderId}` : downloadLink;

  const getIcon = () => {
    if (finalLink && finalLink.startsWith('/deliverable/')) return <Key className="h-4 w-4 mr-2" />;
    return <Download className="h-4 w-4 mr-2" />;
  };

  const getLabel = () => {
    if (finalLink && finalLink.startsWith('/deliverable/')) return "Abrir Produto";
    return "Acessar";
  };

  if (!finalLink) {
      return <Button variant="outline" size="sm" disabled>Pendente</Button>;
  }
  
  // 3. Usamos sempre o Link do React Router para navegação interna
  return (
      <Link to={finalLink} className="w-full">
          <Button variant="secondary" size="sm" className="w-full">
              {getIcon()}
              {getLabel()}
          </Button>
      </Link>
  );
};


const OrderHistory = () => {
  const { orders, currentUser } = useMarketplace();
  const navigate = useNavigate(); // Usando useNavigate aqui
  
  // Orders já vêm filtrados pelo hook useOrders se não for admin
  const userOrders = orders.filter(o => o.user_id === currentUser?.auth_uid).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  return (
    <>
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
                      <span className="font-semibold">Pedido #{order.id.substring(0, 8)}...</span>
                      <span className={cn("px-2 py-1 text-xs font-medium rounded-full", 
                        order.status === "Completed" ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300" : 
                        order.status === "Pending" ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300" :
                        "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
                      )}>
                        {order.status}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">Data: {new Date(order.created_at).toLocaleDateString()}</p>
                    <p className="text-xl font-bold mt-1">Total: {formatMetical(order.total)}</p>
                    
                    <Separator className="my-3" />

                    <h4 className="font-medium mb-2">Itens Comprados:</h4>
                    <ul className="text-sm space-y-2">
                      {order.order_items?.map((item, index) => (
                        <li key={index} className="flex justify-between items-center">
                          <span className="text-muted-foreground">
                            {item.quantity}x {item.product_name}
                          </span>
                          {order.status === "Completed" ? (
                            <AccessButton 
                                itemName={item.product_name} 
                                downloadLink={order.download_link} 
                                orderId={order.id}
                                navigate={navigate} // Passando navigate
                            />
                          ) : (
                            <Button variant="outline" size="sm" disabled>Pendente</Button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        
        {/* REMOVIDO: TicketViewModal e variáveis de estado de ticket */}
    </>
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

const getStatusBadge = (status: TicketType['status']) => {
  switch (status) {
    case 'Open':
      return <Badge variant="destructive">Aberto</Badge>;
    case 'In Progress':
      return <Badge className="bg-yellow-500 hover:bg-yellow-500/90 text-black">Em Progresso</Badge>;
    case 'Closed':
      return <Badge className="bg-green-500 hover:bg-green-500/90">Fechado</Badge>;
    default:
      return <Badge variant="outline">Desconhecido</Badge>;
  }
};

// Novo componente modal para visualizar o chat do ticket
interface TicketViewModalProps {
    ticket: TicketType | null;
    isOpen: boolean;
    onClose: () => void;
    refetch: () => void;
}

const TicketViewModal: React.FC<TicketViewModalProps> = ({ ticket, isOpen, onClose, refetch }) => {
    if (!ticket) return null;
    
    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[600px] h-[80vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Ticket #{ticket.id.substring(0, 8)}: {ticket.subject}</DialogTitle>
                </DialogHeader>
                <div className="flex-grow overflow-hidden">
                    <TicketChat 
                        ticket={ticket} 
                        onMessageSent={refetch} // Passa a função de refetch para atualizar o histórico após o envio
                        isAdminView={false} 
                    />
                </div>
            </DialogContent>
        </Dialog>
    );
};


const ProfileTickets = () => {
  const { tickets, currentUser, refetchAllData } = useMarketplace();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<TicketType | null>(null);
  
  // Se o usuário não estiver logado, não mostramos o histórico aqui.
  if (!currentUser) return (
    <Card>
      <CardHeader><CardTitle className="text-xl">Histórico de Tickets</CardTitle></CardHeader>
      <CardContent><p className="text-muted-foreground">Faça login para ver seu histórico de tickets.</p></CardContent>
    </Card>
  );
  
  // Filtra tickets do usuário logado (RLS já deve fazer isso, mas filtramos por segurança/UI)
  const userTickets = tickets.filter(t => t.user_id === currentUser?.auth_uid).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const handleOpenChat = (ticket: TicketType) => {
      setSelectedTicket(ticket);
      setIsModalOpen(true);
  };

  return (
    <>
        <Card>
          <CardHeader>
            <CardTitle className="flex justify-between items-center">
              Histórico de Tickets
              <Link to="/support">
                <Button size="sm" variant="secondary">Abrir Novo Ticket</Button>
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {userTickets.length === 0 ? (
              <p className="text-muted-foreground">Você não tem tickets de suporte abertos.</p>
            ) : (
              <div className="space-y-4">
                {userTickets.map(ticket => (
                  <div key={ticket.id} className="border p-3 rounded-lg bg-muted/50 flex justify-between items-center">
                    <div>
                        <div className="flex items-center space-x-2">
                            <span className="font-semibold text-sm line-clamp-1">{ticket.subject}</span>
                            {getStatusBadge(ticket.status)}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">Criado em: {new Date(ticket.created_at).toLocaleDateString()}</p>
                        <p className="text-sm mt-2 line-clamp-1">{ticket.description}</p>
                        
                        {/* Acesso seguro a users_profiles */}
                        {ticket.users_profiles?.full_name && (
                            <p className="text-xs text-muted-foreground mt-1">Cliente: {ticket.users_profiles.full_name}</p>
                        )}
                    </div>
                    <Button size="sm" onClick={() => handleOpenChat(ticket)}>
                        <MessageSquare className="h-4 w-4 mr-1" /> Ver Chat
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        
        <TicketViewModal 
            ticket={selectedTicket}
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            refetch={refetchAllData}
        />
    </>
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
      <Button variant="outline" disabled>Alterar Senha (Simulado)</Button>
      <Button variant="destructive" disabled>Deletar Conta (Simulado)</Button>
    </CardContent>
  </Card>
);


const ProfilePage = () => {
  const location = useLocation();
  const { currentUser, isAdmin, affiliates } = useMarketplace();
  
  // Verifica se o usuário é afiliado
  const isAffiliate = affiliates.some(a => a.user_id === currentUser?.auth_uid);

  if (!currentUser) return <Navigate to="/login" replace />;
  
  // REMOVIDO: Redirecionamento automático para a área de afiliado.
  // O afiliado agora deve clicar explicitamente em "Painel de Afiliado" para ver as métricas.

  const navItems = [
    { name: 'Visão Geral', path: '/profile', icon: User },
    { name: 'Histórico de Compras', path: '/profile/orders', icon: ShoppingBag },
    { name: 'Favoritos', path: '/profile/favorites', icon: Heart },
    { name: 'Tickets de Suporte', path: '/profile/tickets', icon: MessageSquare }, 
    { name: 'Configurações', path: '/profile/settings', icon: Settings },
  ];
  
  // Adiciona o link de Afiliado se o usuário for um
  if (isAffiliate) {
      navItems.splice(1, 0, { name: 'Painel de Afiliado', path: '/profile/affiliate', icon: Zap });
  }
  
  // Adiciona o link do Admin Dashboard se for administrador
  if (isAdmin) {
    navItems.push({ name: 'Painel Admin', path: '/admin/dashboard', icon: LayoutDashboard });
  }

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
                    location.pathname === item.path || (location.pathname === '/profile' && item.path === '/profile') || (item.path === '/profile/tickets' && location.pathname.startsWith('/profile/tickets')) || (item.path === '/profile/affiliate' && location.pathname.startsWith('/profile/affiliate'))
                      ? "bg-accent font-semibold text-primary"
                      : "text-muted-foreground",
                    // Estilo especial para o link do Admin
                    item.name === 'Painel Admin' && "mt-4 border-t pt-4 border-border text-primary hover:text-primary hover:bg-accent/50"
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
            <Route path="/tickets" element={<ProfileTickets />} /> 
            <Route path="/affiliate" element={<ProfileAffiliate />} /> {/* NOVA ROTA */}
            <Route path="/settings" element={<ProfileSettings />} />
            <Route path="*" element={<Navigate to="/profile" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
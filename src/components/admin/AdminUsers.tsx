import React, { useState, useMemo } from 'react';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Edit, Zap, Loader2, ArrowDown } from 'lucide-react';
import { UserProfile, Affiliate } from '@/types/data';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import UserEditForm from './UserEditForm';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

// Componente Skeleton para uma linha
const UserRowSkeleton = ({ index }: { index: number }) => (
    <TableRow key={`skeleton-user-${index}`}>
        <TableCell className="font-medium"><Skeleton className="h-4 w-32" /></TableCell>
        <TableCell><Skeleton className="h-4 w-48" /></TableCell>
        <TableCell><Skeleton className="h-5 w-16" /></TableCell>
        <TableCell><Skeleton className="h-5 w-24" /></TableCell>
        <TableCell className="text-right"><Skeleton className="h-8 w-24 ml-auto" /></TableCell>
    </TableRow>
);

const AdminUsers = () => {
  const { 
    users, 
    affiliates, 
    updateUserAffiliation, 
    refetchAllData,
    loadingUsers,
    fetchNextUsers, // Novo: Função para carregar a próxima página
    hasNextUsers,   // Novo: Indica se há mais páginas
    isFetchingUsers, // Novo: Indica se está carregando
    totalUsersCount, // Novo: Contagem total de usuários
  } = useMarketplace();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  // Filtra apenas os usuários que não são administradores para esta lista
  const clientUsers = useMemo(() => users.filter(u => u.role !== 'admin'), [users]);
  
  // Mapeia afiliados para fácil acesso
  const affiliateMap = useMemo(() => {
      return new Map(affiliates.map(a => [a.user_id, a]));
  }, [affiliates]);

  const handleOpenModal = (user: UserProfile) => {
      setSelectedUser(user);
      setIsModalOpen(true);
  };

  const handleSaveAffiliation = async (userId: string, affiliateId: string | null) => {
      setIsUpdating(true);
      try {
          await updateUserAffiliation(userId, affiliateId);
          toast.success("Afiliação atualizada com sucesso!");
          // Não precisamos de refetchAllData aqui, pois o updateUserAffiliation atualiza o estado local
      } catch (error) {
          toast.error("Falha ao atualizar afiliação.");
          console.error("Erro ao atualizar afiliação:", error);
          throw error; // Re-lança para o modal saber que falhou
      } finally {
          setIsUpdating(false);
      }
  };
  
  // Função para carregar mais usuários
  const handleLoadMore = () => {
      if (hasNextUsers && !isFetchingUsers) {
          fetchNextUsers();
      }
  };

  return (
    <>
      <div className="space-y-6">
        <h2 className="text-3xl font-bold">Gerenciamento de Usuários</h2>
        <Card>
          <CardHeader>
            <CardTitle className="flex justify-between items-center">
              Gestão de Usuários ({clientUsers.length} de {totalUsersCount || '...'})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>E-mail</TableHead>
                    <TableHead>Função</TableHead>
                    <TableHead>Afiliado de Ref.</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingUsers && clientUsers.length === 0 ? (
                    [...Array(10)].map((_, i) => <UserRowSkeleton key={i} index={i} />)
                  ) : (
                    clientUsers.map((user) => {
                      const isAffiliate = affiliateMap.has(user.auth_uid);
                      // O campo referrer_id já está no UserProfile
                      const referredAffiliate = user.referrer_id 
                          ? affiliateMap.get(user.referrer_id) 
                          : null;
                          
                      return (
                        <TableRow key={user.auth_uid}>
                          <TableCell className="font-medium">{user.full_name}</TableCell>
                          <TableCell>{user.email}</TableCell>
                          <TableCell>
                            <Badge variant={user.role === 'admin' ? 'destructive' : 'default'}>
                              {user.role === 'admin' ? 'Admin' : (isAffiliate ? 'Afiliado' : 'Cliente')}
                            </Badge>
                          </TableCell>
                          <TableCell>
                              {referredAffiliate ? (
                                  <Badge variant="secondary" className="flex items-center w-fit">
                                      <Zap className="h-3 w-3 mr-1" /> {referredAffiliate.code}
                                  </Badge>
                              ) : (
                                  <span className="text-muted-foreground text-sm">N/A</span>
                              )}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => handleOpenModal(user)}
                                disabled={isUpdating}
                            >
                                <Edit className="h-4 w-4 mr-2" /> Gerenciar
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
            
            {/* Carregar Mais / Loader */}
            <div className="mt-4 text-center">
                {hasNextUsers && (
                    <Button 
                        onClick={handleLoadMore} 
                        disabled={isFetchingUsers}
                        variant="secondary"
                        className={cn(isFetchingUsers && "animate-pulse")}
                    >
                        {isFetchingUsers ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                            <ArrowDown className="mr-2 h-4 w-4" />
                        )}
                        {isFetchingUsers ? "Carregando..." : "Carregar Mais Usuários"}
                    </Button>
                )}
                {!hasNextUsers && clientUsers.length > 0 && (
                    <p className="text-muted-foreground text-sm">Fim da lista de usuários.</p>
                )}
            </div>
          </CardContent>
        </Card>
      </div>
      
      {selectedUser && (
        <UserEditForm
          user={selectedUser}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
        />
      )}
    </>
  );
};

export default AdminUsers;
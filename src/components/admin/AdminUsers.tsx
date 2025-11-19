import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Edit, Loader2, User as UserIcon } from 'lucide-react';
import { toast } from 'sonner';
import { UserProfile } from '@/types/data';
import { supabase } from '@/integrations/supabase/client';
import UserEditForm from './UserEditForm'; 
import { Skeleton } from '@/components/ui/skeleton';

// Skeleton para uma linha da tabela
const UserRowSkeleton = () => (
    <TableRow>
        <TableCell className="font-medium"><Skeleton className="h-4 w-32" /></TableCell>
        <TableCell><Skeleton className="h-4 w-48" /></TableCell>
        <TableCell><Skeleton className="h-4 w-16" /></TableCell>
        <TableCell className="text-center"><Skeleton className="h-4 w-12 mx-auto" /></TableCell>
        <TableCell className="text-right"><Skeleton className="h-8 w-16 ml-auto" /></TableCell>
    </TableRow>
);

const AdminUsers = () => {
  const { 
    users, 
    loadingUsers, 
    refetchAllData, 
    currentUser,
    fetchNextUsers, // Função para carregar a próxima página
    hasNextUsers, // Indica se há mais páginas
    isFetchingUsers // Indica se está carregando a próxima página
  } = useMarketplace();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // --- Infinite Scroll Logic ---
  useEffect(() => {
    if (!hasNextUsers || isFetchingUsers || loadingUsers) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          fetchNextUsers();
        }
      },
      { threshold: 1.0 }
    );

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current);
    }

    return () => {
      if (loadMoreRef.current) {
        observer.unobserve(loadMoreRef.current);
      }
    };
  }, [hasNextUsers, isFetchingUsers, loadingUsers, fetchNextUsers]);

  const handleEdit = (user: UserProfile) => {
    setSelectedUser(user);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold">Gerenciamento de Usuários</h2>
      <Card>
        <CardHeader>
          <CardTitle>Lista de Usuários ({users.length} carregados)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>E-mail</TableHead>
                  <TableHead>Função</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loadingUsers && users.length === 0 ? (
                    [...Array(5)].map((_, i) => <UserRowSkeleton key={i} />)
                ) : (
                    users.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="font-medium">{user.full_name}</TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>
                          <Badge variant={user.role === 'admin' ? 'default' : 'outline'}>
                            {user.role === 'admin' ? 'Admin' : 'Cliente'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="default">Ativo</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end space-x-2">
                            <Button variant="outline" size="icon" onClick={() => handleEdit(user)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                )}
              </TableBody>
            </Table>
          </div>
          
          {/* Loader e Trigger do Infinite Scroll */}
          <div ref={loadMoreRef} className="mt-4 text-center">
            {isFetchingUsers && hasNextUsers && (
                <div className="flex justify-center items-center space-x-2">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                    <p className="text-muted-foreground">Carregando mais usuários...</p>
                </div>
            )}
            {!hasNextUsers && users.length > 0 && (
                <p className="text-muted-foreground">Fim da lista de usuários.</p>
            )}
            {loadingUsers && users.length === 0 && (
                <div className="flex justify-center items-center space-x-2">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                    <p className="text-muted-foreground">Carregando lista inicial...</p>
                </div>
            )}
          </div>
        </CardContent>
      </Card>
      
      {selectedUser && (
        <UserEditForm
          user={selectedUser}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
        />
      )}
    </div>
  );
};

export default AdminUsers;
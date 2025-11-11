import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Edit, Lock, Unlock } from 'lucide-react';
import { toast } from 'sonner';
import { UserProfile } from '@/types/data';
import { supabase } from '@/integrations/supabase/client';

const AdminUsers = () => {
  const { users, refetchAllData } = useMarketplace();

  const handleToggleActive = async (user: UserProfile) => {
    const newStatus = !user.is_active;
    const loadingToastId = toast.loading(`Atualizando status de ${user.full_name}...`);
    
    try {
      const { error } = await supabase
        .from('users_profiles')
        .update({ is_active: newStatus })
        .eq('id', user.id);

      if (error) throw new Error(error.message);

      toast.dismiss(loadingToastId);
      toast.success(`Usuário ${user.full_name} ${newStatus ? 'ativado' : 'bloqueado'}.`);
      refetchAllData();
      
    } catch (error) {
      toast.dismiss(loadingToastId);
      toast.error("Erro ao atualizar status: " + (error as Error).message);
    }
  };

  const handleEdit = (userId: string) => {
    toast.info(`Simulação: Abrir formulário de edição para o usuário ${userId}`);
  };

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold">Gerenciamento de Usuários</h2>
      <Card>
        <CardHeader>
          <CardTitle>Lista de Usuários ({users.length})</CardTitle>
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
                {users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.full_name}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>
                      <Badge variant={user.role === 'admin' ? 'default' : 'outline'}>
                        {user.role === 'admin' ? 'Admin' : 'Cliente'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant={user.is_active ? 'default' : 'destructive'}>
                        {user.is_active ? 'Ativo' : 'Bloqueado'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Button variant="outline" size="icon" onClick={() => handleEdit(user.id)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant={user.is_active ? 'secondary' : 'default'} 
                          size="icon" 
                          onClick={() => handleToggleActive(user)}
                          disabled={user.role === 'admin'} // Não permitir bloquear o próprio admin
                        >
                          {user.is_active ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminUsers;
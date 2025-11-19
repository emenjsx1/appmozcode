import React, { useState, useMemo } from 'react';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { User as UserIcon, Check, X, Edit, Zap, Loader2 } from 'lucide-react';
import { UserProfile, Affiliate } from '@/types/data';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';

// Tipagem para o modal
interface UserWithAffiliate extends UserProfile {
    referred_by_affiliate_id: string | null;
}

// Componente Modal para Gerenciar Afiliação
interface ManageAffiliationModalProps {
    user: UserWithAffiliate | null;
    affiliates: Affiliate[];
    isOpen: boolean;
    onClose: () => void;
    onSave: (userId: string, affiliateId: string | null) => Promise<void>;
}

const ManageAffiliationModal: React.FC<ManageAffiliationModalProps> = ({ user, affiliates, isOpen, onClose, onSave }) => {
    const [selectedAffiliateId, setSelectedAffiliateId] = useState<string | null>(user?.referred_by_affiliate_id || null);
    const [isLoading, setIsLoading] = useState(false);

    React.useEffect(() => {
        // Atualiza o estado local quando o usuário muda
        setSelectedAffiliateId(user?.referred_by_affiliate_id || null);
    }, [user]);

    if (!user) return null;

    const handleSave = async () => {
        if (!user.auth_uid) return;
        setIsLoading(true);
        try {
            // Se selectedAffiliateId for 'none', passamos null para desvincular
            const affiliateToLink = selectedAffiliateId === 'none' ? null : selectedAffiliateId;
            await onSave(user.auth_uid, affiliateToLink);
            onClose();
        } catch (error) {
            // O erro já é tratado no onSave (MarketplaceContext)
        } finally {
            setIsLoading(false);
        }
    };
    
    // Encontra o afiliado atual para exibição
    const currentAffiliate = affiliates.find(a => a.user_id === user.referred_by_affiliate_id);

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Gerenciar Afiliação para {user.full_name}</DialogTitle>
                </DialogHeader>
                
                <div className="space-y-4 py-4">
                    <p className="text-sm text-muted-foreground">
                        Atribua manualmente um afiliado a este usuário. Isso garantirá que o afiliado receba comissão por futuras compras deste usuário.
                    </p>
                    
                    <div className="space-y-2">
                        <Label>Afiliado Atual</Label>
                        <p className="font-medium">
                            {currentAffiliate ? currentAffiliate.affiliate_code : 'Nenhum Afiliado Atribuído'}
                        </p>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="affiliate-select">Selecionar Novo Afiliado</Label>
                        <Select 
                            value={selectedAffiliateId || 'none'} 
                            onValueChange={(value) => setSelectedAffiliateId(value === 'none' ? null : value)}
                            disabled={isLoading}
                        >
                            <SelectTrigger id="affiliate-select">
                                <SelectValue placeholder="Selecione um afiliado" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="none">-- Desvincular Afiliado --</SelectItem>
                                {affiliates.map(aff => (
                                    <SelectItem key={aff.user_id} value={aff.user_id}>
                                        {aff.affiliate_code} ({aff.users_profiles?.full_name || 'Nome Desconhecido'})
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isLoading}>Cancelar</Button>
                    <Button onClick={handleSave} disabled={isLoading || selectedAffiliateId === user.referred_by_affiliate_id}>
                        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                        Salvar
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};


const AdminUsers = () => {
  const { users, affiliates, updateUserAffiliation, refetchAllData } = useMarketplace();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserWithAffiliate | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  // Filtra apenas os usuários que não são administradores para esta lista
  const clientUsers = useMemo(() => users.filter(u => u.role !== 'admin'), [users]);
  
  // Mapeia afiliados para fácil acesso
  const affiliateMap = useMemo(() => {
      return new Map(affiliates.map(a => [a.user_id, a]));
  }, [affiliates]);

  const handleOpenModal = (user: UserProfile) => {
      setSelectedUser(user as UserWithAffiliate);
      setIsModalOpen(true);
  };

  const handleSaveAffiliation = async (userId: string, affiliateId: string | null) => {
      setIsUpdating(true);
      try {
          await updateUserAffiliation(userId, affiliateId);
          toast.success("Afiliação atualizada com sucesso!");
          // Atualiza a lista de usuários após a alteração
          await refetchAllData(); 
      } catch (error) {
          toast.error("Falha ao atualizar afiliação.");
          console.error("Erro ao atualizar afiliação:", error);
          throw error; // Re-lança para o modal saber que falhou
      } finally {
          setIsUpdating(false);
      }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex justify-between items-center">
            Gestão de Usuários ({clientUsers.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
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
              {clientUsers.map((user) => {
                const isAffiliate = affiliateMap.has(user.auth_uid);
                const referredAffiliate = user.referred_by_affiliate_id 
                    ? affiliateMap.get(user.referred_by_affiliate_id) 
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
                                <Zap className="h-3 w-3 mr-1" /> {referredAffiliate.affiliate_code}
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
                          <Edit className="h-4 w-4 mr-2" /> Gerenciar Afiliação
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      <ManageAffiliationModal 
          user={selectedUser}
          affiliates={affiliates}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSaveAffiliation}
      />
    </>
  );
};

export default AdminUsers;
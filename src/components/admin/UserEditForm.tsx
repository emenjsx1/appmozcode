import React, { useState, useEffect } from 'react';
import { UserProfile } from '@/types/data';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useMarketplace } from '@/context/MarketplaceContext';

interface UserEditFormProps {
  user: UserProfile;
  isOpen: boolean;
  onClose: () => void;
}

const UserEditForm: React.FC<UserEditFormProps> = ({ user, isOpen, onClose }) => {
  const { refetchAllData } = useMarketplace();
  const [formData, setFormData] = useState({
    full_name: user.full_name,
    role: user.role,
    phone: user.phone || '',
    payment_number: user.payment_number || '',
    // is_active: user.is_active, // REMOVIDO
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setFormData({
      full_name: user.full_name,
      role: user.role,
      phone: user.phone || '',
      payment_number: user.payment_number || '',
      // is_active: user.is_active, // REMOVIDO
    });
  }, [user]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };
  
  const handleSelectChange = (name: keyof typeof formData, value: string | boolean) => {
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      const { error } = await supabase
        .from('users_profiles')
        .update({
          full_name: formData.full_name,
          role: formData.role,
          phone: formData.phone,
          payment_number: formData.payment_number,
          // is_active: formData.is_active, // REMOVIDO
        })
        .eq('id', user.id); // Usamos o ID da tabela users_profiles

      if (error) throw new Error(error.message);

      toast.success(`Perfil de ${formData.full_name} atualizado com sucesso!`);
      refetchAllData();
      onClose();
    } catch (error) {
      toast.error("Erro ao salvar perfil: " + (error as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[450px] bg-card text-foreground border-border">
        <DialogHeader>
          <DialogTitle className="text-foreground">Editar Usuário: {user.full_name}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          
          <div className="space-y-2">
            <Label htmlFor="full_name">Nome Completo</Label>
            <Input id="full_name" name="full_name" value={formData.full_name} onChange={handleChange} required className="bg-input" />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input id="email" value={user.email} disabled className="bg-muted" />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="role">Função</Label>
            <Select 
              value={formData.role} 
              onValueChange={(value) => handleSelectChange('role', value as 'user' | 'admin')}
              disabled={user.auth_uid === user.auth_uid} // Prevenção de auto-rebaixamento (simulação)
            >
              <SelectTrigger className="bg-input">
                <SelectValue placeholder="Selecione a Função" />
              </SelectTrigger>
              <SelectContent className="bg-card">
                <SelectItem value="user">Cliente</SelectItem>
                <SelectItem value="admin">Administrador</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="phone">Telefone</Label>
            <Input id="phone" name="phone" value={formData.phone} onChange={handleChange} className="bg-input" />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="payment_number">Nº para Pagamentos</Label>
            <Input id="payment_number" name="payment_number" value={formData.payment_number} onChange={handleChange} className="bg-input" />
          </div>

          <DialogFooter className="pt-6">
            <Button type="button" variant="outline" onClick={onClose} className="rounded-2xl">Cancelar</Button>
            <Button type="submit" disabled={isSubmitting} className="rounded-2xl">
              {isSubmitting ? "Salvando..." : "Salvar Alterações"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default UserEditForm;
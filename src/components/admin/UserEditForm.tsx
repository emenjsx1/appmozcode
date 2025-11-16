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
import { Separator } from '@/components/ui/separator';
import { Zap, Loader2 } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';

interface UserEditFormProps {
  user: UserProfile;
  isOpen: boolean;
  onClose: () => void;
}

const generateAffiliateCode = (fullName: string) => {
    // Formato: [PrimeiroNome][UltimoNome][3 digitos aleatórios]
    const parts = fullName.toLowerCase().split(' ').filter(p => p.length > 0);
    let base = '';
    if (parts.length > 1) {
        base = parts[0].substring(0, 4) + parts[parts.length - 1].substring(0, 4);
    } else if (parts.length === 1) {
        base = parts[0].substring(0, 8);
    } else {
        base = 'user';
    }
    // Remove caracteres não alfanuméricos e limita a 8 caracteres
    base = base.replace(/[^a-z0-9]/g, '').substring(0, 8);
    const randomDigits = Math.random().toString(36).substring(2, 5).toUpperCase();
    return (base + randomDigits).toUpperCase();
};

const UserEditForm: React.FC<UserEditFormProps> = ({ user, isOpen, onClose }) => {
  const { refetchAllData, affiliates } = useMarketplace();
  
  const existingAffiliate = affiliates.find(a => a.user_id === user.auth_uid);
  
  const [formData, setFormData] = useState({
    full_name: user.full_name,
    role: user.role,
    phone: user.phone || '',
    payment_number: user.payment_number || '',
  });
  
  // Inicializa a taxa de comissão como porcentagem (multiplicada por 100)
  const initialCommissionRatePercent = existingAffiliate?.commission_rate ? existingAffiliate.commission_rate * 100 : 10;
  
  const [affiliateData, setAffiliateData] = useState({
    isAffiliate: !!existingAffiliate,
    code: existingAffiliate?.code || generateAffiliateCode(user.full_name),
    commission_rate_percent: initialCommissionRatePercent, // Armazena como %
    isActive: existingAffiliate?.is_active ?? true,
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const ratePercent = existingAffiliate?.commission_rate ? existingAffiliate.commission_rate * 100 : 10;
    
    setFormData({
      full_name: user.full_name,
      role: user.role,
      phone: user.phone || '',
      payment_number: user.payment_number || '',
    });
    setAffiliateData({
        isAffiliate: !!existingAffiliate,
        code: existingAffiliate?.code || generateAffiliateCode(user.full_name),
        commission_rate_percent: ratePercent,
        isActive: existingAffiliate?.is_active ?? true,
    });
  }, [user, existingAffiliate]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };
  
  const handleAffiliateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    
    if (name === 'commission_rate_percent') {
        const numValue = parseInt(value);
        let finalValue = isNaN(numValue) ? 0 : numValue;
        finalValue = Math.max(1, Math.min(100, finalValue)); // Limita entre 1 e 100
        
        setAffiliateData(prev => ({
            ...prev,
            commission_rate_percent: finalValue,
        }));
    } else {
        setAffiliateData(prev => ({
            ...prev,
            [name]: type === 'number' ? parseFloat(value) || 0 : value,
        }));
    }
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
      // 1. Atualizar Perfil do Usuário
      const { error: profileError } = await supabase
        .from('users_profiles')
        .update({
          full_name: formData.full_name,
          role: formData.role,
          phone: formData.phone,
          payment_number: formData.payment_number,
        })
        .eq('id', user.id); 

      if (profileError) throw new Error(profileError.message);
      
      // 2. Gerenciar Status de Afiliado
      if (affiliateData.isAffiliate) {
        // Converte a porcentagem de volta para decimal (0.01 a 1.00) para o DB
        const commissionRateDecimal = affiliateData.commission_rate_percent / 100;
        
        const affiliatePayload = {
            user_id: user.auth_uid,
            code: affiliateData.code,
            commission_rate: commissionRateDecimal,
            is_active: affiliateData.isActive,
        };
        
        if (!existingAffiliate) {
          // Criar novo registro de afiliado
          const { error: insertError } = await supabase
              .from('affiliates')
              .insert(affiliatePayload);
          if (insertError) throw new Error(insertError.message);
          
        } else {
          // Atualizar registro existente
          const { error: updateError } = await supabase
              .from('affiliates')
              .update(affiliatePayload)
              .eq('id', existingAffiliate.id);
          if (updateError) throw new Error(updateError.message);
        }
        
      } else if (!affiliateData.isAffiliate && existingAffiliate) {
        // Remover registro de afiliado
        const { error: deleteError } = await supabase
            .from('affiliates')
            .delete()
            .eq('id', existingAffiliate.id);
        if (deleteError) throw new Error(deleteError.message);
      }

      toast.success(`Perfil e status de afiliado de ${formData.full_name} atualizados com sucesso!`);
      refetchAllData();
      onClose();
    } catch (error) {
      toast.error("Erro ao salvar alterações: " + (error as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[550px] bg-card text-foreground border-border max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-foreground">Editar Usuário: {user.full_name}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4 overflow-y-auto flex-grow">
          
          {/* Detalhes do Perfil */}
          <h3 className="text-lg font-semibold">Detalhes do Perfil</h3>
          <div className="space-y-2">
            <Label htmlFor="full_name">Nome Completo</Label>
            <Input id="full_name" name="full_name" value={formData.full_name} onChange={handleChange} required className="bg-input" />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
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
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="payment_number">Nº para Pagamentos (Saques)</Label>
            <Input id="payment_number" name="payment_number" value={formData.payment_number} onChange={handleChange} className="bg-input" />
          </div>
          
          <Separator className="my-6" />
          
          {/* Gerenciamento de Afiliado */}
          <h3 className="text-lg font-semibold flex items-center text-primary">
            <Zap className="h-5 w-5 mr-2" /> Gerenciamento de Afiliado
          </h3>
          
          <div className="flex items-center space-x-2">
            <Checkbox
              id="isAffiliate"
              checked={affiliateData.isAffiliate}
              onCheckedChange={(checked) => setAffiliateData(prev => ({ ...prev, isAffiliate: checked as boolean }))}
              className="border-border data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
            />
            <Label htmlFor="isAffiliate">Tornar este usuário um Afiliado</Label>
          </div>
          
          {affiliateData.isAffiliate && (
            <div className="space-y-4 p-4 border rounded-lg bg-muted/50 mt-4">
                <div className="space-y-2">
                    <Label htmlFor="code">Código de Afiliado</Label>
                    <Input 
                        id="code" 
                        name="code" 
                        value={affiliateData.code} 
                        onChange={handleAffiliateChange} 
                        required 
                        className="bg-input font-mono" 
                        disabled={!!existingAffiliate} // Não permite mudar o código se já existir
                    />
                    {existingAffiliate && <p className="text-xs text-muted-foreground">O código não pode ser alterado após a criação.</p>}
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="commission_rate_percent">Taxa de Comissão (%)</Label>
                        <Input 
                            id="commission_rate_percent" 
                            name="commission_rate_percent" 
                            type="number" 
                            step="1" 
                            min="1"
                            max="100"
                            value={affiliateData.commission_rate_percent} 
                            onChange={handleAffiliateChange} 
                            required 
                            className="bg-input" 
                        />
                        <p className="text-xs text-muted-foreground">Insira a porcentagem (ex: 10 para 10%).</p>
                    </div>
                    <div className="space-y-2 flex items-end pb-2">
                        <div className="flex items-center space-x-2">
                            <Checkbox
                              id="isActive"
                              checked={affiliateData.isActive}
                              onCheckedChange={(checked) => setAffiliateData(prev => ({ ...prev, isActive: checked as boolean }))}
                              className="border-border data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
                            />
                            <Label htmlFor="isActive">Afiliado Ativo</Label>
                        </div>
                    </div>
                </div>
            </div>
          )}

          <DialogFooter className="pt-6 flex-shrink-0">
            <Button type="button" variant="outline" onClick={onClose} className="rounded-2xl">Cancelar</Button>
            <Button type="submit" disabled={isSubmitting} className="rounded-2xl">
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : "Salvar Alterações"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default UserEditForm;
import React, { useState, useEffect } from 'react';
import { Coupon } from '@/types/data';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Loader2 } from 'lucide-react';
import { format } from 'date-fns';

interface CouponFormProps {
  coupon?: Coupon; // Se presente, é edição
  isOpen: boolean;
  onClose: () => void;
}

const initialFormData = {
  code: '',
  discount_type: 'percentage' as 'percentage' | 'fixed',
  discount_value: 0,
  min_purchase: 0,
  max_uses: null as number | null,
  expiry_date: '',
  is_active: true,
};

const CouponForm: React.FC<CouponFormProps> = ({ coupon, isOpen, onClose }) => {
  const { refetchAllData } = useMarketplace();
  const [formData, setFormData] = useState(initialFormData);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isEdit = !!coupon;

  useEffect(() => {
    if (isOpen) {
      if (coupon) {
        setFormData({
          code: coupon.code,
          discount_type: coupon.discount_type,
          discount_value: coupon.discount_value,
          min_purchase: coupon.min_purchase,
          max_uses: coupon.max_uses,
          expiry_date: coupon.expiry_date ? format(new Date(coupon.expiry_date), 'yyyy-MM-dd') : '',
          is_active: coupon.is_active,
        });
      } else {
        setFormData(initialFormData);
      }
    }
  }, [coupon, isOpen]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? (value === '' ? null : parseFloat(value)) : value,
    }));
  };
  
  const handleSelectChange = (name: keyof typeof formData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };
  
  const handleCheckboxChange = (checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      is_active: checked,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    if (!formData.code || formData.discount_value <= 0) {
        toast.error("Código e Valor de Desconto são obrigatórios.");
        setIsSubmitting(false);
        return;
    }
    
    const payload = {
      ...formData,
      code: formData.code.toUpperCase(),
      discount_value: formData.discount_value || 0,
      min_purchase: formData.min_purchase || 0,
      max_uses: formData.max_uses === null || formData.max_uses === 0 ? null : formData.max_uses,
      expiry_date: formData.expiry_date ? new Date(formData.expiry_date).toISOString() : null,
      current_uses: isEdit ? coupon?.current_uses : 0, // Mantém o uso atual na edição
    };

    try {
      let error;
      if (isEdit) {
        ({ error } = await supabase
          .from('coupons')
          .update(payload)
          .eq('id', coupon.id));
      } else {
        ({ error } = await supabase
          .from('coupons')
          .insert(payload));
      }

      if (error) throw new Error(error.message);

      toast.success(`Cupom "${payload.code}" ${isEdit ? 'atualizado' : 'criado'} com sucesso!`);
      refetchAllData();
      onClose();
    } catch (error) {
      toast.error("Erro ao salvar cupom: " + (error as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] bg-card text-foreground border-border">
        <DialogHeader>
          <DialogTitle className="text-foreground">{isEdit ? `Editar Cupom: ${coupon?.code}` : 'Criar Novo Cupom'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          
          <div className="space-y-2">
            <Label htmlFor="code">Código do Cupom (Ex: DESCONTO10)</Label>
            <Input 
                id="code" 
                name="code" 
                value={formData.code} 
                onChange={handleChange} 
                required 
                className="bg-input uppercase" 
                disabled={isSubmitting || isEdit} // Não permite editar o código
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="discount_type">Tipo de Desconto</Label>
              <Select 
                value={formData.discount_type} 
                onValueChange={(value) => handleSelectChange('discount_type', value)}
                disabled={isSubmitting}
              >
                <SelectTrigger className="bg-input">
                  <SelectValue placeholder="Tipo" />
                </SelectTrigger>
                <SelectContent className="bg-card">
                  <SelectItem value="percentage">Percentual (%)</SelectItem>
                  <SelectItem value="fixed">Valor Fixo (MT)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="discount_value">Valor do Desconto</Label>
              <Input 
                id="discount_value" 
                name="discount_value" 
                type="number" 
                step="0.01" 
                value={formData.discount_value || ''} 
                onChange={handleChange} 
                required 
                className="bg-input" 
                disabled={isSubmitting}
              />
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="min_purchase">Compra Mínima (MT)</Label>
              <Input 
                id="min_purchase" 
                name="min_purchase" 
                type="number" 
                step="0.01" 
                value={formData.min_purchase || ''} 
                onChange={handleChange} 
                className="bg-input" 
                disabled={isSubmitting}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="max_uses">Usos Máximos (Deixe vazio para ilimitado)</Label>
              <Input 
                id="max_uses" 
                name="max_uses" 
                type="number" 
                step="1" 
                value={formData.max_uses || ''} 
                onChange={handleChange} 
                className="bg-input" 
                disabled={isSubmitting}
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="expiry_date">Data de Expiração (Opcional)</Label>
            <Input 
                id="expiry_date" 
                name="expiry_date" 
                type="date" 
                value={formData.expiry_date} 
                onChange={handleChange} 
                className="bg-input" 
                disabled={isSubmitting}
            />
          </div>
          
          <div className="flex items-center space-x-2 pt-2">
            <Checkbox
              id="is_active"
              checked={formData.is_active}
              onCheckedChange={handleCheckboxChange}
              className="border-border data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
              disabled={isSubmitting}
            />
            <Label htmlFor="is_active">Cupom Ativo</Label>
          </div>

          <DialogFooter className="pt-6">
            <Button type="button" variant="outline" onClick={onClose} className="rounded-2xl">Cancelar</Button>
            <Button type="submit" disabled={isSubmitting} className="rounded-2xl">
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : isEdit ? "Salvar Alterações" : "Criar Cupom"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CouponForm;
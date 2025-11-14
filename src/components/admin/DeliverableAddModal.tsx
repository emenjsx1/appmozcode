import React, { useState, useEffect } from 'react';
import { Deliverable, Product } from '@/types/data';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, Key, RefreshCw } from 'lucide-react';
import { format, addDays } from 'date-fns';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface DeliverableAddModalProps {
  products: Product[];
  isOpen: boolean;
  onClose: () => void;
  refetch: () => void;
}

const DEFAULT_RULES = `
⚠️ A senha NÃO PODE SER ALTERADA em hipótese alguma.
Qualquer tentativa resultará em bloqueio imediato da conta e perda do direito a reembolso.

🔒 Cada conta é pessoal e limitada ao grupo de X pessoas.
Divulgação ou partilha externa = banimento automático.

🕒 Por motivos de segurança, a senha será alterada automaticamente a cada 30 dias.
O novo acesso será reenviado pelo entregador ou atualizado automaticamente na plataforma.

💬 Se tiver dificuldade de acesso, contacte o suporte pelo WhatsApp: 258824342006
`;

const DeliverableAddModal: React.FC<DeliverableAddModalProps> = ({ products, isOpen, onClose, refetch }) => {
  const [formData, setFormData] = useState({
    product_id: '',
    platform: '',
    email: '',
    password: '',
    expiry_date: '',
    delivery_agent: 'MOZCODES',
    rules_text: DEFAULT_RULES.trim(),
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
        setFormData(prev => ({
            ...prev,
            product_id: products.find(p => p.type === 'streaming' || p.type === 'software')?.id || '',
            expiry_date: format(addDays(new Date(), 30), 'yyyy-MM-dd'),
        }));
    }
  }, [isOpen, products]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };
  
  const handleSelectChange = (name: keyof typeof formData, value: string) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };
  
  const handleAutoRenew = () => {
      const newExpiryDate = addDays(new Date(), 30);
      setFormData(prev => ({
          ...prev,
          expiry_date: format(newExpiryDate, 'yyyy-MM-dd')
      }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.product_id || !formData.platform || !formData.email || !formData.password) {
        toast.error("Preencha todos os campos obrigatórios.");
        return;
    }
    
    setIsSubmitting(true);
    const loadingToastId = toast.loading("Criando novo entregável...");

    const payload = {
      ...formData,
      expiry_date: formData.expiry_date ? new Date(formData.expiry_date).toISOString() : null,
    };

    try {
      const { error } = await supabase
        .from('deliverables')
        .insert(payload);

      if (error) throw new Error(error.message);

      toast.dismiss(loadingToastId);
      toast.success(`Credenciais para o produto criadas com sucesso!`);
      refetch();
      onClose();
    } catch (error) {
      toast.dismiss(loadingToastId);
      toast.error("Erro ao salvar credenciais: " + (error as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtra produtos que são do tipo credencial e que ainda não têm um entregável (se soubermos quais têm)
  const availableProducts = products.filter(p => 
      ['streaming', 'software', 'giftcard', 'credit'].includes(p.type || '')
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[550px] bg-card text-foreground border-border max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-foreground flex items-center"><Key className="h-5 w-5 mr-2" /> Adicionar Novo Entregável</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4 overflow-y-auto flex-grow">
          
          <div className="space-y-2">
            <Label htmlFor="product_id">Produto Associado</Label>
            <Select 
              value={formData.product_id} 
              onValueChange={(value) => handleSelectChange('product_id', value)}
              disabled={isSubmitting || availableProducts.length === 0}
            >
              <SelectTrigger className="bg-input">
                <SelectValue placeholder="Selecione o Produto" />
              </SelectTrigger>
              <SelectContent className="bg-card">
                {availableProducts.map(p => (
                  <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {availableProducts.length === 0 && <p className="text-xs text-destructive">Nenhum produto de credencial disponível.</p>}
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="platform">Plataforma (Ex: Netflix)</Label>
              <Input id="platform" name="platform" value={formData.platform} onChange={handleChange} required disabled={isSubmitting} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="expiry_date">Validade / Renovação</Label>
              <div className="flex space-x-2">
                <Input id="expiry_date" name="expiry_date" type="date" value={formData.expiry_date} onChange={handleChange} required disabled={isSubmitting} />
                <Button type="button" variant="secondary" onClick={handleAutoRenew} title="Definir para 30 dias a partir de hoje" disabled={isSubmitting}>
                    <RefreshCw className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="email">E-MAIL da Conta</Label>
              <Input id="email" name="email" type="email" value={formData.email} onChange={handleChange} required disabled={isSubmitting} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">SENHA da Conta</Label>
              <Input id="password" name="password" type="text" value={formData.password} onChange={handleChange} required disabled={isSubmitting} />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="rules_text">Regras e Penalidades</Label>
            <Textarea id="rules_text" name="rules_text" value={formData.rules_text} onChange={handleChange} rows={5} disabled={isSubmitting} className="font-mono text-xs" />
          </div>

          <DialogFooter className="pt-6 flex-shrink-0">
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={isSubmitting || availableProducts.length === 0}>
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : "Criar Entregável"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default DeliverableAddModal;
import React, { useState, useEffect } from 'react';
import { Deliverable } from '@/types/data';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, Key, Calendar, Send, RefreshCw } from 'lucide-react';
import { format, addDays } from 'date-fns';
import { sendEmailNotification } from '@/utils/email';
import { Separator } from '@/components/ui/separator'; // Adicionando Separator que estava faltando

interface DeliverableEditModalProps {
  deliverable: Deliverable;
  isOpen: boolean;
  onClose: () => void;
}

const DeliverableEditModal: React.FC<DeliverableEditModalProps> = ({ deliverable, isOpen, onClose }) => {
  const [formData, setFormData] = useState({
    password: deliverable.password,
    expiry_date: deliverable.expiry_date ? format(new Date(deliverable.expiry_date), 'yyyy-MM-dd') : '',
    rules_text: deliverable.rules_text || '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSendingNotification, setIsSendingNotification] = useState(false);

  useEffect(() => {
    setFormData({
      password: deliverable.password,
      expiry_date: deliverable.expiry_date ? format(new Date(deliverable.expiry_date), 'yyyy-MM-dd') : '',
      rules_text: deliverable.rules_text || '',
    });
  }, [deliverable]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };
  
  const handleAutoRenew = () => {
      // Calcula a nova data de renovação (30 dias a partir de hoje)
      const newExpiryDate = addDays(new Date(), 30);
      setFormData(prev => ({
          ...prev,
          expiry_date: format(newExpiryDate, 'yyyy-MM-dd')
      }));
      toast.info("Data de renovação definida para +30 dias.");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const payload = {
      password: formData.password,
      expiry_date: formData.expiry_date ? new Date(formData.expiry_date).toISOString() : null,
      rules_text: formData.rules_text,
    };

    try {
      const { error } = await supabase
        .from('deliverables')
        .update(payload)
        .eq('id', deliverable.id);

      if (error) throw new Error(error.message);

      toast.success(`Credenciais para ${deliverable.products?.title || 'produto'} atualizadas!`);
      onClose();
    } catch (error) {
      toast.error("Erro ao salvar credenciais: " + (error as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handleSendRenewalNotification = async () => {
      if (!deliverable.email) {
          toast.error("E-mail do entregável não configurado.");
          return;
      }
      
      setIsSendingNotification(true);
      const loadingToastId = toast.loading("Enviando notificação de renovação...");
      
      try {
          const renewalDate = formData.expiry_date ? format(new Date(formData.expiry_date), 'dd/MM/yyyy') : 'N/A';
          
          // Nota: O deliverable não tem o nome do cliente, apenas o email. Usamos o nome do produto como referência.
          await sendEmailNotification({
              type: 'ticket_response', // Reutilizando o template de resposta para notificação
              data: {
                  customerName: deliverable.products?.title || 'Produto',
                  ticketId: deliverable.id, // Usando ID do deliverable como referência
                  subject: `⚠️ Sua senha de acesso foi atualizada!`,
                  status: 'Renovado',
                  adminResponse: `Prezado(a) cliente,\n\nPor motivos de segurança, a senha do seu produto "${deliverable.products?.title || 'Produto'}" foi atualizada.\n\nAcesse a página do produto no seu histórico de compras para ver as novas credenciais.\n\nPróxima renovação prevista para: ${renewalDate}.`,
              },
              recipientEmail: deliverable.email,
          });
          
          toast.dismiss(loadingToastId);
          toast.success("Notificação de renovação enviada por e-mail.");
      } catch (error) {
          toast.dismiss(loadingToastId);
          toast.error("Erro ao enviar notificação: " + (error as Error).message);
      } finally {
          setIsSendingNotification(false);
      }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[550px] bg-card text-foreground border-border">
        <DialogHeader>
          <DialogTitle className="text-foreground">Renovar Credenciais: {deliverable.products?.title}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          
          <div className="space-y-2">
            <Label htmlFor="email">E-mail da Conta (Plataforma: {deliverable.platform})</Label>
            <Input id="email" value={deliverable.email} disabled className="bg-muted font-mono" />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="password">Nova Senha</Label>
            <Input id="password" name="password" value={formData.password} onChange={handleChange} required className="bg-input font-mono" />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="expiry_date">Próxima Data de Renovação</Label>
            <div className="flex space-x-2">
                <Input id="expiry_date" name="expiry_date" type="date" value={formData.expiry_date} onChange={handleChange} required className="bg-input" />
                <Button type="button" variant="secondary" onClick={handleAutoRenew} title="Definir para 30 dias a partir de hoje">
                    <RefreshCw className="h-4 w-4 mr-2" /> +30 Dias
                </Button>
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="rules_text">Regras e Penalidades</Label>
            <Textarea id="rules_text" name="rules_text" value={formData.rules_text} onChange={handleChange} rows={5} className="bg-input font-mono text-xs" />
          </div>
          
          <Separator />
          
          <div className="flex justify-between items-center pt-2">
            <Button 
                type="button" 
                variant="outline" 
                onClick={handleSendRenewalNotification} 
                disabled={isSendingNotification || isSubmitting || !deliverable.email}
            >
                {isSendingNotification ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                Notificar Cliente (E-mail)
            </Button>
            
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Salvando..." : "Salvar Credenciais"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default DeliverableEditModal;
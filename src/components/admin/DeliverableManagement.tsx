import React, { useState, useEffect } from 'react';
import { Deliverable, Product } from '@/types/data';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Key, Loader2, AlertTriangle, MessageSquare, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';

interface DeliverableManagementProps {
  productId: string | null; // ID do produto associado (se estiver editando)
  productType: string; // Tipo do produto (para decidir se exibe)
  isSubmitting: boolean;
}

// Regras Padrão (com o número de suporte substituído pela rota)
const DEFAULT_RULES = `
A senha NÃO PODE SER ALTERADA em hipótese alguma pelo cliente.
Qualquer tentativa de alteração resultará em bloqueio imediato da conta e perda automática do direito a reembolso.

Cada conta é pessoal e compartilhada apenas com o grupo de até X pessoas (conforme política interna).
Divulgação não autorizada, venda ou compartilhamento externo resultará em banimento permanente.

Em caso de dificuldade de acesso, o cliente deve contactar o suporte através da Central de Suporte (/support) antes de tentar qualquer modificação ou redefinição de senha.

Por motivos de segurança, a senha será alterada automaticamente a cada 30 dias.
Após a alteração, o novo acesso será reenviado ao cliente pelo entregador oficial.
Nenhuma ação manual deve ser feita pelo cliente.

O entregador é responsável por confirmar que o cliente recebeu e leu todas as regras antes da entrega final.
`;

const DeliverableManagement: React.FC<DeliverableManagementProps> = ({ productId, productType, isSubmitting }) => {
  const isCredentialProduct = ['streaming', 'software', 'giftcard', 'credit'].includes(productType);
  
  const [deliverable, setDeliverable] = useState<Deliverable | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    platform: '',
    email: '',
    password: '',
    expiry_date: '',
    delivery_agent: 'MOZCODES',
    rules_text: DEFAULT_RULES.trim(),
  });

  // 1. Carregar Deliverable existente
  useEffect(() => {
    if (productId && isCredentialProduct) {
      setIsLoading(true);
      supabase.from('deliverables')
        .select('*')
        .eq('product_id', productId)
        .single()
        .then(({ data, error }) => {
          if (data) {
            setDeliverable(data as Deliverable);
            setFormData({
              platform: data.platform || '',
              email: data.email || '',
              password: data.password || '',
              expiry_date: data.expiry_date ? format(new Date(data.expiry_date), 'yyyy-MM-dd') : '',
              delivery_agent: data.delivery_agent || 'MOZCODES',
              rules_text: data.rules_text || DEFAULT_RULES.trim(),
            });
          } else if (error && error.code !== 'PGRST116') {
            toast.error("Erro ao carregar credenciais: " + error.message);
          }
          setIsLoading(false);
        });
    } else {
      setDeliverable(null);
      setIsLoading(false);
    }
  }, [productId, productType]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };
  
  const handleSaveDeliverable = async () => {
    if (!productId) {
        toast.error("Salve o produto primeiro para associar as credenciais.");
        return;
    }
    if (!formData.platform || !formData.email || !formData.password) {
        toast.error("Preencha Plataforma, E-mail e Senha.");
        return;
    }
    
    setIsLoading(true);
    const loadingToastId = toast.loading(deliverable ? "Atualizando credenciais..." : "Criando credenciais...");

    const payload = {
      ...formData,
      product_id: productId,
      expiry_date: formData.expiry_date ? new Date(formData.expiry_date).toISOString() : null,
    };

    try {
      let error;
      if (deliverable) {
        ({ error } = await supabase.from('deliverables').update(payload).eq('id', deliverable.id));
      } else {
        ({ error } = await supabase.from('deliverables').insert(payload).select().single());
      }

      if (error) throw new Error(error.message);

      toast.dismiss(loadingToastId);
      toast.success(`Credenciais ${deliverable ? 'atualizadas' : 'criadas'} com sucesso!`);
      // Força o reload do estado local
      setDeliverable(prev => ({ ...prev, ...payload, id: prev?.id || (error as any)?.id || 'new' } as Deliverable)); 
    } catch (error) {
      toast.dismiss(loadingToastId);
      toast.error("Erro ao salvar credenciais: " + (error as Error).message);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.info(`${label} copiado!`);
  };

  if (!isCredentialProduct) {
    return null;
  }
  
  if (isLoading) {
    return <div className="text-center py-4"><Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" /> Carregando credenciais...</div>;
  }

  return (
    <div className="space-y-4 border p-4 rounded-lg bg-muted/50">
      <h3 className="text-xl font-bold flex items-center text-primary">
        <Key className="h-5 w-5 mr-2" /> Gerenciamento de Credenciais (Entregável)
      </h3>
      <p className="text-sm text-muted-foreground">
        {deliverable ? "Edite as credenciais associadas a este produto." : "Este produto requer credenciais de entrega. Preencha abaixo."}
      </p>
      
      <Separator />
      
      {/* Formulário de Credenciais */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="platform">Plataforma (Ex: Netflix)</Label>
          <Input id="platform" name="platform" value={formData.platform} onChange={handleChange} required disabled={isSubmitting} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="expiry_date">Validade / Renovação</Label>
          <Input id="expiry_date" name="expiry_date" type="date" value={formData.expiry_date} onChange={handleChange} disabled={isSubmitting} />
        </div>
      </div>
      
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="email">E-MAIL da Conta</Label>
          <div className="flex items-center space-x-2">
            <Input id="email" name="email" type="email" value={formData.email} onChange={handleChange} required disabled={isSubmitting} />
            <Button size="icon" variant="secondary" type="button" onClick={() => handleCopy(formData.email, 'E-mail')}>
                <Copy className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">SENHA da Conta</Label>
          <div className="flex items-center space-x-2">
            <Input id="password" name="password" type="text" value={formData.password} onChange={handleChange} required disabled={isSubmitting} />
            <Button size="icon" variant="secondary" type="button" onClick={() => handleCopy(formData.password, 'Senha')}>
                <Copy className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="rules_text">Regras e Penalidades</Label>
        <Textarea id="rules_text" name="rules_text" value={formData.rules_text} onChange={handleChange} rows={8} disabled={isSubmitting} className="font-mono text-xs" />
      </div>
      
      <Button 
        type="button" 
        onClick={handleSaveDeliverable} 
        disabled={isSubmitting || isLoading}
        className="w-full"
      >
        {isLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : "Salvar Credenciais"}
      </Button>
      
      {/* Visualização das Regras (para referência do Admin) */}
      <div className="p-4 bg-destructive/10 border border-destructive rounded-lg space-y-3 mt-4">
          <h4 className="text-lg font-bold text-destructive flex items-center">
              <AlertTriangle className="h-5 w-5 mr-2" /> Nota B — Regras e Penalidades (Preview)
          </h4>
          <div className="text-sm text-destructive space-y-2 whitespace-pre-wrap">
              {formData.rules_text}
          </div>
          <Link to="/support" className="text-xs text-primary hover:underline flex items-center">
              <MessageSquare className="h-3 w-3 mr-1" /> Central de Suporte
          </Link>
      </div>
    </div>
  );
};

export default DeliverableManagement;
import React, { useState, useEffect } from 'react';
import { Deliverable, Product } from '@/types/data';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Key, Loader2, AlertTriangle, MessageSquare, Copy, CheckCircle, Link as LinkIcon } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface DeliverableManagementProps {
  productId: string | null; // ID do produto associado
  isSubmitting: boolean;
}

// Regras Padrão (com o número de suporte substituído pela rota)
const DEFAULT_RULES = `
⚠️ A senha NÃO PODE SER ALTERADA em hipótese alguma.
Qualquer tentativa resultará em bloqueio imediato da conta e perda do direito a reembolso.

🔒 Cada conta é pessoal e limitada ao grupo de X pessoas.
Divulgação ou partilha externa = banimento automático.

🕒 Por motivos de segurança, a senha será alterada automaticamente a cada 30 dias.
O novo acesso será reenviado pelo entregador ou atualizado automaticamente na plataforma.

💬 Se tiver dificuldade de acesso, contacte o suporte pelo WhatsApp: 258834175268
`;

const DeliverableManagement: React.FC<DeliverableManagementProps> = ({ productId, isSubmitting }) => {
  const [deliverable, setDeliverable] = useState<Deliverable | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    platform: '',
    email: '',
    password: '',
    expiry_date: '',
    delivery_agent: 'MOZCODES',
    rules_text: DEFAULT_RULES.trim(),
    access_link: '', // NOVO
    delivery_type: 'credentials' as 'credentials' | 'link', // NOVO
  });

  // 1. Carregar Deliverable existente
  useEffect(() => {
    if (productId) {
      setIsLoading(true);
      supabase.from('deliverables')
        .select('*, products(title)') 
        .eq('product_id', productId)
        .limit(1) 
        .then(({ data, error }) => {
          if (error) {
            console.error("Erro ao carregar credenciais:", error);
            toast.error("Erro ao carregar credenciais: " + error.message);
            setDeliverable(null);
          } else if (data && data.length > 0) {
            const d = data[0];
            setDeliverable(d as Deliverable);
            setFormData({
              platform: d.platform || '',
              email: d.email || '',
              password: d.password || '',
              expiry_date: d.expiry_date ? format(new Date(d.expiry_date), 'yyyy-MM-dd') : '',
              delivery_agent: d.delivery_agent || 'MOZCODES',
              rules_text: d.rules_text || DEFAULT_RULES.trim(),
              access_link: d.access_link || '', // NOVO
              delivery_type: d.delivery_type || 'credentials', // NOVO
            });
          } else {
            // Se não encontrou, reseta o formulário para o estado inicial de criação
            setDeliverable(null);
            setFormData(prev => ({
                ...prev,
                platform: '',
                email: '',
                password: '',
                expiry_date: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'), // 30 dias padrão
                rules_text: DEFAULT_RULES.trim(),
                access_link: '',
                delivery_type: 'credentials',
            }));
          }
          setIsLoading(false);
        });
    } else {
      setDeliverable(null);
      setIsLoading(false);
    }
  }, [productId]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };
  
  const handleSelectChange = (name: keyof typeof formData, value: string) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };
  
  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.info(`${label} copiado!`);
  };

  const handleSaveDeliverable = async () => {
    if (!productId) {
        toast.error("Salve o produto primeiro para associar as credenciais.");
        return;
    }
    
    if (formData.delivery_type === 'credentials' && (!formData.platform || !formData.email || !formData.password)) {
        toast.error("Preencha Plataforma, E-mail e Senha para entrega por credenciais.");
        return;
    }
    
    if (formData.delivery_type === 'link' && (!formData.platform || !formData.access_link)) {
        toast.error("Preencha Plataforma e Link de Acesso para entrega por link.");
        return;
    }
    
    setIsLoading(true);
    const loadingToastId = toast.loading(deliverable ? "Atualizando credenciais..." : "Criando credenciais...");

    // Lógica de cálculo de renovação automática (30 dias a partir de hoje se não houver data)
    const calculatedExpiryDate = formData.expiry_date 
        ? new Date(formData.expiry_date).toISOString() 
        : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    const payload = {
      ...formData,
      product_id: productId,
      expiry_date: calculatedExpiryDate,
      // Limpa campos não utilizados com base no tipo de entrega
      email: formData.delivery_type === 'link' ? '' : formData.email,
      password: formData.delivery_type === 'link' ? '' : formData.password,
      access_link: formData.delivery_type === 'credentials' ? '' : formData.access_link,
    };

    try {
      let data, error;
      if (deliverable) {
        ({ error } = await supabase.from('deliverables').update(payload).eq('id', deliverable.id));
      } else {
        ({ data, error } = await supabase.from('deliverables').insert(payload).select().single());
      }

      if (error) throw new Error(error.message);

      toast.dismiss(loadingToastId);
      toast.success(`Credenciais ${deliverable ? 'atualizadas' : 'criadas'} com sucesso!`);
      // Força o reload do estado local
      setDeliverable(prev => ({ ...prev, ...payload, id: prev?.id || data?.id || 'new' } as Deliverable)); 
    } catch (error) {
      toast.dismiss(loadingToastId);
      toast.error("Erro ao salvar credenciais: " + (error as Error).message);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Se o produto ainda não foi criado, não exibe o formulário de credenciais
  if (!productId) {
    return (
        <div className="p-4 bg-yellow-100/50 border border-yellow-300 rounded-lg text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300">
            <p className="text-sm font-medium">Salve o produto primeiro para associar as credenciais de entrega.</p>
        </div>
    );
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
        Configure as informações que serão exibidas na página de acesso do cliente.
      </p>
      
      <Separator />
      
      {/* Seleção do Tipo de Entrega */}
      <div className="space-y-2">
        <Label htmlFor="delivery_type">Tipo de Entrega</Label>
        <Select 
            value={formData.delivery_type} 
            onValueChange={(value) => handleSelectChange('delivery_type', value)}
            disabled={isSubmitting}
        >
          <SelectTrigger>
            <SelectValue placeholder="Selecione o Tipo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="credentials">E-mail e Senha (Conta Partilhada)</SelectItem>
            <SelectItem value="link">Link de Acesso Direto (Chave/URL)</SelectItem>
          </SelectContent>
        </Select>
      </div>
      
      {/* Campos Comuns */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="platform">Plataforma (Ex: Netflix, Chave Externa)</Label>
          <Input id="platform" name="platform" value={formData.platform} onChange={handleChange} required disabled={isSubmitting} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="expiry_date">Validade / Renovação (Data de Troca)</Label>
          <Input id="expiry_date" name="expiry_date" type="date" value={formData.expiry_date} onChange={handleChange} disabled={isSubmitting} />
          <p className="text-xs text-muted-foreground">Se vazio, será calculado automaticamente para 30 dias.</p>
        </div>
      </div>
      
      {/* Campos Condicionais */}
      {formData.delivery_type === 'credentials' ? (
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
      ) : (
        <div className="space-y-2">
          <Label htmlFor="access_link">Link de Acesso Direto (URL)</Label>
          <div className="flex items-center space-x-2">
            <Input id="access_link" name="access_link" type="url" value={formData.access_link} onChange={handleChange} required disabled={isSubmitting} placeholder="https://link-de-acesso.com/chave-unica" />
            <Button size="icon" variant="secondary" type="button" onClick={() => handleCopy(formData.access_link, 'Link de Acesso')}>
                <Copy className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">Este link será exibido diretamente ao cliente.</p>
        </div>
      )}
      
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
      
      {/* Instrução para o Admin */}
      <div className="p-3 bg-blue-100/50 border border-blue-300 rounded-lg text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
          <p className="text-sm font-medium flex items-center">
              <CheckCircle className="h-4 w-4 mr-2" /> 
              Após salvar, o link de acesso do cliente será automaticamente definido para esta página.
          </p>
      </div>
    </div>
  );
};

export default DeliverableManagement;
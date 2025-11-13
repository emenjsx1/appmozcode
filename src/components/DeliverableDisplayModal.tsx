"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Key, Mail, Calendar, User, MessageSquare, Copy, Loader2, AlertTriangle, CheckCircle, Phone, ArrowRight, Download as DownloadIcon } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Deliverable, Order } from '@/types/data';
import { useMarketplace } from '@/context/MarketplaceContext';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { getWhatsAppLink } from '@/utils/paymentApi';

interface DeliverableDisplayModalProps {
  orderId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

// Regras Padrão (copiadas do DeliverablePage)
const DEFAULT_RULES = `
⚠️ A senha NÃO PODE SER ALTERADA em hipótese alguma.
Qualquer tentativa resultará em bloqueio imediato da conta e perda do direito a reembolso.

🔒 Cada conta é pessoal e limitada ao grupo de X pessoas.
Divulgação ou partilha externa = banimento automático.

🕒 Por motivos de segurança, a senha será alterada automaticamente a cada 30 dias.
O novo acesso será reenviado pelo entregador ou atualizado automaticamente na plataforma.
`;

// Componente auxiliar para exibir detalhes
interface DetailItemProps {
    icon: React.ElementType;
    label: string;
    value: string;
    onCopy?: () => void;
    isMonospace?: boolean;
    isDate?: boolean;
}

const DetailItem: React.FC<DetailItemProps> = ({ icon: Icon, label, value, onCopy, isMonospace, isDate }) => (
    <div className="space-y-2">
        <p className="text-sm font-medium text-muted-foreground flex items-center">
            <Icon className="h-4 w-4 mr-2" /> {label}
        </p>
        <div className="flex items-center space-x-2">
            <Input 
                value={value} 
                readOnly 
                className={cn(
                    "bg-muted font-semibold", 
                    isMonospace && "font-mono text-sm",
                    isDate && "text-primary"
                )} 
            />
            {onCopy && (
                <Button size="icon" variant="secondary" type="button" onClick={onCopy}>
                    <Copy className="h-4 w-4" />
                </Button>
            )}
        </div>
    </div>
);


const DeliverableDisplayModal: React.FC<DeliverableDisplayModalProps> = ({ orderId, isOpen, onClose }) => {
  const { currentUser, orders } = useMarketplace();
  const [deliverable, setDeliverable] = useState<Deliverable | null>(null);
  const [productName, setProductName] = useState('Produto Digital');
  const [downloadLink, setDownloadLink] = useState<string | null>(null); 
  const [isLoading, setIsLoading] = useState(true);
  
  const fetchDeliverableData = useCallback(async () => {
    if (!orderId || !currentUser) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setDeliverable(null);
    setDownloadLink(null);
    
    // 1. Encontrar o pedido e o ID do produto
    const order = orders.find(o => o.id === orderId);
    const productId = order?.order_items?.[0]?.product_id;
    
    if (!order || !productId) {
      toast.error("Pedido ou produto não encontrado.");
      setIsLoading(false);
      return;
    }
    
    setProductName(order.order_items![0].product_name);
    setDownloadLink(order.download_link); 

    // 2. Tentar buscar o Deliverable associado ao produto
    const { data, error } = await supabase
        .from('deliverables')
        .select('*, products(title)') 
        .eq('product_id', productId)
        .single();

    if (data) {
        setDeliverable(data as Deliverable);
    } else if (error && error.code !== 'PGRST116') {
        console.error("Erro ao carregar credenciais:", error);
        // Não lançamos erro, apenas deixamos deliverable como null
    }
    
    setIsLoading(false);
  }, [orderId, currentUser, orders]);

  useEffect(() => {
    if (isOpen) {
        fetchDeliverableData();
    } else {
        setDeliverable(null);
        setProductName('Produto Digital');
        setDownloadLink(null);
    }
  }, [isOpen, fetchDeliverableData]);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.info(`${label} copiado!`);
  };
  
  if (!isOpen) return null;

  // Suporte WhatsApp
  const WHATSAPP_NUMBER = "258824342006"; 
  const SUPPORT_LINK = getWhatsAppLink({ 
      full_name: currentUser?.full_name || 'Cliente', 
      email: currentUser?.email || '', 
      phone: currentUser?.phone || 'N/A' 
  }, 'suporte', productName);
  
  if (isLoading) {
    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[600px]">
                <div className="flex justify-center items-center min-h-[30vh]">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" /> 
                    <p className="ml-3">Carregando detalhes do produto...</p>
                </div>
            </DialogContent>
        </Dialog>
    );
  }
  
  // --- Lógica de Fallback/Exibição ---
  
  // Se o deliverable não foi encontrado, criamos um objeto de fallback
  const displayDeliverable = deliverable || {
      platform: 'Download Direto / Acesso Manual',
      email: downloadLink && !downloadLink.startsWith('/deliverable/') ? downloadLink : 'N/A (Link de Acesso)',
      password: 'N/A (Credenciais não configuradas)',
      expiry_date: null,
      delivery_agent: 'MOZCODES',
      rules_text: DEFAULT_RULES,
  } as Partial<Deliverable> & { platform: string, email: string, password: string, rules_text: string };

  // Lógica de cálculo de datas (usando fallback se necessário)
  const purchaseDate = new Date(); 
  const expiryDate = displayDeliverable.expiry_date ? new Date(displayDeliverable.expiry_date) : new Date(purchaseDate.getTime() + 30 * 24 * 60 * 60 * 1000);
  
  const formattedExpiryDate = displayDeliverable.expiry_date 
    ? format(expiryDate, 'dd MMMM yyyy', { locale: ptBR }) 
    : 'N/A (Sem renovação automática)';
  
  const rulesText = displayDeliverable.rules_text || DEFAULT_RULES;
  
  // Determina se estamos exibindo credenciais reais ou fallback
  const isRealDeliverable = !!deliverable;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[800px] max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-2xl flex items-center">
            <Key className="h-6 w-6 mr-3 text-primary" /> Acesso ao Produto: {productName}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6 py-4 overflow-y-auto">
            
            {/* Aviso de Credenciais Faltando */}
            {!isRealDeliverable && (
                <div className="p-4 bg-yellow-100/50 border border-yellow-300 rounded-lg text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300">
                    <p className="font-bold flex items-center"><AlertTriangle className="h-5 w-5 mr-2" /> Informação de Acesso</p>
                    <p className="text-sm mt-2">
                        As credenciais de conta não foram configuradas pelo administrador. 
                        O campo E-mail abaixo exibe o link de download direto (se disponível) ou um placeholder.
                        Use o botão de suporte se precisar de ajuda.
                    </p>
                </div>
            )}
            
            {/* Credenciais */}
            <Card>
                <CardHeader><CardTitle className="text-xl">Credenciais de Acesso</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                        <DetailItem 
                            icon={Key} 
                            label="Plataforma" 
                            value={displayDeliverable.platform} 
                            onCopy={() => handleCopy(displayDeliverable.platform, 'Plataforma')} 
                        />
                        <DetailItem 
                            icon={Mail} 
                            label={isRealDeliverable ? "E-mail da Conta" : "Link de Acesso / E-mail"} 
                            value={displayDeliverable.email} 
                            onCopy={() => handleCopy(displayDeliverable.email, 'E-mail')} 
                            isMonospace={true} 
                        />
                        <DetailItem 
                            icon={Key} 
                            label="Senha" 
                            value={displayDeliverable.password} 
                            onCopy={() => handleCopy(displayDeliverable.password, 'Senha')} 
                            isMonospace={true} 
                        />
                        <DetailItem 
                            icon={Calendar} 
                            label="Renovação" 
                            value={formattedExpiryDate} 
                            isDate={true} 
                        />
                    </div>
                    <Separator />
                    <div className="grid md:grid-cols-2 gap-4">
                        <DetailItem icon={User} label="Entregador" value={displayDeliverable.delivery_agent || 'MOZCODES'} />
                        <div className="space-y-2">
                            <p className="text-sm font-medium text-muted-foreground flex items-center"><MessageSquare className="h-4 w-4 mr-2" /> Suporte (WhatsApp)</p>
                            <a href={SUPPORT_LINK} target="_blank" rel="noopener noreferrer">
                                <Button variant="secondary" className="w-full justify-start">
                                    <Phone className="h-4 w-4 mr-2" /> {WHATSAPP_NUMBER}
                                </Button>
                            </a>
                        </div>
                    </div>
                </CardContent>
            </Card>
            
            {/* Regras e Penalidades */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-xl flex items-center text-destructive">
                        <AlertTriangle className="h-5 w-5 mr-2" /> Regras e Penalidades (Nota B)
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-sm space-y-3 whitespace-pre-wrap font-medium">
                        {rulesText}
                    </div>
                </CardContent>
            </Card>
        </div>
        
        <DialogFooter className="flex-shrink-0">
            <Button type="button" variant="outline" onClick={onClose}>
                <ArrowRight className="h-4 w-4 mr-2" /> Fechar
            </Button>
        </DialogFooter>
      </Dialog>
    );
};

export default DeliverableDisplayModal;
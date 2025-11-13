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
  const [isInternalDeliverableRoute, setIsInternalDeliverableRoute] = useState(false); // Se o link do pedido aponta para a rota interna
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

    const isInternal = order.download_link?.startsWith('/deliverable/');
    setIsInternalDeliverableRoute(isInternal);
    
    // 2. Se for rota interna, buscamos o Deliverable
    if (isInternal) {
        const { data, error } = await supabase
            .from('deliverables')
            .select('*, products(title)') 
            .eq('product_id', productId)
            .single();

        if (data) {
            setDeliverable(data as Deliverable);
        } else if (error && error.code !== 'PGRST116') {
            console.error("Erro ao carregar credenciais:", error);
            toast.error("Erro ao carregar detalhes de entrega: " + error.message);
        }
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
        setIsInternalDeliverableRoute(false);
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
  
  // --- Renderização para PRODUTO DE CREDENCIAL (Deliverable encontrado) ---
  if (deliverable) {
    const purchaseDate = new Date(deliverable.created_at); 
    const expiryDate = deliverable.expiry_date ? new Date(deliverable.expiry_date) : new Date(purchaseDate.getTime() + 30 * 24 * 60 * 60 * 1000);
    
    const formattedExpiryDate = format(expiryDate, 'dd MMMM yyyy', { locale: ptBR });
    const rulesText = deliverable.rules_text || DEFAULT_RULES;

    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-[800px] max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-2xl flex items-center">
              <Key className="h-6 w-6 mr-3 text-primary" /> Acesso ao Produto: {productName}
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-6 py-4 overflow-y-auto">
              {/* Credenciais */}
              <Card>
                  <CardHeader><CardTitle className="text-xl">Credenciais de Acesso</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                      <div className="grid md:grid-cols-2 gap-4">
                          <DetailItem icon={Key} label="Plataforma" value={deliverable.platform} onCopy={() => handleCopy(deliverable.platform, 'Plataforma')} />
                          <DetailItem icon={Mail} label="E-mail" value={deliverable.email} onCopy={() => handleCopy(deliverable.email, 'E-mail')} isMonospace={true} />
                          <DetailItem icon={Key} label="Senha" value={deliverable.password} onCopy={() => handleCopy(deliverable.password, 'Senha')} isMonospace={true} />
                          <DetailItem icon={Calendar} label="Renovação" value={formattedExpiryDate} isDate={true} />
                      </div>
                      <Separator />
                      <div className="grid md:grid-cols-2 gap-4">
                          <DetailItem icon={User} label="Entregador" value={deliverable.delivery_agent || 'MOZCODES'} />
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
        </DialogContent>
      </Dialog>
    );
  }
  
  // --- Renderização para DOWNLOAD DIRETO OU CREDENCIAL SEM CONFIGURAÇÃO ---
  
  // Se for rota interna, mas o deliverable não foi encontrado, é um erro de configuração.
  const isMissingDeliverable = isInternalDeliverableRoute && !deliverable;
  
  if (downloadLink && !isMissingDeliverable) {
      // Caso de Download Direto (URL externa)
      return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                    <DialogTitle className="text-2xl flex items-center">
                        <DownloadIcon className="h-6 w-6 mr-3 text-primary" /> Download Direto: {productName}
                    </DialogTitle>
                </DialogHeader>
                <div className="space-y-6 py-4 overflow-y-auto flex-grow">
                    <Card>
                        <CardHeader><CardTitle className="text-xl">Acesso ao Arquivo</CardTitle></CardHeader>
                        <CardContent className="space-y-4">
                            <div className="p-4 bg-green-100/50 border border-green-300 rounded-lg text-green-800 dark:bg-green-900/50 dark:text-green-300">
                                <p className="font-bold flex items-center"><CheckCircle className="h-5 w-5 mr-2" /> Seu produto está pronto!</p>
                                <p className="text-sm mt-2">Este é um produto de download direto. Clique no botão abaixo para iniciar o download em uma nova aba.</p>
                            </div>
                            
                            <a href={downloadLink} target="_blank" rel="noopener noreferrer" onClick={onClose}>
                                <Button size="lg" className="w-full">
                                    <DownloadIcon className="h-5 w-5 mr-2" /> Iniciar Download
                                </Button>
                            </a>
                            
                            <Separator />
                            
                            <div className="space-y-2">
                                <p className="text-sm font-medium text-muted-foreground flex items-center"><MessageSquare className="h-4 w-4 mr-2" /> Suporte (WhatsApp)</p>
                                <a href={SUPPORT_LINK} target="_blank" rel="noopener noreferrer">
                                    <Button variant="secondary" className="w-full justify-start">
                                        <Phone className="h-4 w-4 mr-2" /> {WHATSAPP_NUMBER}
                                    </Button>
                                </a>
                            </div>
                        </CardContent>
                    </Card>
                    
                    {/* Regras e Penalidades (Nota B) - Sempre exibido */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-xl flex items-center text-destructive">
                                <AlertTriangle className="h-5 w-5 mr-2" /> Regras e Notas Importantes (Nota B)
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-sm space-y-3 whitespace-pre-wrap font-medium">
                                {DEFAULT_RULES}
                            </div>
                        </CardContent>
                    </Card>
                </div>
                
                <DialogFooter className="flex-shrink-0">
                    <Button type="button" variant="outline" onClick={onClose}>
                        Fechar
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
      );
  }
  
  // --- Renderização de Erro/Indisponibilidade (Link nulo ou Deliverable faltando) ---
  return (
      <Dialog open={isOpen} onOpenChange={onClose}>
          <DialogContent className="sm:max-w-[600px]">
              <CardHeader><CardTitle className="text-destructive">Acesso Indisponível</CardTitle></CardHeader>
              <CardContent>
                  <p className="text-muted-foreground">
                      {isMissingDeliverable 
                          ? "Este produto requer credenciais, mas o administrador ainda não as configurou. Por favor, aguarde ou entre em contato."
                          : "O link de acesso não foi configurado ou o produto requer revisão manual."
                      }
                  </p>
                  <p className="mt-4">Por favor, entre em contato com o suporte:</p>
                  <a href={SUPPORT_LINK} target="_blank" rel="noopener noreferrer">
                      <Button variant="secondary" className="mt-2">
                          <Phone className="h-4 w-4 mr-2" /> Contactar Suporte
                      </Button>
                  </a>
              </CardContent>
          </DialogContent>
      </Dialog>
  );
};

export default DeliverableDisplayModal;
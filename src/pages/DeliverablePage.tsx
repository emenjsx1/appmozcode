import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Key, Mail, Calendar, User, MessageSquare, Copy, Loader2, AlertTriangle, CheckCircle, Phone } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Deliverable, Order } from '@/types/data';
import { useMarketplace } from '@/context/MarketplaceContext';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { getWhatsAppLink } from '@/utils/paymentApi'; // Reutilizando a função de link do WhatsApp

const DEFAULT_RULES = `
⚠️ A senha NÃO PODE SER ALTERADA em hipótese alguma.
Qualquer tentativa resultará em bloqueio imediato da conta e perda do direito a reembolso.

🔒 Cada conta é pessoal e limitada ao grupo de X pessoas.
Divulgação ou partilha externa = banimento automático.

🕒 Por motivos de segurança, a senha será alterada automaticamente a cada 30 dias.
O novo acesso será reenviado pelo entregador ou atualizado automaticamente na plataforma.
`;

const DeliverablePage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { currentUser, orders } = useMarketplace();
  const [deliverable, setDeliverable] = useState<Deliverable | null>(null);
  const [productName, setProductName] = useState('Produto Digital');
  const [isLoading, setIsLoading] = useState(true);
  
  // Suporte WhatsApp (Hardcoded no paymentApi.ts)
  const WHATSAPP_NUMBER = "258824342006"; 
  const SUPPORT_LINK = getWhatsAppLink({ 
      full_name: currentUser?.full_name || 'Cliente', 
      email: currentUser?.email || '', 
      phone: currentUser?.phone || 'N/A' 
  }, 'suporte', productName);

  useEffect(() => {
    if (!orderId || !currentUser) {
      setIsLoading(false);
      return;
    }

    const fetchDeliverableData = async () => {
      // 1. Encontrar o pedido e o ID do produto
      const order = orders.find(o => o.id === orderId);
      const productId = order?.order_items?.[0]?.product_id;
      
      if (!order || !productId) {
        toast.error("Pedido ou produto não encontrado.");
        setIsLoading(false);
        return;
      }
      
      setProductName(order.order_items![0].product_name);

      // 2. Buscar o Deliverable associado ao produto
      const { data, error } = await supabase
        .from('deliverables')
        .select('*')
        .eq('product_id', productId)
        .single();

      if (error && error.code !== 'PGRST116') {
        toast.error("Erro ao carregar detalhes de entrega: " + error.message);
      }
      
      if (data) {
        setDeliverable(data as Deliverable);
      } else {
        toast.warning("Credenciais de entrega não configuradas pelo administrador.");
      }
      
      setIsLoading(false);
    };

    fetchDeliverableData();
  }, [orderId, currentUser, orders]);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.info(`${label} copiado!`);
  };
  
  if (isLoading) {
    return <div className="flex justify-center items-center min-h-[60vh]"><Loader2 className="h-8 w-8 animate-spin text-primary" /> <p className="ml-3">Carregando detalhes de entrega...</p></div>;
  }
  
  if (!deliverable) {
    return (
        <Card className="max-w-xl mx-auto mt-10">
            <CardHeader><CardTitle className="text-destructive">Acesso Indisponível</CardTitle></CardHeader>
            <CardContent>
                <p className="text-muted-foreground">O administrador ainda não configurou as credenciais de acesso para este produto.</p>
                <p className="mt-4">Por favor, entre em contato com o suporte:</p>
                <a href={SUPPORT_LINK} target="_blank" rel="noopener noreferrer">
                    <Button variant="secondary" className="mt-2">
                        <Phone className="h-4 w-4 mr-2" /> Contactar Suporte
                    </Button>
                </a>
            </CardContent>
        </Card>
    );
  }
  
  // Lógica de cálculo de datas
  const purchaseDate = new Date(deliverable.created_at); // Usando created_at do deliverable como data de referência
  const expiryDate = deliverable.expiry_date ? new Date(deliverable.expiry_date) : new Date(purchaseDate.getTime() + 30 * 24 * 60 * 60 * 1000);
  
  const formattedExpiryDate = format(expiryDate, 'dd MMMM yyyy', { locale: ptBR });
  const rulesText = deliverable.rules_text || DEFAULT_RULES;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-3xl font-bold flex items-center">
        <Key className="h-7 w-7 mr-3 text-primary" /> Acesso ao Produto: {productName}
      </h1>
      
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Credenciais de Acesso</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          
          {/* Detalhes da Conta */}
          <div className="grid md:grid-cols-2 gap-4">
            <DetailItem icon={Key} label="Plataforma" value={deliverable.platform} onCopy={() => handleCopy(deliverable.platform, 'Plataforma')} />
            <DetailItem icon={Mail} label="E-mail" value={deliverable.email} onCopy={() => handleCopy(deliverable.email, 'E-mail')} isMonospace={true} />
            <DetailItem icon={Key} label="Senha" value={deliverable.password} onCopy={() => handleCopy(deliverable.password, 'Senha')} isMonospace={true} />
            <DetailItem icon={Calendar} label="Renovação" value={formattedExpiryDate} isDate={true} />
          </div>
          
          <Separator />
          
          {/* Detalhes de Suporte */}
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
            <AlertTriangle className="h-5 w-5 mr-2" /> NOTA B – Regras e Penalidades
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm space-y-3 whitespace-pre-wrap font-medium">
            {rulesText}
          </div>
        </CardContent>
      </Card>
      
      <div className="text-center pt-4">
        <Button variant="outline" onClick={() => navigate('/profile/orders')}>
          <ArrowRight className="h-4 w-4 mr-2" /> Voltar para Meus Pedidos
        </Button>
      </div>
    </div>
  );
};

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

export default DeliverablePage;
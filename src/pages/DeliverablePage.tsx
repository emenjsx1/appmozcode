import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Key, Mail, Calendar, User, MessageSquare, Copy, Loader2, AlertTriangle, CheckCircle, Phone, ArrowLeft, RefreshCw, Link as LinkIcon, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { ProductItem, Order, Product } from '@/types/data'; 
import { useMarketplace } from '@/context/MarketplaceContext';
import { format, isPast } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { getWhatsAppLink } from '@/utils/paymentApi';
import SEO from '@/components/SEO';
import { formatMetical } from '@/lib/formatters'; 

// Regras Padrão (copiadas do DeliverableManagement)
const DEFAULT_RULES = `
⚠️ A senha NÃO PODE SER ALTERADA em hipótese alguma.
Qualquer tentativa resultará em bloqueio imediato da conta e perda do direito a reembolso.

🔒 Cada conta é pessoal e limitada ao grupo de X pessoas.
Divulgação ou partilha externa = banimento automático.

🕒 Por motivos de segurança, a senha será alterada automaticamente a cada 30 dias.
O novo acesso será reenviado pelo entregador ou atualizado automaticamente na plataforma.

💬 Se tiver dificuldade de acesso, contacte o suporte pelo WhatsApp: 258834175268
`;

// Tipo para o resultado da View (simplificado)
interface UserDeliverableView {
    product_item_id: string;
    product_id: string;
    platform: string;
    email: string | null;
    password: string | null;
    access_link: string | null;
    delivery_type: 'credentials' | 'link';
    expiry_date: string | null;
    rules_text: string | null;
    delivery_agent: string | null; 
    order_id: string;
    user_id: string;
}

// Componente auxiliar para exibir detalhes
interface DetailItemProps {
    icon: React.ElementType;
    label: string;
    value: string;
    onCopy?: () => void;
    isMonospace?: boolean;
    isDate?: boolean;
    isExpired?: boolean;
    isLink?: boolean;
}

const DetailItem: React.FC<DetailItemProps> = ({ icon: Icon, label, value, onCopy, isMonospace, isDate, isExpired, isLink }) => (
    <div className="space-y-2">
        <p className="text-sm font-medium text-muted-foreground flex items-center">
            <Icon className="h-4 w-4 mr-2" /> {label}
        </p>
        <div className="flex items-center space-x-2">
            {isLink ? (
                <a 
                    href={value} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="flex-grow"
                >
                    <Button variant="default" className="w-full justify-start truncate">
                        <ExternalLink className="h-4 w-4 mr-2" /> {value}
                    </Button>
                </a>
            ) : (
                <Input 
                    value={value} 
                    readOnly 
                    className={cn(
                        "bg-muted font-semibold", 
                        isMonospace && "font-mono text-sm",
                        isDate && (isExpired ? "text-destructive" : "text-primary")
                    )} 
                />
            )}
            {onCopy && (
                <Button size="icon" variant="secondary" type="button" onClick={onCopy}>
                    <Copy className="h-4 w-4" />
                </Button>
            )}
        </div>
    </div>
);


const DeliverablePage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { currentUser, addToCart } = useMarketplace(); 
  
  const [deliverableData, setDeliverableData] = useState<UserDeliverableView | null>(null); 
  const [product, setProduct] = useState<Product | null>(null); 
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [orderStatus, setOrderStatus] = useState<Order['status'] | null>(null); 
  
  const fetchDeliverableData = useCallback(async () => {
    if (!orderId || !currentUser?.auth_uid) {
      if (!currentUser?.auth_uid) {
          setError("Aguardando autenticação...");
      }
      setIsLoading(true);
      return;
    }

    setIsLoading(true);
    setError(null);
    
    // 1. Buscar o Pedido e o Status (Validando que pertence ao usuário)
    const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .select('id, user_id, status')
        .eq('id', orderId)
        .eq('user_id', currentUser.auth_uid) // Validação de segurança extra
        .single();
        
    if (orderError || !orderData) {
        setError("Pedido não encontrado ou você não tem permissão para acessá-lo.");
        setIsLoading(false);
        return;
    }
    
    setOrderStatus(orderData.status as Order['status']); 
    
    if (orderData.status !== 'Completed') {
        setError(`O acesso às credenciais está bloqueado. Status do Pedido: ${orderData.status}.`);
        setIsLoading(false);
        return;
    }
    
    // 2. Buscar a Credencial usando o RPC (Mais robusto no mobile)
    const { data: rpcData, error: rpcError } = await supabase.rpc('get_user_deliverable', {
        p_order_id: orderId,
    });
        
    if (rpcError) {
        console.error("Erro ao buscar Credencial via RPC:", rpcError);
        setError("Erro ao carregar detalhes de entrega: " + rpcError.message);
        setIsLoading(false);
        return;
    }
    
    const deliverable = rpcData?.[0];
    
    if (!deliverable) {
        setError("Nenhuma credencial de acesso registrada para este pedido. Contacte o suporte.");
        setIsLoading(false);
        return;
    }
    
    setDeliverableData(deliverable as UserDeliverableView);
    
    // 3. Buscar detalhes completos do produto
    const { data: productDetails, error: productError } = await supabase
        .from('products')
        .select('*')
        .eq('id', deliverable.product_id)
        .single();
        
    if (productError || !productDetails) {
        console.error("Erro ao buscar detalhes do produto:", productError);
    }
    
    setProduct(productDetails as Product || null);
    
    setIsLoading(false);
  }, [orderId, currentUser?.auth_uid]); 

  useEffect(() => {
    if (orderId && currentUser?.auth_uid) {
        fetchDeliverableData();
    } else if (!currentUser && !currentUser?.auth_uid) {
        setIsLoading(true);
    }
  }, [orderId, currentUser?.auth_uid, fetchDeliverableData]);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.info(`${label} copiado!`);
  };
  
  const handleRenew = () => {
    if (!product) {
        toast.error("Detalhes do produto não encontrados para renovação.");
        return;
    }
    
    // Adiciona o produto ao carrinho (quantidade 1, plano padrão)
    addToCart(product, 1, product.plans?.[0]?.name, product.plans?.[0]?.price);
    
    // Redireciona para o checkout
    navigate('/checkout');
  };
  
  // Suporte WhatsApp (Hardcoded no paymentApi.ts)
  const WHATSAPP_NUMBER = "258834175268"; 
  const productName = product?.title || 'Produto Digital';
  const SUPPORT_LINK = getWhatsAppLink({ 
      full_name: currentUser?.full_name || 'Cliente', 
      email: currentUser?.email || '', 
      phone: currentUser?.phone || 'N/A' 
  }, 'suporte', productName);
  
  // Lógica de cálculo de datas
  const expiryDate = deliverableData?.expiry_date ? new Date(deliverableData.expiry_date) : null;
  const isExpired = expiryDate ? isPast(expiryDate) : false;
  const formattedExpiryDate = expiryDate ? format(expiryDate, 'dd MMMM yyyy', { locale: ptBR }) : 'N/A';
  const rulesText = deliverableData?.rules_text || DEFAULT_RULES;

  if (isLoading) {
    return (
        <div className="flex justify-center items-center min-h-[60vh]">
            <Loader2 className="h-8 w-8 animate-spin text-primary" /> 
            <p className="ml-3">Carregando credenciais do pedido #{orderId?.substring(0, 8)}...</p>
        </div>
    );
  }
  
  if (error || !deliverableData) {
    // Se houver erro OU se o status não for Completed (tratado acima)
    return (
        <div className="flex justify-center items-center min-h-[60vh]">
            <Card className="w-full max-w-lg text-center p-6">
                <CardHeader><CardTitle className="text-destructive text-2xl">Acesso Indisponível</CardTitle></CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">{error || "Credenciais não encontradas."}</p>
                    
                    {orderStatus && orderStatus !== 'Completed' && (
                        <div className="mt-4 p-3 bg-yellow-100/50 border border-yellow-500 rounded-lg text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300">
                            <p className="font-bold">Status do Pedido: {orderStatus}</p>
                            <p className="text-sm mt-1">Aguarde a conclusão do pedido pelo administrador para acessar as credenciais.</p>
                        </div>
                    )}
                    
                    <p className="mt-4">Se o problema persistir, entre em contato com o suporte:</p>
                    <a href={SUPPORT_LINK} target="_blank" rel="noopener noreferrer">
                        <Button variant="secondary" className="mt-4">
                            <Phone className="h-4 w-4 mr-2" /> Contactar Suporte
                        </Button>
                    </a>
                    <Button variant="outline" onClick={() => navigate('/profile/orders')} className="mt-4 ml-2">
                        <ArrowLeft className="h-4 w-4 mr-2" /> Voltar aos Pedidos
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
        <SEO 
            title={`Acesso: ${productName}`} 
            description={`Credenciais de acesso para o produto ${productName}.`}
        />
        
        <div className="flex justify-between items-center flex-wrap gap-4">
            <h1 className="text-4xl font-bold flex items-center">
                <Key className="h-8 w-8 mr-3 text-primary" /> Acesso: {productName}
            </h1>
            <Button variant="outline" onClick={() => navigate('/profile/orders')}>
                <ArrowLeft className="h-4 w-4 mr-2" /> Voltar aos Pedidos
            </Button>
        </div>
        
        <div className="space-y-6">
            {/* Credenciais */}
            <Card>
                <CardHeader><CardTitle className="text-xl">
                    {deliverableData.delivery_type === 'link' ? 'Link de Acesso Direto' : 'Credenciais de Acesso'}
                </CardTitle></CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                        <DetailItem icon={Key} label="Plataforma" value={deliverableData.platform} onCopy={() => handleCopy(deliverableData.platform, 'Plataforma')} />
                        <DetailItem 
                            icon={Calendar} 
                            label="Renovação Prevista" 
                            value={formattedExpiryDate} 
                            isDate={true} 
                            isExpired={isExpired}
                        />
                    </div>
                    
                    <Separator />
                    
                    {deliverableData.delivery_type === 'credentials' ? (
                        <div className="grid md:grid-cols-2 gap-4">
                            <DetailItem icon={Mail} label="E-mail" value={deliverableData.email || 'N/A'} onCopy={() => handleCopy(deliverableData.email || '', 'E-mail')} isMonospace={true} />
                            <DetailItem icon={Key} label="Senha" value={deliverableData.password || 'N/A'} onCopy={() => handleCopy(deliverableData.password || '', 'Senha')} isMonospace={true} />
                        </div>
                    ) : (
                        <DetailItem 
                            icon={LinkIcon} 
                            label="Link de Acesso" 
                            value={deliverableData.access_link || 'N/A'} 
                            onCopy={() => handleCopy(deliverableData.access_link || '', 'Link de Acesso')} 
                            isLink={true}
                        />
                    )}
                    
                    <Separator />
                    
                    <div className="grid md:grid-cols-2 gap-4">
                        <DetailItem icon={User} label="Entregador" value={deliverableData.delivery_agent || 'MOZCODES'} />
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
            
            {/* Ação de Renovação */}
            {product && (
                <Card className={cn(
                    "p-4 flex justify-between items-center flex-wrap gap-4", 
                    isExpired ? "bg-destructive/10 border-destructive" : "bg-yellow-100/50 dark:bg-yellow-900/20 border-yellow-500"
                )}>
                    <div>
                        <p className="font-bold text-lg flex items-center">
                            <RefreshCw className="h-5 w-5 mr-2" /> 
                            {isExpired ? "Conta Expirada" : "Renovação Disponível"}
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">
                            {isExpired 
                                ? "Sua conta expirou. Renove agora para obter novas credenciais."
                                : `Renove antes de ${formattedExpiryDate} para garantir a continuidade do serviço.`
                            }
                        </p>
                    </div>
                    <Button 
                        onClick={handleRenew} 
                        size="lg" 
                        className="bg-primary hover:bg-primary/90 w-full sm:w-auto" 
                    >
                        Renovar Agora ({formatMetical(product.price)})
                    </Button>
                </Card>
            )}
            
            {/* Regras e Penalidades */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-xl flex items-center text-destructive">
                        <AlertTriangle className="h-5 w-5 mr-2" /> Regras e Penalidades
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-sm space-y-3 whitespace-pre-wrap font-medium">
                        {rulesText}
                    </div>
                </CardContent>
            </Card>
        </div>
    </div>
  );
};

export default DeliverablePage;
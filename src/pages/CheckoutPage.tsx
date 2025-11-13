import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatMetical } from '@/lib/formatters';
import { Phone, Mail, ArrowRight, Loader2, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import CheckoutSummaryMobile from '@/components/CheckoutSummaryMobile';
import { processPaymentApi, sendToUtmify, sendPushNotifications, trackFacebookPurchase, getUtmParameters } from '@/utils/paymentApi';
import { sendEmailNotification } from '@/utils/email'; // Importado
import { cn } from '@/lib/utils';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { supabase } from '@/integrations/supabase/client';
import { Order, Deliverable } from '@/types/data';

const PAYMENT_TIMEOUT_SECONDS = 180;

const CheckoutPage = () => {
  const { cart, currentUser, checkout, updateUserProfile, products } = useMarketplace();
  const navigate = useNavigate();
  
  const [contactInfo, setContactInfo] = useState({
    full_name: currentUser?.full_name || '',
    email: currentUser?.email || '',
    phone: currentUser?.phone || '',
  });
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'mpesa' | 'emola'>('mpesa');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'processing' | 'success' | 'failure'>('idle');
  const [timer, setTimer] = useState(PAYMENT_TIMEOUT_SECONDS);
  const [isErrorModalOpen, setIsErrorModalOpen] = useState(false);
  const [lastError, setLastError] = useState('');
  
  // NOVO ESTADO: Status final do pedido (Completed ou Pending)
  const [finalOrderStatus, setFinalOrderStatus] = useState<Order['status']>('Completed');

  const utmData = useMemo(() => getUtmParameters(), []);

  const total = useMemo(() => 
    cart.reduce((sum, item) => sum + item.quantity * (item.planPrice || item.price), 0), 
    [cart]
  );
  
  // Verifica se há problemas de estoque ou indisponibilidade
  const cartIssues = useMemo(() => {
    return cart.map(item => {
      const productDetails = products.find(p => p.id === item.id);
      const maxStock = productDetails?.stock || 0;
      const isUnavailable = productDetails?.status !== 'Active';
      
      if (isUnavailable) {
        return { id: item.id, message: `Produto indisponível (${productDetails?.status}).` };
      }
      if (item.quantity > maxStock) {
        return { id: item.id, message: `Quantidade excede o estoque. Máximo: ${maxStock}.` };
      }
      return null;
    }).filter(issue => issue !== null);
  }, [cart, products]);
  
  const hasCriticalIssues = cartIssues.length > 0;

  // --- Efeitos e Validações Iniciais ---
  useEffect(() => {
    if (!currentUser) {
      toast.error("Você precisa estar logado para acessar o checkout.");
      navigate('/login');
    }
    if (cart.length === 0) {
      toast.error("Seu carrinho está vazio.");
      navigate('/cart');
    }
    // Redireciona se houver problemas críticos de estoque
    if (hasCriticalIssues) {
        toast.error("Corrija os problemas de estoque/disponibilidade no carrinho.");
        navigate('/cart');
    }
  }, [currentUser, cart, navigate, hasCriticalIssues]);
  
  // Timer para o popup de processamento
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (paymentStatus === 'processing' && timer > 0) {
      interval = setInterval(() => {
        setTimer(prev => prev - 1);
      }, 1000);
    } else if (timer === 0 && paymentStatus === 'processing') {
      setPaymentStatus('failure');
      setLastError("Tempo limite de pagamento excedido. Tente novamente.");
      setIsErrorModalOpen(true);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [paymentStatus, timer]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setContactInfo(prev => ({ ...prev, [name]: value }));
  };
  
  const validatePhone = (phone: string) => {
    return /^(84|85|86|87)\d{7}$/.test(phone);
  };
  
  // Função para obter o link de download OU as credenciais JSON
  const getDownloadLink = useCallback(async (): Promise<string | null> => {
    const firstCartItem = cart[0];
    if (!firstCartItem) return null;
    
    const productDetails = products.find(p => p.id === firstCartItem.id);
    if (!productDetails) return null;
    
    const isCredentialProduct = ['streaming', 'software', 'giftcard', 'credit'].includes(productDetails.type || '');

    if (isCredentialProduct) {
        // Busca as credenciais do Deliverable
        const { data: deliverableData, error } = await supabase
            .from('deliverables')
            .select('*')
            .eq('product_id', productDetails.id)
            .single();
            
        if (error && error.code !== 'PGRST116') {
            console.error("Erro ao buscar deliverable:", error);
            // Se houver um erro de DB, lançamos o erro fatal
            throw new Error("Falha ao buscar credenciais de entrega.");
        }
        
        if (deliverableData) {
            // Credenciais encontradas: Pedido será 'Completed'
            setFinalOrderStatus('Completed');
            const deliverable: Deliverable = deliverableData as Deliverable;
            const credentials = {
                platform: deliverable.platform,
                email: deliverable.email,
                password: deliverable.password,
                rules_text: deliverable.rules_text,
                expiry_date: deliverable.expiry_date,
            };
            return JSON.stringify(credentials);
        } else {
            // Credenciais NÃO encontradas, mas é um produto de credencial:
            // Não lançamos erro fatal. Definimos o status como 'Pending' e notificamos o admin.
            setFinalOrderStatus('Pending');
            toast.warning("Credenciais de entrega não configuradas. O pedido será marcado como Pendente para revisão do Admin.");
            return null;
        }
    }
    
    // Se não for produto de credencial, retorna o file_url padrão (se existir). Pedido será 'Completed'.
    setFinalOrderStatus('Completed');
    return productDetails.file_url || null;
  }, [cart, products]);


  const handleFinalizePurchase = useCallback(async (e: React.FormEvent) => {
    if (e && 'preventDefault' in e) {
        e.preventDefault();
    }
    
    if (!currentUser || cart.length === 0 || hasCriticalIssues) return;
    
    const phone = contactInfo.phone.replace(/\s/g, '');
    
    if (!validatePhone(phone)) {
        toast.error("Por favor, insira um número de telefone válido (9 dígitos, prefixos 84, 85, 86 ou 87).");
        return;
    }

    setIsProcessing(true);
    setPaymentStatus('processing');
    setTimer(PAYMENT_TIMEOUT_SECONDS);
    
    const orderId = Date.now().toString();
    const productName = cart.map(item => item.title).join(', ');
    
    // CustomerData formatado para Utmify/Pushcut
    const customerData = {
        full_name: contactInfo.full_name,
        email: contactInfo.email,
        phone: phone,
    };

    try {
        // 1. Envia status WAITING_PAYMENT para Utmify
        await sendToUtmify("waiting_payment", orderId, customerData, total, utmData, productName);

        // 2. Tenta processar o pagamento via API externa
        const paymentResult = await processPaymentApi(selectedPaymentMethod, total, phone, orderId);

        if (!paymentResult.success) {
            setPaymentStatus('failure');
            setLastError(paymentResult.message);
            setIsErrorModalOpen(true);
            await sendToUtmify("failed", orderId, customerData, total, utmData, productName);
            return;
        }
        
        // 3. Se a API externa retornar status 200 (paymentResult.success === true):
        
        // 3a. Obtém o link de download OU as credenciais JSON (e define finalOrderStatus)
        const downloadLinkOrCredentials = await getDownloadLink();
        
        // 3b. Atualiza o perfil do usuário (nome e telefone)
        await updateUserProfile({ phone: phone, full_name: contactInfo.full_name });

        // 3c. Cria a ordem no DB com o status determinado (Completed ou Pending)
        await checkout(selectedPaymentMethod, orderId, finalOrderStatus, downloadLinkOrCredentials || undefined); 
        
        // 3d. Envia notificações e rastreamento (apenas se o pagamento foi aprovado)
        await sendPushNotifications(customerData, total, productName); 
        trackFacebookPurchase(total, selectedPaymentMethod, productName);
        await sendToUtmify("paid", orderId, customerData, total, utmData, productName);
        
        // 3e. Envio de E-mail de Confirmação
        const emailData = {
            customerName: contactInfo.full_name,
            orderId: orderId,
            total: formatMetical(total),
            downloadLink: downloadLinkOrCredentials, 
            items: cart.map(item => ({
                name: item.title + (item.selectedPlan ? ` (${item.selectedPlan})` : ""),
                quantity: item.quantity,
                price: formatMetical(item.planPrice || item.price),
            }))
        };
        await sendEmailNotification({
            type: 'order_confirmation',
            data: emailData,
            recipientEmail: currentUser.email,
        });
        
        // 4. Redireciona para o histórico de compras
        setPaymentStatus('success');
        
        const successMessage = finalOrderStatus === 'Completed' 
            ? "Pagamento Aprovado! ✅ Seu pedido foi concluído e está disponível no histórico de compras."
            : "Pagamento Aprovado, mas o pedido requer revisão do Admin. Ele está Pendente no seu histórico.";
            
        toast.success(successMessage, { duration: 5000 });
        
        setTimeout(() => {
            navigate('/profile/orders');
        }, 500); // Redirecionamento rápido

    } catch (error) {
        setPaymentStatus('failure');
        const errorMessage = (error as Error).message;
        setLastError("Erro fatal ao finalizar a compra: " + errorMessage);
        setIsErrorModalOpen(true);
        await sendToUtmify("failed", orderId, customerData, total, utmData, productName);
    } finally {
        setIsProcessing(false);
    }
  }, [currentUser, cart, total, utmData, selectedPaymentMethod, contactInfo, updateUserProfile, checkout, navigate, getDownloadLink, products, hasCriticalIssues, finalOrderStatus]);

  if (!currentUser || cart.length === 0 || hasCriticalIssues) {
    return null; 
  }
  
  // Componente Modal de Processamento
  const ProcessingModal = () => (
    <div className={cn(
        "fixed inset-0 z-[9999] flex items-center justify-center bg-background/90 backdrop-blur-sm transition-opacity duration-300",
        paymentStatus === 'processing' ? 'opacity-100 visible' : 'opacity-0 invisible'
    )}>
        <Card className="w-full max-w-sm text-center p-6">
            <CardContent className="space-y-4">
                {paymentStatus === 'processing' && (
                    <>
                        <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" />
                        <h3 className="text-xl font-bold">Processando pagamento...</h3>
                        <p className="text-muted-foreground">Enviando pedido via <b>{selectedPaymentMethod.toUpperCase()}</b>.</p>
                        <p className="text-sm font-medium">Aguarde a confirmação após digitar o PIN no seu telefone.</p>
                        <Separator />
                        <p id="contador" className="text-sm text-destructive font-semibold">
                            Tempo restante: {Math.floor(timer / 60).toString().padStart(2, '0')}:{Math.floor(timer % 60).toString().padStart(2, '0')}
                        </p>
                    </>
                )}
            </CardContent>
        </Card>
    </div>
  );
  
  // Componente Modal de Erro Interativo
  const ErrorRetryModal = () => (
    <AlertDialog open={isErrorModalOpen} onOpenChange={setIsErrorModalOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-destructive">Falha no Pagamento</AlertDialogTitle>
          <AlertDialogDescription>
            Ocorreu um erro ao processar seu pagamento. Detalhes: {lastError}
            <br /><br />
            Deseja tentar novamente com os mesmos dados?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => navigate('/cart')}>Voltar ao Carrinho</AlertDialogCancel>
          <AlertDialogAction onClick={(e) => {
            setIsErrorModalOpen(false);
            // Corrigido: Passando o evento sintético correto
            handleFinalizePurchase(e as unknown as React.FormEvent); 
          }}>
            Tentar Novamente
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return (
    <div className="space-y-8 pb-20 lg:pb-0">
      <ProcessingModal />
      <ErrorRetryModal />
      
      <h1 className="text-4xl font-bold">Finalizar Compra</h1>
      
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Coluna 1: Informações de Contato e Pagamento */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-2xl">1. Detalhes de Contato e Pagamento</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleFinalizePurchase} className="space-y-6">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="full_name">Nome Completo</Label>
                  <Input id="full_name" name="full_name" value={contactInfo.full_name} onChange={handleInputChange} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email (Entrega Digital)</Label>
                  <Input id="email" name="email" type="email" value={contactInfo.email} onChange={handleInputChange} required disabled />
                  <p className="text-xs text-muted-foreground">A entrega dos produtos digitais será feita neste email.</p>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="phone">Telefone (M-Pesa/e-Mola)</Label>
                <Input 
                    id="phone" 
                    name="phone" 
                    type="tel" 
                    placeholder="84 XXX XXXX" 
                    value={contactInfo.phone} 
                    onChange={handleInputChange} 
                    required 
                    maxLength={9}
                />
                <p className="text-xs text-muted-foreground">Apenas números de Moçambique (84, 85, 86, 87).</p>
              </div>
              
              <Separator />
              
              <h3 className="text-xl font-semibold">2. Método de Pagamento</h3>
              <RadioGroup 
                value={selectedPaymentMethod} 
                onValueChange={(value) => setSelectedPaymentMethod(value as 'mpesa' | 'emola')} 
                className="grid grid-cols-2 gap-4"
              >
                <Label htmlFor="mpesa" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground [&:has([data-state=checked])]:border-primary cursor-pointer">
                  <RadioGroupItem value="mpesa" id="mpesa" className="sr-only" />
                  <Phone className="mb-3 h-6 w-6 text-red-600" />
                  <span className="block text-sm font-medium">M-Pesa</span>
                </Label>
                <Label htmlFor="emola" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground [&:has([data-state=checked])]:border-primary cursor-pointer">
                  <RadioGroupItem value="emola" id="emola" className="sr-only" />
                  <Mail className="mb-3 h-6 w-6 text-yellow-600" />
                  <span className="block text-sm font-medium">e-Mola</span>
                </Label>
              </RadioGroup>
              
              {/* Botão de Pagamento Desktop */}
              <Button 
                type="submit" 
                className="w-full hidden lg:flex bg-destructive hover:bg-destructive/90"
                size="lg" 
                disabled={isProcessing || paymentStatus === 'processing'}
              >
                {isProcessing ? "Processando Pagamento..." : `Pagar com ${selectedPaymentMethod.toUpperCase()} - ${formatMetical(total)}`}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Coluna 2: Resumo do Pedido (Desktop) */}
        <Card className="h-fit hidden lg:block">
          <CardHeader>
            <CardTitle>Resumo do Pedido</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {cart.map(item => (
              <div key={item.id + (item.selectedPlan || "")} className="flex justify-between text-sm">
                <span className="text-muted-foreground line-clamp-1">{item.quantity}x {item.title} ({item.selectedPlan || 'Padrão'})</span>
                <span className="font-medium">{formatMetical(item.quantity * (item.planPrice || item.price))}</span>
              </div>
            ))}
            
            <Separator />
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span className="font-medium">{formatMetical(total)}</span>
            </div>
            <div className="flex justify-between">
              <span>Frete (Digital):</span>
              <span className="font-medium">{formatMetical(0)}</span>
            </div>
            <Separator />
            <div className="flex justify-between text-xl font-bold pt-2">
              <span>Total a Pagar:</span>
              <span className="text-primary">{formatMetical(total)}</span>
            </div>
          </CardContent>
          <CardFooter>
            <Link to="/cart" className="w-full">
                <Button variant="outline" className="w-full">Voltar ao Carrinho</Button>
            </Link>
          </CardFooter>
        </Card>
      </div>
      
      {/* Mobile Summary Bar */}
      <CheckoutSummaryMobile 
        total={total}
        isProcessing={isProcessing || paymentStatus === 'processing'}
        selectedPaymentMethod={selectedPaymentMethod}
        onSubmit={handleFinalizePurchase}
      />
    </div>
  );
};

export default CheckoutPage;
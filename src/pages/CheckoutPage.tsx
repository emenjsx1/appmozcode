import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatMetical } from '@/lib/formatters';
import { Phone, Mail, ArrowRight, Loader2, AlertTriangle, Tag } from 'lucide-react';
import { toast } from 'sonner';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import CheckoutSummaryMobile from '@/components/CheckoutSummaryMobile';
import { processPaymentApi, sendToUtmify, sendPushNotifications, trackFacebookPurchase, getUtmParameters } from '@/utils/paymentApi';
import { sendEmailNotification } from '@/utils/email'; 
import { cn } from '@/lib/utils';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogOverlay } from '@/components/ui/alert-dialog';
import { supabase } from '@/integrations/supabase/client';
import { Order, Deliverable } from '@/types/data';
import PageLoader from '@/components/PageLoader';

const PAYMENT_TIMEOUT_SECONDS = 180;

const CheckoutPage = () => {
  const { cart, currentUser, checkout, updateUserProfile, products, appliedCoupon, affiliateCode, loadingProducts } = useMarketplace();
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
  const [lastHttpStatus, setLastHttpStatus] = useState<number | null>(null); // NOVO: Armazena o status HTTP
  
  // NOVO ESTADO: Status final do pedido (Completed ou Pending)
  const [finalOrderStatus, setFinalOrderStatus] = useState<Order['status']>('Completed');
  // NOVO ESTADO: Link de download/acesso (string ou null)
  const [finalDownloadLink, setFinalDownloadLink] = useState<string | null>(null);

  const utmData = useMemo(() => getUtmParameters(), []);

  const subtotal = useMemo(() => 
    // Removido planPrice
    cart.reduce((sum, item) => sum + item.quantity * item.price, 0), 
    [cart]
  );
  
  // Cálculo do desconto
  const discount = useMemo(() => {
    if (!appliedCoupon || cart.length === 0) return 0;
    
    if (appliedCoupon.discount_type === 'percentage') {
        return subtotal * (appliedCoupon.discount_value / 100);
    } else if (appliedCoupon.discount_type === 'fixed') {
        return appliedCoupon.discount_value;
    }
    return 0;
  }, [cart, appliedCoupon, subtotal]);
  
  const total = subtotal - discount;

  // Verifica se há problemas de estoque ou indisponibilidade
  const cartIssues = useMemo(() => {
    if (loadingProducts) return [];
    
    return cart.map(item => {
      const productDetails = products.find(p => p.id === item.id);
      
      if (!productDetails) {
          return { id: item.id, message: `Produto não encontrado no catálogo ativo.` };
      }
      
      const maxStock = productDetails?.stock || 0;
      const isUnavailable = productDetails?.status !== 'Active';
      
      if (isUnavailable) {
        return { id: item.id, message: `Produto indisponível (${productDetails?.status}).` };
      }
      // A verificação de estoque para 'unit' é feita no contexto, mas aqui verificamos se o estoque manual de 'fixed' é 0
      if (productDetails?.delivery_model === 'fixed' && maxStock <= 0) {
          return { id: item.id, message: `Estoque manual esgotado.` };
      }
      // Se for modelo 'unit', a verificação de quantidade vs stock é feita no contexto/cartpage
      
      return null;
    }).filter(issue => issue !== null);
  }, [cart, products, loadingProducts]);
  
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
  
  // Função para pré-determinar o status e o tipo de link
  const determineDeliveryStatus = useCallback(async (productId: string, quantity: number): Promise<{ status: Order['status'], link: string | null }> => {
    const productDetails = products.find(p => p.id === productId);
    if (!productDetails) {
        console.error(`[Checkout Debug] Produto ${productId} não encontrado.`);
        toast.error("Produto não encontrado no catálogo.");
        return { status: 'Pending', link: null };
    }
    
    console.log(`[Checkout Debug] Verificando produto: ${productDetails.title}, Modelo: ${productDetails.delivery_model}, Qtd: ${quantity}, Max Deliveries: ${productDetails.max_deliveries}`);
    
    // 1. Constrói a query de busca de credenciais disponíveis
    let query = supabase
        .from('product_items')
        .select('id, delivery_count, max_deliveries')
        .eq('product_id', productId)
        .eq('is_available', true);
        
    if (productDetails.delivery_model === 'unit') {
        // Modelo Unit: Precisa de pelo menos 'quantity' itens disponíveis
        query = query.limit(quantity); 
        console.log(`[Checkout Debug] Modelo UNIT: Buscando ${quantity} itens disponíveis.`);
    } else if (productDetails.delivery_model === 'fixed') {
        // Modelo Fixed: Precisa de APENAS UMA credencial que ainda não atingiu o limite
        query = query
            .lt('delivery_count', productDetails.max_deliveries)
            .limit(1);
        console.log(`[Checkout Debug] Modelo FIXED: Buscando 1 item com delivery_count < ${productDetails.max_deliveries}.`);
    }
    
    const { data: availableItems, error: fetchError } = await query;
        
    if (fetchError && fetchError.code !== 'PGRST116') {
        console.error("[Checkout] Erro ao buscar credenciais:", fetchError);
    }
    
    console.log(`[Checkout Debug] Resultado da busca: ${availableItems?.length || 0} itens encontrados.`);
        
    // Verifica se a quantidade necessária foi encontrada
    const isAvailable = productDetails.delivery_model === 'unit' 
        ? (availableItems?.length || 0) >= quantity
        : (availableItems?.length || 0) > 0;
        
    if (isAvailable) { 
        console.log("[Checkout] Credenciais ENCONTRADAS. Status: Completed.");
        // Credenciais configuradas: Pedido será 'Completed' e linka para a rota interna
        return { status: 'Completed', link: 'internal_deliverable' };
    } else {
        console.log("[Checkout] Credenciais NÃO ENCONTRADAS ou limite atingido. Status: Pending.");
        // Credenciais NÃO encontradas: Pedido será 'Pending'
        toast.warning("Credenciais de entrega não configuradas ou limite de uso atingido. O pedido será marcado como Pendente para revisão do Admin.");
        return { status: 'Pending', link: null };
    }
  }, [products]);


  const createOrderAndNotify = useCallback(async (
    orderStatus: Order['status'], 
    paymentRef: string, 
    determinedLinkType: string | null
  ) => {
    if (!currentUser || cart.length === 0) return null;

    const total = subtotal - discount; // Usa o total com desconto
    const productName = cart.map(item => item.title).join(', ');
    const customerData = {
        full_name: contactInfo.full_name,
        email: contactInfo.email,
        phone: contactInfo.phone.replace(/\s/g, ''),
    };
    
    // 1. Cria a ordem no DB com o status determinado
    const orderIdFromSupabase = await checkout(
        selectedPaymentMethod, 
        paymentRef, 
        orderStatus, 
        determinedLinkType === 'internal_deliverable' ? 'internal_deliverable' : determinedLinkType || undefined,
        affiliateCode, // Passa o código de afiliado
        appliedCoupon?.id // Passa o ID do cupom
    ); 
    
    // 2. Define o link final para notificações
    let finalLink: string | null = null;
    if (determinedLinkType === 'internal_deliverable' && orderIdFromSupabase) {
        finalLink = `/deliverable/${orderIdFromSupabase}`;
    } else if (typeof determinedLinkType === 'string') {
        finalLink = determinedLinkType;
    }
    setFinalDownloadLink(finalLink); // Armazena o link final no estado

    // 3. Envio de E-mail de Confirmação/Pendente
    if (orderStatus === 'Completed') {
        const emailData = {
            customerName: contactInfo.full_name,
            orderId: orderIdFromSupabase || paymentRef,
            total: formatMetical(total),
            downloadLink: finalLink, 
            items: cart.map(item => ({
                name: item.title, // Removido planDetails
                quantity: item.quantity,
                price: formatMetical(item.price), // Removido planPrice
                productId: item.id, // Passando o ID do produto
                planDetails: null, // Removido planDetails
            }))
        };
        // Usando try/catch local para evitar que a falha do email quebre o fluxo principal
        try {
            await sendEmailNotification({
                type: 'order_confirmation',
                data: emailData,
                recipientEmail: currentUser.email,
            });
        } catch (e) {
            console.error("Falha ao enviar email de confirmação:", e);
        }
    } else if (orderStatus === 'Pending') {
        const emailData = {
            customerName: contactInfo.full_name,
            orderId: orderIdFromSupabase || paymentRef,
            total: formatMetical(total),
        };
        try {
            await sendEmailNotification({
                type: 'order_pending',
                data: emailData,
                recipientEmail: currentUser.email,
            });
        } catch (e) {
            console.error("Falha ao enviar email de pendência:", e);
        }
    }
    
    // 4. Notificações de Venda (apenas se o status for Completed)
    if (orderStatus === 'Completed') {
        // Usando try/catch para APIs externas que podem falhar no Android
        try {
            await sendPushNotifications(customerData, total, productName); 
        } catch (e) {
            console.error("Falha ao enviar Push Notifications:", e);
        }
        try {
            trackFacebookPurchase(total, selectedPaymentMethod, productName);
        } catch (e) {
            console.error("Falha ao rastrear Facebook Purchase:", e);
        }
        try {
            await sendToUtmify("paid", paymentRef, customerData, total, utmData, productName);
        } catch (e) {
            console.error("Falha ao enviar para Utmify (paid):", e);
        }
    }
    
    return orderIdFromSupabase;
  }, [currentUser, cart, subtotal, discount, contactInfo, checkout, selectedPaymentMethod, utmData, affiliateCode, appliedCoupon]);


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

    // --- Início do Processamento ---
    setIsProcessing(true);
    setPaymentStatus('processing');
    setTimer(PAYMENT_TIMEOUT_SECONDS);
    
    const tempOrderId = Date.now().toString(); 
    const productName = cart.map(item => item.title).join(', ');
    
    const customerData = {
        full_name: contactInfo.full_name,
        email: contactInfo.email,
        phone: phone,
    };
    
    // 1. Determina o status de entrega (Verifica TODOS os itens do carrinho)
    let determinedStatus: Order['status'] = 'Completed';
    let determinedLinkType: string | null = null;
    
    try {
        for (const item of cart) {
            const deliveryCheck = await determineDeliveryStatus(item.id, item.quantity);
            if (deliveryCheck.status === 'Pending') {
                determinedStatus = 'Pending';
                determinedLinkType = null;
                break; // Se um item falhar, todo o pedido é Pendente
            }
            // Se todos os itens passarem, o link será o do último item verificado (deve ser 'internal_deliverable')
            determinedLinkType = deliveryCheck.link;
        }
        setFinalOrderStatus(determinedStatus);
        
        // 2. Envia status WAITING_PAYMENT para Utmify (com try/catch)
        try {
            await sendToUtmify("waiting_payment", tempOrderId, customerData, total, utmData, productName);
        } catch (e) {
            console.error("Falha ao enviar para Utmify (waiting_payment):", e);
        }

        // 3. Tenta processar o pagamento via API externa
        const paymentResult = await processPaymentApi(selectedPaymentMethod, total, phone, tempOrderId);

        if (!paymentResult.success) {
            setPaymentStatus('failure');
            setLastError(paymentResult.message);
            setLastHttpStatus(paymentResult.httpStatus); // NOVO: Captura o status HTTP
            setIsErrorModalOpen(true);
            
            // Envia status FAILED para Utmify (com try/catch)
            try {
                await sendToUtmify("failed", tempOrderId, customerData, total, utmData, productName);
            } catch (e) {
                console.error("Falha ao enviar para Utmify (failed):", e);
            }
            return;
        }
        
        // 4. Se a API externa retornar sucesso (paymentResult.success === true):
        
        // 4a. Atualiza o perfil do usuário (nome e telefone)
        await updateUserProfile({ phone: phone, full_name: contactInfo.full_name });
        
        // 4b. Cria a ordem no DB e envia notificações
        await createOrderAndNotify(determinedStatus, tempOrderId, determinedLinkType);
        
        // 5. Redireciona para o histórico de compras
        setPaymentStatus('success');
        
        const successMessage = determinedStatus === 'Completed' 
            ? "Pagamento Aprovado! ✅ Seu pedido foi concluído e está disponível no histórico de compras."
            : "Pagamento Aprovado, mas o pedido requer revisão do Admin. Ele está Pendente no seu histórico.";
            
        toast.success(successMessage, { duration: 5000 });
        
        setTimeout(() => {
            navigate('/profile/orders');
        }, 500); // Redirecionamento rápido

    } catch (error) {
        // --- Tratamento de Erro Fatal ---
        setPaymentStatus('failure');
        const errorMessage = (error as Error).message;
        setLastError("Erro fatal ao finalizar a compra: " + errorMessage);
        setLastHttpStatus(500); // Erro de rede/código
        setIsErrorModalOpen(true);
        
        // Envia status FAILED para Utmify (com try/catch)
        try {
            await sendToUtmify("failed", tempOrderId, customerData, total, utmData, productName);
        } catch (e) {
            console.error("Falha ao enviar para Utmify (failed):", e);
        }
    } finally {
        // Garante que o estado de processamento seja limpo, independentemente do resultado
        setIsProcessing(false);
    }
  }, [currentUser, cart, total, utmData, selectedPaymentMethod, contactInfo, updateUserProfile, checkout, navigate, products, hasCriticalIssues, determineDeliveryStatus, createOrderAndNotify, subtotal, discount]);
  
  
  // NOVO: Função para criar pedido Pendente manualmente
  const handleManualPendingOrder = useCallback(async () => {
    setIsErrorModalOpen(false);
    setIsProcessing(true);
    setPaymentStatus('processing');
    
    const tempOrderId = Date.now().toString(); 
    
    // Verifica o status de entrega novamente (apenas para fins de log)
    let determinedLinkType: string | null = null;
    for (const item of cart) {
        const deliveryCheck = await determineDeliveryStatus(item.id, item.quantity);
        if (deliveryCheck.status === 'Pending') {
            determinedLinkType = null;
            break;
        }
        determinedLinkType = deliveryCheck.link;
    }
    
    try {
        // 1. Atualiza o perfil do usuário (nome e telefone)
        await updateUserProfile({ phone: contactInfo.phone.replace(/\s/g, ''), full_name: contactInfo.full_name });
        
        // 2. Cria a ordem no DB como PENDENTE
        await createOrderAndNotify('Pending', tempOrderId, determinedLinkType);
        
        // 3. Notifica o usuário e redireciona
        toast.warning("Pedido registrado como PENDENTE. Por favor, aguarde a verificação manual do administrador.", { duration: 8000 });
        
        setTimeout(() => {
            navigate('/profile/orders');
        }, 500);
        
    } catch (error) {
        toast.error("Erro ao registrar pedido pendente: " + (error as Error).message);
    } finally {
        setIsProcessing(false);
        setPaymentStatus('failure'); // Mantém o status de falha para evitar loop
    }
  }, [cart, contactInfo, updateUserProfile, navigate, determineDeliveryStatus, createOrderAndNotify]);


  if (loadingProducts) {
      return <PageLoader />;
  }

  if (!currentUser || cart.length === 0 || hasCriticalIssues) {
    return null; 
  }
  
  // Componente Modal de Processamento (Refatorado para AlertDialog)
  const ProcessingModal = () => (
    <AlertDialog open={paymentStatus === 'processing'}>
        {/* Adicionando AlertDialogOverlay para garantir que o fundo seja coberto */}
        <AlertDialogOverlay className="fixed inset-0 z-[9999] bg-background/80 backdrop-blur-sm" />
        <AlertDialogContent className="w-full max-w-sm text-center p-6 z-[10000] bg-card rounded-lg shadow-2xl">
            <AlertDialogHeader>
                <AlertDialogTitle className="text-primary flex flex-col items-center">
                    <Loader2 className="h-10 w-10 animate-spin mb-3" />
                    Processando pagamento...
                </AlertDialogTitle>
                <AlertDialogDescription className="text-muted-foreground">
                    Enviando pedido via <b>{selectedPaymentMethod.toUpperCase()}</b>.
                    <p className="mt-2 font-medium text-foreground">Aguarde a confirmação após digitar o PIN no seu telefone.</p>
                </AlertDialogDescription>
            </AlertDialogHeader>
            <Separator />
            <div className="text-sm text-destructive font-semibold">
                Tempo restante: {Math.floor(timer / 60).toString().padStart(2, '0')}:{Math.floor(timer % 60).toString().padStart(2, '0')}
            </div>
            <AlertDialogFooter className="flex justify-center">
                {/* Não permite fechar o modal durante o processamento */}
                <Button variant="outline" disabled>Aguardando...</Button>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
  );
  
  // Componente Modal de Erro Interativo
  const ErrorRetryModal = () => (
    <AlertDialog open={isErrorModalOpen} onOpenChange={setIsErrorModalOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-destructive">Falha no Pagamento</AlertDialogTitle>
          <AlertDialogDescription>
            Ocorreu um erro ao processar seu pagamento.
            
            {/* Exibe a mensagem de erro específica */}
            <span className="mt-2 block font-semibold text-foreground break-words">
                {lastError}
            </span>
            
            {/* Mensagem de orientação baseada no erro */}
            {lastHttpStatus === 422 && (
                <p className="mt-3 text-sm text-red-600 font-bold">
                    Ação Sugerida: Recarregue sua carteira e tente novamente.
                </p>
            )}
            {lastHttpStatus === 400 && (
                <p className="mt-3 text-sm text-red-600 font-bold">
                    Ação Sugerida: Verifique seu PIN e tente novamente.
                </p>
            )}
            
            <p className="mt-4 text-sm text-muted-foreground">
                Se o valor foi descontado da sua conta, você pode reportar o pagamento para que o administrador verifique manualmente.
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex flex-col sm:flex-row sm:justify-between">
          <Button 
            variant="secondary" 
            onClick={handleManualPendingOrder}
            className="w-full sm:w-auto mb-2 sm:mb-0"
          >
            Reportar Pagamento (Criar Pedido Pendente)
          </Button>
          <div className="flex space-x-2 w-full sm:w-auto justify-end">
            <AlertDialogCancel onClick={() => navigate('/cart')}>Voltar ao Carrinho</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => {
              setIsErrorModalOpen(false);
              // Corrigido: Passando o evento sintético correto
              handleFinalizePurchase(e as unknown as React.FormEvent); 
            }}>
              Tentar Novamente
            </AlertDialogAction>
          </div>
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
              <div key={item.id} className="flex justify-between text-sm">
                <span className="text-muted-foreground line-clamp-1">{item.quantity}x {item.title}</span>
                <span className="font-medium">{formatMetical(item.quantity * item.price)}</span>
              </div>
            ))}
            
            <Separator />
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span className="font-medium">{formatMetical(subtotal)}</span>
            </div>
            
            {discount > 0 && (
                <div className="flex justify-between text-green-600 dark:text-green-400 font-semibold">
                  <span>Desconto ({appliedCoupon?.code}):</span>
                  <span>- {formatMetical(discount)}</span>
                </div>
            )}
            
            <div className="flex justify-between">
              <span>Frete (Digital):</span>
              <span className="font-medium">{formatMetical(0)}</span>
            </div>
            <Separator />
            <div className="flex justify-between text-xl font-bold pt-2">
              <span>Total a Pagar:</span>
              <span className="text-primary">{formatMetical(total)}</span>
            </div>
            
            {affiliateCode && (
                <div className="text-xs text-muted-foreground pt-2 flex items-center">
                    <Tag className="h-3 w-3 mr-1" /> Afiliado: {affiliateCode}
                </div>
            )}
            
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
import React, { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatMetical } from '@/lib/formatters';
import { Phone, Mail, ArrowRight, CheckCircle, Loader2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import CheckoutSummaryMobile from '@/components/CheckoutSummaryMobile';
import { processPaymentApi, sendToUtmify, sendPushNotifications, getWhatsAppLink, trackFacebookPurchase, getUtmParameters } from '@/utils/paymentApi';
import { cn } from '@/lib/utils';

// --- Constantes do Produto e Order Bump (Simulação) ---
const ORDER_BUMP_PRICE = 97; // Preço do Order Bump em MZN
const ORDER_BUMP_NAME = "Acesso VIP à Comunidade";
const PAYMENT_TIMEOUT_SECONDS = 180;

const CheckoutPage = () => {
  const { cart, currentUser, checkout, updateUserProfile } = useMarketplace();
  const navigate = useNavigate();
  
  const [contactInfo, setContactInfo] = useState({
    full_name: currentUser?.full_name || '',
    email: currentUser?.email || '',
    phone: currentUser?.phone || '',
  });
  const [paymentRef, setPaymentRef] = useState(''); 
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'mpesa' | 'emola'>('mpesa');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isBumpSelected, setIsBumpSelected] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'processing' | 'success' | 'failure'>('idle');
  const [timer, setTimer] = useState(PAYMENT_TIMEOUT_SECONDS);

  const utmData = useMemo(() => getUtmParameters(), []);

  const subtotal = useMemo(() => 
    cart.reduce((sum, item) => sum + item.quantity * (item.planPrice || item.price), 0), 
    [cart]
  );
  
  const bumpTotal = isBumpSelected ? ORDER_BUMP_PRICE : 0;
  const total = subtotal + bumpTotal; 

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
  }, [currentUser, cart, navigate]);
  
  // Timer para o popup de processamento
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (paymentStatus === 'processing' && timer > 0) {
      interval = setInterval(() => {
        setTimer(prev => prev - 1);
      }, 1000);
    } else if (timer === 0 && paymentStatus === 'processing') {
      setPaymentStatus('failure');
      toast.error("Tempo limite de pagamento excedido. Tente novamente.");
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
    // Validação: 9 dígitos, começando com 84, 85, 86 ou 87
    return /^(84|85|86|87)\d{7}$/.test(phone);
  };

  const handleFinalizePurchase = async (e: React.FormEvent) => {
    if (e && 'preventDefault' in e) {
        e.preventDefault();
    }
    
    if (!currentUser || cart.length === 0) return;
    
    const phone = contactInfo.phone.replace(/\s/g, ''); // Remove espaços
    
    if (!validatePhone(phone)) {
        toast.error("Por favor, insira um número de telefone válido (9 dígitos, prefixos 84, 85, 86 ou 87).");
        return;
    }
    
    // O campo paymentRef (ID da Transação) não é mais necessário para o C2B, 
    // mas o mantemos para o fluxo de checkout do Supabase.
    // if (!paymentRef) {
    //     toast.error("Por favor, insira o ID da Transação ou Comprovativo.");
    //     return;
    // }

    setIsProcessing(true);
    setPaymentStatus('processing');
    setTimer(PAYMENT_TIMEOUT_SECONDS);
    
    const orderId = Date.now().toString(); // ID de referência único para a transação
    const productName = cart.map(item => item.title).join(', ');

    try {
        // 1. Envia status WAITING_PAYMENT para Utmify
        await sendToUtmify("waiting_payment", orderId, { ...contactInfo, phone }, total, utmData, productName);

        // 2. Tenta processar o pagamento via API externa (MOCKADO)
        const paymentResult = await processPaymentApi(selectedPaymentMethod, total, phone, orderId);

        if (!paymentResult.success) {
            setPaymentStatus('failure');
            toast.error("Falha no pagamento: " + paymentResult.message);
            await sendToUtmify("failed", orderId, { ...contactInfo, phone }, total, utmData, productName);
            return;
        }
        
        // 3. Se a API externa retornar 200 (sucesso/aguardando PIN), consideramos APROVADO para o fluxo de entrega
        
        // 3a. Atualiza o perfil do usuário (nome e telefone)
        await updateUserProfile({ phone: phone, full_name: contactInfo.full_name });

        // 3b. Inicia o processo de checkout (cria a ordem no DB)
        // Usamos o orderId como payment_ref para rastreamento
        await checkout(selectedPaymentMethod, orderId); 
        
        // 3c. Envia notificações e rastreamento
        await sendPushNotifications({ ...contactInfo, phone }, total, selectedPaymentMethod);
        trackFacebookPurchase(total, selectedPaymentMethod, productName);
        await sendToUtmify("paid", orderId, { ...contactInfo, phone }, total, utmData, productName);
        
        // 4. Redireciona para o link do WhatsApp com a mensagem personalizada
        const waLink = getWhatsAppLink({ ...contactInfo, phone }, selectedPaymentMethod, productName);
        
        setPaymentStatus('success');
        toast.success("Pagamento Aprovado! ✅", {
            description: "Você será redirecionado para o WhatsApp para receber seu produto.",
            duration: 5000
        });
        
        setTimeout(() => {
            window.location.href = waLink;
        }, 5000);

    } catch (error) {
        setPaymentStatus('failure');
        toast.error("Erro fatal ao finalizar a compra.", {
            description: (error as Error).message,
        });
        await sendToUtmify("failed", orderId, { ...contactInfo, phone }, total, utmData, productName);
    } finally {
        setIsProcessing(false);
    }
  };

  if (!currentUser || cart.length === 0) {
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

  return (
    <div className="space-y-8 pb-20 lg:pb-0">
      <ProcessingModal />
      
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
              
              {/* Order Bump Opcional */}
              <div 
                className={cn(
                    "flex items-start space-x-3 p-4 rounded-lg border-2 cursor-pointer transition-all",
                    isBumpSelected ? "border-primary bg-primary/10" : "border-dashed border-muted hover:bg-muted/50"
                )}
                onClick={() => setIsBumpSelected(!isBumpSelected)}
              >
                <input 
                    type="checkbox" 
                    checked={isBumpSelected} 
                    onChange={() => setIsBumpSelected(!isBumpSelected)}
                    className="mt-1 h-5 w-5 text-primary focus:ring-primary border-gray-300 rounded"
                />
                <div className="flex-grow">
                    <p className="font-bold text-base text-primary">Adicionar {ORDER_BUMP_NAME} (+{formatMetical(ORDER_BUMP_PRICE)})</p>
                    <p className="text-sm text-muted-foreground">Acesso a conteúdos exclusivos e materiais bônus.</p>
                </div>
              </div>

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
            
            {isBumpSelected && (
                <div className="flex justify-between text-sm text-primary font-semibold">
                    <span>{ORDER_BUMP_NAME}:</span>
                    <span>{formatMetical(ORDER_BUMP_PRICE)}</span>
                </div>
            )}
            
            <Separator />
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span className="font-medium">{formatMetical(subtotal)}</span>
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
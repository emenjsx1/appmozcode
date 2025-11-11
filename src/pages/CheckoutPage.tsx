import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatMetical } from '@/lib/formatters';
import { ShoppingCart, CheckCircle, Radio, Phone, Mail, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import CheckoutSummaryMobile from '@/components/CheckoutSummaryMobile'; // Importado

const CheckoutPage = () => {
  const { cart, currentUser, checkout, updateUser } = useMarketplace();
  const navigate = useNavigate();
  
  const [contactInfo, setContactInfo] = useState({
    name: currentUser?.name || '',
    email: currentUser?.email || '',
    phone: currentUser?.phone || '',
    paymentNumber: currentUser?.paymentNumber || '',
  });
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('mpesa');
  const [isProcessing, setIsProcessing] = useState(false);

  const subtotal = useMemo(() => 
    cart.reduce((sum, item) => sum + item.quantity * (item.planPrice || item.price), 0), 
    [cart]
  );
  const total = subtotal; // Frete digital = 0

  React.useEffect(() => {
    if (!currentUser) {
      toast.error("Você precisa estar logado para acessar o checkout.");
      navigate('/login');
    }
    if (cart.length === 0) {
      toast.error("Seu carrinho está vazio.");
      navigate('/cart');
    }
  }, [currentUser, cart, navigate]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setContactInfo(prev => ({ ...prev, [name]: value }));
  };

  const handleFinalizePurchase = (e: React.FormEvent) => {
    // Previne o comportamento padrão apenas se for um evento de formulário (desktop)
    if (e && 'preventDefault' in e) {
        e.preventDefault();
    }
    
    if (!currentUser || cart.length === 0) return;
    if (!contactInfo.phone || !contactInfo.paymentNumber) {
        toast.error("Por favor, preencha o telefone e o número de pagamento.");
        return;
    }

    setIsProcessing(true);
    
    // 1. Atualiza os dados do usuário no contexto (simulação de salvamento)
    updateUser({ phone: contactInfo.phone, paymentNumber: contactInfo.paymentNumber });

    // 2. Inicia o processo de checkout (que inclui a simulação de pagamento)
    checkout(selectedPaymentMethod); 
    
    // Redireciona para o histórico de pedidos após a simulação de processamento
    setTimeout(() => {
      setIsProcessing(false);
      navigate('/profile/orders');
    }, 2500); // Tempo maior para permitir que o toast de sucesso do checkout apareça
  };

  if (!currentUser || cart.length === 0) {
    return null; // Redirecionamento acontece no useEffect
  }

  return (
    <div className="space-y-8 pb-20 lg:pb-0"> {/* Adicionando padding inferior para o mobile summary bar */}
      <h1 className="text-4xl font-bold">Finalizar Compra</h1>
      
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Coluna 1: Informações de Contato e Entrega */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-2xl">1. Detalhes de Contato e Entrega</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleFinalizePurchase} className="space-y-6">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nome Completo</Label>
                  <Input id="name" name="name" value={contactInfo.name} onChange={handleInputChange} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email (Entrega Digital)</Label>
                  <Input id="email" name="email" type="email" value={contactInfo.email} onChange={handleInputChange} required disabled />
                  <p className="text-xs text-muted-foreground">A entrega dos produtos digitais será feita neste email.</p>
                </div>
              </div>
              
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="phone">Telefone (Simulado)</Label>
                  <Input id="phone" name="phone" type="tel" placeholder="84 XXX XXXX" value={contactInfo.phone} onChange={handleInputChange} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="paymentNumber">Número de Pagamento (M-Pesa/e-Mola)</Label>
                  <Input id="paymentNumber" name="paymentNumber" type="tel" placeholder="84/82 XXX XXXX" value={contactInfo.paymentNumber} onChange={handleInputChange} required />
                </div>
              </div>
              
              <Separator />
              
              <h3 className="text-xl font-semibold">2. Método de Pagamento</h3>
              <RadioGroup 
                value={selectedPaymentMethod} 
                onValueChange={setSelectedPaymentMethod} 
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
                className="w-full hidden lg:flex bg-destructive hover:bg-destructive/90" // Cor Destructive (Vermelho)
                size="lg" 
                disabled={isProcessing}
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
                <span className="text-muted-foreground line-clamp-1">{item.quantity}x {item.name} ({item.selectedPlan || 'Padrão'})</span>
                <span className="font-medium">{formatMetical(item.quantity * (item.planPrice || item.price))}</span>
              </div>
            ))}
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
        isProcessing={isProcessing}
        selectedPaymentMethod={selectedPaymentMethod}
        onSubmit={handleFinalizePurchase}
      />
    </div>
  );
};

export default CheckoutPage;
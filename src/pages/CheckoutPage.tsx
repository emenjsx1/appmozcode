import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatMetical } from '@/lib/formatters';
import { ShoppingCart, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

const CheckoutPage = () => {
  const { cart, currentUser, checkout } = useMarketplace();
  const navigate = useNavigate();
  
  const [contactInfo, setContactInfo] = useState({
    name: currentUser?.name || '',
    email: currentUser?.email || '',
    phone: '',
  });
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
    e.preventDefault();
    if (!currentUser || cart.length === 0) return;

    setIsProcessing(true);
    
    // Simulação de processamento de pagamento/pedido
    setTimeout(() => {
      checkout(); // Esta função já simula a criação do pedido e limpa o carrinho
      setIsProcessing(false);
      navigate('/profile/orders');
      toast.success("Compra Finalizada!", {
        description: "Seu pedido foi processado com sucesso. Verifique seu histórico de compras.",
        icon: <CheckCircle className="h-4 w-4" />,
      });
    }, 2000);
  };

  if (!currentUser || cart.length === 0) {
    return null; // Redirecionamento acontece no useEffect
  }

  return (
    <div className="space-y-8">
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
              <div className="space-y-2">
                <Label htmlFor="phone">Telefone (Opcional)</Label>
                <Input id="phone" name="phone" type="tel" placeholder="+258 84 XXX XXXX" value={contactInfo.phone} onChange={handleInputChange} />
              </div>
              
              <Separator />
              
              <h3 className="text-xl font-semibold">2. Método de Pagamento (Simulado)</h3>
              <Card className="bg-green-50 border-green-300 dark:bg-green-950 dark:border-green-700">
                <CardContent className="p-4 flex items-center space-x-3">
                  <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
                  <p className="font-medium text-green-800 dark:text-green-200">
                    Pagamento Simulado: A compra será concluída imediatamente.
                  </p>
                </CardContent>
              </Card>

              <Button type="submit" className="w-full" size="lg" disabled={isProcessing}>
                {isProcessing ? "Processando Compra..." : `Confirmar Compra - ${formatMetical(total)}`}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Coluna 2: Resumo do Pedido */}
        <Card className="h-fit">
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
    </div>
  );
};

export default CheckoutPage;
import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Trash2, Minus, Plus, ShoppingCart, AlertTriangle, Tag, X, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { formatMetical } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import PageLoader from '@/components/PageLoader';

const CartPage = () => {
  const { cart, removeFromCart, updateCartQuantity, currentUser, products, appliedCoupon, applyCoupon, removeCoupon, loadingProducts } = useMarketplace();
  const navigate = useNavigate();
  
  const [couponInput, setCouponInput] = useState('');
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);

  // Removido planPrice
  const subtotal = cart.reduce((sum, item) => sum + item.quantity * item.price, 0);
  const shipping = 0.00; // Produtos digitais, frete zero
  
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
  
  const total = subtotal + shipping - discount;

  // Verifica se há problemas de estoque ou indisponibilidade
  const cartIssues = useMemo(() => {
    // Se os produtos ainda estiverem carregando, não podemos validar o carrinho
    if (loadingProducts) return []; 
    
    return cart.map(item => {
      const productDetails = products.find(p => p.id === item.id);
      
      // Se o produto não for encontrado no catálogo ativo, é um problema
      if (!productDetails) {
          return { id: item.id, message: `Produto não encontrado no catálogo ativo.` };
      }
      
      const maxStock = productDetails.stock || 0;
      const isUnavailable = productDetails.status !== 'Active';
      
      if (isUnavailable) {
        return { id: item.id, message: `Produto indisponível (${productDetails.status}).` };
      }
      if (item.quantity > maxStock) {
        return { id: item.id, message: `Quantidade excede o estoque. Máximo: ${maxStock}.` };
      }
      return null;
    }).filter(issue => issue !== null);
  }, [cart, products, loadingProducts]);
  
  const hasCriticalIssues = cartIssues.length > 0;

  const handleProceedToCheckout = () => {
    if (hasCriticalIssues) {
      toast.error("Corrija os problemas de estoque/disponibilidade no carrinho antes de prosseguir.");
      return;
    }
    
    if (!currentUser) {
      toast.error("Por favor, faça login para finalizar a compra.");
      navigate('/login');
      return;
    }
    navigate('/checkout');
  };
  
  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    
    setIsApplyingCoupon(true);
    try {
        const success = await applyCoupon(couponInput.trim());
        if (success) {
            setCouponInput('');
        }
    } catch (error) {
        // Erro tratado no contexto
    } finally {
        setIsApplyingCoupon(false);
    }
  };

  if (loadingProducts) {
      return <PageLoader />;
  }

  if (cart.length === 0) {
    return (
      <div className="text-center py-20 space-y-4">
        <ShoppingCart className="h-16 w-16 mx-auto text-muted-foreground" />
        <h1 className="text-3xl font-bold">Seu carrinho está vazio</h1>
        <p className="text-muted-foreground">Parece que você não adicionou nada. Que tal explorar nossos produtos?</p>
        <Link to="/">
          <Button size="lg">Voltar às Compras</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <h1 className="text-4xl font-bold">Seu Carrinho</h1>
      
      {hasCriticalIssues && (
        <div className="p-4 bg-destructive/10 border border-destructive text-destructive rounded-lg flex items-start space-x-3">
          <AlertTriangle className="h-5 w-5 mt-1 flex-shrink-0" />
          <div>
            <p className="font-bold">Atenção: Problemas no Carrinho</p>
            <ul className="list-disc list-inside text-sm mt-1">
              {cartIssues.map((issue, index) => (
                <li key={index}>{issue?.message}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
      
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Lista de Itens */}
        <div className="lg:col-span-2 space-y-4">
          {cart.map((item) => {
            const productDetails = products.find(p => p.id === item.id);
            const maxStock = productDetails?.stock || 0;
            const isQuantityMaxed = item.quantity >= maxStock;
            const isItemUnavailable = productDetails?.status !== 'Active';
            
            return (
              <Card key={item.id} className="flex flex-col sm:flex-row p-4 items-center justify-between">
                <div className="flex items-center w-full sm:w-auto">
                  <img
                    src={item.thumbnail_url || '/placeholder.svg'}
                    alt={item.title}
                    className="w-16 h-16 object-cover rounded-md mr-4"
                  />
                  <div className="flex-grow min-w-0">
                    <Link to={`/product/${item.id}`} className="font-semibold line-clamp-1 hover:text-primary transition-colors">
                      {item.title}
                    </Link>
                    {/* REMOVIDO: Exibição de Plano */}
                    <p className="text-md font-medium text-primary">{formatMetical(item.price)}</p>
                    
                    {/* Aviso de Estoque/Indisponibilidade */}
                    {isItemUnavailable && (
                        <p className="text-xs text-destructive font-medium mt-1">Indisponível</p>
                    )}
                    {item.quantity > maxStock && !isItemUnavailable && (
                        <p className="text-xs text-destructive font-medium mt-1">Máx: {maxStock}.</p>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center space-x-2 mt-4 sm:mt-0 sm:mx-4">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                    disabled={item.quantity <= 1}
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <Input
                    type="number"
                    value={item.quantity}
                    onChange={(e) => updateCartQuantity(item.id, parseInt(e.target.value) || 1)}
                    className="w-16 text-center"
                    min="1"
                    max={maxStock}
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                    disabled={isQuantityMaxed || isItemUnavailable}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>

                <div className="text-right min-w-[100px] mt-4 sm:mt-0 flex flex-col items-end">
                  <p className="font-bold text-lg sm:text-xl">{formatMetical(item.quantity * item.price)}</p>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeFromCart(item.id)}
                    className="mt-1 text-red-500 hover:text-red-700 p-1 h-auto"
                  >
                    <Trash2 className="h-4 w-4 mr-1" /> Remover
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Resumo do Pedido e Cupom */}
        <div className="lg:col-span-1 space-y-4">
            {/* Aplicação de Cupom */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-xl flex items-center"><Tag className="h-5 w-5 mr-2" /> Cupom de Desconto</CardTitle>
                </CardHeader>
                <CardContent>
                    {appliedCoupon ? (
                        <div className="flex justify-between items-center p-3 bg-green-100 dark:bg-green-900 rounded-lg border border-green-500">
                            <p className="font-semibold text-green-800 dark:text-green-300">
                                Cupom Aplicado: {appliedCoupon.code}
                            </p>
                            <Button size="icon" variant="ghost" onClick={removeCoupon} title="Remover Cupom">
                                <X className="h-4 w-4 text-red-500" />
                            </Button>
                        </div>
                    ) : (
                        <form onSubmit={handleApplyCoupon} className="flex space-x-2">
                            <Input 
                                placeholder="Insira o código do cupom" 
                                value={couponInput}
                                onChange={(e) => setCouponInput(e.target.value)}
                                disabled={isApplyingCoupon}
                            />
                            <Button type="submit" disabled={isApplyingCoupon || !couponInput.trim()}>
                                {isApplyingCoupon ? "Aplicando..." : "Aplicar"}
                            </Button>
                        </form>
                    )}
                </CardContent>
            </Card>
            
            {/* Resumo do Pedido */}
            <Card className="h-fit">
              <CardHeader>
                <CardTitle>Resumo do Pedido</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span className="font-medium">{formatMetical(subtotal)}</span>
                </div>
                
                {discount > 0 && (
                    <div className="flex justify-between text-green-600 dark:text-green-400 font-semibold">
                      <span>Desconto ({appliedCoupon?.discount_type === 'percentage' ? `${appliedCoupon.discount_value}%` : 'Fixo'}):</span>
                      <span>- {formatMetical(discount)}</span>
                    </div>
                )}
                
                <div className="flex justify-between">
                  <span>Frete (Digital):</span>
                  <span className="font-medium">{formatMetical(shipping)}</span>
                </div>
                <Separator />
                <div className="flex justify-between text-xl font-bold pt-2">
                  <span>Total:</span>
                  <span>{formatMetical(total)}</span>
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  onClick={handleProceedToCheckout} 
                  className="w-full" 
                  size="lg" 
                  disabled={cart.length === 0 || hasCriticalIssues}
                >
                  {currentUser ? "Ir para o Checkout" : "Faça Login para Finalizar"}
                </Button>
              </CardFooter>
            </Card>
        </div>
      </div>
      
      {/* Sugestões de Upsell (Opcional) */}
      <section className="mt-10">
        <h2 className="text-2xl font-bold mb-4">Você pode gostar também</h2>
        <p className="text-muted-foreground">Implementação de sugestões de produtos aqui...</p>
      </section>
    </div>
  );
};

export default CartPage;
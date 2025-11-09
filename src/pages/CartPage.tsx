import React from 'react';
import { Link } from 'react-router-dom';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Trash2, Minus, Plus, ShoppingCart } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

const CartPage = () => {
  const { cart, removeFromCart, updateCartQuantity, checkout, currentUser } = useMarketplace();

  const subtotal = cart.reduce((sum, item) => sum + item.quantity * (item.planPrice || item.price), 0);
  const shipping = 0.00; // Produtos digitais, frete zero
  const total = subtotal + shipping;

  const handleCheckout = () => {
    if (!currentUser) {
      toast.error("Por favor, faça login para finalizar a compra.");
      return;
    }
    checkout();
  };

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
      
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Lista de Itens */}
        <div className="lg:col-span-2 space-y-4">
          {cart.map((item) => (
            <Card key={item.id + (item.selectedPlan || "")} className="flex p-4 items-center">
              <img
                src={item.imageUrl}
                alt={item.name}
                className="w-20 h-20 object-cover rounded-md mr-4 hidden sm:block"
              />
              <div className="flex-grow">
                <h3 className="font-semibold line-clamp-1">{item.name}</h3>
                {item.selectedPlan && (
                  <p className="text-sm text-muted-foreground">Plano: {item.selectedPlan}</p>
                )}
                <p className="text-lg font-bold text-primary">${(item.planPrice || item.price).toFixed(2)}</p>
              </div>
              
              <div className="flex items-center space-x-2 mx-4">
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
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              <div className="text-right min-w-[100px]">
                <p className="font-bold text-xl">${(item.quantity * (item.planPrice || item.price)).toFixed(2)}</p>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeFromCart(item.id)}
                  className="mt-1 text-red-500 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>

        {/* Resumo do Pedido */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Resumo do Pedido</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span className="font-medium">${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Frete:</span>
              <span className="font-medium">${shipping.toFixed(2)}</span>
            </div>
            <Separator />
            <div className="flex justify-between text-xl font-bold pt-2">
              <span>Total:</span>
              <span>${total.toFixed(2)}</span>
            </div>
          </CardContent>
          <CardFooter>
            <Button onClick={handleCheckout} className="w-full" size="lg" disabled={!currentUser}>
              {currentUser ? "Finalizar Compra (Simulado)" : "Faça Login para Finalizar"}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
};

export default CartPage;
import React, { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Button } from '@/components/ui/button';
import { formatMetical } from '@/lib/formatters';
import { ShoppingCart, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

const QuickCheckoutCTA: React.FC = () => {
  const { cart, appliedCoupon } = useMarketplace();
  const location = useLocation();
  
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  
  const subtotal = cart.reduce((sum, item) => sum + item.quantity * (item.planPrice || item.price), 0);
  
  // Cálculo do desconto (copiado do contexto/checkout)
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

  // Condição de exibição:
  // 1. Deve haver itens no carrinho.
  // 2. Não deve estar nas páginas /cart, /checkout, /login, /profile ou /admin.
  const shouldShow = cartItemCount > 0 && 
                     !location.pathname.startsWith('/cart') &&
                     !location.pathname.startsWith('/checkout') &&
                     !location.pathname.startsWith('/login') &&
                     !location.pathname.startsWith('/profile') &&
                     !location.pathname.startsWith('/admin');

  if (!shouldShow) {
    return null;
  }

  return (
    <div className="fixed bottom-14 lg:bottom-0 left-0 right-0 z-40 bg-card border-t border-primary/50 shadow-2xl p-3 transition-transform duration-300 ease-in-out">
      <div className="max-w-screen-2xl mx-auto flex justify-between items-center">
        
        {/* Resumo */}
        <div className="flex items-center space-x-4">
          <ShoppingCart className="h-6 w-6 text-primary hidden sm:block" />
          <div>
            <p className="text-sm font-medium text-muted-foreground hidden sm:block">Total a Pagar:</p>
            <p className="text-base font-bold">
              {cartItemCount} {cartItemCount > 1 ? 'itens' : 'item'} - {formatMetical(total)}
            </p>
          </div>
        </div>

        {/* Ações */}
        <div className="flex space-x-3">
          <Link to="/cart">
            <Button variant="outline" size="sm" className="hidden sm:flex">
              Ver Carrinho
            </Button>
          </Link>
          <Link to="/checkout">
            <Button size="sm" className="bg-destructive hover:bg-destructive/90">
              Finalizar Compra <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default QuickCheckoutCTA;
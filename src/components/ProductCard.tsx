import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom'; // Importando useNavigate
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Product } from '@/types/data';
import { Star, Heart, ShoppingCart, AlertTriangle } from 'lucide-react';
import { useMarketplace } from '@/context/MarketplaceContext';
import { cn } from '@/lib/utils';
import { formatMetical } from '@/lib/formatters';
import { Badge } from '@/components/ui/badge';

interface ProductCardProps {
  product: Product;
}

const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { toggleFavorite, favorites, addToCart, reviews, productItems } = useMarketplace();
  const navigate = useNavigate(); // Usando useNavigate
  const isFavorite = favorites.includes(product.id);
  
  // 1. Cálculo de rating e reviews count (apenas reviews APROVADOS)
  const productReviews = reviews.filter(r => r.product_id === product.id && r.status === 'Approved');
  const reviewsCount = productReviews.length;
  const averageRating = reviewsCount > 0 
    ? productReviews.reduce((sum, r) => sum + r.rating, 0) / reviewsCount 
    : 0;
    
  // 2. Cálculo do Estoque Real
  const realStock = useMemo(() => {
    // Se o usuário for admin E tivermos a lista completa de itens (productItems.length > 0), usamos a contagem dinâmica.
    if (product.delivery_model === 'unit' && productItems.length > 0) {
        // Para modelo 'unit', o estoque é o número de credenciais disponíveis
        return productItems.filter(item => item.product_id === product.id && item.is_available).length;
    }
    // Caso contrário (usuário não-admin ou productItems não carregado), confiamos no campo stock do produto, 
    // que deve ser mantido atualizado pelo admin/sistema.
    return product.stock; 
  }, [product.delivery_model, product.stock, product.id, productItems]);
    
  const isUnavailable = product.status !== 'Active' || realStock <= 0;
  const isPaused = product.status === 'Paused';

  const handleBuyClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (isUnavailable) {
        return; 
    }
    // 1. Adiciona ao carrinho (quantidade 1)
    addToCart(product, 1);
    // 2. Redireciona para o CARRINHO para confirmação
    navigate('/cart');
  };

  return (
    <Card className={cn(
        "flex flex-col rounded-3xl overflow-hidden transition-all duration-300 hover:shadow-2xl hover:ring-2 hover:ring-primary/50",
        isUnavailable && "opacity-70 grayscale" // Efeito visual para indisponível
    )}>
      <CardHeader className="p-0 relative">
        <Link to={`/product/${product.id}`}>
          <img
            src={product.thumbnail_url || '/placeholder.svg'}
            alt={product.title}
            className="w-full h-48 object-cover"
            loading="lazy"
          />
        </Link>
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-2 right-2 bg-background/80 hover:bg-background/90 rounded-full"
          onClick={() => toggleFavorite(product.id)}
        >
          <Heart className={cn("h-5 w-5 transition-colors", isFavorite ? "fill-red-500 text-red-500" : "text-gray-500")} />
        </Button>
        
        {/* Indicador de Status */}
        {isUnavailable && (
            <Badge className="absolute top-2 left-2 bg-destructive hover:bg-destructive/90 text-white">
                {realStock <= 0 ? 'Esgotado' : 'Indisponível'}
            </Badge>
        )}
        {isPaused && realStock > 0 && (
            <Badge className="absolute top-2 left-2 bg-yellow-500 hover:bg-yellow-500/90 text-black">
                Pausado
            </Badge>
        )}
        
      </CardHeader>
      <CardContent className="flex-grow p-3 space-y-1 sm:p-4">
        <Link to={`/product/${product.id}`}>
          <CardTitle className="text-base font-semibold hover:text-primary transition-colors line-clamp-2 sm:text-lg">
            {product.title}
          </CardTitle>
        </Link>
        <div className="flex items-center space-x-1 text-sm">
          <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
          <span className="font-medium">{averageRating.toFixed(1)}</span>
          <span className="text-muted-foreground hidden sm:inline">({reviewsCount})</span>
        </div>
        {/* Descrição removida conforme solicitado */}
      </CardContent>
      <CardFooter className="flex flex-col items-start p-3 pt-0 space-y-2 sm:p-4 sm:pt-0">
        <span className="text-lg font-extrabold text-primary md:text-2xl">
          {formatMetical(product.price)}
        </span>
        <Button 
          className="w-full bg-primary hover:bg-primary/90 transition-all duration-200 h-9 text-sm sm:h-10 sm:text-base"
          onClick={handleBuyClick}
          disabled={isUnavailable}
        >
          {isUnavailable ? (
            <>
                <AlertTriangle className="h-4 w-4 mr-2" /> {realStock <= 0 ? 'Esgotado' : 'Indisponível'}
            </>
          ) : (
            <>
                <ShoppingCart className="h-4 w-4 mr-2" /> Comprar Agora
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  );
};

export default ProductCard;
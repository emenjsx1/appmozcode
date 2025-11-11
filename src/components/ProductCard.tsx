import React from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Product } from '@/data/mockData';
import { Star, Heart, ShoppingCart } from 'lucide-react';
import { useMarketplace } from '@/context/MarketplaceContext';
import { cn } from '@/lib/utils';
import { formatMetical } from '@/lib/formatters';

interface ProductCardProps {
  product: Product;
}

const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { toggleFavorite, favorites, addToCart } = useMarketplace();
  const isFavorite = favorites.includes(product.id);

  const handleBuyClick = (e: React.MouseEvent) => {
    e.preventDefault();
    // Adiciona ao carrinho com quantidade 1 e plano padrão (se houver)
    addToCart(product, 1, product.plans?.[0]?.name, product.plans?.[0]?.price);
  };

  return (
    <Card className="flex flex-col hover:shadow-xl transition-all duration-300 rounded-2xl overflow-hidden">
      <CardHeader className="p-0 relative">
        <Link to={`/product/${product.id}`}>
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-48 object-cover"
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
      </CardHeader>
      <CardContent className="flex-grow p-4 space-y-1">
        <Link to={`/product/${product.id}`}>
          <CardTitle className="text-lg font-semibold hover:text-primary transition-colors line-clamp-2">
            {product.name}
          </CardTitle>
        </Link>
        <div className="flex items-center space-x-1 text-sm">
          <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
          <span className="font-medium">{product.rating.toFixed(1)}</span>
          <span className="text-muted-foreground">({product.reviewsCount})</span>
        </div>
        <p className="text-sm text-muted-foreground line-clamp-2 min-h-[2.5rem]">{product.description}</p>
      </CardContent>
      <CardFooter className="flex flex-col items-start p-4 pt-0 space-y-2">
        <span className="text-2xl font-extrabold text-primary">
          {formatMetical(product.price)}
        </span>
        <Button 
          className="w-full bg-primary hover:bg-primary/90 transition-all duration-200"
          onClick={handleBuyClick}
        >
          <ShoppingCart className="h-4 w-4 mr-2" /> Comprar
        </Button>
      </CardFooter>
    </Card>
  );
};

export default ProductCard;
import React from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Product } from '@/data/mockData';
import { Star, Heart } from 'lucide-react';
import { useMarketplace } from '@/context/MarketplaceContext';
import { cn } from '@/lib/utils';
import { formatMetical } from '@/lib/formatters';

interface ProductCardProps {
  product: Product;
}

const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { toggleFavorite, favorites } = useMarketplace();
  const isFavorite = favorites.includes(product.id);

  return (
    <Card className="flex flex-col hover:shadow-lg transition-shadow duration-300">
      <CardHeader className="p-0 relative">
        <Link to={`/product/${product.id}`}>
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-40 object-cover rounded-t-lg"
          />
        </Link>
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-2 right-2 bg-white/80 hover:bg-white"
          onClick={() => toggleFavorite(product.id)}
        >
          <Heart className={cn("h-5 w-5", isFavorite ? "fill-red-500 text-red-500" : "text-gray-500")} />
        </Button>
      </CardHeader>
      <CardContent className="flex-grow p-4 space-y-2">
        <Link to={`/product/${product.id}`}>
          <CardTitle className="text-lg font-semibold hover:text-primary transition-colors line-clamp-2">
            {product.name}
          </CardTitle>
        </Link>
        <p className="text-sm text-muted-foreground line-clamp-3">{product.description}</p>
        <div className="flex items-center space-x-1 text-sm">
          <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
          <span className="font-medium">{product.rating.toFixed(1)}</span>
          <span className="text-muted-foreground">({product.reviewsCount})</span>
        </div>
      </CardContent>
      <CardFooter className="flex justify-between items-center p-4 pt-0">
        <span className="text-xl font-bold text-primary">
          {formatMetical(product.price)}
        </span>
        <Link to={`/product/${product.id}`}>
          <Button size="sm">Ver Detalhes</Button>
        </Link>
      </CardFooter>
    </Card>
  );
};

export default ProductCard;
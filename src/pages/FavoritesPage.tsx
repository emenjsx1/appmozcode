import React from 'react';
import { useMarketplace } from '@/context/MarketplaceContext';
import ProductCard from '@/components/ProductCard';

const FavoritesPage = () => {
  const { favorites, products } = useMarketplace();
  
  const favoriteProducts = products.filter(p => favorites.includes(p.id));

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">Meus Favoritos</h1>
      
      {favoriteProducts.length === 0 ? (
        <div className="text-center py-12 border rounded-lg bg-muted/50">
          <p className="text-lg text-muted-foreground">Você ainda não adicionou nenhum produto aos favoritos.</p>
          <p className="text-sm text-muted-foreground mt-2">Explore o marketplace e encontre seus produtos digitais!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {favoriteProducts.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};

export default FavoritesPage;
import React, { useMemo } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { useMarketplace } from '@/context/MarketplaceContext';
import ProductCard from '@/components/ProductCard';
import { Separator } from '@/components/ui/separator';
import SEO from '@/components/SEO'; 
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardFooter } from '@/components/ui/card';

// Componente Skeleton para o ProductCard (copiado de Index.tsx)
const ProductSkeleton = () => (
  <Card className="flex flex-col rounded-2xl overflow-hidden">
    <div className="w-full h-48 bg-muted animate-pulse"></div>
    <CardContent className="flex-grow p-3 space-y-2 sm:p-4">
      <Skeleton className="h-5 w-3/4" />
      <div className="flex items-center space-x-1">
        <Skeleton className="h-4 w-4 rounded-full" />
        <Skeleton className="h-4 w-1/4" />
      </div>
    </CardContent>
    <CardFooter className="p-3 pt-0 sm:p-4 sm:pt-0">
      <Skeleton className="w-full h-10" />
    </CardFooter>
  </Card>
);


const CategoryPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const location = useLocation();
  const { products: allActiveProducts, categories, loadingProducts } = useMarketplace(); // Usando a lista paginada/completa

  const currentCategory = categories.find(c => c.slug === slug);
  
  const filteredProducts = useMemo(() => {
    if (!currentCategory) return [];
    // Filtra produtos usando o category_id da categoria encontrada
    return allActiveProducts.filter(p => p.category_id === currentCategory.id);
  }, [allActiveProducts, currentCategory]);

  if (!currentCategory) {
    return <div className="text-center py-12">Categoria não encontrada.</div>;
  }

  const IconComponent = currentCategory.icon;

  return (
    <div className="space-y-8">
      <SEO 
        title={currentCategory.name} 
        description={currentCategory.description || `Explore todos os produtos na categoria ${currentCategory.name} na MozCodes.`}
        pathname={location.pathname}
      />
      
      <div className="flex items-center space-x-4">
        {IconComponent && <IconComponent className="h-8 w-8 text-primary" />}
        <h1 className="text-4xl font-bold">{currentCategory.name}</h1>
      </div>
      <Separator />

      {loadingProducts ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => <ProductSkeleton key={i} />)}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="text-center py-12 border rounded-lg bg-muted/50">
          <p className="text-lg text-muted-foreground">Nenhum produto encontrado nesta categoria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredProducts.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};

export default CategoryPage;
import React, { useMemo } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { useMarketplace } from '@/context/MarketplaceContext';
import ProductCard from '@/components/ProductCard';
import { Separator } from '@/components/ui/separator';
import SEO from '@/components/SEO'; // Importado

const CategoryPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const location = useLocation();
  const { products, categories } = useMarketplace();

  const currentCategory = categories.find(c => c.slug === slug);
  
  const filteredProducts = useMemo(() => {
    if (!currentCategory) return [];
    // Filtra produtos usando o category_id da categoria encontrada
    // CORRIGIDO: Agora filtramos todos os produtos (ativos e inativos) para exibir o status
    return products.filter(p => p.category_id === currentCategory.id);
  }, [products, currentCategory]);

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

      {filteredProducts.length === 0 ? (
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
import React from 'react';
import { useMarketplace } from '@/context/MarketplaceContext';
import ProductCard from '@/components/ProductCard';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

const HeroBanner = () => (
  <div className="relative bg-primary text-primary-foreground rounded-xl p-8 md:p-16 mb-12 shadow-xl">
    <div className="max-w-3xl mx-auto text-center">
      <h1 className="text-4xl md:text-6xl font-extrabold mb-4 leading-tight">
        MozCodes: Seu Marketplace de Produtos Digitais
      </h1>
      <p className="text-lg md:text-xl opacity-90 mb-8">
        Acesse os melhores serviços de streaming, softwares e créditos premium com entrega imediata.
      </p>
      <Link to="/category/streaming">
        <Button variant="secondary" size="lg" className="text-lg font-semibold">
          Explorar Streaming <ArrowRight className="ml-2 h-5 w-5" />
        </Button>
      </Link>
    </div>
  </div>
);

const Index = () => {
  const { products, categories } = useMarketplace();
  
  const featuredProducts = products.filter(p => p.isFeatured).slice(0, 4);

  return (
    <div className="space-y-12">
      <HeroBanner />

      {/* Produtos em Destaque */}
      <section>
        <h2 className="text-3xl font-bold mb-6">🔥 Produtos em Destaque</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {featuredProducts.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Navegação por Categorias */}
      <section>
        <h2 className="text-3xl font-bold mb-6">Navegue por Categoria</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {categories.map(category => (
            <Link key={category.id} to={`/category/${category.slug}`}>
              <div className="flex flex-col items-center justify-center p-6 border rounded-lg shadow-sm hover:bg-accent transition-colors h-32">
                <category.icon className="h-8 w-8 text-primary mb-2" />
                <span className="text-lg font-medium text-center">{category.name}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
};

export default Index;
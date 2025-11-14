import React from 'react';
import { useMarketplace } from '@/context/MarketplaceContext';
import ProductCard from '@/components/ProductCard';
import { Button } from '@/components/ui/button';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Tv, Cpu, Gift, Zap } from 'lucide-react';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { cn } from '@/lib/utils';
import { ICON_MAP } from '@/types/data';
import { Skeleton } from '@/components/ui/skeleton';
import HeroBanner from '@/components/HeroBanner';
import SEO from '@/components/SEO'; // Importado

const CategorySkeleton = () => (
  <div className="pl-4 basis-1/3 sm:basis-1/4 lg:basis-1/6">
    <Card className="overflow-hidden shadow-md h-full rounded-2xl text-center">
      <CardContent className="p-4 flex flex-col items-center justify-center">
        <Skeleton className="h-8 w-8 mb-2 rounded-full" />
        <Skeleton className="h-4 w-3/4" />
      </CardContent>
    </Card>
  </div>
);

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


const Index = () => {
  const { products, categories, loadingProducts, loadingCategories } = useMarketplace();
  const location = useLocation();
  
  // Usa a lista completa de produtos (que já exclui 'Removed' no hook)
  const productsToDisplay = products;

  return (
    <div className="space-y-12 p-4 md:p-0">
      <SEO 
        title="Home" 
        description="Compre softwares, créditos premium e serviços digitais em Moçambique. As melhores ofertas em um só lugar."
        pathname={location.pathname}
      />
      
      {/* Hero Banner */}
      <HeroBanner 
        title="Super Promoção de Verão!"
        subtitle="Descontos de até 50% em todos os softwares e créditos premium. Não perca!"
        ctaText="Ver Ofertas"
        ctaLink="/category/destaques" // Aponta para a nova categoria 'destaques'
        imageUrl="/placeholder.svg" // Usando a imagem de placeholder genérica
      />

      <h1 className="text-3xl sm:text-4xl font-bold text-center mb-8">
        Explore Nossos Produtos Digitais
      </h1>

      {/* Navegação por Categorias (Horizontal Scroll) */}
      <section>
        <h2 className="text-2xl font-bold mb-4 border-l-4 border-primary pl-3">Categorias</h2>
        <Carousel
          opts={{
            align: "start",
          }}
          className="w-full"
        >
          <CarouselContent className="-ml-4">
            {loadingCategories ? (
              [...Array(4)].map((_, i) => <CategorySkeleton key={i} />)
            ) : categories.length > 0 ? (
              categories.map((category) => {
                const IconComponent = category.icon || ICON_MAP.Tag;
                return (
                  <CarouselItem key={category.id} className="pl-4 basis-1/3 sm:basis-1/4 lg:basis-1/6">
                    <Link to={`/category/${category.slug}`}>
                      <Card className="overflow-hidden shadow-md hover:shadow-lg transition-shadow duration-300 h-full rounded-2xl text-center">
                        <CardContent className="p-4 flex flex-col items-center justify-center">
                          <IconComponent className="h-8 w-8 text-primary" />
                          <span className="text-sm font-semibold">{category.name}</span>
                        </CardContent>
                      </Card>
                    </Link>
                  </CarouselItem>
                );
              })
            ) : (
              <p className="pl-4 text-muted-foreground">Nenhuma categoria encontrada.</p>
            )}
          </CarouselContent>
          <CarouselPrevious />
          <CarouselNext />
        </Carousel>
      </section>

      {/* Lista de Produtos em Grade Dupla */}
      <section>
        <h2 className="text-2xl font-bold mb-6 border-l-4 border-primary pl-3">Todos os Produtos</h2>
        
        {loadingProducts ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => <ProductSkeleton key={i} />)}
          </div>
        ) : productsToDisplay.length === 0 ? (
          <div className="text-center py-12 border rounded-lg bg-muted/50">
            <p className="text-lg text-muted-foreground">Nenhum produto ativo encontrado.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {productsToDisplay.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Index;
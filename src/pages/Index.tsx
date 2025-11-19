import React, { useMemo, useRef, useEffect } from 'react';
import { useMarketplace } from '@/context/MarketplaceContext';
import ProductCard from '@/components/ProductCard';
import { Button } from '@/components/ui/button';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Tv, Cpu, Gift, Zap, Loader2 } from 'lucide-react';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { cn } from '@/lib/utils';
import { ICON_MAP, Product } from '@/types/data';
import { Skeleton } from '@/components/ui/skeleton';
import HeroBanner from '@/components/HeroBanner';
import SEO from '@/components/SEO'; 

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
  const { 
    products: paginatedProducts, // Produtos paginados (array de Product)
    featuredProducts, 
    categories, 
    loadingProducts, 
    loadingCategories,
    fetchNextProducts,
    hasNextProducts,
    isFetchingProducts,
    isAdmin
  } = useMarketplace();
  
  const location = useLocation();
  const loadMoreRef = useRef<HTMLDivElement>(null);
  
  // Combina produtos paginados e filtra os destacados
  const allActiveProducts = useMemo(() => {
    // Se for admin, usamos a lista limitada de allProducts (não paginada)
    if (isAdmin) return paginatedProducts as Product[]; 
    
    // Para usuários normais, usamos a lista paginada
    return paginatedProducts as Product[];
  }, [paginatedProducts, isAdmin]);
  
  // Filtra os produtos que NÃO estão em destaque para a seção "Todos os Produtos"
  const nonFeaturedProducts = useMemo(() => {
    const featuredIds = new Set(featuredProducts.map(p => p.id));
    return allActiveProducts.filter(p => !featuredIds.has(p.id));
  }, [allActiveProducts, featuredProducts]);
  
  // --- Infinite Scroll Logic ---
  useEffect(() => {
    if (!hasNextProducts || isFetchingProducts || isAdmin) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          fetchNextProducts();
        }
      },
      { threshold: 1.0 }
    );

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current);
    }

    return () => {
      if (loadMoreRef.current) {
        observer.unobserve(loadMoreRef.current);
      }
    };
  }, [hasNextProducts, isFetchingProducts, fetchNextProducts, isAdmin]);


  return (
    <div className="space-y-12 p-4 md:p-0">
      <SEO 
        title="Home" 
        description="Compre softwares, créditos premium e serviços digitais em Moçambique. As melhores ofertas em um só lugar."
        pathname={location.pathname}
      />
      
      {/* Hero Banner */}
      <HeroBanner 
        title=""
        subtitle=""
        ctaText="" 
        ctaLink="" 
        mobileImageUrl="/MOB.png" 
        desktopImageUrl="/PC.png" 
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
      
      {/* Produtos em Destaque */}
      {loadingProducts && featuredProducts.length === 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => <ProductSkeleton key={i} />)}
        </div>
      ) : featuredProducts.length > 0 && (
        <section>
          <h2 className="text-2xl font-bold mb-6 border-l-4 border-primary pl-3 flex items-center">
            <Zap className="h-6 w-6 mr-2 text-yellow-500 fill-yellow-500" /> Produtos em Destaque
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {featuredProducts.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Lista de Todos os Outros Produtos (Infinite Scroll) */}
      <section>
        <h2 className="text-2xl font-bold mb-6 border-l-4 border-primary pl-3">Todos os Produtos</h2>
        
        {loadingProducts && nonFeaturedProducts.length === 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => <ProductSkeleton key={i} />)}
          </div>
        ) : nonFeaturedProducts.length === 0 ? (
          <div className="text-center py-12 border rounded-lg bg-muted/50">
            <p className="text-lg text-muted-foreground">Nenhum produto ativo encontrado.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {nonFeaturedProducts.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
        
        {/* Loader e Trigger do Infinite Scroll */}
        <div ref={loadMoreRef} className="mt-8 text-center">
            {isFetchingProducts && hasNextProducts && (
                <div className="flex justify-center items-center space-x-2">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                    <p className="text-muted-foreground">Carregando mais produtos...</p>
                </div>
            )}
            {!hasNextProducts && allActiveProducts.length > 0 && (
                <p className="text-muted-foreground">Fim da lista de produtos.</p>
            )}
        </div>
      </section>
    </div>
  );
};

export default Index;
import React from 'react';
import { useMarketplace } from '@/context/MarketplaceContext';
import ProductCard from '@/components/ProductCard';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';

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
  
  // Simulação de Mais Vendidos (usando isFeatured)
  const featuredProducts = products.filter(p => p.isFeatured);
  
  // Simulação de Novidades (usando os últimos 4 produtos não destacados)
  const newProducts = products.filter(p => !p.isFeatured).slice(0, 4);

  return (
    <div className="space-y-16">
      <HeroBanner />

      {/* Produtos em Destaque / Mais Vendidos */}
      <section>
        <h2 className="text-3xl font-bold mb-6">🔥 Mais Vendidos</h2>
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
      
      {/* Novidades (Usando Carrossel para scroll horizontal) */}
      <section>
        <h2 className="text-3xl font-bold mb-6">✨ Novidades</h2>
        <Carousel
          opts={{
            align: "start",
          }}
          className="w-full"
        >
          <CarouselContent className="-ml-4">
            {newProducts.map((product) => (
              <CarouselItem key={product.id} className="pl-4 basis-full sm:basis-1/2 lg:basis-1/3 xl:basis-1/4">
                <ProductCard product={product} />
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious />
          <CarouselNext />
        </Carousel>
      </section>
      
      {/* Promoções / Destaques (Banner Interno) */}
      <section>
        <Card className="bg-secondary p-8 text-center">
          <CardContent className="p-0">
            <h3 className="text-3xl font-bold mb-2 text-secondary-foreground">
              Oferta Especial: 10% OFF em Softwares!
            </h3>
            <p className="text-lg text-muted-foreground mb-4">
              Use o cupom MOZCODES10 na sua próxima compra de Softwares & IA.
            </p>
            <Link to="/category/software-ai">
              <Button size="lg" className="bg-destructive hover:bg-destructive/90">
                Ver Ofertas
              </Button>
            </Link>
          </CardContent>
        </Card>
      </section>
    </div>
  );
};

export default Index;
import React from 'react';
import { useMarketplace } from '@/context/MarketplaceContext';
import ProductCard from '@/components/ProductCard';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { ArrowRight, Tv, Cpu, Gift, Zap } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { cn } from '@/lib/utils';
import { CATEGORIES } from '@/data/mockData';

const HeroBanner = () => (
  <div className="relative bg-primary text-primary-foreground rounded-xl p-8 md:p-16 mb-12 shadow-xl overflow-hidden">
    {/* Adicionando um fundo sutil para estética */}
    <div className="absolute inset-0 opacity-10 bg-cover bg-center" style={{ backgroundImage: 'url(https://picsum.photos/seed/abstract/1200/600)' }}></div>
    
    <div className="relative max-w-3xl mx-auto text-center">
      <h1 className="text-3xl md:text-5xl font-extrabold mb-4 leading-tight">
        MozCodes: Seu Marketplace de Produtos Digitais
      </h1>
      <p className="text-base md:text-xl opacity-90 mb-8">
        Acesse os melhores serviços de streaming, softwares e créditos premium com entrega imediata.
      </p>
      <Link to="/category/streaming">
        <Button variant="secondary" size="lg" className="text-lg font-semibold text-primary hover:bg-secondary/80">
          Explorar Streaming <ArrowRight className="ml-2 h-5 w-5" />
        </Button>
      </Link>
    </div>
  </div>
);

const CategoryCard: React.FC<{ icon: React.ElementType, name: string, slug: string }> = ({ icon: Icon, name, slug }) => (
  <Link to={`/category/${slug}`}>
    <Card className="overflow-hidden shadow-md hover:shadow-lg transition-shadow duration-300 h-full rounded-2xl">
      <CardContent className="p-0 relative">
        {/* Placeholder de Imagem Arredondada */}
        <div className="w-full h-32 bg-gray-200 dark:bg-gray-800 flex items-center justify-center rounded-t-2xl">
          <Icon className="h-10 w-10 text-primary" />
        </div>
        <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/70 to-transparent">
          <span className="text-sm font-semibold text-white">{name}</span>
        </div>
      </CardContent>
    </Card>
  </Link>
);

const Index = () => {
  const { products } = useMarketplace();
  
  // Simulação de Mais Vendidos (usando isFeatured)
  const featuredProducts = products.filter(p => p.isFeatured);
  
  // Simulação de Novidades (usando os últimos 4 produtos não destacados)
  const newProducts = products.filter(p => !p.isFeatured).slice(0, 4);

  return (
    <div className="space-y-16">
      <HeroBanner />

      {/* Navegação por Categorias (GGsel Style Carousel) */}
      <section className="p-4 md:p-6">
        <h2 className="text-2xl md:text-3xl font-bold mb-6 border-l-4 border-primary pl-3">Explorar Categorias</h2>
        <Carousel
          opts={{
            align: "start",
          }}
          className="w-full"
        >
          <CarouselContent className="-ml-4">
            {CATEGORIES.map((category) => (
              <CarouselItem key={category.id} className="pl-4 basis-1/2 sm:basis-1/3 lg:basis-1/5 xl:basis-1/6">
                <CategoryCard 
                  icon={category.icon} 
                  name={category.name} 
                  slug={category.slug} 
                />
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious />
          <CarouselNext />
        </Carousel>
      </section>

      {/* Produtos em Destaque / Sales Leader */}
      <section className="p-4 md:p-6">
        <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl md:text-3xl font-bold border-l-4 border-primary pl-3">🔥 Sales Leader</h2>
            <Link to="/category/streaming" className="text-sm text-primary hover:underline hidden sm:block">
                Ver Todos <ArrowRight className="h-4 w-4 inline ml-1" />
            </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {featuredProducts.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
      
      {/* Promoções / Destaques (Banner Interno) */}
      <section className="p-4 md:p-6">
        <Card className="bg-secondary p-8 text-center border-primary border-2 shadow-lg rounded-2xl">
          <CardContent className="p-0">
            <h3 className="text-2xl md:text-3xl font-bold mb-2 text-secondary-foreground">
              Oferta Especial: 10% OFF em Softwares!
            </h3>
            <p className="text-base md:text-lg text-muted-foreground mb-4">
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
      
      {/* Novidades (Usando Carrossel para scroll horizontal) */}
      <section className="p-4 md:p-6">
        <h2 className="text-2xl md:text-3xl font-bold mb-6 border-l-4 border-primary pl-3">✨ Novidades</h2>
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
    </div>
  );
};

export default Index;
import React from 'react';
import { AspectRatio } from '@/components/ui/aspect-ratio';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface HeroBannerProps {
  title: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  imageUrl: string;
}

const HeroBanner: React.FC<HeroBannerProps> = ({ title, subtitle, ctaText, ctaLink, imageUrl }) => {
  
  // Verifica se a URL da imagem é o placeholder genérico
  const isPlaceholder = imageUrl === '/placeholder.svg';

  return (
    <div className="w-full overflow-hidden rounded-xl shadow-xl">
      {/* Container que define a altura e adiciona o fundo sólido se for placeholder */}
      <div className={cn(
        "relative w-full h-[75vh] lg:h-auto", 
        "lg:aspect-[16/5]",
        isPlaceholder && "bg-primary/20 dark:bg-primary/10" // Fundo sólido se for placeholder
      )}>
        
        {/* Imagem de Fundo */}
        <img
          src={imageUrl}
          alt={title}
          className={cn(
            "absolute inset-0 w-full h-full object-cover",
            isPlaceholder && "opacity-50" // Diminui a opacidade da imagem se for placeholder
          )}
        />
        
        {/* Overlay de Conteúdo com Gradiente */}
        <div className={cn(
            "absolute inset-0 flex items-center p-6 sm:p-10 md:p-16",
            // Gradiente sutil para garantir legibilidade do texto branco
            "bg-gradient-to-r from-black/50 to-transparent" 
        )}>
          <div className="max-w-lg text-white space-y-3">
            <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight">
              {title}
            </h2>
            <p className="text-base sm:text-lg">
              {subtitle}
            </p>
            <Link to={ctaLink}>
              <Button size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground mt-4">
                {ctaText} <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HeroBanner;
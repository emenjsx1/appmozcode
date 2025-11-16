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
  mobileImageUrl: string; // Nova prop para mobile
  desktopImageUrl: string; // Nova prop para desktop
}

const HeroBanner: React.FC<HeroBannerProps> = ({ title, subtitle, ctaText, ctaLink, mobileImageUrl, desktopImageUrl }) => {
  // Verifica se há algum texto para exibir
  const hasText = title || subtitle;
  
  return (
    <div className="w-full overflow-hidden rounded-xl shadow-xl">
      {/* Container que define a proporção: 16/9 no mobile, 3/1 no desktop */}
      <div className={cn(
        "relative w-full aspect-[16/9]", // Proporção 16:9 para mobile (mais compacto)
        "lg:aspect-[3/1]" // Proporção 3:1 para desktop (mais largo e menos alto)
      )}>
        
        {/* Imagem Responsiva usando <picture> */}
        <picture className="absolute inset-0 w-full h-full">
            {/* Desktop Image (3:1) */}
            <source media="(min-width: 1024px)" srcSet={desktopImageUrl} />
            {/* Mobile Image (16:9) */}
            <img
                src={mobileImageUrl}
                alt={title}
                className="w-full h-full object-cover"
            />
        </picture>
        
        {/* Overlay de Conteúdo */}
        <div className={cn(
            "absolute inset-0 flex flex-col justify-end p-6 sm:p-10 md:p-16", // Mantendo o justify-end
            // Gradiente sutil na esquerda para garantir a legibilidade do texto branco
            "bg-gradient-to-r from-black/40 to-transparent" 
        )}>
          <div className="max-w-lg text-white space-y-3 pb-4">
            {title && (
                <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight drop-shadow-lg">
                    {title}
                </h2>
            )}
            {subtitle && (
                <p className="text-base sm:text-lg drop-shadow-md">
                    {subtitle}
                </p>
            )}
            <Link to={ctaLink}>
              <Button size="lg" className={cn("bg-white text-primary hover:bg-gray-100", hasText ? "mt-4" : "mt-0")}>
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
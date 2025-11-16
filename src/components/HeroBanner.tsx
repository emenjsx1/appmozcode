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
  return (
    <div className="w-full overflow-hidden rounded-xl shadow-xl">
      {/* Container que define a proporção: 4/3 no mobile, 16/5 no desktop */}
      <div className={cn(
        "relative w-full aspect-[4/3]", // Proporção 4:3 para mobile (mais horizontal que 16:9)
        "lg:aspect-[16/5]" // Proporção 16:5 para desktop
      )}>
        <img
          src={imageUrl}
          alt={title}
          className="absolute inset-0 w-full h-full object-cover"
        />
        
        {/* Overlay de Conteúdo (agora sem cor de fundo, apenas um gradiente sutil para legibilidade) */}
        <div className={cn(
            "absolute inset-0 flex items-center p-6 sm:p-10 md:p-16",
            // Adicionando um gradiente preto sutil na esquerda para garantir a legibilidade do texto branco
            "bg-gradient-to-r from-black/40 to-transparent" 
        )}>
          <div className="max-w-lg text-white space-y-3">
            <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight drop-shadow-lg">
              {title}
            </h2>
            <p className="text-base sm:text-lg drop-shadow-md">
              {subtitle}
            </p>
            <Link to={ctaLink}>
              <Button size="lg" className="bg-white text-primary hover:bg-gray-100 mt-4">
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
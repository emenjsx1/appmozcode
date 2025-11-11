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
      {/* Container que define a altura: 75vh no mobile, altura automática (baseada em 16/5) no desktop */}
      <div className={cn(
        "relative w-full h-[75vh] lg:h-auto", // h-[75vh] para mobile
        "lg:aspect-[16/5]" // Proporção 16:5 para desktop
      )}>
        <img
          src={imageUrl}
          alt={title}
          className="absolute inset-0 w-full h-full object-cover"
        />
        
        {/* Overlay de Conteúdo */}
        <div className="absolute inset-0 bg-black/40 flex items-center p-6 sm:p-10 md:p-16">
          <div className="max-w-lg text-white space-y-3">
            <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight">
              {title}
            </h2>
            <p className="text-base sm:text-lg hidden md:block">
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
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
      {/* Desktop: 16:5 (3.2) | Mobile: 4:3 (1.33) */}
      <AspectRatio ratio={16 / 5} className="relative">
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
        
        {/* Ajuste de Proporção para Mobile */}
        <style jsx global>{`
          @media (max-width: 767px) {
            .aspect-ratio-box {
              padding-bottom: 75%; /* 4:3 ratio (mais reto/alto) */
            }
          }
        `}</style>
      </AspectRatio>
    </div>
  );
};

export default HeroBanner;
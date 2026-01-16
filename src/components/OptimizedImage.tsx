import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';

interface OptimizedImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  fallback?: string;
  className?: string;
  priority?: boolean;
}

/**
 * OptimizedImage component for mobile performance
 * - Lazy loading by default
 * - WebP support with fallback
 * - Progressive loading with blur placeholder
 */
export const OptimizedImage = ({
  src,
  alt,
  fallback,
  className,
  priority = false,
  ...props
}: OptimizedImageProps) => {
  const [imageSrc, setImageSrc] = useState<string>(fallback || src);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    // Reset state when src changes
    setIsLoading(true);
    setHasError(false);
    setImageSrc(fallback || src);
  }, [src, fallback]);

  const handleLoad = () => {
    setIsLoading(false);
  };

  const handleError = () => {
    setHasError(true);
    setIsLoading(false);
    
    // Try fallback if available
    if (fallback && imageSrc !== fallback) {
      setImageSrc(fallback);
    }
  };

  // Convert to WebP if supported (for URLs that don't already use WebP)
  const getOptimizedSrc = (originalSrc: string): string => {
    // Skip if already WebP or SVG
    if (originalSrc.endsWith('.webp') || originalSrc.endsWith('.svg')) {
      return originalSrc;
    }

    // For external URLs, return as-is (CDN should handle optimization)
    if (originalSrc.startsWith('http')) {
      return originalSrc;
    }

    // For local images, try WebP version
    const webpSrc = originalSrc.replace(/\.(jpg|jpeg|png)$/i, '.webp');
    return webpSrc;
  };

  return (
    <img
      src={getOptimizedSrc(imageSrc)}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      onLoad={handleLoad}
      onError={handleError}
      className={cn(
        'transition-opacity duration-300',
        isLoading && 'opacity-0',
        !isLoading && 'opacity-100',
        hasError && 'bg-muted',
        className
      )}
      {...props}
    />
  );
};

import React from 'react';
import { Helmet } from 'react-helmet-async';

interface SEOProps {
  title: string;
  description?: string;
  pathname?: string;
}

const defaultDescription = "MozCodes: Seu marketplace de produtos digitais em Moçambique. Compre softwares, créditos premium e muito mais com segurança e rapidez.";
const baseUrl = "https://weguvybnxlujnopqrvsd.supabase.co"; // URL base do seu projeto

const SEO: React.FC<SEOProps> = ({ title, description, pathname }) => {
  const fullTitle = `${title} | MOZCODES`;
  const canonicalUrl = `${baseUrl}${pathname || ''}`;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description || defaultDescription} />
      <link rel="canonical" href={canonicalUrl} />
      
      {/* Open Graph / Facebook */}
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description || defaultDescription} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:type" content="website" />
      
      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description || defaultDescription} />
    </Helmet>
  );
};

export default SEO;
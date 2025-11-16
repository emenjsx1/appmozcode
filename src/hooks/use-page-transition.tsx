import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export function usePageTransition() {
  const location = useLocation();
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Simula o início do carregamento ao mudar de rota
    setIsLoading(true);

    // Simula o fim do carregamento após um pequeno delay
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 300); // 300ms de simulação de carregamento

    return () => clearTimeout(timer);
  }, [location.pathname]);

  return isLoading;
}
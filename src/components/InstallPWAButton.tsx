import React from 'react';
import { usePWAInstall } from '@/hooks/use-pwa-install';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import { cn } from '@/lib/utils';

const InstallPWAButton: React.FC = () => {
  const { isAvailable, isInstalled, installPWA } = usePWAInstall();

  if (isInstalled) {
    // Oculta se já estiver instalado
    return null;
  }
  
  if (!isAvailable) {
    // Oculta se o prompt não foi capturado (navegador não suporta ou já foi recusado)
    return null;
  }

  return (
    <div className={cn(
      "fixed bottom-20 right-4 z-50 lg:bottom-4 lg:right-4", // Posição flutuante, acima da BottomNavbar
      "md:static md:p-0 md:flex md:items-center" // Estilo para desktop (se quisermos mostrar no header)
    )}>
      <Button 
        onClick={installPWA} 
        size="sm" 
        className="rounded-full shadow-lg flex items-center space-x-2 p-3 h-auto md:rounded-md md:h-9"
        title="Instalar Aplicativo"
      >
        <Download className="h-5 w-5 md:h-4 md:w-4" />
        <span className="hidden md:inline">Instalar App</span>
      </Button>
    </div>
  );
};

export default InstallPWAButton;
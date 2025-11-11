import React, { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';

// Define o tipo para o evento de instalação adiado
interface BeforeInstallPromptEvent extends Event {
  readonly platforms: Array<string>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed', platform: string }>;
  prompt(): Promise<void>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isAvailable, setIsAvailable] = useState(false);

  // Verifica se o app já está instalado (apenas heurística)
  useEffect(() => {
    if (window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone) {
      setIsInstalled(true);
    }
    
    // Listener para o evento 'appinstalled'
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setIsAvailable(false);
      setDeferredPrompt(null);
      toast.success("MozCodes instalado com sucesso!");
    };

    window.addEventListener('appinstalled', handleAppInstalled);
    return () => window.removeEventListener('appinstalled', handleAppInstalled);
  }, []);

  // Captura o evento beforeinstallprompt
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      
      // Só mostra se não estiver instalado
      if (!isInstalled) {
        setDeferredPrompt(promptEvent);
        setIsAvailable(true);
        console.log("PWA Install Prompt capturado.");
      }
    };

    window.addEventListener('beforeinstallprompt', handler);

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
    };
  }, [isInstalled]);

  const installPWA = useCallback(async () => {
    if (!deferredPrompt) {
      toast.error("A instalação não está disponível no momento ou já foi recusada.");
      return false;
    }

    deferredPrompt.prompt();
    
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
      toast.info("Instalação iniciada...");
      // O evento 'appinstalled' será disparado se for bem-sucedido
    } else {
      toast.info("Instalação cancelada pelo usuário.");
    }

    setDeferredPrompt(null);
    setIsAvailable(false);
    return outcome === 'accepted';
  }, [deferredPrompt]);

  return {
    isAvailable: isAvailable && !isInstalled,
    isInstalled,
    installPWA,
  };
}
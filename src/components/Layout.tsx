import React from "react";
import Header from "./Header";
import BottomNavbar from "./BottomNavbar";
import InstallPWAButton from "./InstallPWAButton";
import PageLoader from "./PageLoader";
import { usePageTransition } from "@/hooks/use-page-transition";
import { useMarketplace } from "@/context/MarketplaceContext"; // Importado

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const isLoadingTransition = usePageTransition(); 
  const { loadingAuth } = useMarketplace(); // Acessando o estado de autenticação
  
  // Se a autenticação ainda estiver carregando, mostramos o loader
  if (loadingAuth) {
      return <PageLoader />;
  }
  
  return (
    <div className="flex flex-col min-h-screen">
      {isLoadingTransition && <PageLoader />} {/* Renderiza o loader da transição */}
      <Header />
      {/* Ajustando o padding superior para compensar o cabeçalho fixo (h-20 mobile + search bar, h-24 desktop + nav) */}
      <main className="flex-grow px-4 md:px-6 py-8 pb-20 lg:pb-8 max-w-screen-2xl mx-auto w-full pt-[70px] lg:pt-[70px]">
        {children}
      </main>
      <InstallPWAButton /> {/* Adicionado o botão de instalação do PWA */}
      <footer className="border-t mt-12 hidden lg:block">
        {/* Rodapé vazio ou para conteúdo futuro */}
      </footer>
      <BottomNavbar />
    </div>
  );
};

export default Layout;
import React from "react";
import Header from "./Header";
import BottomNavbar from "./BottomNavbar";
import QuickCheckoutCTA from "./QuickCheckoutCTA";
import InstallPWAButton from "./InstallPWAButton";
import PageLoader from "./PageLoader";
import { usePageTransition } from "@/hooks/use-page-transition";

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const isLoading = usePageTransition(); // Movido para cá
  
  return (
    <div className="flex flex-col min-h-screen">
      {isLoading && <PageLoader />} {/* Renderiza o loader aqui */}
      <Header />
      {/* Removendo 'container mx-auto' do main para permitir que o conteúdo se estenda, mas mantendo padding responsivo */}
      <main className="flex-grow px-4 md:px-6 py-8 pb-20 lg:pb-8 max-w-screen-2xl mx-auto w-full">
        {children}
      </main>
      <QuickCheckoutCTA />
      <InstallPWAButton /> {/* Adicionado o botão de instalação do PWA */}
      <footer className="border-t mt-12 hidden lg:block">
        {/* Rodapé vazio ou para conteúdo futuro */}
      </footer>
      <BottomNavbar />
    </div>
  );
};

export default Layout;
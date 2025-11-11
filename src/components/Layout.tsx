import React from "react";
import Header from "./Header";
import { MadeWithDyad } from "./made-with-dyad";
import BottomNavbar from "./BottomNavbar";
import QuickCheckoutCTA from "./QuickCheckoutCTA";
import InstallPWAButton from "./InstallPWAButton";

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      {/* Removendo 'container mx-auto' do main para permitir que o conteúdo se estenda, mas mantendo padding responsivo */}
      <main className="flex-grow px-4 md:px-6 py-8 pb-20 lg:pb-8 max-w-screen-2xl mx-auto w-full">
        {children}
      </main>
      <QuickCheckoutCTA />
      <InstallPWAButton /> {/* Adicionado o botão de instalação do PWA */}
      <footer className="border-t mt-12 hidden lg:block">
        <MadeWithDyad />
      </footer>
      <BottomNavbar />
    </div>
  );
};

export default Layout;
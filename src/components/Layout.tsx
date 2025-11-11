import React from "react";
import Header from "./Header";
import { MadeWithDyad } from "./made-with-dyad";
import BottomNavbar from "./BottomNavbar";

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow container mx-auto px-4 md:px-6 py-8 pb-20 lg:pb-8">
        {children}
      </main>
      <footer className="border-t mt-12 hidden lg:block">
        <MadeWithDyad />
      </footer>
      <BottomNavbar />
    </div>
  );
};

export default Layout;
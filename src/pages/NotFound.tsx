import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { useMarketplace } from "@/context/MarketplaceContext";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();
  const { isAdmin } = useMarketplace();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname,
    );
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-background">
      <div className="text-center p-8 bg-card rounded-xl shadow-lg">
        <h1 className="text-6xl font-bold mb-4 text-primary">404</h1>
        <p className="text-xl text-foreground mb-6">Oops! Página não encontrada</p>
        
        <div className="flex flex-col space-y-3 sm:flex-row sm:space-x-3 sm:space-y-0 justify-center">
          <Link to="/">
            <Button variant="outline" className="w-full sm:w-auto">
              Voltar para a Home
            </Button>
          </Link>
          
          {isAdmin && (
            <Link to="/admin/dashboard">
              <Button className="w-full sm:w-auto">
                Ir para o Painel Admin
              </Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default NotFound;
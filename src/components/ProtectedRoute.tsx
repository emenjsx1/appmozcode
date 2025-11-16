import React from "react";
import { Navigate } from "react-router-dom";
import { useMarketplace } from "@/context/MarketplaceContext";
import { toast } from "sonner";
import PageLoader from "@/components/PageLoader"; // Importando o loader

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles: ("user" | "admin" | "seller")[]; // Adicionado 'seller'
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { currentUser, loadingAuth } = useMarketplace(); // Adicionado loadingAuth

  // 1. Se ainda estiver carregando a autenticação, retorne null. 
  // O PageLoader será gerenciado pelo Layout.
  if (loadingAuth) {
    return null; 
  }

  // 2. Se não estiver logado após o carregamento, redirecione
  if (!currentUser) {
    toast.error("Você precisa estar logado para acessar esta página.");
    return <Navigate to="/login" replace />;
  }

  // 3. Se o papel não for permitido, negue o acesso
  if (!allowedRoles.includes(currentUser.role)) {
    toast.error("Acesso negado. Você não tem permissão para ver esta página.");
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
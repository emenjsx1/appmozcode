import React from "react";
import { Navigate } from "react-router-dom";
import { useMarketplace } from "@/context/MarketplaceContext";
import { toast } from "sonner";

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles: ("user" | "admin" | "seller")[]; // Adicionado 'seller'
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { currentUser } = useMarketplace();

  if (!currentUser) {
    toast.error("Você precisa estar logado para acessar esta página.");
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(currentUser.role)) {
    toast.error("Acesso negado. Você não tem permissão para ver esta página.");
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
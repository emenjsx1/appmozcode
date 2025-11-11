import React, { useState } from "react";
import { useMarketplace } from "@/context/MarketplaceContext";
import { useNavigate } from "react-router-dom";
import LoginForm from "@/components/LoginForm";
import SignupForm from "@/components/SignupForm";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { LogIn, UserPlus } from "lucide-react";
import { cn } from "@/lib/utils";

const LoginPage = () => {
  const [isLoginView, setIsLoginView] = useState(true);
  const { currentUser, loadingAuth } = useMarketplace();
  const navigate = useNavigate();

  // 1. Redirecionamento imediato se o usuário estiver logado
  React.useEffect(() => {
    if (currentUser) {
      if (currentUser.role === "admin") {
        navigate("/admin/dashboard", { replace: true });
      } else {
        navigate("/", { replace: true });
      }
    }
  }, [currentUser, navigate]);

  // 2. Exibir loader apenas se estiver carregando a autenticação inicial
  if (loadingAuth) {
    return <div className="flex justify-center items-center min-h-[60vh]">Carregando...</div>;
  }
  
  // Se o usuário estiver logado, mas o useEffect ainda não redirecionou, não renderize o formulário.
  if (currentUser) {
    return null; 
  }

  const handleAuthSuccess = () => {
    // Após o sucesso, o useEffect acima cuidará do redirecionamento.
    // Não precisamos de lógica extra aqui, mas mantemos o onSuccess para clareza.
  };

  return (
    <div className="flex justify-center items-center min-h-[60vh]">
      <div className="w-full max-w-md space-y-4">
        
        {/* Botões de Alternância (Login/Cadastro) */}
        <Card>
          <CardContent className="p-4 flex space-x-2">
            <Button 
              variant={isLoginView ? "default" : "outline"} 
              className={cn("w-1/2", !isLoginView && "bg-secondary hover:bg-secondary/80")}
              onClick={() => setIsLoginView(true)}
            >
              <LogIn className="h-4 w-4 mr-2" /> Login
            </Button>
            <Button 
              variant={!isLoginView ? "default" : "outline"} 
              className={cn("w-1/2", isLoginView && "bg-secondary hover:bg-secondary/80")}
              onClick={() => setIsLoginView(false)}
            >
              <UserPlus className="h-4 w-4 mr-2" /> Criar Conta
            </Button>
          </CardContent>
        </Card>

        {/* Formulário Ativo */}
        {isLoginView ? (
          <LoginForm onSuccess={handleAuthSuccess} />
        ) : (
          <SignupForm onSuccess={handleAuthSuccess} />
        )}
      </div>
    </div>
  );
};

export default LoginPage;
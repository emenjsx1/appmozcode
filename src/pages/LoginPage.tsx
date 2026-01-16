import React, { useState } from "react";
import { useMarketplace } from "@/context/MarketplaceContext";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import LoginForm from "@/components/LoginForm";
import SignupForm from "@/components/SignupForm";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { LogIn, UserPlus } from "lucide-react";
import { cn } from "@/lib/utils";

const LoginPage = () => {
  const [searchParams] = useSearchParams();
  const isReferral = searchParams.get('ref') !== null;
  
  // Define o estado inicial: Cadastro se houver 'ref', caso contrário, Login.
  const [isLoginView, setIsLoginView] = useState(!isReferral);
  
  const { currentUser, loadingAuth } = useMarketplace();
  const navigate = useNavigate();

  // 1. Redirecionamento automático se o usuário JÁ estiver logado
  React.useEffect(() => {
    console.log('[LOGIN PAGE] currentUser changed:', currentUser ? 'HAS USER' : 'NO USER', currentUser?.role);
    if (currentUser) {
      const targetPath = currentUser.role === "admin" ? "/admin/dashboard" : "/";
      console.log('[LOGIN PAGE] Redirecting to:', targetPath);
      navigate(targetPath, { replace: true });
    }
  }, [currentUser, navigate]);

  // 2. Função de sucesso chamada pelos formulários
  const handleAuthSuccess = (role: 'user' | 'admin') => {
    // Esta função é chamada APÓS o login/signup ser bem-sucedido no Supabase.
    // Força o redirecionamento imediatamente
    const targetPath = role === "admin" ? "/admin/dashboard" : "/";
    
    // Redireciona imediatamente
    navigate(targetPath, { replace: true });
  };

  // 3. Exibir loader apenas se estiver carregando a autenticação inicial
  if (loadingAuth) {
    return <div className="flex justify-center items-center min-h-[60vh]">Carregando...</div>;
  }
  
  // Se o usuário estiver logado, mas o useEffect ainda não redirecionou, não renderize o formulário.
  if (currentUser) {
    return null; 
  }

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
          <>
            <LoginForm onSuccess={handleAuthSuccess} />
            <div className="text-center">
              <Link to="/forgot-password" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                Esqueceu a senha?
              </Link>
            </div>
          </>
        ) : (
          <SignupForm onSuccess={handleAuthSuccess} />
        )}
      </div>
    </div>
  );
};

export default LoginPage;
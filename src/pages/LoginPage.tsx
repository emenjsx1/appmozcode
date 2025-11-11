import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useMarketplace } from "@/context/MarketplaceContext";
import { useNavigate } from "react-router-dom";
import { loginWithEmail, signupWithEmail } from "@/utils/auth";
import { toast } from "sonner";

const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  
  const { currentUser, loadingAuth, refetchAllData } = useMarketplace();
  const navigate = useNavigate();

  React.useEffect(() => {
    if (currentUser) {
      // Redirecionamento imediato após o login
      if (currentUser.role === "admin") {
        navigate("/admin/dashboard", { replace: true });
      } else {
        navigate("/", { replace: true });
      }
    }
  }, [currentUser, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      if (isLogin) {
        await loginWithEmail(email, password);
      } else {
        if (!name) {
          toast.error("Por favor, insira seu nome.");
          setIsLoading(false);
          return;
        }
        await signupWithEmail(email, password, name);
      }
      
      // Força a revalidação dos dados do usuário no contexto após o sucesso da autenticação
      // Isso garante que o currentUser seja atualizado rapidamente, acionando o useEffect.
      refetchAllData(); 

    } catch (error) {
      // Error handled by auth.ts
    } finally {
      setIsLoading(false);
    }
  };

  if (loadingAuth || currentUser) {
    // Evita que o formulário pisque enquanto o estado de autenticação está sendo resolvido
    return <div className="flex justify-center items-center min-h-[60vh]">Carregando...</div>;
  }

  return (
    <div className="flex justify-center items-center min-h-[60vh]">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl text-center">{isLogin ? "Acesse sua Conta" : "Crie sua Conta"}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="name">Nome Completo</Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="Seu Nome"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                placeholder="********"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? (isLogin ? "Entrando..." : "Criando Conta...") : (isLogin ? "Entrar" : "Criar Conta")}
            </Button>
            <p className="text-sm text-center text-muted-foreground pt-2">
              {isLogin ? "Não tem uma conta?" : "Já tem uma conta?"}{" "}
              <Button 
                type="button" 
                variant="link" 
                onClick={() => setIsLogin(!isLogin)}
                className="p-0 h-auto"
              >
                {isLogin ? "Cadastre-se" : "Fazer Login"}
              </Button>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default LoginPage;
import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useMarketplace } from "@/context/MarketplaceContext";
import { loginWithEmail } from "@/utils/auth";
import { supabase } from "@/integrations/supabase/client";

interface LoginFormProps {
  onSuccess: (role: 'user' | 'admin') => void;
}

const LoginForm: React.FC<LoginFormProps> = ({ onSuccess }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  
  const { refetchAllData } = useMarketplace();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      await loginWithEmail(email, password);
      
      // Após o login, buscamos a sessão para obter o ID do usuário
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session) {
        // Buscamos o perfil para obter a função (role)
        const { data: profileData } = await supabase
          .from('users_profiles')
          .select('role')
          .eq('auth_uid', session.user.id)
          .single();
          
        const role = (profileData?.role || 'user') as 'user' | 'admin';
        
        refetchAllData(); 
        onSuccess(role);
      } else {
        // Se não houver sessão, algo deu errado, mas o loginWithEmail já deu toast.
        throw new Error("Falha ao obter sessão após login.");
      }
      
    } catch (error) {
      // Error handled by auth.ts
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-2xl text-center">Acesse sua Conta</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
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
            {isLoading ? "Entrando..." : "Entrar"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default LoginForm;
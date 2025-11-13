import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useMarketplace } from "@/context/MarketplaceContext";
import { signupWithEmail } from "@/utils/auth";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { sendEmailNotification } from "@/utils/email"; // Importado

interface SignupFormProps {
  onSuccess: (role: 'user' | 'admin') => void;
}

const SignupForm: React.FC<SignupFormProps> = ({ onSuccess }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  
  const { refetchAllData } = useMarketplace();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    if (!name) {
      toast.error("Por favor, insira seu nome.");
      setIsLoading(false);
      return;
    }
    
    try {
      await signupWithEmail(email, password, name);
      
      // Após o signup, o usuário deve estar logado (se não for necessário email verification)
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session) {
        // 1. Envio do E-mail de Boas-Vindas
        await sendEmailNotification({
            type: 'welcome_signup',
            data: {
                customerName: name,
                loginLink: window.location.origin + '/login',
            },
            recipientEmail: email,
        });
        
        // O novo usuário é sempre 'user' por padrão (ver handle_new_user function)
        refetchAllData(); 
        onSuccess('user');
      } else {
        // Se for necessário confirmação por email, o usuário não estará logado imediatamente.
        onSuccess('user');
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
        <CardTitle className="text-2xl text-center">Crie sua Conta</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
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
            {isLoading ? "Criando Conta..." : "Criar Conta"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default SignupForm;
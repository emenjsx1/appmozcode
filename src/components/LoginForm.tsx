import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useMarketplace } from "@/context/MarketplaceContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { Fingerprint } from "lucide-react";
import {
  authenticateWithBiometrics,
  checkBiometricAvailability,
  NativeFeatureException,
  NativeFeatureError,
} from "@/services/nativeFeatures";
import { isRunningInApp } from "@/utils/platform";
import { Preferences } from "@capacitor/preferences";

interface LoginFormProps {
  onSuccess: (role: 'user' | 'admin') => void;
}

const LoginForm: React.FC<LoginFormProps> = ({ onSuccess }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [savedCredentials, setSavedCredentials] = useState<{ email: string; password: string } | null>(null);
  
  const { refetchAllData } = useMarketplace();
  const navigate = useNavigate();
  const isNativeApp = isRunningInApp();

  // Check biometric availability and saved credentials on mount
  useEffect(() => {
    const checkBiometric = async () => {
      if (!isNativeApp) return;

      try {
        const availability = await checkBiometricAvailability();
        setBiometricAvailable(availability.isAvailable);

        if (availability.isAvailable) {
          // Check if user has saved credentials
          const { value: savedEmail } = await Preferences.get({ key: 'biometric_email' });
          const { value: savedPassword } = await Preferences.get({ key: 'biometric_password' });

          if (savedEmail && savedPassword) {
            setSavedCredentials({ email: savedEmail, password: savedPassword });
          }
        }
      } catch (error) {
        console.error('Error checking biometric availability:', error);
      }
    };

    checkBiometric();
  }, [isNativeApp]);

  const handleBiometricLogin = async () => {
    if (!savedCredentials) {
      toast.error('Nenhuma credencial salva para login biométrico');
      return;
    }

    try {
      const authenticated = await authenticateWithBiometrics({
        reason: 'Autentique-se para fazer login',
        title: 'Login Biométrico',
        subtitle: 'Use sua biometria para acessar sua conta',
      });

      if (authenticated) {
        setIsLoading(true);
        // Use saved credentials to login
        const { data, error } = await supabase.auth.signInWithPassword({
          email: savedCredentials.email,
          password: savedCredentials.password,
        });

        if (error) {
          toast.error('Erro ao fazer login: ' + error.message);
          setIsLoading(false);
          return;
        }

        if (!data.session || !data.user) {
          toast.error('Falha ao criar sessão. Tente novamente.');
          setIsLoading(false);
          return;
        }

        toast.success('Login realizado com sucesso!');

        // Fetch profile
        const { data: profileData } = await supabase
          .from('users_profiles')
          .select('role, full_name, email, id, auth_uid')
          .eq('auth_uid', data.user.id)
          .single();

        const role = (profileData?.role || 'user') as 'user' | 'admin';

        await refetchAllData();
        await new Promise(resolve => setTimeout(resolve, 500));

        const targetPath = role === 'admin' ? '/admin/dashboard' : '/';
        onSuccess(role);

        setTimeout(() => {
          navigate(targetPath, { replace: true });
        }, 100);
      }
    } catch (error) {
      if (error instanceof NativeFeatureException) {
        if (error.code === NativeFeatureError.USER_CANCELLED) {
          // User cancelled, no need to show error
        } else if (error.code === NativeFeatureError.BIOMETRIC_FAILED) {
          toast.error('Autenticação biométrica falhou. Tente novamente.');
        } else if (error.code === NativeFeatureError.BIOMETRIC_LOCKED_OUT) {
          toast.error('Muitas tentativas falhadas. Use sua senha para fazer login.');
        } else {
          toast.error('Erro na autenticação biométrica: ' + error.message);
        }
      } else {
        toast.error('Erro ao fazer login com biometria');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const saveBiometricCredentials = async (email: string, password: string) => {
    try {
      await Preferences.set({ key: 'biometric_email', value: email });
      await Preferences.set({ key: 'biometric_password', value: password });
      setSavedCredentials({ email, password });
    } catch (error) {
      console.error('Error saving biometric credentials:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      
      if (error) {
        if (error.message.includes('Invalid login credentials')) {
          toast.error("Credenciais inválidas. Verifique seu e-mail e senha.");
        } else {
          toast.error("Erro ao fazer login: " + error.message);
        }
        setIsLoading(false);
        return;
      }
      
      if (!data.session || !data.user) {
        toast.error("Falha ao criar sessão. Tente novamente.");
        setIsLoading(false);
        return;
      }
      
      // Toast de sucesso
      toast.success("Login realizado com sucesso!");
      
      // Save credentials for biometric login if available
      if (isNativeApp && biometricAvailable) {
        await saveBiometricCredentials(email, password);
      }
      
      // Busca o perfil imediatamente
      console.log('[LOGIN FORM] Buscando perfil para:', data.user.id);
      const { data: profileData, error: profileError } = await supabase
        .from('users_profiles')
        .select('role, full_name, email, id, auth_uid')
        .eq('auth_uid', data.user.id)
        .single();
      
      if (profileError) {
        console.error("[LOGIN FORM] Erro ao buscar perfil:", profileError);
        console.error("[LOGIN FORM] Detalhes do erro:", {
          message: profileError.message,
          code: profileError.code,
          details: profileError.details,
          hint: profileError.hint
        });
        // Continua mesmo se não conseguir buscar o perfil
      } else {
        console.log("[LOGIN FORM] Perfil encontrado:", profileData);
      }
      
      const role = (profileData?.role || 'user') as 'user' | 'admin';
      
      // Força a atualização do contexto chamando refetchAllData
      await refetchAllData();
      
      // Aguarda um pouco para o contexto atualizar
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Redireciona diretamente se o onSuccess não funcionar
      const targetPath = role === "admin" ? "/admin/dashboard" : "/";
      
      // Chama onSuccess que vai redirecionar
      onSuccess(role);
      
      // Fallback: redireciona diretamente após um pequeno delay
      setTimeout(() => {
        navigate(targetPath, { replace: true });
      }, 100);
      
    } catch (error) {
      console.error("Erro no login:", error);
      toast.error("Erro ao fazer login. Tente novamente.");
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
        {isNativeApp && biometricAvailable && savedCredentials && (
          <div className="mb-4">
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleBiometricLogin}
              disabled={isLoading}
            >
              <Fingerprint className="h-5 w-5 mr-2" />
              Login com Biometria
            </Button>
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">Ou</span>
              </div>
            </div>
          </div>
        )}
        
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
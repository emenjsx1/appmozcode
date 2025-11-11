import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const loginWithEmail = async (email: string, password: string) => {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  
  if (error) {
    if (error.message.includes('Invalid login credentials')) {
      toast.error("Credenciais inválidas. Verifique seu e-mail e senha.");
    } else {
      toast.error("Erro ao fazer login: " + error.message);
    }
    throw error;
  }
  toast.success("Login realizado com sucesso!");
};

export const signupWithEmail = async (email: string, password: string, name: string) => {
  // Supabase Auth doesn't directly support 'name' in signup, but we can pass it via options
  const { data, error } = await supabase.auth.signUp({ 
    email, 
    password,
    options: {
      data: {
        name: name, // This will be available in the auth.users metadata
      }
    }
  });
  
  if (error) {
    toast.error("Erro ao criar conta: " + error.message);
    throw error;
  }
  
  if (data.user && data.session) {
    toast.success("Conta criada com sucesso! Você está logado.");
  } else {
    toast.info("Conta criada. Verifique seu e-mail para confirmar o cadastro.");
  }
};

export const logout = async () => {
  const { error } = await supabase.auth.signOut();
  if (error) {
    toast.error("Erro ao sair: " + error.message);
    throw error;
  }
  toast.info("Você saiu da sua conta.");
};
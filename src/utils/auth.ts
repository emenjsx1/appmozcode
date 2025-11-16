import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { getAffiliateAuthUidByCode } from "./affiliate"; // Importado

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
  // Tenta obter o código de afiliado (friendly code) do localStorage
  const affiliateCode = localStorage.getItem("referrer_id");
  
  const optionsData: Record<string, any> = {
    name: name, // This will be available in the auth.users metadata
  };
  
  if (affiliateCode) {
    // NOVO: Converte o código amigável para o auth_uid do afiliado
    const referrerAuthUid = await getAffiliateAuthUidByCode(affiliateCode);
    
    if (referrerAuthUid) {
        // Passa o auth_uid do afiliado para o metadata
        optionsData.referrer_id = referrerAuthUid; 
        console.log(`Referral tracked: Code ${affiliateCode} mapped to UID ${referrerAuthUid}`);
    } else {
        console.warn(`Referral code ${affiliateCode} not found or inactive.`);
    }
  }
  
  const { data, error } = await supabase.auth.signUp({ 
    email, 
    password,
    options: {
      data: optionsData
    }
  });
  
  if (error) {
    toast.error("Erro ao criar conta: " + error.message);
    throw error;
  }
  
  if (data.user && data.session) {
    // Limpa o referrer_id do localStorage após o registro bem-sucedido
    localStorage.removeItem("referrer_id");
    toast.success("Conta criada com sucesso! Você está logado.");
  } else {
    toast.info("Conta criada. Verifique seu e-mail para confirmar o cadastro.");
  }
};

export const resetPassword = async (email: string) => {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/update-password`, // Redireciona para uma nova página de atualização
  });
  
  if (error) {
    toast.error("Erro ao solicitar redefinição: " + error.message);
    throw error;
  }
  
  toast.success("Link de redefinição enviado!", {
    description: "Verifique sua caixa de entrada (e spam) para o link de redefinição de senha.",
    duration: 8000,
  });
};

export const logout = async () => {
  const { error } = await supabase.auth.signOut();
  
  // Ignoramos o erro 'Auth session missing!' (400) pois o objetivo é sair de qualquer forma.
  if (error && !error.message.includes('Auth session missing!')) {
    toast.error("Erro ao sair: " + error.message);
    throw error;
  }
  
  // Se não houver erro ou se for o erro de sessão ausente, consideramos o logout bem-sucedido.
  toast.info("Você saiu da sua conta.");
};
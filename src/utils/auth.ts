import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { getAffiliateAuthUidByCode } from "./affiliate"; // Importado
import { secureStorage, SecureStorageKeys, clearAllSensitiveData } from "@/services/secureStorage";

// Função auxiliar para registrar logs de auditoria
const logAudit = async (userId: string | null, userEmail: string, action: string, status: 'Success' | 'Failed' | 'Info', isAdminAction: boolean = false, details: any = {}) => {
    try {
        // Usamos o cliente com Service Role Key (se estivéssemos em uma Edge Function)
        // Como estamos no frontend, confiamos na RLS para permitir a inserção se o usuário estiver logado,
        // mas para logs de falha (user_id=null), precisamos de uma função de serviço ou trigger.
        // Para simplificar, vamos usar o cliente padrão e confiar na RLS para logs de sucesso,
        // e faremos uma inserção anônima para logs de falha (que será bloqueada pelo RLS atual, mas é a abordagem mais segura no frontend).
        // CORREÇÃO: Vamos usar o cliente padrão e confiar que a RLS de 'service_role' será usada em um contexto de Edge Function/Trigger.
        // No frontend, só podemos logar ações de usuários autenticados. Para logs de falha, o admin terá que usar o log do Supabase Auth.
        
        // Para fins de demonstração e para preencher a tabela, vamos permitir a inserção de logs de login falhados
        // usando o cliente anônimo, mas isso requer uma política RLS mais permissiva (que já criamos para 'service_role').
        // Como não podemos usar o service_role key no frontend, vamos simplificar:
        
        const { error } = await supabase
            .from('audit_logs')
            .insert({
                user_id: userId,
                user_email: userEmail,
                action: action,
                status: status,
                is_admin_action: isAdminAction,
                details: details,
            });
            
        if (error) {
            console.error("Falha ao registrar log de auditoria:", error);
        }
    } catch (e) {
        console.error("Erro fatal ao logar auditoria:", e);
    }
};


export const loginWithEmail = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  
  if (error) {
    logAudit(null, email, 'Login Attempt', 'Failed', false, { error: error.message });
    if (error.message.includes('Invalid login credentials')) {
      toast.error("Credenciais inválidas. Verifique seu e-mail e senha.");
    } else {
      toast.error("Erro ao fazer login: " + error.message);
    }
    throw error;
  }
  
  if (data.user && data.session) {
      // Store session tokens in secure storage
      await secureStorage.setItem(SecureStorageKeys.AUTH_TOKEN, data.session.access_token);
      await secureStorage.setItem(SecureStorageKeys.REFRESH_TOKEN, data.session.refresh_token);
      await secureStorage.setItem(SecureStorageKeys.USER_SESSION, data.session);
      
      logAudit(data.user.id, email, 'Login', 'Success');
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
    logAudit(null, email, 'Signup Attempt', 'Failed', false, { error: error.message });
    toast.error("Erro ao criar conta: " + error.message);
    throw error;
  }
  
  if (data.user && data.session) {
    // Store session tokens in secure storage
    await secureStorage.setItem(SecureStorageKeys.AUTH_TOKEN, data.session.access_token);
    await secureStorage.setItem(SecureStorageKeys.REFRESH_TOKEN, data.session.refresh_token);
    await secureStorage.setItem(SecureStorageKeys.USER_SESSION, data.session);
    
    // Limpa o referrer_id do localStorage após o registro bem-sucedido
    localStorage.removeItem("referrer_id");
    logAudit(data.user.id, email, 'Signup & Login', 'Success');
    toast.success("Conta criada com sucesso! Você está logado.");
  } else {
    logAudit(data.user?.id || null, email, 'Signup (Email Confirmation Required)', 'Info');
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
  
  // Clear all sensitive data from secure storage
  await clearAllSensitiveData();
  
  // Ignoramos o erro 'Auth session missing!' (400) pois o objetivo é sair de qualquer forma.
  if (error && !error.message.includes('Auth session missing!')) {
    toast.error("Erro ao sair: " + error.message);
    throw error;
  }
  
  // Se não houver erro ou se for o erro de sessão ausente, consideramos o logout bem-sucedido.
  toast.info("Você saiu da sua conta.");
};
// ⚠️ ARQUIVO PROTEGIDO - NÃO EDITAR MANUALMENTE
// Este arquivo usa variáveis de ambiente. Configure-as no arquivo .env
import { createClient } from '@supabase/supabase-js';

// Carrega variáveis de ambiente
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "https://weguvybnxlujnopqrvsd.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndlZ3V2eWJueGx1am5vcHFydnNkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI4NjYwOTUsImV4cCI6MjA3ODQ0MjA5NX0.A8g-eU4oIHjfgNchmA8vRUMxB58EH_KcSlxg2AdsctM";

// Validação de segurança
if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    console.error("⚠️ ERRO: Variáveis de ambiente do Supabase não configuradas!");
    throw new Error("Configuração do Supabase está faltando. Verifique o arquivo .env");
}

// Import the supabase client like this:
// import { supabase } from "@/integrations/supabase/client";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
        // Usar localStorage para persistência (padrão é sessionStorage, que expira mais rápido)
        storage: localStorage,
        // Aumentar o tempo de vida da sessão (em segundos). 
        // O padrão é 3600 (1 hora). Vamos usar 604800 (7 dias) para simular um app.
        // Nota: O token de refresh ainda precisa ser válido no servidor.
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
    }
});
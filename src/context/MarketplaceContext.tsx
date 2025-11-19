import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { createClient } from '@supabase/supabase-js';
import { Database } from '@/types/supabase';
import { Product, UserProfile, Order, Favorite, Affiliate, Ticket, Message } from '@/types/data';
import { toast } from 'sonner';

// Configuração do Supabase
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// CRITICAL FIX: Verifica se as variáveis de ambiente estão carregadas
if (!supabaseUrl || !supabaseAnonKey) {
    const missingVars = [];
    if (!supabaseUrl) missingVars.push('VITE_SUPABASE_URL');
    if (!supabaseAnonKey) missingVars.push('VITE_SUPABASE_ANON_KEY');
    
    const errorMessage = `Erro de Configuração: As seguintes variáveis de ambiente do Supabase estão faltando ou vazias: ${missingVars.join(', ')}. 
    Verifique seu arquivo .env.local e reinicie o servidor de desenvolvimento.`;
    
    console.error(errorMessage);
    // Lança um erro para interromper a execução e forçar a correção
    throw new Error(errorMessage);
}

const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);

// Tipos de dados do contexto
interface MarketplaceContextType {
// ... (restante do código do contexto)
import { supabase } from "@/integrations/supabase/client";

/**
 * Busca o auth_uid de um afiliado a partir do seu código amigável.
 * @param affiliateCode O código de afiliado (ex: JOAOSILVA123).
 * @returns O auth_uid do afiliado ou null se não for encontrado.
 */
export const getAffiliateAuthUidByCode = async (affiliateCode: string): Promise<string | null> => {
    if (!affiliateCode) return null;

    const { data, error } = await supabase
        .from('affiliates')
        .select('user_id')
        .eq('code', affiliateCode.toUpperCase())
        .eq('is_active', true)
        .single();

    if (error && error.code !== 'PGRST116') {
        console.error("Erro ao buscar afiliado por código:", error);
        return null;
    }

    return data?.user_id || null;
};
-- Corrige recursão infinita nas políticas RLS de users_profiles
-- O problema é que a política tenta ler users_profiles para verificar se é admin,
-- o que causa recursão infinita.

-- 1. Cria função auxiliar SECURITY DEFINER que bypassa RLS para verificar role
CREATE OR REPLACE FUNCTION is_user_admin(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT;
BEGIN
  -- Bypassa RLS usando SECURITY DEFINER e leitura direta
  SELECT role INTO v_role
  FROM users_profiles
  WHERE auth_uid = p_user_id
  LIMIT 1;
  
  RETURN COALESCE(v_role = 'admin', false);
END;
$$;

COMMENT ON FUNCTION is_user_admin(UUID) IS 
'Verifica se um usuário é admin sem causar recursão RLS. Usa SECURITY DEFINER para bypassar políticas.';

-- 2. Remove a política problemática
DROP POLICY IF EXISTS "Afiliados podem ver seus próprios referidos" ON users_profiles;

-- 3. Cria nova política sem recursão
CREATE POLICY "Afiliados podem ver seus próprios referidos"
ON users_profiles
FOR SELECT
USING (
  -- Permite ver se o usuário logado é o referrer_id deste perfil
  auth.uid() = referrer_id
  OR
  -- Permite que admins vejam tudo (usa função que bypassa RLS)
  is_user_admin(auth.uid())
  OR
  -- Permite que o próprio usuário veja seu próprio perfil
  auth.uid() = auth_uid
);

COMMENT ON POLICY "Afiliados podem ver seus próprios referidos" ON users_profiles IS 
'Permite que afiliados vejam os perfis dos usuários que se cadastraram usando seu link de referência (referrer_id). Corrigido para evitar recursão infinita.';




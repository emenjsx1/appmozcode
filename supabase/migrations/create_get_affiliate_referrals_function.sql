-- Função RPC para buscar referidos de um afiliado
-- Esta função permite que afiliados vejam seus próprios referidos mesmo se a RLS estiver bloqueando

CREATE OR REPLACE FUNCTION get_affiliate_referrals(p_affiliate_id UUID)
RETURNS TABLE (
  id UUID,
  auth_uid UUID,
  full_name TEXT,
  email TEXT,
  phone TEXT,
  role TEXT,
  avatar_url TEXT,
  payment_number TEXT,
  created_at TIMESTAMPTZ,
  referrer_id UUID
)
LANGUAGE plpgsql
SECURITY DEFINER -- Permite que a função execute com privilégios do criador
AS $$
BEGIN
  -- Verifica se o usuário logado é o afiliado ou é admin
  -- Usa função auxiliar is_user_admin para evitar recursão RLS
  IF auth.uid() = p_affiliate_id OR is_user_admin(auth.uid()) THEN
    RETURN QUERY
    SELECT 
      up.id,
      up.auth_uid,
      up.full_name,
      up.email,
      up.phone,
      up.role,
      up.avatar_url,
      up.payment_number,
      up.created_at,
      up.referrer_id
    FROM users_profiles up
    WHERE up.referrer_id = p_affiliate_id
    ORDER BY up.created_at DESC;
  ELSE
    -- Retorna vazio se o usuário não tiver permissão
    RETURN;
  END IF;
END;
$$;

-- Comentário explicativo
COMMENT ON FUNCTION get_affiliate_referrals(UUID) IS 
'Permite que afiliados vejam os usuários que se cadastraram usando seu link. Retorna apenas se o usuário logado for o afiliado ou um admin.';


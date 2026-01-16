-- Política RLS para permitir que afiliados vejam seus próprios referidos
-- Esta política permite que um usuário veja os perfis de usuários que têm seu auth_uid como referrer_id

-- Primeiro, vamos garantir que a política existe e está ativa
-- Se já existir, vamos recriá-la

-- Remove a política antiga se existir
DROP POLICY IF EXISTS "Afiliados podem ver seus próprios referidos" ON users_profiles;

-- Cria a política que permite que um afiliado veja os usuários que ele referiu
CREATE POLICY "Afiliados podem ver seus próprios referidos"
ON users_profiles
FOR SELECT
USING (
  -- Permite ver se o usuário logado é o referrer_id deste perfil
  auth.uid() = referrer_id
  OR
  -- Permite que admins vejam tudo
  EXISTS (
    SELECT 1 FROM users_profiles
    WHERE auth_uid = auth.uid()
    AND role = 'admin'
  )
  OR
  -- Permite que o próprio usuário veja seu próprio perfil
  auth.uid() = auth_uid
);

-- Comentário explicativo
COMMENT ON POLICY "Afiliados podem ver seus próprios referidos" ON users_profiles IS 
'Permite que afiliados vejam os perfis dos usuários que se cadastraram usando seu link de referência (referrer_id)';




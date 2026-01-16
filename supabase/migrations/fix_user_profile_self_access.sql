-- Corrige o problema de usuários não conseguirem ver seu próprio perfil após login
-- Esta política garante que qualquer usuário autenticado possa ver seu próprio perfil

-- Remove políticas antigas que podem estar bloqueando
DROP POLICY IF EXISTS "Users can view own profile" ON users_profiles;
DROP POLICY IF EXISTS "Usuários podem ver seu próprio perfil" ON users_profiles;

-- Cria política que permite que usuários vejam seu próprio perfil
CREATE POLICY "Usuários podem ver seu próprio perfil"
ON users_profiles
FOR SELECT
USING (
  -- Permite que o usuário veja seu próprio perfil
  auth.uid() = auth_uid
);

COMMENT ON POLICY "Usuários podem ver seu próprio perfil" ON users_profiles IS 
'Permite que qualquer usuário autenticado veja seu próprio perfil. Esta é uma política básica necessária para o login funcionar.';

-- Verifica se RLS está habilitado
ALTER TABLE users_profiles ENABLE ROW LEVEL SECURITY;




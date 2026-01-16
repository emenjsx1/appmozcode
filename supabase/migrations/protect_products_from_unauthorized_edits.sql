-- Proteção RLS para evitar edição não autorizada de produtos
-- Apenas admins podem editar produtos

-- Remove políticas antigas se existirem
DROP POLICY IF EXISTS "Apenas admins podem editar produtos" ON products;
DROP POLICY IF EXISTS "Apenas admins podem inserir produtos" ON products;
DROP POLICY IF EXISTS "Apenas admins podem deletar produtos" ON products;

-- Política para SELECT (todos podem ver produtos ativos)
CREATE POLICY "Usuários podem ver produtos ativos"
ON products
FOR SELECT
USING (
    status = 'Active' 
    OR 
    EXISTS (
        SELECT 1 FROM users_profiles
        WHERE auth_uid = auth.uid()
        AND role = 'admin'
    )
);

-- Política para INSERT (apenas admins)
CREATE POLICY "Apenas admins podem inserir produtos"
ON products
FOR INSERT
WITH CHECK (
    EXISTS (
        SELECT 1 FROM users_profiles
        WHERE auth_uid = auth.uid()
        AND role = 'admin'
    )
);

-- Política para UPDATE (apenas admins)
CREATE POLICY "Apenas admins podem editar produtos"
ON products
FOR UPDATE
USING (
    EXISTS (
        SELECT 1 FROM users_profiles
        WHERE auth_uid = auth.uid()
        AND role = 'admin'
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM users_profiles
        WHERE auth_uid = auth.uid()
        AND role = 'admin'
    )
);

-- Política para DELETE (apenas admins)
CREATE POLICY "Apenas admins podem deletar produtos"
ON products
FOR DELETE
USING (
    EXISTS (
        SELECT 1 FROM users_profiles
        WHERE auth_uid = auth.uid()
        AND role = 'admin'
    )
);

-- Garante que RLS está habilitado
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

COMMENT ON POLICY "Apenas admins podem editar produtos" ON products IS 
'Protege produtos contra edição não autorizada. Apenas usuários com role=admin podem modificar produtos.';



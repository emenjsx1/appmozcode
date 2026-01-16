-- ============================================
-- QUERIES PARA VERIFICAR REFERIDOS DOS AFILIADOS
-- Execute estas queries no SQL Editor do Supabase para verificar os dados
-- ============================================

-- ============================================
-- QUERY 1: Contagem de referidos por afiliado (RESUMO)
-- ============================================
-- Mostra quantos referidos cada afiliado tem
SELECT 
    a.id AS affiliate_id,
    a.code AS affiliate_code,
    up.full_name AS affiliate_name,
    up.email AS affiliate_email,
    COUNT(up_ref.id) AS total_referidos
FROM 
    affiliates a
    INNER JOIN users_profiles up ON a.user_id = up.auth_uid
    LEFT JOIN users_profiles up_ref ON up_ref.referrer_id = a.user_id
WHERE 
    a.is_active = true
GROUP BY 
    a.id, a.code, up.full_name, up.email
ORDER BY 
    total_referidos DESC, up.full_name;

-- ============================================
-- QUERY 2: Detalhes completos de referidos por afiliado
-- ============================================
-- Mostra a lista completa de referidos de cada afiliado
SELECT 
    a.code AS affiliate_code,
    up_affiliate.full_name AS affiliate_name,
    up_affiliate.email AS affiliate_email,
    up_referral.full_name AS referral_name,
    up_referral.email AS referral_email,
    up_referral.created_at AS referral_registered_date,
    up_referral.auth_uid AS referral_auth_uid
FROM 
    affiliates a
    INNER JOIN users_profiles up_affiliate ON a.user_id = up_affiliate.auth_uid
    INNER JOIN users_profiles up_referral ON up_referral.referrer_id = a.user_id
WHERE 
    a.is_active = true
ORDER BY 
    a.code, up_referral.created_at DESC;

-- ============================================
-- QUERY 3: Verificar um afiliado específico (use o ID do usuário)
-- ============================================
-- Substitua '3d03211f-d2db-4a90-aa52-9bf9627affb1' pelo auth_uid do afiliado que você quer verificar
SELECT 
    a.code AS affiliate_code,
    up_affiliate.full_name AS affiliate_name,
    COUNT(up_referral.id) AS total_referidos,
    ARRAY_AGG(up_referral.full_name ORDER BY up_referral.created_at DESC) AS nomes_referidos
FROM 
    affiliates a
    INNER JOIN users_profiles up_affiliate ON a.user_id = up_affiliate.auth_uid
    LEFT JOIN users_profiles up_referral ON up_referral.referrer_id = a.user_id
WHERE 
    a.user_id = '3d03211f-d2db-4a90-aa52-9bf9627affb1'  -- SUBSTITUA PELO ID DO AFILIADO
    AND a.is_active = true
GROUP BY 
    a.id, a.code, up_affiliate.full_name;

-- ============================================
-- QUERY 4: Lista detalhada de referidos de um afiliado específico
-- ============================================
-- Substitua '3d03211f-d2db-4a90-aa52-9bf9627affb1' pelo auth_uid do afiliado
SELECT 
    up_referral.full_name AS nome_referido,
    up_referral.email AS email_referido,
    up_referral.created_at AS data_registro,
    up_referral.auth_uid AS id_referido,
    up_referral.phone AS telefone_referido
FROM 
    users_profiles up_referral
WHERE 
    up_referral.referrer_id = '3d03211f-d2db-4a90-aa52-9bf9627affb1'  -- SUBSTITUA PELO ID DO AFILIADO
ORDER BY 
    up_referral.created_at DESC;

-- ============================================
-- QUERY 5: Verificar se há usuários sem referrer_id mas que deveriam ter
-- ============================================
-- Esta query ajuda a identificar possíveis problemas de rastreamento
SELECT 
    COUNT(*) AS usuarios_sem_referrer,
    COUNT(CASE WHEN created_at > NOW() - INTERVAL '30 days' THEN 1 END) AS novos_ultimos_30_dias
FROM 
    users_profiles
WHERE 
    referrer_id IS NULL
    AND role != 'admin';

-- ============================================
-- QUERY 6: Estatísticas gerais de referidos
-- ============================================
SELECT 
    COUNT(DISTINCT a.id) AS total_afiliados_ativos,
    COUNT(DISTINCT up_referral.id) AS total_referidos_geral,
    ROUND(AVG(referral_count.total), 2) AS media_referidos_por_afiliado,
    MAX(referral_count.total) AS max_referidos_um_afiliado,
    MIN(referral_count.total) AS min_referidos_um_afiliado
FROM 
    affiliates a
    CROSS JOIN LATERAL (
        SELECT COUNT(*) AS total
        FROM users_profiles up_referral
        WHERE up_referral.referrer_id = a.user_id
    ) referral_count
    LEFT JOIN users_profiles up_referral ON up_referral.referrer_id = a.user_id
WHERE 
    a.is_active = true;

-- ============================================
-- QUERY 7: Verificar referidos por período (últimos 30 dias)
-- ============================================
SELECT 
    a.code AS affiliate_code,
    up_affiliate.full_name AS affiliate_name,
    COUNT(up_referral.id) AS referidos_ultimos_30_dias,
    COUNT(up_referral_all.id) AS total_referidos_geral
FROM 
    affiliates a
    INNER JOIN users_profiles up_affiliate ON a.user_id = up_affiliate.auth_uid
    LEFT JOIN users_profiles up_referral ON up_referral.referrer_id = a.user_id 
        AND up_referral.created_at > NOW() - INTERVAL '30 days'
    LEFT JOIN users_profiles up_referral_all ON up_referral_all.referrer_id = a.user_id
WHERE 
    a.is_active = true
GROUP BY 
    a.id, a.code, up_affiliate.full_name
ORDER BY 
    referidos_ultimos_30_dias DESC;

-- ============================================
-- QUERY 8: Verificar se a política RLS está funcionando
-- ============================================
-- Esta query verifica se você consegue ver os referidos como afiliado
-- Execute esta query enquanto está logado como um afiliado
SELECT 
    COUNT(*) AS total_referidos_visiveis,
    'Você pode ver seus referidos se este número > 0' AS status
FROM 
    users_profiles
WHERE 
    referrer_id = auth.uid();  -- auth.uid() retorna o ID do usuário logado

-- ============================================
-- QUERY 9: Comparar contagem do admin vs contagem real
-- ============================================
-- Esta query ajuda a identificar discrepâncias
SELECT 
    a.code AS affiliate_code,
    up_affiliate.full_name AS affiliate_name,
    a.sales_count AS vendas_registradas,
    COUNT(DISTINCT ae.id) AS ganhos_registrados,
    COUNT(DISTINCT up_referral.id) AS referidos_reais,
    CASE 
        WHEN COUNT(DISTINCT up_referral.id) > 0 THEN 'OK'
        ELSE 'SEM REFERIDOS'
    END AS status
FROM 
    affiliates a
    INNER JOIN users_profiles up_affiliate ON a.user_id = up_affiliate.auth_uid
    LEFT JOIN affiliate_earnings ae ON ae.referrer_id = a.user_id
    LEFT JOIN users_profiles up_referral ON up_referral.referrer_id = a.user_id
WHERE 
    a.is_active = true
GROUP BY 
    a.id, a.code, up_affiliate.full_name, a.sales_count
ORDER BY 
    referidos_reais DESC;

-- ============================================
-- INSTRUÇÕES DE USO
-- ============================================
-- 1. Copie e cole qualquer uma das queries acima no SQL Editor do Supabase
-- 2. Para verificar um afiliado específico, use a QUERY 3 ou 4 e substitua o ID
-- 3. A QUERY 1 é a mais útil para ver um resumo geral
-- 4. A QUERY 8 ajuda a verificar se a política RLS está funcionando
-- 5. Execute as queries uma de cada vez para melhor visualização




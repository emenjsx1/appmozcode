-- ============================================
-- QUERY RÁPIDA: Ver quantos referidos cada afiliado tem
-- ============================================
-- Copie e cole esta query no SQL Editor do Supabase para ver o resumo

SELECT 
    a.code AS "Código Afiliado",
    up.full_name AS "Nome do Afiliado",
    up.email AS "Email",
    COUNT(up_ref.id) AS "Total de Referidos"
FROM 
    affiliates a
    INNER JOIN users_profiles up ON a.user_id = up.auth_uid
    LEFT JOIN users_profiles up_ref ON up_ref.referrer_id = a.user_id
WHERE 
    a.is_active = true
GROUP BY 
    a.id, a.code, up.full_name, up.email
ORDER BY 
    COUNT(up_ref.id) DESC;

-- ============================================
-- Para verificar um afiliado específico (ID: 3d03211f-d2db-4a90-aa52-9bf9627affb1)
-- ============================================
SELECT 
    a.code AS "Código",
    up.full_name AS "Nome Afiliado",
    COUNT(up_ref.id) AS "Total Referidos",
    STRING_AGG(up_ref.full_name, ', ' ORDER BY up_ref.created_at DESC) AS "Nomes dos Referidos"
FROM 
    affiliates a
    INNER JOIN users_profiles up ON a.user_id = up.auth_uid
    LEFT JOIN users_profiles up_ref ON up_ref.referrer_id = a.user_id
WHERE 
    a.user_id = '3d03211f-d2db-4a90-aa52-9bf9627affb1'
    AND a.is_active = true
GROUP BY 
    a.id, a.code, up.full_name;




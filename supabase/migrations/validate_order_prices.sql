-- Função RPC para validar preços antes de criar pedido
-- Esta função garante que os preços do carrinho correspondem aos preços do banco de dados
-- Previne fraude de alteração de preços no frontend

CREATE OR REPLACE FUNCTION validate_order_prices(
    p_cart_items JSONB
)
RETURNS TABLE (
    product_id UUID,
    valid_price NUMERIC,
    is_valid BOOLEAN,
    error_message TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    item JSONB;
    db_price NUMERIC;
    cart_price NUMERIC;
BEGIN
    -- Itera sobre cada item do carrinho
    FOR item IN SELECT * FROM jsonb_array_elements(p_cart_items)
    LOOP
        product_id := (item->>'id')::UUID;
        cart_price := (item->>'price')::NUMERIC;
        
        -- Busca o preço real do produto no banco
        SELECT price INTO db_price
        FROM products
        WHERE id = product_id
        AND status = 'Active';
        
        -- Valida se o produto existe e está ativo
        IF db_price IS NULL THEN
            RETURN QUERY SELECT 
                product_id,
                0::NUMERIC,
                false,
                'Produto não encontrado ou inativo'::TEXT;
            CONTINUE;
        END IF;
        
        -- Valida se o preço do carrinho corresponde ao preço do banco
        -- Permite uma pequena diferença de arredondamento (0.01)
        IF ABS(cart_price - db_price) > 0.01 THEN
            RETURN QUERY SELECT 
                product_id,
                db_price,
                false,
                format('Preço inválido. Esperado: %s, Recebido: %s', db_price, cart_price)::TEXT;
        ELSE
            RETURN QUERY SELECT 
                product_id,
                db_price,
                true,
                NULL::TEXT;
        END IF;
    END LOOP;
END;
$$;

COMMENT ON FUNCTION validate_order_prices(JSONB) IS 
'Valida se os preços do carrinho correspondem aos preços reais dos produtos no banco de dados. Retorna erro se houver discrepância.';

-- Função para criar pedido com validação de preços
CREATE OR REPLACE FUNCTION create_order_with_validation(
    p_user_id UUID,
    p_cart_items JSONB,
    p_total NUMERIC,
    p_payment_method TEXT,
    p_payment_ref TEXT,
    p_status TEXT,
    p_download_link TEXT DEFAULT NULL,
    p_affiliate_code TEXT DEFAULT NULL,
    p_coupon_id UUID DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_order_id UUID;
    v_validation_result RECORD;
    v_calculated_total NUMERIC := 0;
    v_item JSONB;
    v_product_price NUMERIC;
    v_quantity INTEGER;
BEGIN
    -- 1. Valida os preços de todos os itens
    FOR v_validation_result IN 
        SELECT * FROM validate_order_prices(p_cart_items)
    LOOP
        IF NOT v_validation_result.is_valid THEN
            RAISE EXCEPTION 'Validação de preço falhou: %', v_validation_result.error_message;
        END IF;
    END LOOP;
    
    -- 2. Recalcula o total usando os preços do banco
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_cart_items)
    LOOP
        SELECT price INTO v_product_price
        FROM products
        WHERE id = (v_item->>'id')::UUID;
        
        v_quantity := (v_item->>'quantity')::INTEGER;
        v_calculated_total := v_calculated_total + (v_product_price * v_quantity);
    END LOOP;
    
    -- 3. Valida se o total calculado corresponde ao total enviado (com margem de erro para descontos)
    -- Permite diferença de até 5% para considerar descontos de cupons
    IF ABS(p_total - v_calculated_total) > (v_calculated_total * 0.05) THEN
        RAISE EXCEPTION 'Total inválido. Esperado: %, Recebido: %', v_calculated_total, p_total;
    END IF;
    
    -- 4. Cria o pedido
    INSERT INTO orders (
        user_id,
        total,
        status,
        payment_method,
        payment_ref,
        download_link
    ) VALUES (
        p_user_id,
        v_calculated_total, -- Usa o total calculado do banco, não o do frontend
        p_status::orders_status,
        p_payment_method,
        p_payment_ref,
        p_download_link
    ) RETURNING id INTO v_order_id;
    
    -- 5. Cria os itens do pedido com preços validados
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_cart_items)
    LOOP
        SELECT price INTO v_product_price
        FROM products
        WHERE id = (v_item->>'id')::UUID;
        
        INSERT INTO order_items (
            order_id,
            product_id,
            product_name,
            price,
            quantity
        ) VALUES (
            v_order_id,
            (v_item->>'id')::UUID,
            (v_item->>'title')::TEXT,
            v_product_price, -- Usa o preço do banco, não do carrinho
            (v_item->>'quantity')::INTEGER
        );
    END LOOP;
    
    -- 6. Atualiza cupom se fornecido
    IF p_coupon_id IS NOT NULL THEN
        UPDATE coupons
        SET current_uses = current_uses + 1
        WHERE id = p_coupon_id;
    END IF;
    
    RETURN v_order_id;
END;
$$;

COMMENT ON FUNCTION create_order_with_validation(UUID, JSONB, NUMERIC, TEXT, TEXT, TEXT, TEXT, TEXT, UUID) IS 
'Cria um pedido com validação completa de preços. Garante que os preços do frontend correspondem aos preços do banco de dados.';



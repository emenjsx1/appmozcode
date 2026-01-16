# Políticas RLS para Afiliados Verem seus Referidos

Este diretório contém as migrações SQL necessárias para permitir que afiliados vejam o número de pessoas que entraram com seu link de referência.

## Problema
Os afiliados não conseguiam ver seus referidos porque as políticas RLS (Row Level Security) do Supabase estavam bloqueando o acesso à tabela `users_profiles`.

## Solução
Foram criadas duas soluções:

### 1. Política RLS (`enable_affiliate_view_referrals.sql`)
Permite que afiliados vejam os perfis dos usuários que têm seu `auth_uid` como `referrer_id`.

### 2. Função RPC (`create_get_affiliate_referrals_function.sql`)
Função de fallback caso a política RLS não funcione. Permite buscar referidos através de uma função RPC.

## Como Aplicar

### Opção 1: Via Supabase Dashboard (Recomendado)

1. Acesse o Supabase Dashboard: https://supabase.com/dashboard
2. Selecione seu projeto
3. Vá em **SQL Editor**
4. Copie e cole o conteúdo de cada arquivo SQL na ordem:
   - Primeiro: `enable_affiliate_view_referrals.sql`
   - Depois: `create_get_affiliate_referrals_function.sql`
5. Execute cada query

### Opção 2: Via CLI do Supabase

```bash
# Se você tem o Supabase CLI instalado
supabase db push
```

### Opção 3: Via psql

```bash
psql -h [SEU_HOST] -U postgres -d postgres -f enable_affiliate_view_referrals.sql
psql -h [SEU_HOST] -U postgres -d postgres -f create_get_affiliate_referrals_function.sql
```

## Verificação

Após aplicar as migrações, verifique:

1. No painel do afiliado, o número de "Usuários Referidos" deve aparecer corretamente
2. A lista de referidos deve mostrar todos os usuários que se cadastraram usando o link
3. O número deve corresponder ao que aparece no painel do admin

## Teste

Para testar com o usuário de ID `3d03211f-d2db-4a90-aa52-9bf9627affb1`:

1. Faça login como esse afiliado
2. Vá para o painel de afiliado
3. Verifique se o número de referidos aparece corretamente (deve mostrar 26+ se houver)

## Notas Importantes

- As políticas RLS são aplicadas automaticamente após a criação
- A função RPC é usada como fallback se a query direta falhar
- Admins sempre podem ver todos os referidos
- Cada afiliado só pode ver seus próprios referidos




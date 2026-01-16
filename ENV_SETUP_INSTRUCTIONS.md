# 🔒 Configuração de Variáveis de Ambiente - MOZCODES

## ⚠️ SEGURANÇA CRÍTICA

Este projeto foi configurado para usar variáveis de ambiente para todas as credenciais sensíveis. **NUNCA** commite o arquivo `.env` no Git!

## 📋 Passos para Configuração

### 1. Criar arquivo .env

Crie um arquivo `.env` na raiz do projeto com o seguinte conteúdo:

```env
# ============================================
# SUPABASE CONFIGURATION
# ============================================
VITE_SUPABASE_URL=https://weguvybnxlujnopqrvsd.supabase.co
VITE_SUPABASE_ANON_KEY=sua_chave_anon_aqui

# ============================================
# PAYMENT API CONFIGURATION (M-Pesa / e-Mola)
# ============================================
VITE_PAYMENT_ACCESS_TOKEN=seu_access_token_aqui
VITE_PAYMENT_CLIENT_ID=seu_client_id_aqui
VITE_WALLET_ID_MPESA=seu_wallet_mpesa_aqui
VITE_WALLET_ID_EMOLA=seu_wallet_emola_aqui

# ============================================
# UTMIFY API CONFIGURATION
# ============================================
VITE_UTMIFY_API_TOKEN=seu_token_utmify_aqui

# ============================================
# PUSHCUT NOTIFICATIONS
# ============================================
VITE_PUSH_CUT_URL_1=sua_url_pushcut_1_aqui
VITE_PUSH_CUT_URL_2=sua_url_pushcut_2_aqui

# ============================================
# WHATSAPP SUPPORT
# ============================================
VITE_WHATSAPP_NUMBER=258834175268

# ============================================
# SUPABASE EDGE FUNCTIONS
# ============================================
VITE_SUPABASE_EDGE_FUNCTION_BASE_URL=https://weguvybnxlujnopqrvsd.supabase.co/functions/v1
```

### 2. Preencher com Credenciais Reais

Substitua os valores `sua_chave_aqui` pelas credenciais reais do seu projeto.

### 3. Verificar .gitignore

Certifique-se de que o arquivo `.gitignore` contém:
```
.env
.env.local
.env.production
```

## 🔐 Credenciais Encontradas no Código

As seguintes credenciais foram movidas para variáveis de ambiente:

1. **Supabase**
   - URL: `VITE_SUPABASE_URL`
   - Chave Anon: `VITE_SUPABASE_ANON_KEY`

2. **Payment API (M-Pesa/e-Mola)**
   - Access Token: `VITE_PAYMENT_ACCESS_TOKEN`
   - Client ID: `VITE_PAYMENT_CLIENT_ID`
   - Wallet IDs: `VITE_WALLET_ID_MPESA`, `VITE_WALLET_ID_EMOLA`

3. **Utmify**
   - API Token: `VITE_UTMIFY_API_TOKEN`

4. **Pushcut**
   - URLs: `VITE_PUSH_CUT_URL_1`, `VITE_PUSH_CUT_URL_2`

5. **WhatsApp**
   - Número: `VITE_WHATSAPP_NUMBER`

6. **Edge Functions**
   - Base URL: `VITE_SUPABASE_EDGE_FUNCTION_BASE_URL`

## 🛡️ Proteções Implementadas

### 1. Validação de Preços
- Função RPC `validate_order_prices` valida preços antes de criar pedidos
- Função RPC `create_order_with_validation` cria pedidos usando apenas preços do banco
- Previne fraude de alteração de preços no frontend

### 2. Proteção RLS de Produtos
- Apenas admins podem editar produtos
- Políticas RLS bloqueiam edição não autorizada
- Preços sempre vêm do banco de dados, não do frontend

### 3. Arquivos Protegidos
Os seguintes arquivos foram marcados como protegidos:
- `src/integrations/supabase/client.ts`
- `src/utils/paymentApi.ts`
- `src/utils/email.ts`
- `src/components/admin/ReportExportButton.tsx`
- `src/components/admin/AdminPushSender.tsx`

## ⚠️ IMPORTANTE

1. **NUNCA** commite o arquivo `.env`
2. **NUNCA** compartilhe credenciais em mensagens ou emails
3. **SEMPRE** use variáveis de ambiente em produção
4. **ROTACIONE** credenciais regularmente
5. **MONITORE** logs para tentativas de fraude

## 🚀 Deploy

Para produção, configure as variáveis de ambiente no seu provedor de hospedagem (Vercel, Netlify, etc.) através do painel de configuração, não através de arquivos `.env`.



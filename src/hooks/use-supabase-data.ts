import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Product, Category, UserProfile, Order, Review, Refund, OrderItem, Ticket, Deliverable, Coupon, Affiliate, ProductItem, Delivery, AffiliateEarning, WithdrawRequest } from "@/types/data";
import { ICON_MAP } from "@/types/data";
import { useInfiniteScroll } from "./use-infinite-scroll"; // Importado
import { useOfflineQuery } from "./use-offline-query";
import { offlineStorage } from "@/services/offlineStorage";
import { syncManager } from "@/services/syncManager";

// --- Tipos Adicionais ---
export type AdminNotification = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  is_read: boolean;
  related_id: string | null;
  created_at: string;
};

export type InboundEmail = {
    id: string;
    resend_email_id: string;
    sender_email: string;
    subject: string;
    body_text: string;
    is_processed: boolean;
    received_at: string;
};

// NOVO TIPO: Audit Log
export type AuditLog = {
    id: string;
    timestamp: string;
    user_id: string | null;
    user_email: string;
    action: string;
    status: 'Success' | 'Failed' | 'Info';
    details: any;
    is_admin_action: boolean;
};

// Colunas essenciais para o frontend (Card e Page)
const PRODUCT_SELECT_FIELDS = 'id, title, slug, description, long_description, category_id, price, currency, vendor, thumbnail_url, type, stock, status, is_featured, created_at, delivery_model, max_deliveries';
const CATEGORY_SELECT_FIELDS = 'id, name, slug, description, icon_name';
const USER_PROFILE_SELECT_FIELDS = 'id, auth_uid, full_name, email, phone, role, avatar_url, payment_number, created_at, referrer_id';


// --- Fetching Functions (Mantidas para dados não paginados ou Admin) ---

const fetchCategories = async (): Promise<Category[]> => {
  const { data, error } = await supabase
    .from('categories')
    .select(CATEGORY_SELECT_FIELDS)
    .order('name', { ascending: true });

  if (error) {
    console.error("Supabase Error (Categories):", error.message);
    throw new Error(error.message);
    }
  
  // Map icon_name to actual React component
  return data.map(cat => ({
    ...cat,
    icon: ICON_MAP[cat.icon_name as keyof typeof ICON_MAP] || ICON_MAP.Tag,
  })) as Category[];
};

// Fetch de produtos em destaque (não paginado, pois é uma lista pequena)
const fetchFeaturedProducts = async (): Promise<Product[]> => {
    const { data, error } = await supabase
        .from('products')
        .select(PRODUCT_SELECT_FIELDS)
        .eq('status', 'Active')
        .eq('is_featured', true) // Filtra por destaque
        .order('created_at', { ascending: false })
        .limit(10); // Limita para garantir performance

    if (error) {
        console.error("Supabase Error (Featured Products):", error.message);
        throw new Error(error.message);
    }
    return data as Product[];
};

// Fetch de todos os produtos (Admin - não paginado, mas limitado)
const fetchAllProducts = async (): Promise<Product[]> => {
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_SELECT_FIELDS)
    .order('created_at', { ascending: false })
    .limit(500); // Limite para evitar sobrecarga

  if (error) {
    console.error("Supabase Error (All Products):", error.message);
    throw new Error(error.message);
  }
  return data as Product[];
};

// ... (Outras funções de fetch mantidas, como fetchReviews, fetchOrderItems, fetchOrders, etc.)

const fetchReviews = async (): Promise<Review[]> => {
  const { data, error } = await supabase
    .from('reviews')
    .select('id, product_id, user_id, rating, comment, status, created_at, users_profiles(full_name)') // Colunas essenciais
    .order('created_at', { ascending: false });

  if (error) {
    console.error("Supabase Error (Reviews):", error.message);
    throw new Error(error.message);
  }
  return data as Review[];
};

const fetchOrderItems = async (orderIds: string[]): Promise<OrderItem[]> => {
    if (orderIds.length === 0) return [];
    
    const { data, error } = await supabase
        .from('order_items')
        .select('id, order_id, product_id, product_name, price, quantity, plan_details') // Colunas essenciais
        .in('order_id', orderIds);
        
    if (error) {
        console.error("Supabase Error (Order Items):", error.message);
        throw new Error(error.message);
    }
    return data as OrderItem[];
};


const fetchOrders = async (userId: string | null, isAdmin: boolean): Promise<Order[]> => {
  if (!userId) return [];
  
  // 1. Consulta a tabela orders original
  let query = supabase
    .from('orders')
    .select('id, user_id, total, status, payment_method, payment_ref, download_link, created_at') // Colunas essenciais
    .order('created_at', { ascending: false });

  const { data: ordersData, error: ordersError } = await query;

  if (ordersError) {
    console.error("Supabase Error (Orders):", ordersError.message);
    throw new Error(ordersError.message);
  }
  
  const orders = ordersData as Order[];
  
  // 2. Busca os IDs de usuário únicos
  const uniqueUserIds = Array.from(new Set(orders.map(o => o.user_id)));
  
  // 3. Busca os nomes completos dos usuários
  let userProfiles: Pick<UserProfile, 'auth_uid' | 'full_name'>[] = [];
  const { data: profilesData } = await supabase
    .from('users_profiles')
    .select('auth_uid, full_name')
    .in('auth_uid', uniqueUserIds);
  userProfiles = profilesData as Pick<UserProfile, 'auth_uid' | 'full_name'>[] || [];
  
  const userMap = new Map(userProfiles.map(p => [p.auth_uid, p.full_name]));
  
  // 4. Busca os itens de pedido separadamente
  const orderIds = orders.map(o => o.id);
  const items = await fetchOrderItems(orderIds);
  
  // 5. Mapeia os itens e o nome do usuário de volta para os pedidos
  return orders.map(order => ({
      ...order,
      user_full_name: userMap.get(order.user_id) || 'Usuário Desconhecido',
      order_items: items.filter(item => item.order_id === order.id)
  }));
};

const fetchRefunds = async (userId: string | null, isAdmin: boolean): Promise<Refund[]> => {
  if (!userId) return [];
  
  let query = supabase
    .from('refunds')
    .select('id, order_id, requested_by, amount, reason, status, created_at, orders(user_id)') // Colunas essenciais
    .order('created_at', { ascending: false });

  const { data: refundsData, error } = await query;

  if (error) {
    console.error("Supabase Error (Refunds):", error.message);
    throw new Error(error.message);
  }
  
  const refunds = refundsData as Refund[];
  
  // Busca os IDs de usuário únicos
  const uniqueRequesterIds = Array.from(new Set(refunds.map(r => r.requested_by)));
  
  // Busca os nomes completos dos solicitantes
  const { data: profilesData } = await supabase
    .from('users_profiles')
    .select('auth_uid, full_name')
    .in('auth_uid', uniqueRequesterIds);
    
  const requesterMap = new Map((profilesData || []).map(p => [p.auth_uid, p.full_name]));

  // Mapeamento para garantir que o nome do solicitante seja acessível
  return refunds.map(r => ({
    ...r,
    user_id: r.orders?.user_id || 'unknown', // Extract user_id from joined order
    requested_by_name: requesterMap.get(r.requested_by) || 'N/A'
  })) as Refund[];
};

const fetchTickets = async (userId: string | null, isAdmin: boolean): Promise<Ticket[]> => {
  if (!userId) return [];
  
  let query = supabase
    .from('tickets')
    .select('id, user_id, subject, description, status, priority, admin_response, created_at, users_profiles(full_name, email)') // Colunas essenciais
    .order('created_at', { ascending: false });
    
  const { data, error } = await query;

  if (error) {
    console.error("Supabase Error (Tickets):", error.message);
    throw new Error(error.message);
  }
  return data as Ticket[];
};


// Fetch all user profiles (Admin use case)
const fetchAllUserProfiles = async (): Promise<UserProfile[]> => {
  const { data, error } = await supabase
    // REMOVIDO: is_active
    .from('users_profiles')
    .select('id, auth_uid, full_name, email, phone, role, avatar_url, payment_number, created_at, referrer_id') // Adicionado referrer_id
    .order('created_at', { ascending: false })
    .limit(1000); // Limite adicionado

  if (error) {
    console.error("Supabase Error (All Users):", error.message);
    throw new Error(error.message);
  }
  // Adiciona is_active como true por padrão, já que a coluna não existe no DB
  return data.map(p => ({ ...p, is_active: true })) as UserProfile[];
};

// NOVO: Fetch Product Items for Admin
const fetchAllProductItems = async (): Promise<ProductItem[]> => {
    const { data, error } = await supabase
        .from('product_items')
        // CORRIGIDO: products(title)
        .select('id, product_id, platform, email, password, access_link, delivery_type, expiry_date, is_available, delivery_count, max_deliveries, rules_text, created_at, products(title)') // Colunas essenciais
        .order('created_at', { ascending: false })
        .limit(1000); // Limite adicionado

    if (error) {
        console.error("Supabase Error (Product Items):", error.message);
        throw new Error(error.message);
    }
    return data as ProductItem[];
};

// NOVO: Fetch Deliveries for Admin
const fetchAllDeliveries = async (): Promise<Delivery[]> => {
    const { data, error } = await supabase
        .from('deliveries')
        .select('id, order_id, user_id, product_item_id, delivered_at, product_items(products(title)), orders(user_id)') // Colunas essenciais
        .order('delivered_at', { ascending: false })
        .limit(1000); // Limite adicionado

    if (error) {
        console.error("Supabase Error (Deliveries):", error.message);
        throw new Error(error.message);
    }
    return data as Delivery[];
};


// NOVO: Fetch Admin Notifications
const fetchAdminNotifications = async (): Promise<AdminNotification[]> => {
    const { data, error } = await supabase
        .from('admin_notifications')
        .select('id, type, title, body, is_read, related_id, created_at') // Colunas essenciais
        .order('created_at', { ascending: false });

    if (error) {
        console.error("Supabase Error (Admin Notifications):", error.message);
        throw new Error(error.message);
    }
    return data as AdminNotification[];
};

// NOVO: Fetch Inbound Emails
const fetchInboundEmails = async (isAdmin: boolean): Promise<InboundEmail[]> => {
    if (!isAdmin) return [];
    
    const { data, error } = await supabase
        .from('inbound_emails')
        .select('id, resend_email_id, sender_email, subject, body_text, is_processed, received_at') // Colunas essenciais
        .order('received_at', { ascending: false });

    if (error) {
        console.error("Supabase Error (Inbound Emails):", error.message);
        throw new Error(error.message);
    }
    return data as InboundEmail[];
};

// NOVO: Fetch Coupons
const fetchCoupons = async (): Promise<Coupon[]> => {
    const { data, error } = await supabase
        .from('coupons')
        .select('id, code, discount_type, discount_value, min_purchase, max_uses, current_uses, expiry_date, is_active') // Colunas essenciais
        .order('code', { ascending: true });

    if (error) {
        console.error("Supabase Error (Coupons):", error.message);
        throw new Error(error.message);
    }
    return data as Coupon[];
};

// NOVO: Fetch Affiliates
const fetchAffiliates = async (): Promise<Affiliate[]> => {
    // 1. Busca todos os afiliados (sem coupon_id por enquanto, pois a coluna ainda não existe)
    const { data: affiliatesData, error } = await supabase
        .from('affiliates')
        .select('id, user_id, code, commission_rate, is_active, created_at, sales_count')
        .order('code', { ascending: true });

    if (error) {
        console.error("Supabase Error (Affiliates):", error.message);
        throw new Error(error.message);
    }
    
    if (!affiliatesData || affiliatesData.length === 0) {
        return [];
    }
    
    // 2. Busca os cupons dos afiliados pelo código (formato: AFF[código do afiliado])
    // Como ainda não temos coupon_id, buscamos pelo padrão do código
    const affiliateCodes = affiliatesData.map(a => `AFF${a.code}`);
    
    let couponsMap: Record<string, Pick<Coupon, 'code' | 'discount_type' | 'discount_value'>> = {};
    
    if (affiliateCodes.length > 0) {
        const { data: couponsData } = await supabase
            .from('coupons')
            .select('id, code, discount_type, discount_value')
            .in('code', affiliateCodes);
            
        if (couponsData) {
            couponsData.forEach(coupon => {
                // Mapeia pelo código do cupom (sem o prefixo AFF)
                const affiliateCode = coupon.code.replace(/^AFF/, '');
                couponsMap[affiliateCode] = {
                    code: coupon.code,
                    discount_type: coupon.discount_type,
                    discount_value: coupon.discount_value
                };
            });
        }
    }
    
    // 3. Mapeia os cupons de volta para os afiliados
    return affiliatesData.map((affiliate: any) => ({
        ...affiliate,
        coupon_id: null, // Será preenchido quando a coluna for criada no banco
        coupons: couponsMap[affiliate.code] || undefined
    })) as Affiliate[];
};

// NOVO: Fetch Affiliate Earnings (FILTRADO PELO REFERRER_ID)
export const fetchAffiliateEarnings = async (referrerId: string): Promise<AffiliateEarning[]> => {
    // Validação rigorosa - não faz query se for null, undefined ou string "null"
    if (!referrerId || referrerId === 'null' || referrerId === 'undefined' || typeof referrerId !== 'string') {
        return [];
    }
    
    // 1. Busca os ganhos filtrados pelo referrer_id
    const { data: earningsData, error: earningsError } = await supabase
        .from('affiliate_earnings')
        .select('id, referrer_id, buyer_id, order_id, amount_earned, created_at, status')
        .eq('referrer_id', referrerId)
        .order('created_at', { ascending: false })
        .limit(1000); 

    if (earningsError) {
        console.error("Supabase Error (Affiliate Earnings):", earningsError.message);
        throw new Error(earningsError.message);
    }
    
    const earnings = earningsData as any[];
    
    // 2. Busca os IDs dos pedidos para buscar os valores totais
    const orderIds = [...new Set(earnings.map(e => e.order_id).filter(Boolean))] as string[];
    let ordersMap: Record<string, { total: number }> = {};
    
    if (orderIds.length > 0) {
        const { data: ordersData } = await supabase
            .from('orders')
            .select('id, total')
            .in('id', orderIds);
            
        if (ordersData) {
            ordersData.forEach(order => {
                ordersMap[order.id] = { total: order.total };
            });
        }
    }
    
    // 3. Busca os nomes dos compradores separadamente
    const buyerIds = [...new Set(earnings.map(e => e.buyer_id).filter(Boolean))] as string[];
    let buyerProfilesMap: Record<string, { full_name: string }> = {};
    
    if (buyerIds.length > 0) {
        const { data: profilesData } = await supabase
            .from('users_profiles')
            .select('auth_uid, full_name')
            .in('auth_uid', buyerIds);
            
        if (profilesData) {
            profilesData.forEach(profile => {
                buyerProfilesMap[profile.auth_uid] = { full_name: profile.full_name };
            });
        }
    }
    
    // 4. Mapeia os perfis e pedidos de volta para os ganhos
    return earnings.map(earning => ({
        ...earning,
        orders: ordersMap[earning.order_id] || { total: 0 },
        buyer_profile: earning.buyer_id ? (buyerProfilesMap[earning.buyer_id] || { full_name: 'N/A' }) : { full_name: 'N/A' }
    })) as AffiliateEarning[];
};

// NOVO: Fetch All Affiliate Earnings (SEM FILTRO - para admin)
export const fetchAllAffiliateEarnings = async (): Promise<AffiliateEarning[]> => {
    // 1. Busca TODOS os ganhos (sem filtro de referrer_id)
    const { data: earningsData, error: earningsError } = await supabase
        .from('affiliate_earnings')
        .select('id, referrer_id, buyer_id, order_id, amount_earned, created_at, status')
        .order('created_at', { ascending: false })
        .limit(10000); // Limite alto para admin ver tudo

    if (earningsError) {
        console.error("Supabase Error (All Affiliate Earnings):", earningsError.message);
        throw new Error(earningsError.message);
    }
    
    const earnings = earningsData as any[];
    
    // 2. Busca os IDs dos pedidos para buscar os valores totais
    const orderIds = [...new Set(earnings.map(e => e.order_id).filter(Boolean))] as string[];
    let ordersMap: Record<string, { total: number }> = {};
    
    if (orderIds.length > 0) {
        const { data: ordersData } = await supabase
            .from('orders')
            .select('id, total')
            .in('id', orderIds);
            
        if (ordersData) {
            ordersData.forEach(order => {
                ordersMap[order.id] = { total: order.total };
            });
        }
    }
    
    // 3. Busca os nomes dos compradores separadamente
    const buyerIds = [...new Set(earnings.map(e => e.buyer_id).filter(Boolean))] as string[];
    let buyerProfilesMap: Record<string, { full_name: string }> = {};
    
    if (buyerIds.length > 0) {
        const { data: profilesData } = await supabase
            .from('users_profiles')
            .select('auth_uid, full_name')
            .in('auth_uid', buyerIds);
            
        if (profilesData) {
            profilesData.forEach(profile => {
                buyerProfilesMap[profile.auth_uid] = { full_name: profile.full_name };
            });
        }
    }
    
    // 4. Mapeia os perfis e pedidos de volta para os ganhos
    return earnings.map(earning => ({
        ...earning,
        orders: ordersMap[earning.order_id] || { total: 0 },
        buyer_profile: earning.buyer_id ? (buyerProfilesMap[earning.buyer_id] || { full_name: 'N/A' }) : { full_name: 'N/A' }
    })) as AffiliateEarning[];
};

// NOVO: Fetch User Referrals (Usuários que se cadastraram usando o link do afiliado)
export const fetchUserReferrals = async (referrerId: string): Promise<UserProfile[]> => {
    // Validação rigorosa - não faz query se for null, undefined ou string "null"
    if (!referrerId || referrerId === 'null' || referrerId === 'undefined' || typeof referrerId !== 'string') {
        return [];
    }
    
    const { data, error } = await supabase
        .from('users_profiles')
        .select(USER_PROFILE_SELECT_FIELDS)
        .eq('referrer_id', referrerId) // FILTRO CRUCIAL
        .order('created_at', { ascending: false });

    if (error) {
        console.error("Supabase Error (User Referrals):", error.message);
        throw new Error(error.message);
    }
    return (data || []).map(p => ({ ...p, is_active: true })) as UserProfile[];
};


// NOVO: Fetch Withdrawal Requests
const fetchWithdrawRequests = async (userId: string | null, isAdmin: boolean): Promise<WithdrawRequest[]> => {
    if (!userId) return [];
    
    let query = supabase
        .from('withdraw_requests')
        .select('id, user_id, amount, wallet_number, method, status, created_at')
        .order('created_at', { ascending: false });
        
    // RLS já deve filtrar, mas mantemos a query simples para o admin
    
    const { data, error } = await query;

    if (error) {
        console.error("Supabase Error (Withdraw Requests):", error.message);
        throw new Error(error.message);
    }
    return data as WithdrawRequest[];
};

// NOVO: Fetch Audit Logs
const fetchAuditLogs = async (isAdmin: boolean): Promise<AuditLog[]> => {
    if (!isAdmin) return [];
    
    const { data, error } = await supabase
        .from('audit_logs')
        .select('id, timestamp, user_id, user_email, action, status, details, is_admin_action')
        .order('timestamp', { ascending: false })
        .limit(50); // Limita aos 50 mais recentes

    if (error) {
        console.error("Supabase Error (Audit Logs):", error.message);
        throw new Error(error.message);
    }
    return data as AuditLog[];
};


const fetchUserProfile = async (auth_uid: string): Promise<UserProfile | null> => {
  console.log('[AUTH] fetchUserProfile called for auth_uid:', auth_uid);
  
  const { data: profileData, error: profileError } = await supabase
    // REMOVIDO: is_active
    .from('users_profiles')
    .select('id, auth_uid, full_name, email, phone, role, avatar_url, payment_number, created_at, referrer_id') // Adicionado referrer_id
    .eq('auth_uid', auth_uid)
    .single();

  if (profileError) {
    if (profileError.code === 'PGRST116') {
      // No rows found - usuário não tem perfil ainda
      console.warn('[AUTH] No profile found for user:', auth_uid);
      return null;
    } else {
      console.error("[AUTH] Supabase Error (Single User Profile):", profileError);
      console.error("[AUTH] Error details:", {
        message: profileError.message,
        code: profileError.code,
        details: profileError.details,
        hint: profileError.hint
      });
      throw new Error(profileError.message);
    }
  }
  
  if (!profileData) {
    console.warn('[AUTH] Profile data is null for user:', auth_uid);
    return null;
  }

  console.log('[AUTH] Profile fetched successfully:', {
    id: profileData.id,
    full_name: profileData.full_name,
    role: profileData.role
  });

  // Adiciona is_active como true por padrão, já que a coluna não existe no DB
  return { ...profileData, is_active: true } as UserProfile;
};


// --- Cache TTL Constants ---
const CACHE_TTL = {
  SHORT: 1000 * 60 * 5,      // 5 minutes - for frequently changing data
  MEDIUM: 1000 * 60 * 30,    // 30 minutes - for moderately changing data
  LONG: 1000 * 60 * 60,      // 1 hour - for rarely changing data
  VERY_LONG: 1000 * 60 * 60 * 24, // 24 hours - for static data
};

// --- Hooks ---

export const useCategories = () => {
  return useOfflineQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
    cacheTTL: CACHE_TTL.VERY_LONG,
    staleTime: Infinity, // Carregamento instantâneo após o primeiro fetch
  });
};

// CORRIGIDO: Hook para produtos ativos (Frontend) - AGORA USA INFINITE SCROLL
export const useActiveProducts = () => {
  return useInfiniteScroll<Product>(
    ['active_products'],
    'products',
    PRODUCT_SELECT_FIELDS,
    (query) => query.eq('status', 'Active'),
    'created_at',
    false
  );
};

// Hook para produtos em destaque (Frontend) - Mantido sem paginação
export const useFeaturedProducts = () => {
    return useOfflineQuery({
        queryKey: ['featured_products'],
        queryFn: fetchFeaturedProducts,
        cacheTTL: CACHE_TTL.LONG,
        staleTime: Infinity, // Carregamento instantâneo após o primeiro fetch
    });
};

// Hook para todos os produtos (Admin) - Mantido sem paginação, mas limitado
export const useAllProducts = (isAdmin: boolean) => {
  return useOfflineQuery({
    queryKey: ['all_products'],
    queryFn: fetchAllProducts,
    enabled: isAdmin, // Só busca se for admin
    cacheTTL: CACHE_TTL.SHORT,
    staleTime: 1000 * 60 * 1, // Admin pode precisar de dados mais recentes
  });
};

export const useReviews = () => {
  return useOfflineQuery({
    queryKey: ['reviews'],
    queryFn: fetchReviews,
    cacheTTL: CACHE_TTL.SHORT,
    staleTime: 1000 * 60 * 1,
  });
};

export const useOrders = (userId: string | null, isAdmin: boolean) => {
  return useOfflineQuery({
    queryKey: ['orders', userId, isAdmin],
    queryFn: () => fetchOrders(userId, isAdmin),
    enabled: !!userId, // Enable if user is logged in (admin or user)
    cacheTTL: CACHE_TTL.MEDIUM,
    staleTime: 1000 * 30,
  });
};

export const useRefunds = (userId: string | null, isAdmin: boolean) => {
  return useOfflineQuery({
    queryKey: ['refunds', userId, isAdmin],
    queryFn: () => fetchRefunds(userId, isAdmin),
    enabled: !!userId,
    cacheTTL: CACHE_TTL.MEDIUM,
    staleTime: 1000 * 30,
  });
};

export const useTickets = (userId: string | null, isAdmin: boolean) => {
  return useOfflineQuery({
    queryKey: ['tickets', userId, isAdmin],
    queryFn: () => fetchTickets(userId, isAdmin),
    enabled: !!userId,
    cacheTTL: CACHE_TTL.MEDIUM,
    staleTime: 1000 * 30,
  });
};

// CORRIGIDO: Hook para todos os usuários (Admin) - AGORA USA INFINITE SCROLL
export const useAllUsers = (isAdmin: boolean) => {
  return useInfiniteScroll<UserProfile>(
    ['users_profiles'],
    'users_profiles',
    USER_PROFILE_SELECT_FIELDS,
    (query) => query, // Sem filtros adicionais
    'created_at',
    false,
    { enabled: isAdmin }
  );
};

// NOVO: Hook para Product Items (Admin)
export const useAllProductItems = (isAdmin: boolean) => {
    return useOfflineQuery({
        queryKey: ['product_items'],
        queryFn: fetchAllProductItems,
        enabled: isAdmin,
        cacheTTL: CACHE_TTL.MEDIUM,
        staleTime: 1000 * 60 * 5,
    });
};

// NOVO: Hook para Deliveries (Admin)
export const useAllDeliveries = (isAdmin: boolean) => {
    return useOfflineQuery({
        queryKey: ['deliveries'],
        queryFn: fetchAllDeliveries,
        enabled: isAdmin,
        cacheTTL: CACHE_TTL.MEDIUM,
        staleTime: 1000 * 60 * 5,
    });
};


export const useAdminNotifications = (isAdmin: boolean) => {
    return useOfflineQuery({
        queryKey: ['admin_notifications'],
        queryFn: fetchAdminNotifications,
        enabled: isAdmin,
        cacheTTL: CACHE_TTL.SHORT,
        staleTime: 1000 * 30, // Atualiza a cada 30 segundos
    });
};

export const useInboundEmails = (isAdmin: boolean) => {
    return useOfflineQuery({
        queryKey: ['inbound_emails'],
        queryFn: () => fetchInboundEmails(isAdmin),
        enabled: isAdmin,
        cacheTTL: CACHE_TTL.SHORT,
        staleTime: 1000 * 30,
    });
};

export const useCoupons = () => {
    return useOfflineQuery({
        queryKey: ['coupons'],
        queryFn: fetchCoupons,
        cacheTTL: CACHE_TTL.MEDIUM,
        staleTime: 1000 * 60 * 5,
    });
};

export const useAffiliates = () => {
    return useOfflineQuery({
        queryKey: ['affiliates'],
        queryFn: fetchAffiliates,
        cacheTTL: CACHE_TTL.MEDIUM,
        staleTime: 1000 * 60 * 5,
    });
};

// NOVO: Hook para Ganhos de Afiliados (Filtrado pelo referrerId)
export const useAffiliateEarnings = (referrerId: string | null) => {
    return useOfflineQuery({
        queryKey: ['affiliate_earnings', referrerId],
        queryFn: () => fetchAffiliateEarnings(referrerId as string),
        enabled: !!referrerId && referrerId !== 'null' && typeof referrerId === 'string',
        cacheTTL: CACHE_TTL.MEDIUM,
        staleTime: 1000 * 30,
    });
};

// NOVO: Hook para Referidos do Usuário (Filtrado pelo referrerId)
export const useUserReferrals = (referrerId: string | null) => {
    return useOfflineQuery({
        queryKey: ['user_referrals', referrerId],
        queryFn: () => fetchUserReferrals(referrerId as string),
        enabled: !!referrerId && referrerId !== 'null' && typeof referrerId === 'string',
        cacheTTL: CACHE_TTL.MEDIUM,
        staleTime: 1000 * 30,
    });
};

// NOVO: Hook para TODOS os Affiliate Earnings (Admin - sem filtro)
export const useAllAffiliateEarnings = (isAdmin: boolean) => {
    return useOfflineQuery({
        queryKey: ['all_affiliate_earnings'],
        queryFn: fetchAllAffiliateEarnings,
        enabled: isAdmin,
        cacheTTL: CACHE_TTL.SHORT,
        staleTime: 1000 * 30,
    });
};

// NOVO: Hook para Pedidos de Saque
export const useWithdrawRequests = (userId: string | null, isAdmin: boolean) => {
    return useOfflineQuery({
        queryKey: ['withdraw_requests', userId, isAdmin],
        queryFn: () => fetchWithdrawRequests(userId, isAdmin),
        enabled: !!userId,
        cacheTTL: CACHE_TTL.MEDIUM,
        staleTime: 1000 * 30,
    });
};

export const useAuditLogs = (isAdmin: boolean) => {
    return useOfflineQuery({
        queryKey: ['audit_logs'],
        queryFn: () => fetchAuditLogs(isAdmin),
        enabled: isAdmin,
        cacheTTL: CACHE_TTL.SHORT,
        staleTime: 1000 * 10, // Logs de segurança devem ser mais recentes
    });
};

// Exportações
export { 
    fetchUserProfile, 
};
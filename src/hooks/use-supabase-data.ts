import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Product, Category, UserProfile, Order, Review, Refund, OrderItem, Ticket, Deliverable, Coupon, Affiliate, ProductItem, Delivery, AffiliateEarning, WithdrawRequest } from "@/types/data";
import { ICON_MAP } from "@/types/data";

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

// Colunas essenciais para o frontend (Card e Page)
// REMOVIDO: plans
const PRODUCT_SELECT_FIELDS = 'id, title, slug, description, long_description, category_id, price, currency, vendor, thumbnail_url, type, stock, status, is_featured, created_at, delivery_model, max_deliveries';
const CATEGORY_SELECT_FIELDS = 'id, name, slug, description, icon_name';

// --- Fetching Functions ---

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

// CORRIGIDO: Busca apenas produtos com status 'Active' para o frontend
const fetchActiveProducts = async (): Promise<Product[]> => {
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_SELECT_FIELDS)
    .eq('status', 'Active') // Filtra apenas produtos ativos
    .order('created_at', { ascending: false });

  if (error) {
    console.error("Supabase Error (Active Products):", error.message);
    throw new Error(error.message);
  }
  return data as Product[];
};

// NOVO: Busca produtos em destaque
const fetchFeaturedProducts = async (): Promise<Product[]> => {
    const { data, error } = await supabase
        .from('products')
        .select(PRODUCT_SELECT_FIELDS)
        .eq('status', 'Active')
        .eq('is_featured', true) // Filtra por destaque
        .order('created_at', { ascending: false });

    if (error) {
        console.error("Supabase Error (Featured Products):", error.message);
        throw new Error(error.message);
    }
    return data as Product[];
};


// NOVO: Busca todos os produtos para o Admin
const fetchAllProducts = async (): Promise<Product[]> => {
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_SELECT_FIELDS)
    .order('created_at', { ascending: false });

  if (error) {
    console.error("Supabase Error (All Products):", error.message);
    throw new Error(error.message);
  }
  return data as Product[];
};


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
    .order('created_at', { ascending: false });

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
        .order('created_at', { ascending: false });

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
        .order('delivered_at', { ascending: false });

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
    const { data, error } = await supabase
        .from('affiliates')
        .select('id, user_id, code, commission_rate, is_active, created_at') // Colunas essenciais
        .order('code', { ascending: true });

    if (error) {
        console.error("Supabase Error (Affiliates):", error.message);
        throw new Error(error.message);
    }
    return data as Affiliate[];
};

// NOVO: Fetch Affiliate Earnings
const fetchAffiliateEarnings = async (userId: string | null): Promise<AffiliateEarning[]> => {
    if (!userId) return [];
    
    // CORRIGIDO: Usando o nome da coluna 'buyer_id' para o join com users_profiles
    const { data, error } = await supabase
        .from('affiliate_earnings')
        .select('id, referrer_id, buyer_id, order_id, amount_earned, created_at, status, orders(total), buyer_profile:users_profiles!affiliate_earnings_buyer_id_fkey(full_name)')
        .order('created_at', { ascending: false });

    if (error) {
        console.error("Supabase Error (Affiliate Earnings):", error.message);
        throw new Error(error.message);
    }
    return data as AffiliateEarning[];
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


export const fetchUserProfile = async (auth_uid: string): Promise<UserProfile | null> => {
  const { data: profileData, error: profileError } = await supabase
    // REMOVIDO: is_active
    .from('users_profiles')
    .select('id, auth_uid, full_name, email, phone, role, avatar_url, payment_number, created_at, referrer_id') // Adicionado referrer_id
    .eq('auth_uid', auth_uid)
    .single();

  if (profileError && profileError.code !== 'PGRST116') { // Ignore 'No rows found'
    console.error("Supabase Error (Single User Profile):", profileError.message);
    throw new Error(profileError.message);
  }
  
  if (!profileData) return null;

  // Adiciona is_active como true por padrão, já que a coluna não existe no DB
  return { ...profileData, is_active: true } as UserProfile;
};


// --- Hooks ---

export const useCategories = () => {
  return useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
    staleTime: Infinity, // Carregamento instantâneo após o primeiro fetch
  });
};

// Hook para produtos ativos (Frontend)
export const useActiveProducts = () => {
  return useQuery({
    queryKey: ['active_products'],
    queryFn: fetchActiveProducts,
    staleTime: Infinity, // Carregamento instantâneo após o primeiro fetch
  });
};

// Hook para produtos em destaque (Frontend)
export const useFeaturedProducts = () => {
    return useQuery({
        queryKey: ['featured_products'],
        queryFn: fetchFeaturedProducts,
        staleTime: Infinity, // Carregamento instantâneo após o primeiro fetch
    });
};

// Hook para todos os produtos (Admin)
export const useAllProducts = (isAdmin: boolean) => {
  return useQuery({
    queryKey: ['all_products'],
    queryFn: fetchAllProducts,
    enabled: isAdmin, // Só busca se for admin
    staleTime: 1000 * 60 * 1, // Admin pode precisar de dados mais recentes
  });
};

export const useReviews = () => {
  return useQuery({
    queryKey: ['reviews'],
    queryFn: fetchReviews,
    staleTime: 1000 * 60 * 1,
  });
};

export const useOrders = (userId: string | null, isAdmin: boolean) => {
  return useQuery({
    queryKey: ['orders', userId, isAdmin],
    queryFn: () => fetchOrders(userId, isAdmin),
    enabled: !!userId, // Enable if user is logged in (admin or user)
    staleTime: 1000 * 30,
  });
};

export const useRefunds = (userId: string | null, isAdmin: boolean) => {
  return useQuery({
    queryKey: ['refunds', userId, isAdmin],
    queryFn: () => fetchRefunds(userId, isAdmin),
    enabled: !!userId,
    staleTime: 1000 * 30,
  });
};

export const useTickets = (userId: string | null, isAdmin: boolean) => {
  return useQuery({
    queryKey: ['tickets', userId, isAdmin],
    queryFn: () => fetchTickets(userId, isAdmin),
    enabled: !!userId,
    staleTime: 1000 * 30,
  });
};

export const useAllUsers = (isAdmin: boolean) => {
  return useQuery({
    queryKey: ['users_profiles'],
    queryFn: fetchAllUserProfiles,
    enabled: isAdmin,
    staleTime: 1000 * 60 * 5,
  });
};

// NOVO: Hook para Product Items (Admin)
export const useAllProductItems = (isAdmin: boolean) => {
    return useQuery({
        queryKey: ['product_items'],
        queryFn: fetchAllProductItems,
        enabled: isAdmin,
        staleTime: 1000 * 60 * 5,
    });
};

// NOVO: Hook para Deliveries (Admin)
export const useAllDeliveries = (isAdmin: boolean) => {
    return useQuery({
        queryKey: ['deliveries'],
        queryFn: fetchAllDeliveries,
        enabled: isAdmin,
        staleTime: 1000 * 60 * 5,
    });
};


export const useAdminNotifications = (isAdmin: boolean) => {
    return useQuery({
        queryKey: ['admin_notifications'],
        queryFn: fetchAdminNotifications,
        enabled: isAdmin,
        staleTime: 1000 * 30, // Atualiza a cada 30 segundos
    });
};

export const useInboundEmails = (isAdmin: boolean) => {
    return useQuery({
        queryKey: ['inbound_emails'],
        queryFn: () => fetchInboundEmails(isAdmin),
        enabled: isAdmin,
        staleTime: 1000 * 30,
    });
};

export const useCoupons = () => {
    return useQuery({
        queryKey: ['coupons'],
        queryFn: fetchCoupons,
        staleTime: 1000 * 60 * 5,
    });
};

export const useAffiliates = () => {
    return useQuery({
        queryKey: ['affiliates'],
        queryFn: fetchAffiliates,
        staleTime: 1000 * 60 * 5,
    });
};

// NOVO: Hook para Ganhos de Afiliados
export const useAffiliateEarnings = (userId: string | null) => {
    return useQuery({
        queryKey: ['affiliate_earnings', userId],
        queryFn: () => fetchAffiliateEarnings(userId),
        enabled: !!userId,
        staleTime: 1000 * 30,
    });
};

// NOVO: Hook para Pedidos de Saque
export const useWithdrawRequests = (userId: string | null, isAdmin: boolean) => {
    return useQuery({
        queryKey: ['withdraw_requests', userId, isAdmin],
        queryFn: () => fetchWithdrawRequests(userId, isAdmin),
        enabled: !!userId,
        staleTime: 1000 * 30,
    });
};


export const fetchUserProfile = async (auth_uid: string): Promise<UserProfile | null> => {
  const { data: profileData, error: profileError } = await supabase
    // REMOVIDO: is_active
    .from('users_profiles')
    .select('id, auth_uid, full_name, email, phone, role, avatar_url, payment_number, created_at, referrer_id') // Adicionado referrer_id
    .eq('auth_uid', auth_uid)
    .single();

  if (profileError && profileError.code !== 'PGRST116') { // Ignore 'No rows found'
    console.error("Supabase Error (Single User Profile):", profileError.message);
    throw new Error(profileError.message);
  }
  
  if (!profileData) return null;

  // Adiciona is_active como true por padrão, já que a coluna não existe no DB
  return { ...profileData, is_active: true } as UserProfile;
};


// --- Hooks ---

export const useCategories = () => {
  return useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
    staleTime: Infinity, // Carregamento instantâneo após o primeiro fetch
  });
};

// Hook para produtos ativos (Frontend)
export const useActiveProducts = () => {
  return useQuery({
    queryKey: ['active_products'],
    queryFn: fetchActiveProducts,
    staleTime: Infinity, // Carregamento instantâneo após o primeiro fetch
  });
};

// Hook para produtos em destaque (Frontend)
export const useFeaturedProducts = () => {
    return useQuery({
        queryKey: ['featured_products'],
        queryFn: fetchFeaturedProducts,
        staleTime: Infinity, // Carregamento instantâneo após o primeiro fetch
    });
};

// Hook para todos os produtos (Admin)
export const useAllProducts = (isAdmin: boolean) => {
  return useQuery({
    queryKey: ['all_products'],
    queryFn: fetchAllProducts,
    enabled: isAdmin, // Só busca se for admin
    staleTime: 1000 * 60 * 1, // Admin pode precisar de dados mais recentes
  });
};

export const useReviews = () => {
  return useQuery({
    queryKey: ['reviews'],
    queryFn: fetchReviews,
    staleTime: 1000 * 60 * 1,
  });
};

export const useOrders = (userId: string | null, isAdmin: boolean) => {
  return useQuery({
    queryKey: ['orders', userId, isAdmin],
    queryFn: () => fetchOrders(userId, isAdmin),
    enabled: !!userId, // Enable if user is logged in (admin or user)
    staleTime: 1000 * 30,
  });
};

export const useRefunds = (userId: string | null, isAdmin: boolean) => {
  return useQuery({
    queryKey: ['refunds', userId, isAdmin],
    queryFn: () => fetchRefunds(userId, isAdmin),
    enabled: !!userId,
    staleTime: 1000 * 30,
  });
};

export const useTickets = (userId: string | null, isAdmin: boolean) => {
  return useQuery({
    queryKey: ['tickets', userId, isAdmin],
    queryFn: () => fetchTickets(userId, isAdmin),
    enabled: !!userId,
    staleTime: 1000 * 30,
  });
};

export const useAllUsers = (isAdmin: boolean) => {
  return useQuery({
    queryKey: ['users_profiles'],
    queryFn: fetchAllUserProfiles,
    enabled: isAdmin,
    staleTime: 1000 * 60 * 5,
  });
};

// NOVO: Hook para Product Items (Admin)
export const useAllProductItems = (isAdmin: boolean) => {
    return useQuery({
        queryKey: ['product_items'],
        queryFn: fetchAllProductItems,
        enabled: isAdmin,
        staleTime: 1000 * 60 * 5,
    });
};

// NOVO: Hook para Deliveries (Admin)
export const useAllDeliveries = (isAdmin: boolean) => {
    return useQuery({
        queryKey: ['deliveries'],
        queryFn: fetchAllDeliveries,
        enabled: isAdmin,
        staleTime: 1000 * 60 * 5,
    });
};


export const useAdminNotifications = (isAdmin: boolean) => {
    return useQuery({
        queryKey: ['admin_notifications'],
        queryFn: fetchAdminNotifications,
        enabled: isAdmin,
        staleTime: 1000 * 30, // Atualiza a cada 30 segundos
    });
};

export const useInboundEmails = (isAdmin: boolean) => {
    return useQuery({
        queryKey: ['inbound_emails'],
        queryFn: () => fetchInboundEmails(isAdmin),
        enabled: isAdmin,
        staleTime: 1000 * 30,
    });
};

export const useCoupons = () => {
    return useQuery({
        queryKey: ['coupons'],
        queryFn: fetchCoupons,
        staleTime: 1000 * 60 * 5,
    });
};

export const useAffiliates = () => {
    return useQuery({
        queryKey: ['affiliates'],
        queryFn: fetchAffiliates,
        staleTime: 1000 * 60 * 5,
    });
};

// NOVO: Hook para Ganhos de Afiliados
export const useAffiliateEarnings = (userId: string | null) => {
    return useQuery({
        queryKey: ['affiliate_earnings', userId],
        queryFn: () => fetchAffiliateEarnings(userId),
        enabled: !!userId,
        staleTime: 1000 * 30,
    });
};

// NOVO: Hook para Pedidos de Saque
export const useWithdrawRequests = (userId: string | null, isAdmin: boolean) => {
    return useQuery({
        queryKey: ['withdraw_requests', userId, isAdmin],
        queryFn: () => fetchWithdrawRequests(userId, isAdmin),
        enabled: !!userId,
        staleTime: 1000 * 30,
    });
};
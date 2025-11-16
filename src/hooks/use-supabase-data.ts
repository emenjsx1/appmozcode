import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Product, Category, UserProfile, Order, Review, Refund, OrderItem, Ticket, Deliverable, Coupon, Affiliate, ProductItem, Delivery } from "@/types/data";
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

// --- Fetching Functions ---

const fetchCategories = async (): Promise<Category[]> => {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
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
    .select('*')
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
        .select('*')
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
    .select('*')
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
    .select('*, users_profiles(full_name)') // Join with users_profiles to get user name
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
        .select('*')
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
    .select('*')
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
  // Se for admin, buscamos todos os perfis necessários para mapear todos os pedidos.
  // Se for usuário, o RLS garante que ele só veja seus próprios pedidos, mas precisamos do nome.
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
  
  // Revertendo o JOIN de refunds para usar a sintaxe simples, pois o JOIN complexo falhou.
  // Vamos buscar o nome do solicitante separadamente no mapeamento.
  let query = supabase
    .from('refunds')
    .select('*, orders(user_id)') 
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
    .select('*, users_profiles(full_name, email)')
    .order('created_at', { ascending: false });
    
  // Se não for admin, o RLS garante que ele só veja os seus, mas o hook precisa ser ativado.
  // Se for admin, ele verá todos.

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
    .from('users_profiles')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error("Supabase Error (All Users):", error.message);
    throw new Error(error.message);
  }
  return data as UserProfile[];
};

// REMOVIDO: fetchAllDeliverables (substituído por ProductItems)
const fetchAllDeliverables = async (): Promise<Deliverable[]> => {
  const { data, error } = await supabase
    .from('deliverables')
    .select('*, products(title)')
    .order('expiry_date', { ascending: true });

  if (error) {
    console.error("Supabase Error (Deliverables):", error.message);
    throw new Error(error.message);
  }
  return data as Deliverable[];
};

// NOVO: Fetch Product Items for Admin
const fetchAllProductItems = async (): Promise<ProductItem[]> => {
    const { data, error } = await supabase
        .from('product_items')
        .select('*, products(title)')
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
        .select('*, product_items(*, products(title)), orders(user_id)')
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
        .select('*')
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
        .select('*')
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
        .select('*')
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
        .select('*')
        .order('code', { ascending: true });

    if (error) {
        console.error("Supabase Error (Affiliates):", error.message);
        throw new Error(error.message);
    }
    return data as Affiliate[];
};


export const fetchUserProfile = async (auth_uid: string): Promise<UserProfile | null> => {
  const { data: profileData, error: profileError } = await supabase
    .from('users_profiles')
    .select('*')
    .eq('auth_uid', auth_uid)
    .single();

  if (profileError && profileError.code !== 'PGRST116') { // Ignore 'No rows found'
    console.error("Supabase Error (Single User Profile):", profileError.message);
    throw new Error(profileError.message);
  }
  
  if (!profileData) return null;

  return profileData as UserProfile;
};


// --- Hooks ---

export const useCategories = () => {
  return useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

// Hook para produtos ativos (Frontend) - Agora inclui Paused/Stock 0
export const useActiveProducts = () => {
  return useQuery({
    queryKey: ['active_products'],
    queryFn: fetchActiveProducts,
    staleTime: 1000 * 30, // Reduzido para 30 segundos
  });
};

// Hook para produtos em destaque (Frontend)
export const useFeaturedProducts = () => {
    return useQuery({
        queryKey: ['featured_products'],
        queryFn: fetchFeaturedProducts,
        staleTime: 1000 * 30, // Reduzido para 30 segundos
    });
};

// Hook para todos os produtos (Admin)
export const useAllProducts = (isAdmin: boolean) => {
  return useQuery({
    queryKey: ['all_products'],
    queryFn: fetchAllProducts,
    enabled: isAdmin, // Só busca se for admin
    staleTime: 1000 * 60 * 1,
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

// REMOVIDO: useAllDeliverables
export const useAllDeliverables = (isAdmin: boolean) => {
  return useQuery({
    queryKey: ['deliverables'],
    queryFn: fetchAllDeliverables,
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
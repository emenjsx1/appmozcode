import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Product, Category, UserProfile, Order, Review, Refund, OrderItem } from "@/types/data";
import { ICON_MAP } from "@/types/data";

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

const fetchProducts = async (): Promise<Product[]> => {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('status', 'Active')
    .order('created_at', { ascending: false });

  if (error) {
    console.error("Supabase Error (Products):", error.message);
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
  
  // Consulta a View orders_with_profiles
  let query = supabase
    .from('orders_with_profiles') // Usando a View
    .select('*')
    .order('created_at', { ascending: false });

  const { data: ordersData, error: ordersError } = await query;

  if (ordersError) {
    console.error("Supabase Error (Orders):", ordersError.message);
    throw new Error(ordersError.message);
  }
  
  const orders = ordersData as Order[];
  
  // Busca os itens de pedido separadamente
  const orderIds = orders.map(o => o.id);
  const items = await fetchOrderItems(orderIds);
  
  // Mapeia os itens de volta para os pedidos
  return orders.map(order => ({
      ...order,
      order_items: items.filter(item => item.order_id === order.id)
  }));
};

const fetchRefunds = async (userId: string | null, isAdmin: boolean): Promise<Refund[]> => {
  if (!userId) return [];
  
  // Usamos 'requested_by:users_profiles(full_name)' para fazer o JOIN através da nova FK
  let query = supabase
    .from('refunds')
    .select('*, orders(user_id), requested_by:users_profiles(full_name)') 
    .order('created_at', { ascending: false });

  const { data, error } = await query;

  if (error) {
    console.error("Supabase Error (Refunds):", error.message);
    throw new Error(error.message);
  }
  
  // Mapeamento para garantir que o nome do solicitante seja acessível
  return data.map(r => ({
    ...r,
    user_id: r.orders?.user_id || 'unknown', // Extract user_id from joined order
    requested_by_name: Array.isArray(r.requested_by) ? r.requested_by[0]?.full_name : r.requested_by?.full_name || 'N/A' // Extract requester name
  })) as Refund[];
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

export const useProducts = () => {
  return useQuery({
    queryKey: ['products'],
    queryFn: fetchProducts,
    staleTime: 1000 * 60 * 5,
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

export const useAllUsers = (isAdmin: boolean) => {
  return useQuery({
    queryKey: ['users_profiles'],
    queryFn: fetchAllUserProfiles,
    enabled: isAdmin,
    staleTime: 1000 * 60 * 5,
  });
};
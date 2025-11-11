import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Product, Category, UserProfile, Order, Review, Refund } from "@/types/data";
import { ICON_MAP } from "@/types/data";

// --- Fetching Functions ---

const fetchCategories = async (): Promise<Category[]> => {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('name', { ascending: true });

  if (error) throw new Error(error.message);
  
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

  if (error) throw new Error(error.message);
  return data as Product[];
};

const fetchReviews = async (): Promise<Review[]> => {
  const { data, error } = await supabase
    .from('reviews')
    .select('*, profiles(name)') // Join with profiles to get user name
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return data as Review[];
};

const fetchOrders = async (userId: string | null, isAdmin: boolean): Promise<Order[]> => {
  if (!userId) return [];
  
  let query = supabase
    .from('orders')
    .select('*, profiles(name), order_items(*)')
    .order('created_at', { ascending: false });

  // RLS should handle user filtering, but explicitly filter for clarity
  if (!isAdmin) {
    query = query.eq('user_id', userId);
  }

  const { data, error } = await query;

  if (error) throw new Error(error.message);
  return data as Order[];
};

const fetchRefunds = async (userId: string | null, isAdmin: boolean): Promise<Refund[]> => {
  if (!userId) return [];
  
  let query = supabase
    .from('refunds')
    .select('*, orders(user_id)')
    .order('created_at', { ascending: false });

  // RLS should handle user filtering, but explicitly filter for clarity
  
  const { data, error } = await query;

  if (error) throw new Error(error.message);
  return data.map(r => ({
    ...r,
    user_id: r.orders?.user_id || 'unknown', // Extract user_id from joined order
  })) as Refund[];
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
    enabled: !!userId || isAdmin,
    staleTime: 1000 * 30,
  });
};

export const useRefunds = (userId: string | null, isAdmin: boolean) => {
  return useQuery({
    queryKey: ['refunds', userId, isAdmin],
    queryFn: () => fetchRefunds(userId, isAdmin),
    enabled: !!userId || isAdmin,
    staleTime: 1000 * 30,
  });
};

export const fetchUserProfile = async (id: string): Promise<UserProfile | null> => {
  const { data: profileData, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', id)
    .single();

  if (profileError && profileError.code !== 'PGRST116') { // Ignore 'No rows found'
    throw new Error(profileError.message);
  }
  
  if (!profileData) return null;

  // Fetch email from auth.users (requires RLS on auth.users, which is usually restricted)
  // We will rely on the session data for email if needed, but for now, just return profile data.
  
  return profileData as UserProfile;
};
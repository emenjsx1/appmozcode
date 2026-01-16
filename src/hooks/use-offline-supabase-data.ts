/**
 * Offline-enabled wrappers for Supabase data hooks
 * These hooks automatically cache responses and provide offline fallback
 */

import { useOfflineQuery } from './use-offline-query';
import { 
  fetchUserProfile,
  type AdminNotification,
  type InboundEmail,
  type AuditLog
} from './use-supabase-data';
import { supabase } from '@/integrations/supabase/client';
import { Product, Category, UserProfile, Order, Review, Refund, Ticket } from '@/types/data';

// Cache TTL constants (in milliseconds)
const CACHE_TTL = {
  SHORT: 1000 * 60 * 5,      // 5 minutes - for frequently changing data
  MEDIUM: 1000 * 60 * 30,    // 30 minutes - for moderately changing data
  LONG: 1000 * 60 * 60,      // 1 hour - for rarely changing data
  VERY_LONG: 1000 * 60 * 60 * 24, // 24 hours - for static data
};

// Select field constants (same as in use-supabase-data.ts)
const PRODUCT_SELECT_FIELDS = 'id, title, slug, description, long_description, category_id, price, currency, vendor, thumbnail_url, type, stock, status, is_featured, created_at, delivery_model, max_deliveries';
const CATEGORY_SELECT_FIELDS = 'id, name, slug, description, icon_name';
const USER_PROFILE_SELECT_FIELDS = 'id, auth_uid, full_name, email, phone, role, avatar_url, payment_number, created_at, referrer_id';

/**
 * Offline-enabled hook for fetching categories
 * Categories are cached for 24 hours as they rarely change
 */
export const useOfflineCategories = () => {
  return useOfflineQuery({
    queryKey: ['categories'],
    queryFn: async (): Promise<Category[]> => {
      const { data, error } = await supabase
        .from('categories')
        .select(CATEGORY_SELECT_FIELDS)
        .order('name', { ascending: true });

      if (error) {
        console.error("Supabase Error (Categories):", error.message);
        throw new Error(error.message);
      }
      
      return data as Category[];
    },
    cacheTTL: CACHE_TTL.VERY_LONG,
    staleTime: Infinity,
  });
};

/**
 * Offline-enabled hook for fetching featured products
 * Featured products are cached for 1 hour
 */
export const useOfflineFeaturedProducts = () => {
  return useOfflineQuery({
    queryKey: ['featured_products'],
    queryFn: async (): Promise<Product[]> => {
      const { data, error } = await supabase
        .from('products')
        .select(PRODUCT_SELECT_FIELDS)
        .eq('status', 'Active')
        .eq('is_featured', true)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) {
        console.error("Supabase Error (Featured Products):", error.message);
        throw new Error(error.message);
      }
      return data as Product[];
    },
    cacheTTL: CACHE_TTL.LONG,
    staleTime: Infinity,
  });
};

/**
 * Offline-enabled hook for fetching user orders
 * Orders are cached for 30 minutes
 */
export const useOfflineOrders = (userId: string | null, isAdmin: boolean) => {
  return useOfflineQuery({
    queryKey: ['orders', userId, isAdmin],
    queryFn: async (): Promise<Order[]> => {
      if (!userId) return [];
      
      let query = supabase
        .from('orders')
        .select('id, user_id, total, status, payment_method, payment_ref, download_link, created_at')
        .order('created_at', { ascending: false });

      const { data: ordersData, error: ordersError } = await query;

      if (ordersError) {
        console.error("Supabase Error (Orders):", ordersError.message);
        throw new Error(ordersError.message);
      }
      
      return ordersData as Order[];
    },
    enabled: !!userId,
    cacheTTL: CACHE_TTL.MEDIUM,
    staleTime: 1000 * 30,
  });
};

/**
 * Offline-enabled hook for fetching user profile
 * Profile is cached for 30 minutes
 */
export const useOfflineUserProfile = (auth_uid: string | null) => {
  return useOfflineQuery({
    queryKey: ['user_profile', auth_uid],
    queryFn: async (): Promise<UserProfile | null> => {
      if (!auth_uid) return null;
      return fetchUserProfile(auth_uid);
    },
    enabled: !!auth_uid,
    cacheTTL: CACHE_TTL.MEDIUM,
    staleTime: 1000 * 60 * 5,
  });
};

/**
 * Offline-enabled hook for fetching reviews
 * Reviews are cached for 5 minutes
 */
export const useOfflineReviews = () => {
  return useOfflineQuery({
    queryKey: ['reviews'],
    queryFn: async (): Promise<any[]> => {
      const { data, error } = await supabase
        .from('reviews')
        .select('id, product_id, user_id, rating, comment, status, created_at, users_profiles(full_name)')
        .order('created_at', { ascending: false });

      if (error) {
        console.error("Supabase Error (Reviews):", error.message);
        throw new Error(error.message);
      }
      return data || [];
    },
    cacheTTL: CACHE_TTL.SHORT,
    staleTime: 1000 * 60 * 1,
  });
};

/**
 * Offline-enabled hook for fetching tickets
 * Tickets are cached for 30 minutes
 */
export const useOfflineTickets = (userId: string | null, isAdmin: boolean) => {
  return useOfflineQuery({
    queryKey: ['tickets', userId, isAdmin],
    queryFn: async (): Promise<any[]> => {
      if (!userId) return [];
      
      let query = supabase
        .from('tickets')
        .select('id, user_id, subject, description, status, priority, admin_response, created_at, users_profiles(full_name, email)')
        .order('created_at', { ascending: false });
        
      const { data, error } = await query;

      if (error) {
        console.error("Supabase Error (Tickets):", error.message);
        throw new Error(error.message);
      }
      return data || [];
    },
    enabled: !!userId,
    cacheTTL: CACHE_TTL.MEDIUM,
    staleTime: 1000 * 30,
  });
};

// Export all hooks
export {
  useOfflineQuery,
};

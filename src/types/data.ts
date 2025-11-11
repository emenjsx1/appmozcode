import { Tv, Cpu, Gift, Zap, Tag } from "lucide-react";

// Mapeamento de ícones para uso no frontend
export const ICON_MAP: { [key: string]: React.ElementType } = {
  Tv, Cpu, Gift, Zap, Tag
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  icon_name: string;
  icon: React.ElementType; // Adicionado para compatibilidade com componentes existentes
};

export type Product = {
  id: string;
  title: string; // Renomeado de 'name' para 'title'
  description: string;
  long_description: string;
  price: number;
  discount: number;
  category_slug: string;
  file_url: string;
  thumbnail_url: string; // Renomeado de 'image_url' para 'thumbnail_url'
  is_featured: boolean;
  status: "Active" | "Inactive" | "Paused";
  created_at: string;
  // Simulação de planos (mantido no frontend por enquanto, mas não no DB)
  plans?: { name: string; price: number }[]; 
};

export type Review = {
  id: string;
  product_id: string;
  user_id: string;
  rating: number;
  comment: string;
  is_approved: boolean;
  created_at: string;
  // Dados de join (para exibir o nome do usuário)
  profiles?: { name: string };
};

export type UserProfile = {
  id: string;
  name: string;
  phone: string;
  role: "user" | "admin";
  is_active: boolean;
  avatar_url: string;
  created_at: string;
  email?: string; // Email vem de auth.users, mas é útil aqui
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  price: number;
  quantity: number;
  plan_details: string | null;
};

export type Order = {
  id: string;
  user_id: string;
  total: number;
  status: "Completed" | "Pending" | "Cancelled" | "Refunded";
  payment_method: string;
  payment_id: string;
  download_link: string | null;
  created_at: string;
  // Dados de join
  profiles?: { name: string };
  order_items?: OrderItem[];
};

export type Refund = {
  id: string;
  order_id: string;
  user_id: string; // Adicionado para facilitar RLS/lookup
  amount: number;
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
  created_at: string;
  // Dados de join
  orders?: { user_id: string };
};

export type Analytics = {
  id: string;
  total_sales: number;
  total_revenue: number;
  total_users: number;
  top_product: string;
  last_update: string;
};
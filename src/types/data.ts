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
  name: string;
  description: string;
  long_description: string;
  price: number;
  category_slug: string;
  image_url: string;
  is_featured: boolean;
  status: "Active" | "Inactive";
  // Simulação de planos (não armazenado no DB, mas necessário para o frontend)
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
  // Dados de join
  profiles?: { first_name: string; last_name: string };
};

export type UserProfile = {
  id: string;
  first_name: string;
  last_name: string;
  phone: string;
  payment_number: string;
  role: "user" | "admin";
  is_active: boolean;
  avatar_url: string;
  email: string; // Adicionado para conveniência
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  price: number;
  quantity: number;
  plan_details: string | null;
};

export type Order = {
  id: string;
  user_id: string;
  total: number;
  status: "Completed" | "Pending" | "Cancelled";
  payment_method: string;
  created_at: string;
  // Dados de join
  profiles?: { first_name: string; last_name: string };
  order_items?: OrderItem[];
};

export type Refund = {
  id: string;
  order_id: string;
  user_id: string;
  amount: number;
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
  created_at: string;
};
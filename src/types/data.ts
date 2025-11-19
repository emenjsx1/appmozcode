import { Tv, Cpu, Gift, Zap, Tag } from "lucide-react";

// Mapeamento de ícones para uso no frontend
export const ICON_MAP: { [key: string]: React.ElementType } = {
  Tv, Cpu, Gift, Zap, Tag
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon_name: string | null;
  icon: React.ElementType; // Adicionado para compatibilidade com componentes existentes
};

export type Product = {
  id: string;
  title: string; // CORRIGIDO: Usar 'title' em vez de 'name'
  slug: string;
  description: string | null;
  long_description: string | null;
  category_id: string | null; // Mudança: Referencia ID da categoria
  price: number;
  currency: string;
  vendor: string | null;
  thumbnail_url: string | null;
  file_url: string | null; // Mantido como opcional, mas não usado nos formulários de credenciais
  type: string | null;
  stock: number; // NOVO: Quantidade em estoque
  status: "Active" | "Paused" | "Removed";
  is_featured: boolean;
  created_at: string;
  // Novos campos para o modelo de entrega
  delivery_model: 'unit' | 'fixed'; // 'unit' (1:1) ou 'fixed' (1:N)
  max_deliveries: number; // Máximo de entregas para o modelo 'fixed'
  // REMOVIDO: plans?: { name: string; price: number }[]; 
};

// NOVO TIPO: Representa uma credencial/unidade de acesso
export type ProductItem = {
  id: string;
  product_id: string;
  platform: string;
  email: string | null;
  password: string | null;
  access_link: string | null;
  delivery_type: 'credentials' | 'link';
  expiry_date: string | null;
  is_available: boolean; // Se está disponível para ser entregue
  delivery_count: number; // Quantidade de vezes que foi entregue (para modelo 'fixed')
  max_deliveries: number; // Limite de entregas para este item (copiado do produto)
  rules_text: string | null;
  created_at: string;
  // Dados de join
  products?: { title: string };
};

// NOVO TIPO: Registro de entrega para um usuário específico
export type Delivery = {
  id: string;
  order_id: string;
  user_id: string;
  product_item_id: string;
  delivered_at: string;
  // Dados de join
  product_items?: ProductItem;
  orders?: { user_id: string };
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

export type Review = {
  id: string;
  product_id: string;
  user_id: string;
  rating: number;
  comment: string | null;
  status: "Pending" | "Approved" | "Rejected"; // Mudança: status em vez de is_approved
  created_at: string;
  // Dados de join (para exibir o nome do usuário)
  users_profiles?: { full_name: string }; // Mudança: nome da tabela de join
};

export type UserProfile = {
  id: string; // ID da tabela users_profiles
  auth_uid: string; // ID do auth.users
  full_name: string; // Mudança: name -> full_name
  email: string;
  phone: string | null;
  role: "user" | "admin" | "seller"; // Mudança: user -> client/user
  // REMOVIDO: is_active: boolean; 
  avatar_url: string | null;
  payment_number: string | null;
  created_at: string;
  referrer_id: string | null; // Adicionado
};

export type Order = {
  id: string;
  user_id: string; // auth.uid
  total: number;
  status: "Pending" | "Completed" | "Cancelled" | "Refunded";
  payment_method: string | null;
  payment_ref: string | null; // Mudança: payment_id -> payment_ref
  download_link: string | null;
  created_at: string; // CORRIGIDO: Usar created_at em vez de date
  // Dados de join
  user_full_name?: string; // NOVO: Nome do usuário vindo da View
  order_items?: OrderItem[];
};

export type Refund = {
  id: string;
  order_id: string;
  requested_by: string; // auth.uid
  amount: number;
  reason: string | null;
  status: "Pending" | "Approved" | "Denied";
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

export type Ticket = {
  id: string;
  user_id: string; // auth.uid
  subject: string;
  description: string;
  status: 'Open' | 'In Progress' | 'Closed';
  priority: 'Low' | 'Medium' | 'High';
  admin_response: string | null;
  created_at: string;
  // Dados de join
  users_profiles?: { full_name: string; email: string };
};

export type Coupon = {
  id: string;
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_purchase: number;
  max_uses: number | null;
  current_uses: number;
  expiry_date: string | null;
  is_active: boolean;
};

export type Affiliate = {
  id: string;
  user_id: string;
  code: string;
  commission_rate: number;
  is_active: boolean;
  created_at: string;
};

export type AffiliateEarning = {
  id: string;
  referrer_id: string | null;
  buyer_id: string | null;
  order_id: string | null;
  amount_earned: number;
  created_at: string;
  status: 'pending' | 'paid';
  // Dados de join
  orders?: { total: number };
  buyer_id?: { full_name: string }; // CORRIGIDO: Usando 'buyer_id' como alias para o perfil do comprador
};

export type WithdrawRequest = {
  id: string;
  user_id: string | null;
  amount: number;
  wallet_number: string;
  method: string;
  status: 'pending' | 'paid' | 'failed';
  created_at: string;
};
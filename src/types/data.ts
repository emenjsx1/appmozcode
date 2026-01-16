// src/types/data.ts

import { LucideIcon } from 'lucide-react';
import { Tv, Cpu, Gift, Zap, Tag } from 'lucide-react';

// --- Tipos Base ---

export interface Category {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    icon_name: string | null;
    icon: LucideIcon; // Componente do ícone Lucide
    created_at: string;
}

export interface Product {
    id: string;
    title: string;
    slug: string | null;
    description: string | null;
    long_description: string | null;
    category_id: string | null;
    price: number;
    discount: number;
    file_url: string | null;
    thumbnail_url: string | null;
    is_featured: boolean;
    status: 'Active' | 'Paused' | 'Removed';
    created_at: string;
    currency: string | null;
    vendor: string | null;
    type: string | null;
    stock: number;
    download_link: string | null;
    delivery_model: 'unit' | 'fixed';
    max_deliveries: number;
}

export interface ProductItem {
    id: string;
    product_id: string;
    platform: string;
    email: string | null;
    password: string | null;
    access_link: string | null;
    delivery_type: 'credentials' | 'link';
    expiry_date: string | null;
    rules_text: string | null;
    delivery_agent: string | null;
    is_available: boolean;
    delivery_count: number;
    max_deliveries: number;
    created_at: string;
    // Relações (opcionais para o frontend)
    products?: Pick<Product, 'title'>;
}

export interface UserProfile {
    id: string; // ID da tabela users_profiles
    auth_uid: string; // ID do auth.users
    full_name: string;
    email: string;
    phone: string | null;
    role: 'user' | 'admin';
    avatar_url: string | null;
    payment_number: string | null;
    created_at: string;
    referrer_id: string | null; // ID do afiliado que referiu
    is_active: boolean; // Simulado, pois a coluna foi removida do DB
}

export interface OrderItem {
    id: string;
    order_id: string;
    product_id: string;
    product_name: string;
    price: number;
    quantity: number;
    plan_details: string | null;
}

export interface Order {
    id: string;
    user_id: string;
    user_full_name: string | null; // Adicionado para Admin/UI
    total: number;
    status: 'Pending' | 'Completed' | 'Cancelled' | 'Refunded';
    payment_method: string | null;
    payment_ref: string | null;
    download_link: string | null;
    created_at: string;
    order_items?: OrderItem[];
}

export interface Review {
    id: string;
    product_id: string;
    user_id: string;
    rating: number;
    comment: string | null;
    is_approved: boolean;
    status: 'Pending' | 'Approved' | 'Rejected';
    created_at: string;
    users_profiles?: Pick<UserProfile, 'full_name'>;
}

export interface Refund {
    id: string;
    order_id: string;
    requested_by: string; // auth_uid do solicitante
    amount: number;
    reason: string | null;
    status: 'Pending' | 'Approved' | 'Denied';
    created_at: string;
    user_id: string; // user_id do pedido (para Admin)
    orders?: Pick<Order, 'user_id'>;
}

export interface Ticket {
    id: string;
    user_id: string | null;
    subject: string;
    description: string;
    status: 'Open' | 'In Progress' | 'Closed';
    priority: 'Low' | 'Medium' | 'High';
    admin_response: string | null;
    created_at: string;
    users_profiles?: Pick<UserProfile, 'full_name' | 'email'>;
}

export interface Deliverable {
    id: string;
    order_id: string;
    user_id: string;
    product_item_id: string;
    delivered_at: string;
    // Relações
    product_items?: Pick<ProductItem, 'products'>;
    orders?: Pick<Order, 'user_id'>;
}

export interface Coupon {
    id: string;
    code: string;
    discount_type: 'percentage' | 'fixed';
    discount_value: number;
    min_purchase: number;
    max_uses: number | null;
    current_uses: number;
    expiry_date: string | null;
    is_active: boolean;
    created_at: string;
}

export interface Affiliate {
    id: string;
    user_id: string;
    code: string; // Código amigável (mantido para referência)
    coupon_id: string | null; // ID do cupom do afiliado
    commission_rate: number; // Decimal (ex: 0.10) - agora vem do cupom
    is_active: boolean;
    created_at: string;
    sales_count: number;
    // Relações (opcional)
    users_profiles?: Pick<UserProfile, 'full_name'>;
    coupons?: Pick<Coupon, 'code' | 'discount_type' | 'discount_value'> | null; // Cupom do afiliado (objeto único, não array)
}

export interface AffiliateEarning {
    id: string;
    referrer_id: string;
    buyer_id: string | null; // auth_uid do comprador
    order_id: string;
    amount_earned: number;
    created_at: string;
    status: 'pending' | 'paid';
    // Relações
    orders?: Pick<Order, 'total'>;
    buyer_profile?: Pick<UserProfile, 'full_name'>; // Perfil do comprador (separado de buyer_id)
}

export interface WithdrawRequest {
    id: string;
    user_id: string;
    amount: number;
    wallet_number: string;
    method: 'mpesa' | 'emola';
    status: 'pending' | 'paid' | 'failed';
    created_at: string;
}

// --- Mapeamento de Ícones ---
export const ICON_MAP: { [key: string]: LucideIcon } = {
    Tv: Tv,
    Cpu: Cpu,
    Gift: Gift,
    Zap: Zap,
    Tag: Tag,
};
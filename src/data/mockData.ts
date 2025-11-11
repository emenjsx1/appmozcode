import { Tv, Cpu, Gift, Zap } from "lucide-react";
import { Product, Category, UserProfile, Order, Review, Refund, OrderItem } from "@/types/data";

// --- Dados Simulados (Usados apenas para inicialização e fallback) ---

// UUIDs usados:
const CATEGORY_ID_STREAMING = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
const PRODUCT_ID_NETFLIX = 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380b11';

// Exportando listas vazias ou apenas a estrutura mínima, pois os dados virão do Supabase.
export const CATEGORIES: Category[] = [];
export const PRODUCTS: Product[] = [];

// Removendo USERS, ORDERS, REVIEWS, REFUNDS mockados, pois serão buscados via hooks.
export const USERS: UserProfile[] = [];
export const ORDERS: Order[] = [];
export const REVIEWS: Review[] = [];
export const REFUNDS: Refund[] = [];
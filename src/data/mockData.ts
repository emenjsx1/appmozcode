import { Tv, Cpu, Gift, Zap } from "lucide-react";
import { Product, Category, UserProfile, Order, Review, Refund, OrderItem } from "@/types/data";

// --- Dados Simulados (Usados apenas para inicialização e fallback) ---

// UUIDs usados:
const CATEGORY_ID_STREAMING = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
const PRODUCT_ID_NETFLIX = 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380b11';

export const CATEGORIES: Category[] = [
  { id: CATEGORY_ID_STREAMING, name: "Streaming", slug: "streaming", icon_name: "Tv", icon: Tv, description: null },
  { id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12', name: "Softwares & IA", slug: "software-ai", icon_name: "Cpu", icon: Cpu, description: null },
  { id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a13', name: "Gift Cards", slug: "gift-cards", icon_name: "Gift", icon: Gift, description: null },
  { id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a14', name: "Créditos Premium", slug: "premium-credits", icon_name: "Zap", icon: Zap, description: null },
];

export const PRODUCTS: Product[] = [
  {
    id: PRODUCT_ID_NETFLIX,
    title: "Netflix Premium (1 Mês)",
    description: "Acesso total ao catálogo da Netflix em 4K.",
    long_description: "Desfrute de filmes, séries e documentários exclusivos em ultra alta definição. Perfeito para toda a família.",
    price: 950.00,
    discount: 0,
    category_id: CATEGORY_ID_STREAMING, // Usando ID válido
    thumbnail_url: "https://picsum.photos/seed/netflix/600/400",
    is_featured: true,
    status: "Active",
    file_url: 'https://storage.supabase.io/v1/object/public/products/netflix_access.txt',
    created_at: "2024-01-01T00:00:00Z",
    currency: 'MZN',
    vendor: 'MozCodes',
    type: 'streaming',
    plans: [
      { name: "1 Mês", price: 950.00 },
      { name: "3 Meses", price: 2700.00 },
    ],
    slug: 'netflix-premium-1-mes',
  },
];

// Removendo USERS, ORDERS, REVIEWS, REFUNDS mockados, pois serão buscados via hooks.
export const USERS: UserProfile[] = [];
export const ORDERS: Order[] = [];
export const REVIEWS: Review[] = [];
export const REFUNDS: Refund[] = [];
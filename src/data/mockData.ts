import { Tv, Cpu, Gift, Zap } from "lucide-react";
import { Product, Category, UserProfile, Order, Review, Refund, OrderItem } from "@/types/data";

// --- Dados Simulados (Usados apenas para inicialização e fallback) ---

export const CATEGORIES: Category[] = [
  { id: "c1", name: "Streaming", slug: "streaming", icon_name: "Tv", icon: Tv },
  { id: "c2", name: "Softwares & IA", slug: "software-ai", icon_name: "Cpu", icon: Cpu },
  { id: "c3", name: "Gift Cards", slug: "gift-cards", icon_name: "Gift", icon: Gift },
  { id: "c4", name: "Créditos Premium", slug: "premium-credits", icon_name: "Zap", icon: Zap },
];

export const PRODUCTS: Product[] = [
  {
    id: "p1",
    title: "Netflix Premium (1 Mês)",
    description: "Acesso total ao catálogo da Netflix em 4K.",
    long_description: "Desfrute de filmes, séries e documentários exclusivos em ultra alta definição. Perfeito para toda a família.",
    price: 950.00,
    discount: 0,
    category_slug: "streaming",
    thumbnail_url: "https://picsum.photos/seed/netflix/600/400",
    is_featured: true,
    status: "Active",
    file_url: 'https://storage.supabase.io/v1/object/public/products/netflix_access.txt',
    created_at: "2024-01-01T00:00:00Z",
    plans: [
      { name: "1 Mês", price: 950.00 },
      { name: "3 Meses", price: 2700.00 },
    ],
  },
  {
    id: "p2",
    title: "ChatGPT Plus (Acesso 1 Ano)",
    description: "Assinatura premium com acesso prioritário e GPT-4.",
    long_description: "Aumente sua produtividade com o modelo de linguagem mais avançado do mercado. Ideal para desenvolvedores e criadores de conteúdo.",
    price: 12000.00,
    discount: 0,
    category_slug: "software-ai",
    thumbnail_url: "https://picsum.photos/seed/ai/600/400",
    is_featured: true,
    status: "Active",
    file_url: 'https://storage.supabase.io/v1/object/public/products/chatgpt_key.txt',
    created_at: "2024-01-01T00:00:00Z",
  },
  {
    id: "p3",
    title: "Gift Card Steam 3000 MT",
    description: "Crédito para sua carteira Steam.",
    long_description: "Compre jogos, DLCs e itens na maior plataforma de jogos para PC.",
    price: 3000.00,
    discount: 0,
    category_slug: "gift-cards",
    thumbnail_url: "https://picsum.photos/seed/steam/600/400",
    is_featured: false,
    status: "Active",
    file_url: 'https://storage.supabase.io/v1/object/public/products/steam_code.txt',
    created_at: "2024-01-01T00:00:00Z",
  },
  {
    id: "p4",
    title: "Midjourney Credits (1000)",
    description: "Créditos para geração de imagens com IA.",
    long_description: "Transforme sua imaginação em arte visual com a inteligência artificial de ponta do Midjourney.",
    price: 1500.00,
    discount: 0,
    category_slug: "premium-credits",
    thumbnail_url: "https://picsum.photos/seed/midjourney/600/400",
    is_featured: true,
    status: "Active",
    file_url: 'https://storage.supabase.io/v1/object/public/products/midjourney_credits.txt',
    created_at: "2024-01-01T00:00:00Z",
  },
  {
    id: "p5",
    title: "Disney+ Anual",
    description: "Todo o conteúdo Disney, Pixar, Marvel, Star Wars e National Geographic.",
    long_description: "Assinatura anual com desconto para acesso ilimitado a todos os clássicos e lançamentos.",
    price: 6000.00,
    discount: 0,
    category_slug: "streaming",
    thumbnail_url: "https://picsum.photos/seed/disney/600/400",
    is_featured: false,
    status: "Active",
    file_url: 'https://storage.supabase.io/v1/object/public/products/disney_access.txt',
    created_at: "2024-01-01T00:00:00Z",
  },
];

// Usuários mockados (serão substituídos por auth.users + profiles)
export const USERS: UserProfile[] = [
  { id: "u1", email: "user@mozzcodes.com", name: "Cliente Teste", role: "user", is_active: true, phone: "841234567", avatar_url: "https://i.pravatar.cc/150?img=1", created_at: "2024-01-01T00:00:00Z" },
  { id: "u2", email: "admin@mozzcodes.com", name: "Admin MozCodes", role: "admin", is_active: true, phone: "829876543", avatar_url: "https://i.pravatar.cc/150?img=2", created_at: "2024-01-01T00:00:00Z" },
];

// Pedidos mockados (serão substituídos por orders + order_items)
export const ORDERS: Order[] = [
  {
    id: "o1",
    user_id: "u1",
    profiles: { name: "Cliente Teste" },
    created_at: "2024-03-01T00:00:00Z",
    total: 950.00,
    payment_method: "M-Pesa",
    payment_id: "MP12345",
    download_link: "https://storage.supabase.io/v1/object/public/products/netflix_access.txt",
    status: "Completed",
    order_items: [{ id: "oi1", order_id: "o1", product_id: "p1", product_name: "Netflix Premium (1 Mês)", price: 950.00, quantity: 1, plan_details: "1 Mês" }],
  },
];

export const REVIEWS: Review[] = [
  {
    id: "r1",
    product_id: "p1",
    user_id: "u1",
    profiles: { name: "Cliente Teste" },
    rating: 5,
    comment: "Excelente serviço, entrega imediata da conta Netflix!",
    is_approved: true,
    created_at: "2024-01-15T00:00:00Z",
  },
];

export const REFUNDS: Refund[] = [
  {
    id: "rfd1",
    order_id: "o1",
    user_id: "u1",
    amount: 950.00,
    reason: "Compra duplicada por engano.",
    status: "Pending",
    created_at: "2024-04-06T00:00:00Z",
  },
];

// Exportando todos os tipos e dados mockados (temporariamente)
export { Product, Category, UserProfile as User, Order, Review, Refund, OrderItem };
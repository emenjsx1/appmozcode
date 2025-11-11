import { Tv, Cpu, Gift, Zap } from "lucide-react";

// --- Tipos de Dados ---

export type Category = {
  id: string;
  name: string;
  slug: string;
  icon: React.ElementType;
};

export type Product = {
  id: string;
  name: string;
  description: string;
  longDescription: string;
  price: number;
  categorySlug: string;
  imageUrl: string;
  rating: number;
  reviewsCount: number;
  isFeatured: boolean;
  status: "Active" | "Inactive"; // Novo campo
  plans?: { name: string; price: number }[];
};

export type Review = {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  isApproved: boolean;
  date: string;
};

export type User = {
  id: string;
  email: string;
  name: string;
  role: "user" | "admin";
  isActive: boolean;
  phone?: string; // Novo campo
  paymentNumber?: string; // Novo campo
  profileImageUrl?: string; // Novo campo
};

export type Order = {
  id: string;
  userId: string;
  userName: string;
  date: string;
  total: number;
  items: { productId: string; name: string; price: number; quantity: number }[];
  status: "Completed" | "Pending" | "Cancelled";
};

export type Refund = {
  id: string;
  orderId: string;
  userId: string;
  amount: number;
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
  date: string;
};

// --- Dados Simulados ---

export const CATEGORIES: Category[] = [
  { id: "c1", name: "Streaming", slug: "streaming", icon: Tv },
  { id: "c2", name: "Softwares & IA", slug: "software-ai", icon: Cpu },
  { id: "c3", name: "Gift Cards", slug: "gift-cards", icon: Gift },
  { id: "c4", name: "Créditos Premium", slug: "premium-credits", icon: Zap },
];

export const PRODUCTS: Product[] = [
  {
    id: "p1",
    name: "Netflix Premium (1 Mês)",
    description: "Acesso total ao catálogo da Netflix em 4K.",
    longDescription: "Desfrute de filmes, séries e documentários exclusivos em ultra alta definição. Perfeito para toda a família.",
    price: 950.00,
    categorySlug: "streaming",
    imageUrl: "https://picsum.photos/seed/netflix/600/400",
    rating: 4.8,
    reviewsCount: 120,
    isFeatured: true,
    status: "Active",
    plans: [
      { name: "1 Mês", price: 950.00 },
      { name: "3 Meses", price: 2700.00 },
    ],
  },
  {
    id: "p2",
    name: "ChatGPT Plus (Acesso 1 Ano)",
    description: "Assinatura premium com acesso prioritário e GPT-4.",
    longDescription: "Aumente sua produtividade com o modelo de linguagem mais avançado do mercado. Ideal para desenvolvedores e criadores de conteúdo.",
    price: 12000.00,
    categorySlug: "software-ai",
    imageUrl: "https://picsum.photos/seed/ai/600/400",
    rating: 4.9,
    reviewsCount: 85,
    isFeatured: true,
    status: "Active",
  },
  {
    id: "p3",
    name: "Gift Card Steam 3000 MT",
    description: "Crédito para sua carteira Steam.",
    longDescription: "Compre jogos, DLCs e itens na maior plataforma de jogos para PC.",
    price: 3000.00,
    categorySlug: "gift-cards",
    imageUrl: "https://picsum.photos/seed/steam/600/400",
    rating: 4.5,
    reviewsCount: 50,
    isFeatured: false,
    status: "Active",
  },
  {
    id: "p4",
    name: "Midjourney Credits (1000)",
    description: "Créditos para geração de imagens com IA.",
    longDescription: "Transforme sua imaginação em arte visual com a inteligência artificial de ponta do Midjourney.",
    price: 1500.00,
    categorySlug: "premium-credits",
    imageUrl: "https://picsum.photos/seed/midjourney/600/400",
    rating: 4.7,
    reviewsCount: 30,
    isFeatured: true,
    status: "Active",
  },
  {
    id: "p5",
    name: "Disney+ Anual",
    description: "Todo o conteúdo Disney, Pixar, Marvel, Star Wars e National Geographic.",
    longDescription: "Assinatura anual com desconto para acesso ilimitado a todos os clássicos e lançamentos.",
    price: 6000.00,
    categorySlug: "streaming",
    imageUrl: "https://picsum.photos/seed/disney/600/400",
    rating: 4.6,
    reviewsCount: 60,
    isFeatured: false,
    status: "Active",
  },
];

export const USERS: User[] = [
  { id: "u1", email: "user@mozzcodes.com", name: "Cliente Teste", role: "user", isActive: true, phone: "841234567", paymentNumber: "841234567", profileImageUrl: "https://i.pravatar.cc/150?img=1" },
  { id: "u2", email: "admin@mozzcodes.com", name: "Admin MozCodes", role: "admin", isActive: true, phone: "829876543", paymentNumber: "829876543", profileImageUrl: "https://i.pravatar.cc/150?img=2" },
];

export const REVIEWS: Review[] = [
  {
    id: "r1",
    productId: "p1",
    userId: "u1",
    userName: "Cliente Teste",
    rating: 5,
    comment: "Excelente serviço, entrega imediata da conta Netflix!",
    isApproved: true,
    date: "2024-01-15",
  },
  {
    id: "r2",
    productId: "p2",
    userId: "u2",
    userName: "Outro Usuário",
    rating: 4,
    comment: "O ChatGPT Plus funciona perfeitamente, mas o preço é um pouco alto.",
    isApproved: true,
    date: "2024-02-20",
  },
];

export const ORDERS: Order[] = [
  {
    id: "o1",
    userId: "u1",
    userName: "Cliente Teste",
    date: "2024-03-01",
    total: 950.00,
    items: [{ productId: "p1", name: "Netflix Premium (1 Mês)", price: 950.00, quantity: 1 }],
    status: "Completed",
  },
  {
    id: "o2",
    userId: "u1",
    userName: "Cliente Teste",
    date: "2024-03-10",
    total: 1500.00,
    items: [{ productId: "p4", name: "Midjourney Credits (1000)", price: 1500.00, quantity: 1 }],
    status: "Completed",
  },
  {
    id: "o3",
    userId: "u2",
    userName: "Admin MozCodes",
    date: "2024-04-05",
    total: 3000.00,
    items: [{ productId: "p3", name: "Gift Card Steam 3000 MT", price: 3000.00, quantity: 1 }],
    status: "Pending",
  },
];

export const REFUNDS: Refund[] = [
  {
    id: "rfd1",
    orderId: "o3",
    userId: "u2",
    amount: 3000.00,
    reason: "Compra duplicada por engano.",
    status: "Pending",
    date: "2024-04-06",
  },
];
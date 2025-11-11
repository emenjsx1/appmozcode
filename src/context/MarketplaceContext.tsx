import React, { createContext, useContext, useState, useEffect, useMemo } from "react";
import { PRODUCTS, CATEGORIES, USERS, ORDERS, REVIEWS, REFUNDS, Product, Category, User, Order, Review, Refund } from "@/data/mockData";
import { toast } from "sonner";

// --- Tipos ---
export type CartItem = Product & { quantity: number; selectedPlan?: string; planPrice?: number };

interface MarketplaceContextType {
  products: Product[];
  categories: Category[];
  users: User[];
  orders: Order[];
  reviews: Review[];
  refunds: Refund[]; // Adicionado
  cart: CartItem[];
  currentUser: User | null;
  login: (email: string) => void;
  logout: () => void;
  addToCart: (product: Product, quantity: number, selectedPlan?: string, planPrice?: number) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  checkout: (paymentMethod: string) => void; // Atualizado para incluir método de pagamento
  toggleFavorite: (productId: string) => void;
  updateUser: (updatedFields: Partial<User>) => void; // Adicionado
  favorites: string[];
  isAdmin: boolean;
}

const MarketplaceContext = createContext<MarketplaceContextType | undefined>(undefined);

const STORAGE_KEY_CART = "mozzcodes_cart";
const STORAGE_KEY_USER = "mozzcodes_user";
const STORAGE_KEY_FAVORITES = "mozzcodes_favorites";

export const MarketplaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [users, setUsers] = useState<User[]>(USERS);
  const [orders, setOrders] = useState<Order[]>(ORDERS);
  const [reviews, setReviews] = useState<Review[]>(REVIEWS);
  const [refunds, setRefunds] = useState<Refund[]>(REFUNDS); // Novo estado
  const [cart, setCart] = useState<CartItem[]>(() => {
    const savedCart = localStorage.getItem(STORAGE_KEY_CART);
    return savedCart ? JSON.parse(savedCart) : [];
  });
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem(STORAGE_KEY_USER);
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [favorites, setFavorites] = useState<string[]>(() => {
    const savedFavorites = localStorage.getItem(STORAGE_KEY_FAVORITES);
    return savedFavorites ? JSON.parse(savedFavorites) : [];
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_CART, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(currentUser));
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_FAVORITES, JSON.stringify(favorites));
  }, [favorites]);

  const isAdmin = useMemo(() => currentUser?.role === "admin", [currentUser]);

  const login = (email: string) => {
    const user = users.find(u => u.email === email);
    if (user) {
      setCurrentUser(user);
      toast.success(`Bem-vindo(a), ${user.name}!`);
    } else {
      // Simulação de registro/login
      const newUser: User = {
        id: `u${users.length + 1}`,
        email,
        name: email.split("@")[0],
        role: "user",
        isActive: true,
        phone: "",
        paymentNumber: "",
        profileImageUrl: "https://i.pravatar.cc/150?img=3",
      };
      setUsers([...users, newUser]);
      setCurrentUser(newUser);
      toast.success(`Conta criada e login realizado para ${newUser.name}!`);
    }
  };

  const logout = () => {
    setCurrentUser(null);
    toast.info("Você saiu da sua conta.");
  };
  
  const updateUser = (updatedFields: Partial<User>) => {
    if (currentUser) {
      const updatedUser = { ...currentUser, ...updatedFields };
      setCurrentUser(updatedUser);
      setUsers(prevUsers => prevUsers.map(u => u.id === currentUser.id ? updatedUser : u));
      toast.success("Perfil atualizado com sucesso!");
    }
  };

  const addToCart = (product: Product, quantity: number, selectedPlan?: string, planPrice?: number) => {
    setCart(prevCart => {
      const existingItem = prevCart.find(item => item.id === product.id && item.selectedPlan === selectedPlan);
      if (existingItem) {
        return prevCart.map(item =>
          item.id === product.id && item.selectedPlan === selectedPlan
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      } else {
        return [...prevCart, { ...product, quantity, selectedPlan, planPrice }];
      }
    });
    toast.success(`${product.name} adicionado ao carrinho!`);
  };

  const removeFromCart = (productId: string) => {
    setCart(prevCart => prevCart.filter(item => item.id !== productId));
    toast.info("Item removido do carrinho.");
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    setCart(prevCart =>
      prevCart.map(item =>
        item.id === productId ? { ...item, quantity: Math.max(1, quantity) } : item
      )
    );
  };

  const checkout = (paymentMethod: string) => {
    if (!currentUser) {
      toast.error("Você precisa estar logado para finalizar a compra.");
      return;
    }
    if (cart.length === 0) {
      toast.error("Seu carrinho está vazio.");
      return;
    }

    const total = cart.reduce((sum, item) => sum + item.quantity * (item.planPrice || item.price), 0);

    const newOrder: Order = {
      id: `o${orders.length + 1}`,
      userId: currentUser.id,
      userName: currentUser.name,
      date: new Date().toISOString().split('T')[0],
      total,
      items: cart.map(item => ({
        productId: item.id,
        name: item.name + (item.selectedPlan ? ` (${item.selectedPlan})` : ""),
        price: item.planPrice || item.price,
        quantity: item.quantity,
      })),
      status: "Pending", // Começa como Pendente para simular processamento
    };

    setOrders(prevOrders => [newOrder, ...prevOrders]);
    setCart([]);
    
    // Simulação de processamento de pagamento
    toast.loading(`Processando pagamento via ${paymentMethod}...`, { id: 'checkout-loading' });
    
    setTimeout(() => {
        setOrders(prevOrders => prevOrders.map(o => o.id === newOrder.id ? { ...o, status: "Completed" } : o));
        toast.dismiss('checkout-loading');
        toast.success("Compra confirmada! ✅", {
            description: "Seu pedido foi processado com sucesso. Verifique seu histórico de compras.",
        });
    }, 2000);
  };
  
  const toggleFavorite = (productId: string) => {
    setFavorites(prevFavorites => {
      if (prevFavorites.includes(productId)) {
        toast.info("Removido dos favoritos.");
        return prevFavorites.filter(id => id !== productId);
      } else {
        toast.success("Adicionado aos favoritos!");
        return [...prevFavorites, productId];
      }
    });
  };

  return (
    <MarketplaceContext.Provider
      value={{
        products,
        categories: CATEGORIES,
        users,
        orders,
        reviews,
        refunds,
        cart,
        currentUser,
        login,
        logout,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        checkout,
        toggleFavorite,
        updateUser,
        favorites,
        isAdmin,
      }}
    >
      {children}
    </MarketplaceContext.Provider>
  );
};

export const useMarketplace = () => {
  const context = useContext(MarketplaceContext);
  if (context === undefined) {
    throw new Error("useMarketplace must be used within a MarketplaceProvider");
  }
  return context;
};
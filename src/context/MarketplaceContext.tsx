import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { createClient, User } from '@supabase/supabase-js';
import { Database } from '@/types/supabase';
import { Product, UserProfile, Order, Favorite, Affiliate, Ticket, Message } from '@/types/data';
import { toast } from 'sonner';

// Configuração do Supabase
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// CRITICAL FIX: Verifica se as variáveis de ambiente estão carregadas
if (!supabaseUrl || !supabaseAnonKey) {
    const missingVars = [];
    if (!supabaseUrl) missingVars.push('VITE_SUPABASE_URL');
    if (!supabaseAnonKey) missingVars.push('VITE_SUPABASE_ANON_KEY');
    
    const errorMessage = `Erro de Configuração: As seguintes variáveis de ambiente do Supabase estão faltando ou vazias: ${missingVars.join(', ')}. 
    Verifique seu arquivo .env.local e reinicie o servidor de desenvolvimento.`;
    
    console.error(errorMessage);
    // Lança um erro para interromper a execução e forçar a correção
    throw new Error(errorMessage);
}

const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);

// Tipos de dados do contexto
interface MarketplaceContextType {
    // Estado de Autenticação e Perfil
    user: User | null;
    profile: UserProfile | null;
    isAuthenticated: boolean;
    isLoading: boolean;

    // Dados do Marketplace
    products: Product[];
    orders: Order[];
    favorites: Favorite[];
    affiliates: Affiliate: [];
    tickets: Ticket[];
    messages: Message[];

    // Funções de Ação
    fetchProducts: () => Promise<void>;
    fetchUserProfile: (userId: string) => Promise<void>;
    createOrder: (productId: string, quantity: number) => Promise<void>;
    toggleFavorite: (productId: string) => Promise<void>;
    signOut: () => Promise<void>;
    supabase: typeof supabase;
}

const MarketplaceContext = createContext<MarketplaceContextType | undefined>(undefined);

export const MarketplaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [products, setProducts] = useState<Product[]>([]);
    const [orders, setOrders] = useState<Order[]>([]);
    const [favorites, setFavorites] = useState<Favorite[]>([]);
    const [affiliates, setAffiliates] = useState<Affiliate[]>([]);
    const [tickets, setTickets] = useState<Ticket[]>([]);
    const [messages, setMessages] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const isAuthenticated = !!user;

    // 1. Autenticação e Perfil
    useEffect(() => {
        const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
            setUser(session?.user ?? null);
            setIsLoading(false);
        });

        // Tenta buscar a sessão inicial
        supabase.auth.getSession().then(({ data: { session } }) => {
            setUser(session?.user ?? null);
            setIsLoading(false);
        });

        return () => {
            authListener.subscription.unsubscribe();
        };
    }, []);

    const fetchUserProfile = useCallback(async (userId: string) => {
        setIsLoading(true);
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single();

        if (error && error.code !== 'PGRST116') { // PGRST116 = No rows found
            console.error('Error fetching profile:', error);
            toast.error('Falha ao carregar o perfil.');
        } else if (data) {
            setProfile(data as UserProfile);
        } else {
            setProfile(null);
        }
        setIsLoading(false);
    }, []);

    useEffect(() => {
        if (user) {
            fetchUserProfile(user.id);
        } else {
            setProfile(null);
        }
    }, [user, fetchUserProfile]);

    const signOut = useCallback(async () => {
        const { error } = await supabase.auth.signOut();
        if (error) {
            console.error('Error signing out:', error);
            toast.error('Falha ao sair.');
        } else {
            toast.success('Você saiu com sucesso.');
            setUser(null);
            setProfile(null);
            setOrders([]);
            setFavorites([]);
        }
    }, []);

    // 2. Funções de Dados (Exemplo: Produtos)
    const fetchProducts = useCallback(async () => {
        setIsLoading(true);
        const { data, error } = await supabase
            .from('products')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error fetching products:', error);
            toast.error('Falha ao carregar produtos.');
        } else {
            setProducts(data as Product[]);
        }
        setIsLoading(false);
    }, []);

    // 3. Funções de Ação (Exemplo: Criar Pedido)
    const createOrder = useCallback(async (productId: string, quantity: number) => {
        if (!user) {
            toast.error('Você precisa estar logado para criar um pedido.');
            return;
        }

        const { data, error } = await supabase
            .from('orders')
            .insert({
                user_id: user.id,
                product_id: productId,
                quantity: quantity,
                status: 'pending',
            })
            .select()
            .single();

        if (error) {
            console.error('Error creating order:', error);
            toast.error('Falha ao criar pedido.');
        } else {
            setOrders(prev => [...prev, data as Order]);
            toast.success('Pedido criado com sucesso!');
        }
    }, [user]);

    // 4. Funções de Ação (Exemplo: Favoritos)
    const toggleFavorite = useCallback(async (productId: string) => {
        if (!user) {
            toast.error('Você precisa estar logado para favoritar.');
            return;
        }

        const existingFavorite = favorites.find(f => f.product_id === productId);

        if (existingFavorite) {
            // Remover
            const { error } = await supabase
                .from('favorites')
                .delete()
                .eq('id', existingFavorite.id);

            if (error) {
                console.error('Error removing favorite:', error);
                toast.error('Falha ao remover favorito.');
            } else {
                setFavorites(prev => prev.filter(f => f.id !== existingFavorite.id));
                toast.success('Removido dos favoritos.');
            }
        } else {
            // Adicionar
            const { data, error } = await supabase
                .from('favorites')
                .insert({ user_id: user.id, product_id: productId })
                .select()
                .single();

            if (error) {
                console.error('Error adding favorite:', error);
                toast.error('Falha ao adicionar favorito.');
            } else {
                setFavorites(prev => [...prev, data as Favorite]);
                toast.success('Adicionado aos favoritos!');
            }
        }
    }, [user, favorites]);


    // Valor do Contexto
    const value: MarketplaceContextType = {
        user,
        profile,
        isAuthenticated,
        isLoading,
        products,
        orders,
        favorites,
        affiliates,
        tickets,
        messages,
        fetchProducts,
        fetchUserProfile,
        createOrder,
        toggleFavorite,
        signOut,
        supabase,
    };

    return (
        <MarketplaceContext.Provider value={value}>
            {children}
        </MarketplaceContext.Provider>
    );
};

export const useMarketplace = () => {
    const context = useContext(MarketplaceContext);
    if (context === undefined) {
        throw new Error('useMarketplace must be used within a MarketplaceProvider');
    }
    return context;
};
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { createClient } from '@supabase/supabase-js';
import { Database } from '@/types/supabase';
import { Product, UserProfile, Order, Favorite, Affiliate, Ticket, Message } from '@/types/data';
import { toast } from 'sonner';

// Configuração do Supabase
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    console.error("Supabase URL or Anon Key is missing.");
}

const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);

// Tipos de dados do contexto
interface MarketplaceContextType {
    products: Product[];
    currentUser: UserProfile | null;
    orders: Order[];
    favorites: string[]; // IDs dos produtos favoritos
    affiliates: Affiliate[];
    tickets: Ticket[];
    isAdmin: boolean;
    isLoading: boolean;
    isRefetching: boolean;
    
    // Funções de Autenticação
    signInWithEmail: (email: string, password: string) => Promise<void>;
    signUpWithEmail: (email: string, password: string, fullName: string, affiliateCode?: string) => Promise<void>;
    signOut: () => Promise<void>;
    
    // Funções de Dados
    toggleFavorite: (productId: string) => Promise<void>;
    createOrder: (product: Product, quantity: number) => Promise<Order>;
    updateUserProfile: (data: Partial<UserProfile>) => Promise<void>;
    createAffiliate: (affiliateCode: string) => Promise<void>;
    
    // Funções Admin
    updateProduct: (id: string, data: Partial<Product>) => Promise<void>;
    deleteProduct: (id: string) => Promise<void>;
    updateOrderStatus: (orderId: string, status: Order['status']) => Promise<void>;
    updateOrderDownloadLink: (orderId: string, downloadLink: string | null) => Promise<void>;
    
    // Funções de Suporte
    createTicket: (subject: string, description: string) => Promise<void>;
    sendMessage: (ticketId: string, content: string) => Promise<void>;
    updateTicketStatus: (ticketId: string, status: Ticket['status']) => Promise<void>;
    
    // Funções de Refetch
    refetchAllData: () => Promise<void>;
    
    // Funções de Usuário/Admin
    users: UserProfile[];
    updateUserRole: (userId: string, role: UserProfile['role']) => Promise<void>;
    updateUserAffiliation: (userId: string, affiliateId: string | null) => Promise<void>; // NOVA FUNÇÃO
}

const MarketplaceContext = createContext<MarketplaceContextType | undefined>(undefined);

export const MarketplaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [products, setProducts] = useState<Product[]>([]);
    const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
    const [orders, setOrders] = useState<Order[]>([]);
    const [favorites, setFavorites] = useState<string[]>([]);
    const [affiliates, setAffiliates] = useState<Affiliate[]>([]);
    const [tickets, setTickets] = useState<Ticket[]>([]);
    const [users, setUsers] = useState<UserProfile[]>([]); // Lista de todos os usuários (Admin)
    const [isLoading, setIsLoading] = useState(true);
    const [isRefetching, setIsRefetching] = useState(false);

    const isAdmin = currentUser?.role === 'admin';

    // --- Funções de Fetch de Dados ---

    const fetchUserProfile = useCallback(async (user: any) => {
        if (!user) {
            setCurrentUser(null);
            return null;
        }
        
        const { data, error } = await supabase
            .from('users_profiles')
            .select('*')
            .eq('auth_uid', user.id)
            .single();

        if (error) {
            console.error("Erro ao buscar perfil:", error);
            // Se o perfil não existir, pode ser um novo usuário que acabou de se cadastrar
            return null;
        }
        setCurrentUser(data);
        return data;
    }, []);

    const fetchProducts = useCallback(async () => {
        const { data, error } = await supabase
            .from('products')
            .select('*')
            .order('created_at', { ascending: false });
        
        if (error) {
            console.error("Erro ao buscar produtos:", error);
            return;
        }
        setProducts(data);
    }, []);

    const fetchOrders = useCallback(async () => {
        // RLS deve garantir que apenas pedidos do usuário logado ou todos (para admin) sejam retornados
        const { data, error } = await supabase
            .from('orders')
            .select('*, order_items(*)')
            .order('created_at', { ascending: false });
        
        if (error) {
            console.error("Erro ao buscar pedidos:", error);
            return;
        }
        setOrders(data);
    }, []);

    const fetchFavorites = useCallback(async (userId: string) => {
        const { data, error } = await supabase
            .from('favorites')
            .select('product_id')
            .eq('user_id', userId);
        
        if (error) {
            console.error("Erro ao buscar favoritos:", error);
            return;
        }
        setFavorites(data.map(f => f.product_id));
    }, []);
    
    const fetchAffiliates = useCallback(async () => {
        // Busca todos os afiliados e seus perfis
        const { data, error } = await supabase
            .from('affiliates')
            .select('*, users_profiles(full_name, email)')
            .order('created_at', { ascending: false });
        
        if (error) {
            console.error("Erro ao buscar afiliados:", error);
            return;
        }
        setAffiliates(data);
    }, []);
    
    const fetchTickets = useCallback(async () => {
        // RLS deve garantir que apenas tickets do usuário logado ou todos (para admin) sejam retornados
        const { data, error } = await supabase
            .from('tickets')
            .select('*, users_profiles(full_name, email)')
            .order('created_at', { ascending: false });
        
        if (error) {
            console.error("Erro ao buscar tickets:", error);
            return;
        }
        setTickets(data);
    }, []);
    
    const fetchAllUsers = useCallback(async () => {
        if (!isAdmin) return;
        
        const { data, error } = await supabase
            .from('users_profiles')
            .select('*')
            .order('created_at', { ascending: false });
        
        if (error) {
            console.error("Erro ao buscar todos os usuários:", error);
            return;
        }
        setUsers(data);
    }, [isAdmin]);


    const refetchAllData = useCallback(async () => {
        setIsRefetching(true);
        await Promise.all([
            fetchProducts(),
            fetchOrders(),
            fetchAffiliates(),
            fetchTickets(),
            isAdmin ? fetchAllUsers() : Promise.resolve(),
            currentUser ? fetchFavorites(currentUser.auth_uid) : Promise.resolve(),
        ]);
        setIsRefetching(false);
    }, [fetchProducts, fetchOrders, fetchAffiliates, fetchTickets, fetchAllUsers, currentUser, fetchFavorites, isAdmin]);


    // --- Efeitos e Inicialização ---

    useEffect(() => {
        const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
            const user = session?.user ?? null;
            const profile = await fetchUserProfile(user);
            
            if (user && profile) {
                // Se o usuário estiver logado e tiver perfil, carrega o resto dos dados
                await Promise.all([
                    fetchProducts(),
                    fetchOrders(),
                    fetchFavorites(user.id),
                    fetchAffiliates(),
                    fetchTickets(),
                ]);
                
                // Se for admin, carrega todos os usuários
                if (profile.role === 'admin') {
                    await fetchAllUsers();
                }
            } else {
                // Limpa estados se deslogado
                setProducts([]);
                setOrders([]);
                setFavorites([]);
                setAffiliates([]);
                setTickets([]);
                setUsers([]);
            }
            setIsLoading(false);
        });

        // Tenta buscar a sessão inicial
        supabase.auth.getSession().then(async ({ data: { session } }) => {
            const user = session?.user ?? null;
            const profile = await fetchUserProfile(user);
            
            if (user && profile) {
                await Promise.all([
                    fetchProducts(),
                    fetchOrders(),
                    fetchFavorites(user.id),
                    fetchAffiliates(),
                    fetchTickets(),
                ]);
                
                if (profile.role === 'admin') {
                    await fetchAllUsers();
                }
            }
            setIsLoading(false);
        });

        return () => {
            authListener.subscription.unsubscribe();
        };
    }, [fetchUserProfile, fetchProducts, fetchOrders, fetchFavorites, fetchAffiliates, fetchTickets, fetchAllUsers]);


    // --- Funções de Mutação ---

    const signInWithEmail = async (email: string, password: string) => {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
            toast.error(error.message);
            throw error;
        }
        toast.success("Login realizado com sucesso!");
    };

    const signUpWithEmail = async (email: string, password: string, fullName: string, affiliateCode?: string) => {
        const { data: authData, error: authError } = await supabase.auth.signUp({ email, password });
        
        if (authError) {
            toast.error(authError.message);
            throw authError;
        }
        
        if (authData.user) {
            let referredByAffiliateId: string | null = null;
            
            // 1. Tenta encontrar o afiliado pelo código
            if (affiliateCode) {
                const { data: affiliateData, error: affiliateError } = await supabase
                    .from('affiliates')
                    .select('user_id')
                    .eq('affiliate_code', affiliateCode)
                    .single();
                
                if (affiliateError && affiliateError.code !== 'PGRST116') { // PGRST116 = No rows found
                    console.error("Erro ao buscar afiliado por código:", affiliateError);
                }
                
                if (affiliateData) {
                    referredByAffiliateId = affiliateData.user_id;
                    toast.info(`Você se cadastrou usando o código de afiliado: ${affiliateCode}`);
                } else {
                    toast.warning("Código de afiliado inválido ou não encontrado.");
                }
            }
            
            // 2. Cria o perfil do usuário
            const { error: profileError } = await supabase
                .from('users_profiles')
                .insert({ 
                    auth_uid: authData.user.id, 
                    email: email, 
                    full_name: fullName,
                    referred_by_affiliate_id: referredByAffiliateId // Salva a referência aqui
                });

            if (profileError) {
                console.error("Erro ao criar perfil:", profileError);
                toast.error("Erro ao finalizar cadastro. Tente novamente.");
                throw profileError;
            }
            
            toast.success("Cadastro realizado com sucesso! Bem-vindo(a).");
        }
    };

    const signOut = async () => {
        const { error } = await supabase.auth.signOut();
        if (error) {
            toast.error(error.message);
            throw error;
        }
        setCurrentUser(null);
        toast.success("Logout realizado com sucesso!");
    };
    
    const toggleFavorite = async (productId: string) => {
        if (!currentUser) {
            toast.error("Você precisa estar logado para adicionar favoritos.");
            return;
        }
        
        const isFavorite = favorites.includes(productId);
        
        if (isFavorite) {
            // Remover
            const { error } = await supabase
                .from('favorites')
                .delete()
                .eq('user_id', currentUser.auth_uid)
                .eq('product_id', productId);
            
            if (error) {
                toast.error("Falha ao remover dos favoritos.");
                console.error(error);
                return;
            }
            setFavorites(prev => prev.filter(id => id !== productId));
            toast.info("Removido dos favoritos.");
        } else {
            // Adicionar
            const { error } = await supabase
                .from('favorites')
                .insert({ user_id: currentUser.auth_uid, product_id: productId });
            
            if (error) {
                toast.error("Falha ao adicionar aos favoritos.");
                console.error(error);
                return;
            }
            setFavorites(prev => [...prev, productId]);
            toast.success("Adicionado aos favoritos!");
        }
    };
    
    const createOrder = async (product: Product, quantity: number) => {
        if (!currentUser) throw new Error("Usuário não autenticado.");
        
        const total = product.price * quantity;
        
        const { data: orderData, error: orderError } = await supabase
            .from('orders')
            .insert({
                user_id: currentUser.auth_uid,
                total: total,
                status: 'Pending',
                // O campo referred_by_affiliate_id é preenchido pelo RLS/Trigger no Supabase
            })
            .select()
            .single();
            
        if (orderError || !orderData) {
            toast.error("Falha ao criar pedido.");
            console.error(orderError);
            throw orderError;
        }
        
        const { error: itemError } = await supabase
            .from('order_items')
            .insert({
                order_id: orderData.id,
                product_id: product.id,
                quantity: quantity,
                price_at_purchase: product.price,
                product_name: product.name,
            });
            
        if (itemError) {
            toast.error("Falha ao adicionar itens ao pedido.");
            console.error(itemError);
            // Considerar reverter o pedido principal aqui
            throw itemError;
        }
        
        // Atualiza a lista de pedidos localmente
        await fetchOrders();
        
        toast.success("Pedido criado com sucesso! Aguardando pagamento.");
        return orderData as Order;
    };
    
    const updateUserProfile = async (data: Partial<UserProfile>) => {
        if (!currentUser) {
            toast.error("Você precisa estar logado para atualizar o perfil.");
            return;
        }
        
        // Filtra campos vazios e os define como null se forem opcionais
        const fieldsToUpdate: Partial<UserProfile> = {};
        for (const key in data) {
            const value = data[key as keyof Partial<UserProfile>];
            // Assume que 'phone' e 'payment_number' são os únicos campos que podem ser null
            if (key === 'phone' || key === 'payment_number') {
                fieldsToUpdate[key as keyof Partial<UserProfile>] = (value === '' || value === undefined) ? null : value;
            } else {
                fieldsToUpdate[key as keyof Partial<UserProfile>] = value;
            }
        }

        const { data: updatedData, error } = await supabase
            .from('users_profiles')
            .update(fieldsToUpdate)
            .eq('auth_uid', currentUser.auth_uid)
            .select()
            .single();

        if (error) {
            toast.error(`Falha ao atualizar perfil: ${error.message}`);
            console.error(error);
            throw error;
        }
        
        setCurrentUser(updatedData);
        toast.success("Perfil atualizado com sucesso!");
    };
    
    const createAffiliate = async (affiliateCode: string) => {
        if (!currentUser) throw new Error("Usuário não autenticado.");
        
        // 1. Verifica se o código já existe
        const { data: existingAffiliate, error: checkError } = await supabase
            .from('affiliates')
            .select('user_id')
            .eq('affiliate_code', affiliateCode)
            .limit(1);
            
        if (checkError && checkError.code !== 'PGRST116') { // PGRST116 = No rows found
            console.error("Erro ao verificar código de afiliado:", checkError);
            throw checkError;
        }
        
        if (existingAffiliate && existingAffiliate.length > 0) {
            toast.error("Este código de afiliado já está em uso.");
            throw new Error("Código de afiliado em uso.");
        }
        
        // 2. Cria o registro de afiliado
        const { error } = await supabase
            .from('affiliates')
            .insert({
                user_id: currentUser.auth_uid,
                affiliate_code: affiliateCode,
            });
            
        if (error) {
            toast.error(`Falha ao registrar como afiliado: ${error.message}`);
            console.error(error);
            throw error;
        }
        
        // 3. Atualiza o perfil do usuário para garantir que o estado local reflita a mudança
        await fetchUserProfile(supabase.auth.currentUser);
        await fetchAffiliates();
        
        toast.success("Parabéns! Você agora é um afiliado.");
    };
    
    // --- Funções Admin ---
    
    const updateProduct = async (id: string, data: Partial<Product>) => {
        if (!isAdmin) {
            toast.error("Acesso negado.");
            return;
        }
        
        const { error } = await supabase
            .from('products')
            .update(data)
            .eq('id', id);
            
        if (error) {
            toast.error(`Falha ao atualizar produto: ${error.message}`);
            console.error(error);
            throw error;
        }
        
        await fetchProducts();
        toast.success("Produto atualizado com sucesso.");
    };
    
    const deleteProduct = async (id: string) => {
        if (!isAdmin) {
            toast.error("Acesso negado.");
            return;
        }
        
        const { error } = await supabase
            .from('products')
            .delete()
            .eq('id', id);
            
        if (error) {
            toast.error(`Falha ao deletar produto: ${error.message}`);
            console.error(error);
            throw error;
        }
        
        await fetchProducts();
        toast.success("Produto deletado com sucesso.");
    };
    
    const updateOrderStatus = async (orderId: string, status: Order['status']) => {
        if (!isAdmin) {
            toast.error("Acesso negado.");
            return;
        }
        
        const { error } = await supabase
            .from('orders')
            .update({ status: status })
            .eq('id', orderId);
            
        if (error) {
            toast.error(`Falha ao atualizar status do pedido: ${error.message}`);
            console.error(error);
            throw error;
        }
        
        await fetchOrders();
        toast.success(`Status do pedido ${orderId.substring(0, 8)}... atualizado para ${status}.`);
    };
    
    const updateOrderDownloadLink = async (orderId: string, downloadLink: string | null) => {
        if (!isAdmin) {
            toast.error("Acesso negado.");
            return;
        }
        
        const { error } = await supabase
            .from('orders')
            .update({ download_link: downloadLink })
            .eq('id', orderId);
            
        if (error) {
            toast.error(`Falha ao atualizar link de download: ${error.message}`);
            console.error(error);
            throw error;
        }
        
        await fetchOrders();
        toast.success(`Link de acesso do pedido ${orderId.substring(0, 8)}... atualizado.`);
    };
    
    const updateUserRole = async (userId: string, role: UserProfile['role']) => {
        if (!isAdmin) {
            toast.error("Acesso negado.");
            return;
        }
        
        const { error } = await supabase
            .from('users_profiles')
            .update({ role: role })
            .eq('auth_uid', userId);
            
        if (error) {
            toast.error(`Falha ao atualizar função do usuário: ${error.message}`);
            console.error(error);
            throw error;
        }
        
        await fetchAllUsers();
        toast.success("Função do usuário atualizada.");
    };
    
    const updateUserAffiliation = async (userId: string, affiliateId: string | null) => {
        if (!isAdmin) {
            toast.error("Acesso negado.");
            throw new Error("Acesso negado.");
        }
        
        const { error } = await supabase
            .from('users_profiles')
            .update({ referred_by_affiliate_id: affiliateId })
            .eq('auth_uid', userId);
            
        if (error) {
            toast.error(`Falha ao atualizar afiliação: ${error.message}`);
            console.error(error);
            throw error;
        }
        
        // Não chamamos refetchAllData aqui, pois o componente AdminUsers fará isso.
    };
    
    // --- Funções de Suporte ---
    
    const createTicket = async (subject: string, description: string) => {
        if (!currentUser) throw new Error("Usuário não autenticado.");
        
        const { error } = await supabase
            .from('tickets')
            .insert({
                user_id: currentUser.auth_uid,
                subject: subject,
                description: description,
                status: 'Open',
            });
            
        if (error) {
            toast.error(`Falha ao abrir ticket: ${error.message}`);
            console.error(error);
            throw error;
        }
        
        await fetchTickets();
        toast.success("Ticket de suporte aberto com sucesso!");
    };
    
    const sendMessage = async (ticketId: string, content: string) => {
        if (!currentUser) throw new Error("Usuário não autenticado.");
        
        const { error } = await supabase
            .from('messages')
            .insert({
                ticket_id: ticketId,
                user_id: currentUser.auth_uid,
                content: content,
                is_admin: isAdmin,
            });
            
        if (error) {
            toast.error(`Falha ao enviar mensagem: ${error.message}`);
            console.error(error);
            throw error;
        }
        
        // Não é necessário refetchTickets, pois o TicketChat lida com a subscrição em tempo real.
    };
    
    const updateTicketStatus = async (ticketId: string, status: Ticket['status']) => {
        if (!isAdmin) {
            toast.error("Acesso negado.");
            return;
        }
        
        const { error } = await supabase
            .from('tickets')
            .update({ status: status })
            .eq('id', ticketId);
            
        if (error) {
            toast.error(`Falha ao atualizar status do ticket: ${error.message}`);
            console.error(error);
            throw error;
        }
        
        await fetchTickets();
        toast.success(`Status do ticket ${ticketId.substring(0, 8)}... atualizado para ${status}.`);
    };


    return (
        <MarketplaceContext.Provider value={{
            products,
            currentUser,
            orders,
            favorites,
            affiliates,
            tickets,
            isAdmin,
            isLoading,
            isRefetching,
            users,
            
            signInWithEmail,
            signUpWithEmail,
            signOut,
            
            toggleFavorite,
            createOrder,
            updateUserProfile,
            createAffiliate,
            
            updateProduct,
            deleteProduct,
            updateOrderStatus,
            updateOrderDownloadLink,
            updateUserRole,
            updateUserAffiliation, // EXPOSTO
            
            createTicket,
            sendMessage,
            updateTicketStatus,
            
            refetchAllData,
        }}>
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
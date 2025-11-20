import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Product, UserProfile, Order, Review, Refund, Ticket, Deliverable, Coupon, Affiliate, ProductItem, Delivery, AffiliateEarning, WithdrawRequest, Category } from '@/types/data';
import { 
    useCategories, 
    useActiveProducts, // Agora usa Infinite Scroll
    useAllProducts, 
    useReviews, 
    useOrders, 
    useRefunds, 
    useTickets, 
    useAllUsers, // Agora usa Infinite Scroll
    useAllProductItems, 
    useAllDeliveries, 
    useAdminNotifications, 
    useInboundEmails, 
    useCoupons, 
    useAffiliates, 
    useAffiliateEarnings, 
    useWithdrawRequests,
    fetchUserProfile,
    useFeaturedProducts,
    useUserReferrals, // NOVO HOOK
    useAuditLogs, // NOVO HOOK
    AdminNotification,
    InboundEmail,
    AuditLog // NOVO TIPO
} from '@/hooks/use-supabase-data';
import { getAffiliateAuthUidByCode } from '@/utils/affiliate';

// --- Tipos de Carrinho e Cupom ---
interface CartItem {
    id: string;
    title: string;
    price: number;
    quantity: number;
    thumbnail_url: string | null;
    // Removido planDetails e planPrice
}

interface AppliedCoupon extends Coupon {
    // Adiciona campos de uso específico se necessário
}

// --- Tipos de Contexto ---
interface MarketplaceContextType {
    // Auth & Profile
    currentUser: UserProfile | null;
    user: User | null;
    loadingAuth: boolean;
    isAdmin: boolean;
    logout: () => Promise<void>;
    updateUserProfile: (updates: Partial<UserProfile>) => Promise<void>;
    
    // Data
    products: Product[]; // Produtos ativos paginados (Frontend)
    allProducts: Product[]; // Todos os produtos (Admin - limitado)
    featuredProducts: Product[];
    categories: Category[];
    reviews: Review[];
    orders: Order[];
    refunds: Refund[];
    tickets: Ticket[];
    
    // Admin Data (Paginated/Limited)
    users: UserProfile[]; // All users (Admin - paginated)
    productItems: ProductItem[]; // All product items (Admin)
    deliveries: Delivery[]; // All deliveries (Admin)
    adminNotifications: AdminNotification[]; // Admin notifications
    inboundEmails: InboundEmail[]; // Admin inbound emails
    auditLogs: AuditLog[]; // NOVO: Audit Logs
    coupons: Coupon[];
    affiliates: Affiliate[];
    affiliateEarnings: AffiliateEarning[];
    withdrawRequests: WithdrawRequest[];
    userReferrals: UserProfile[]; // NOVO: Referidos do usuário logado
    
    // Loading States
    loadingProducts: boolean;
    loadingCategories: boolean;
    loadingOrders: boolean;
    loadingUsers: boolean;
    
    // Infinite Scroll Controls
    fetchNextProducts: () => void;
    hasNextProducts: boolean;
    isFetchingProducts: boolean;
    
    // NOVO: Infinite Scroll Controls para Usuários
    fetchNextUsers: () => void;
    hasNextUsers: boolean;
    isFetchingUsers: boolean;
    totalUsersCount: number; // ADICIONADO
    
    // Cart & Favorites
    cart: CartItem[];
    favorites: string[]; // Array de IDs de produtos favoritos
    addToCart: (product: Product, quantity: number) => void;
    removeFromCart: (productId: string) => void;
    updateCartQuantity: (productId: string, quantity: number) => void;
    toggleFavorite: (productId: string) => void;
    
    // Checkout & Coupons
    appliedCoupon: AppliedCoupon | null;
    affiliateCode: string | null;
    applyCoupon: (code: string) => Promise<boolean>;
    removeCoupon: () => void;
    checkout: (paymentMethod: string, paymentRef: string, status: Order['status'], downloadLink?: string, affiliateCode?: string | null, couponId?: string | null) => Promise<string | null>;
    
    // Refetch
    refetchAllData: () => Promise<void>;
    
    // Admin Actions
    updateUserAffiliation: (userId: string, affiliateId: string | null) => Promise<void>;
}

const MarketplaceContext = createContext<MarketplaceContextType | undefined>(undefined);

export const MarketplaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    // --- Auth & Profile State ---
    const [user, setUser] = useState<User | null>(null);
    const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
    const [loadingAuth, setLoadingAuth] = useState(true);
    const isAdmin = currentUser?.role === 'admin';
    
    // --- Cart & Favorites State ---
    const [cart, setCart] = useState<CartItem[]>(() => {
        try {
            const localCart = localStorage.getItem('cart');
            return localCart ? JSON.parse(localCart) : [];
        } catch (e) {
            console.error("Could not load cart from localStorage", e);
            return [];
        }
    });
    const [favorites, setFavorites] = useState<string[]>([]);
    const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
    const [affiliateCode, setAffiliateCode] = useState<string | null>(null);

    // --- Data Hooks ---
    const { data: categories = [], isLoading: loadingCategories, refetch: refetchCategories } = useCategories();
    
    // Produtos Ativos (Frontend - Infinite Scroll)
    const { 
        data: activeProductsData, 
        isLoading: loadingActiveProducts, 
        fetchNextPage: fetchNextProducts, 
        hasNextPage: hasNextProducts, 
        isFetching: isFetchingProducts,
        refetch: refetchActiveProducts 
    } = useActiveProducts();
    const products = activeProductsData?.pages || [];
    const loadingProducts = loadingActiveProducts;
    
    // Produtos Admin (Limitado)
    const { data: allProducts = [], refetch: refetchAllProducts } = useAllProducts(isAdmin);
    
    // Produtos em Destaque (Limitado)
    const { data: featuredProducts = [], refetch: refetchFeaturedProducts } = useFeaturedProducts();
    
    // Usuários (Admin - Infinite Scroll)
    const { 
        data: usersData, 
        isLoading: loadingUsers, 
        refetch: refetchUsers,
        fetchNextPage: fetchNextUsers, 
        hasNextPage: hasNextUsers,     
        isFetching: isFetchingUsers,   
    } = useAllUsers(isAdmin);
    
    // Extrai o totalCount da primeira página (se existir)
    const totalUsersCount = usersData?.pages[0]?.totalCount ?? 0;
    const users = usersData?.pages || [];

    const { data: reviews = [], refetch: refetchReviews } = useReviews();
    const { data: orders = [], isLoading: loadingOrders, refetch: refetchOrders } = useOrders(user?.id || null, isAdmin);
    const { data: refunds = [], refetch: refetchRefunds } = useRefunds(user?.id || null, isAdmin);
    const { data: tickets = [], refetch: refetchTickets } = useTickets(user?.id || null, isAdmin);
    const { data: productItems = [], refetch: refetchProductItems } = useAllProductItems(isAdmin);
    const { data: deliveries = [], refetch: refetchDeliveries } = useAllDeliveries(isAdmin);
    const { data: adminNotifications = [], refetch: refetchAdminNotifications } = useAdminNotifications(isAdmin);
    const { data: inboundEmails = [], refetch: refetchInboundEmails } = useInboundEmails(isAdmin);
    const { data: coupons = [], refetch: refetchCoupons } = useCoupons();
    const { data: affiliates = [], refetch: refetchAffiliates } = useAffiliates();
    
    // NOVO: Audit Logs
    const { data: auditLogs = [], refetch: refetchAuditLogs } = useAuditLogs(isAdmin);
    
    // Dados de Afiliado do Usuário Logado
    const affiliateRecord = affiliates.find(a => a.user_id === user?.id);
    const affiliateAuthUid = affiliateRecord?.user_id || null;
    
    const { data: affiliateEarnings = [], refetch: refetchAffiliateEarnings } = useAffiliateEarnings(affiliateAuthUid);
    const { data: withdrawRequests = [], refetch: refetchWithdrawRequests } = useWithdrawRequests(user?.id || null, isAdmin);
    const { data: userReferrals = [], refetch: refetchUserReferrals } = useUserReferrals(affiliateAuthUid); // NOVO HOOK

    // --- Auth & Profile Logic ---
    
    // Removendo 'affiliates' da dependência para evitar loop
    const fetchAndSetUserProfile = useCallback(async (userId: string) => {
        const profileData = await fetchUserProfile(userId);
        setCurrentUser(profileData);
        
        // Se o usuário tem um referrer_id no perfil, armazena no estado
        if (profileData?.referrer_id) {
            // Busca o código amigável do afiliado (usando a lista atual de afiliados)
            const affiliate = affiliates.find(a => a.user_id === profileData.referrer_id);
            if (affiliate) {
                setAffiliateCode(affiliate.code);
            }
        }
        
        // Carrega favoritos
        const { data: favs, error: favError } = await supabase
            .from('favorites')
            .select('product_id')
            .eq('user_id', userId);
            
        if (!favError && favs) {
            setFavorites(favs.map(f => f.product_id));
        }
        
    }, [affiliates]); // Mantendo 'affiliates' aqui, mas garantindo que o hook useMemo/useQuery o estabilize.

    useEffect(() => {
        const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
            setUser(session?.user ?? null);
            setLoadingAuth(false);
            if (session?.user) {
                // Passamos o ID do usuário para a função de fetch
                fetchAndSetUserProfile(session.user.id);
            } else {
                setCurrentUser(null);
                setFavorites([]);
            }
        });

        supabase.auth.getSession().then(({ data: { session } }) => {
            setUser(session?.user ?? null);
            setLoadingAuth(false);
            if (session?.user) {
                // Passamos o ID do usuário para a função de fetch
                fetchAndSetUserProfile(session.user.id);
            }
        });

        return () => {
            authListener.subscription.unsubscribe();
        };
    }, [fetchAndSetUserProfile]); // fetchAndSetUserProfile é a única dependência aqui.

    // --- Data Refetch Function ---
    const refetchAllData = useCallback(async () => {
        await Promise.all([
            refetchCategories(),
            refetchActiveProducts(),
            refetchFeaturedProducts(),
            refetchAllProducts(),
            refetchReviews(),
            refetchOrders(),
            refetchRefunds(),
            refetchTickets(),
            refetchUsers(),
            refetchProductItems(),
            refetchDeliveries(),
            refetchAdminNotifications(),
            refetchInboundEmails(),
            refetchCoupons(),
            refetchAffiliates(),
            refetchAffiliateEarnings(),
            refetchWithdrawRequests(),
            refetchUserReferrals(), // NOVO REFETCH
            refetchAuditLogs(), // NOVO REFETCH
        ]);
        if (user) {
            // Re-executa o fetch do perfil após o refetch de afiliados
            await fetchAndSetUserProfile(user.id);
        }
        toast.info("Dados atualizados com sucesso!");
    }, [
        user,
        refetchCategories, refetchActiveProducts, refetchFeaturedProducts, refetchAllProducts, refetchReviews, refetchOrders, refetchRefunds, refetchTickets, refetchUsers, refetchProductItems, refetchDeliveries, refetchAdminNotifications, refetchInboundEmails, refetchCoupons, refetchAffiliates, refetchAffiliateEarnings, refetchWithdrawRequests, fetchAndSetUserProfile, refetchUserReferrals, refetchAuditLogs
    ]);

    // --- Cart Logic ---
    useEffect(() => {
        localStorage.setItem('cart', JSON.stringify(cart));
    }, [cart]);

    const addToCart = useCallback((product: Product, quantity: number) => {
        setCart(prevCart => {
            const existingItem = prevCart.find(item => item.id === product.id);
            if (existingItem) {
                // Se o produto já estiver no carrinho, apenas aumenta a quantidade
                return prevCart.map(item =>
                    item.id === product.id
                        ? { ...item, quantity: item.quantity + quantity }
                        : item
                );
            } else {
                // Adiciona novo item
                return [
                    ...prevCart,
                    {
                        id: product.id,
                        title: product.title,
                        price: product.price,
                        quantity: quantity,
                        thumbnail_url: product.thumbnail_url,
                    },
                ];
            }
        });
        toast.success(`${quantity}x ${product.title} adicionado ao carrinho!`);
    }, []);

    const removeFromCart = useCallback((productId: string) => {
        setCart(prevCart => prevCart.filter(item => item.id !== productId));
        toast.info("Item removido do carrinho.");
    }, []);

    const updateCartQuantity = useCallback((productId: string, quantity: number) => {
        const productDetails = products.find(p => p.id === productId);
        const maxStock = productDetails?.stock || 1;
        
        let newQuantity = Math.max(1, quantity);
        
        // Limita a quantidade ao estoque disponível
        if (newQuantity > maxStock) {
            newQuantity = maxStock;
            toast.warning(`Quantidade limitada ao estoque disponível: ${maxStock}.`);
        }
        
        setCart(prevCart =>
            prevCart.map(item =>
                item.id === productId ? { ...item, quantity: newQuantity } : item
            ).filter(item => item.quantity > 0)
        );
    }, [products]);
    
    // --- Favorites Logic ---
    const toggleFavorite = useCallback(async (productId: string) => {
        if (!user) {
            toast.error('Você precisa estar logado para favoritar.');
            return;
        }

        const isCurrentlyFavorite = favorites.includes(productId);

        if (isCurrentlyFavorite) {
            // Remover
            const { error } = await supabase
                .from('favorites')
                .delete()
                .eq('user_id', user.id)
                .eq('product_id', productId);

            if (error) {
                console.error('Error removing favorite:', error);
                toast.error('Falha ao remover favorito.');
            } else {
                setFavorites(prev => prev.filter(id => id !== productId));
                toast.success('Removido dos favoritos.');
            }
        } else {
            // Adicionar
            const { error } = await supabase
                .from('favorites')
                .insert({ user_id: user.id, product_id: productId });

            if (error) {
                console.error('Error adding favorite:', error);
                toast.error('Falha ao adicionar favorito.');
            } else {
                setFavorites(prev => [...prev, productId]);
                toast.success('Adicionado aos favoritos!');
            }
        }
    }, [user, favorites]);
    
    // --- Coupon Logic ---
    const applyCoupon = useCallback(async (code: string): Promise<boolean> => {
        const coupon = coupons.find(c => c.code.toUpperCase() === code.toUpperCase());
        
        if (!coupon) {
            toast.error("Cupom inválido ou não encontrado.");
            return false;
        }
        
        if (!coupon.is_active) {
            toast.error("Este cupom está inativo.");
            return false;
        }
        
        if (coupon.expiry_date && new Date(coupon.expiry_date) < new Date()) {
            toast.error("Este cupom expirou.");
            return false;
        }
        
        if (coupon.max_uses !== null && coupon.current_uses >= coupon.max_uses) {
            toast.error("Este cupom atingiu o limite máximo de usos.");
            return false;
        }
        
        const subtotal = cart.reduce((sum, item) => sum + item.quantity * item.price, 0);
        if (subtotal < coupon.min_purchase) {
            toast.error(`Compra mínima de ${coupon.min_purchase} MZN necessária.`);
            return false;
        }
        
        setAppliedCoupon(coupon as AppliedCoupon);
        toast.success(`Cupom ${coupon.code} aplicado com sucesso!`);
        return true;
    }, [coupons, cart]);
    
    const removeCoupon = useCallback(() => {
        setAppliedCoupon(null);
        toast.info("Cupom removido.");
    }, []);
    
    // --- Checkout Logic ---
    const checkout = useCallback(async (
        paymentMethod: string, 
        paymentRef: string, 
        status: Order['status'], 
        downloadLink?: string,
        affiliateCode?: string | null,
        couponId?: string | null
    ): Promise<string | null> => {
        if (!user || cart.length === 0) return null;

        const total = cart.reduce((sum, item) => sum + item.quantity * item.price, 0) - (appliedCoupon?.discount_value || 0);
        
        // 1. Cria o Pedido Principal
        const { data: orderData, error: orderError } = await supabase
            .from('orders')
            .insert({
                user_id: user.id,
                total: total,
                status: status,
                payment_method: paymentMethod,
                payment_ref: paymentRef,
                download_link: downloadLink || null,
            })
            .select('id')
            .single();

        if (orderError || !orderData) {
            console.error("Erro ao criar pedido:", orderError);
            throw new Error("Falha ao criar pedido no banco de dados.");
        }
        
        const orderId = orderData.id;
        
        // 2. Cria os Itens do Pedido
        const orderItemsPayload = cart.map(item => ({
            order_id: orderId,
            product_id: item.id,
            product_name: item.title,
            price: item.price,
            quantity: item.quantity,
            plan_details: null, // Removido planDetails
        }));
        
        const { error: itemsError } = await supabase
            .from('order_items')
            .insert(orderItemsPayload);
            
        if (itemsError) {
            console.error("Erro ao criar itens do pedido:", itemsError);
            // Continua, mas loga o erro
        }
        
        // 3. Atualiza o uso do cupom (se aplicável)
        if (appliedCoupon) {
            const { error: couponUpdateError } = await supabase
                .from('coupons')
                .update({ current_uses: appliedCoupon.current_uses + 1 })
                .eq('id', appliedCoupon.id);
            
            if (couponUpdateError) console.error("Erro ao atualizar uso do cupom:", couponUpdateError);
        }
        
        // 4. Se o status for 'Completed', registra a entrega e atualiza o estoque/delivery_count
        if (status === 'Completed') {
            for (const item of cart) {
                const productDetails = products.find(p => p.id === item.id);
                if (!productDetails) continue;
                
                // Busca credenciais disponíveis para este produto
                let query = supabase
                    .from('product_items')
                    .select('id, delivery_count, max_deliveries')
                    .eq('product_id', item.id)
                    .eq('is_available', true);
                    
                if (productDetails.delivery_model === 'unit') {
                    query = query.limit(item.quantity);
                } else if (productDetails.delivery_model === 'fixed') {
                    query = query.limit(1).lt('delivery_count', productDetails.max_deliveries);
                }
                
                const { data: availableItems, error: fetchError } = await query;
                
                if (fetchError) {
                    console.error("Erro ao buscar credenciais para entrega:", fetchError);
                    continue;
                }
                
                // Processa a entrega
                if (availableItems && availableItems.length > 0) {
                    for (let i = 0; i < item.quantity; i++) {
                        const itemToDeliver = productDetails.delivery_model === 'unit' 
                            ? availableItems[i] 
                            : availableItems[0]; // Apenas o primeiro para fixed
                            
                        if (!itemToDeliver) break;
                        
                        // a) Registra a entrega na tabela 'deliveries'
                        const { error: deliveryError } = await supabase
                            .from('deliveries')
                            .insert({
                                order_id: orderId,
                                user_id: user.id,
                                product_item_id: itemToDeliver.id,
                            });
                            
                        if (deliveryError) console.error("Erro ao registrar entrega:", deliveryError);
                        
                        // b) Atualiza o delivery_count e is_available (se for unit)
                        const newDeliveryCount = itemToDeliver.delivery_count + 1;
                        let updatePayload: Partial<ProductItem> = { delivery_count: newDeliveryCount };
                        
                        if (productDetails.delivery_model === 'unit') {
                            // Se for unit, marca como indisponível após a primeira entrega
                            updatePayload.is_available = false;
                        } else if (productDetails.delivery_model === 'fixed' && newDeliveryCount >= productDetails.max_deliveries) {
                            // Se for fixed e atingir o limite, marca como indisponível
                            updatePayload.is_available = false;
                        }
                        
                        const { error: updateItemError } = await supabase
                            .from('product_items')
                            .update(updatePayload)
                            .eq('id', itemToDeliver.id);
                            
                        if (updateItemError) console.error("Erro ao atualizar product_item:", updateItemError);
                        
                        // Se for fixed, só precisamos entregar uma vez, independentemente da quantidade do pedido
                        if (productDetails.delivery_model === 'fixed') break;
                    }
                }
            }
            
            // 5. Atualiza o estoque do produto (trigger update_product_stock deve fazer isso)
            // Não precisamos fazer manualmente se o trigger estiver configurado.
        }
        
        // 6. Limpa o carrinho e o cupom
        setCart([]);
        setAppliedCoupon(null);
        
        // 7. Refetch dos dados do usuário (pedidos, etc.)
        refetchAllData();

        return orderId;
    }, [user, cart, appliedCoupon, products, refetchAllData]);
    
    // --- Admin Actions ---
    const updateUserProfile = useCallback(async (updates: Partial<UserProfile>) => {
        if (!currentUser) {
            toast.error("Usuário não autenticado.");
            return;
        }
        
        const { error } = await supabase
            .from('users_profiles')
            .update(updates)
            .eq('auth_uid', currentUser.auth_uid);
            
        if (error) {
            console.error("Erro ao atualizar perfil:", error);
            toast.error("Falha ao salvar alterações no perfil: " + error.message);
            throw error;
        }
        
        // Atualiza o estado local
        setCurrentUser(prev => (prev ? { ...prev, ...updates } : null));
        toast.success("Perfil atualizado com sucesso!");
    }, [currentUser]);
    
    const updateUserAffiliation = useCallback(async (userId: string, affiliateId: string | null) => {
        if (!isAdmin) throw new Error("Apenas administradores podem gerenciar afiliações.");
        
        const { error } = await supabase
            .from('users_profiles')
            .update({ referrer_id: affiliateId })
            .eq('auth_uid', userId);
            
        if (error) throw error;
        
        // Atualiza o estado local (refetchAllData fará isso, mas podemos otimizar)
        setCurrentUser(prev => {
            if (prev?.auth_uid === userId) {
                return { ...prev, referrer_id: affiliateId };
            }
            return prev;
        });
    }, [isAdmin]);


    const contextValue = useMemo(() => ({
        currentUser,
        user,
        loadingAuth,
        isAdmin,
        logout: supabase.auth.signOut,
        updateUserProfile,
        
        products,
        allProducts,
        featuredProducts,
        categories,
        reviews,
        orders,
        refunds,
        tickets,
        users,
        productItems,
        deliveries,
        adminNotifications,
        inboundEmails,
        auditLogs, // EXPOSTO
        coupons,
        affiliates,
        affiliateEarnings,
        withdrawRequests,
        userReferrals, 
        
        loadingProducts,
        loadingCategories,
        loadingOrders,
        loadingUsers,
        
        fetchNextProducts: fetchNextProducts as () => void,
        hasNextProducts: hasNextProducts as boolean,
        isFetchingProducts: isFetchingProducts as boolean,
        
        fetchNextUsers: fetchNextUsers as () => void,
        hasNextUsers: hasNextUsers as boolean,
        isFetchingUsers: isFetchingUsers as boolean,
        totalUsersCount: totalUsersCount as number, 
        
        cart,
        favorites,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        toggleFavorite,
        
        appliedCoupon,
        affiliateCode,
        applyCoupon,
        removeCoupon,
        checkout,
        
        refetchAllData,
        updateUserAffiliation,
    }), [
        currentUser, user, loadingAuth, isAdmin, updateUserProfile,
        products, allProducts, featuredProducts, categories, reviews, orders, refunds, tickets, users, productItems, deliveries, adminNotifications, inboundEmails, auditLogs, coupons, affiliates, affiliateEarnings, withdrawRequests, userReferrals,
        loadingProducts, loadingCategories, loadingOrders, loadingUsers,
        fetchNextProducts, hasNextProducts, isFetchingProducts,
        fetchNextUsers, hasNextUsers, isFetchingUsers, totalUsersCount,
        cart, favorites, addToCart, removeFromCart, updateCartQuantity, toggleFavorite,
        appliedCoupon, affiliateCode, applyCoupon, removeCoupon, checkout,
        refetchAllData, updateUserAffiliation
    ]);

    return (
        <MarketplaceContext.Provider value={contextValue}>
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
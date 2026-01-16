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
    useAllAffiliateEarnings, // NOVO: Para admin ver todos os earnings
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
    orders: Order[]; // User's orders
    adminOrders: Order[]; // Admin's view of all orders
    refunds: Refund[]; // User's refunds
    adminRefunds: Refund[]; // Admin's view of all refunds
    tickets: Ticket[]; // User's tickets
    adminTickets: Ticket[]; // Admin's view of all tickets

    // Admin Data (Paginated/Limited)
    users: UserProfile[]; // All users (Admin - paginated)
    productItems: ProductItem[]; // All product items (Admin)
    deliveries: Delivery[]; // All deliveries (Admin)
    adminNotifications: AdminNotification[]; // Admin notifications
    inboundEmails: InboundEmail[]; // Admin inbound emails
    auditLogs: AuditLog[]; // NOVO: Audit Logs
    coupons: Coupon[];
    affiliates: Affiliate[];
    affiliateEarnings: AffiliateEarning[]; // Earnings do afiliado logado
    adminAffiliateEarnings: AffiliateEarning[]; // TODOS os earnings (Admin)
    withdrawRequests: WithdrawRequest[]; // User's requests
    adminWithdrawRequests: WithdrawRequest[]; // Admin's view of all requests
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

    // Admin Data Fetching Control
    enableAdminDataFetching: () => void;
    disableAdminDataFetching: () => void;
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

    // --- Admin Data Fetching Control ---
    const [shouldFetchAdminData, setShouldFetchAdminData] = useState(false);

    const enableAdminDataFetching = useCallback(() => setShouldFetchAdminData(true), []);
    const disableAdminDataFetching = useCallback(() => setShouldFetchAdminData(false), []);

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

    // Produtos Admin (Limitado & Lazy)
    const { data: allProducts = [], refetch: refetchAllProducts } = useAllProducts(isAdmin && shouldFetchAdminData);

    // Produtos em Destaque (Limitado)
    const { data: featuredProducts = [], refetch: refetchFeaturedProducts } = useFeaturedProducts();

    // Usuários (Admin - Infinite Scroll & Lazy)
    const {
        data: usersData,
        isLoading: loadingUsers,
        refetch: refetchUsers,
        fetchNextPage: fetchNextUsers,
        hasNextPage: hasNextUsers,
        isFetching: isFetchingUsers,
    } = useAllUsers(isAdmin && shouldFetchAdminData);

    // Extrai o totalCount da primeira página (se existir)
    const totalUsersCount = usersData?.pages[0]?.totalCount ?? 0;
    const users = usersData?.pages || [];

    const { data: reviews = [], refetch: refetchReviews } = useReviews();

    // --- Split User/Admin Data ---

    // Meus Pedidos (Sempre busca se logado)
    const { data: myOrders = [], isLoading: loadingOrders, refetch: refetchMyOrders } = useOrders(user?.id || null, false);
    // Pedidos Admin (Lazy)
    const { data: adminOrders = [], refetch: refetchAdminOrders } = useOrders(user?.id || null, isAdmin && shouldFetchAdminData);

    // Meus Reembolsos
    const { data: myRefunds = [], refetch: refetchMyRefunds } = useRefunds(user?.id || null, false);
    // Reembolsos Admin (Lazy)
    const { data: adminRefunds = [], refetch: refetchAdminRefunds } = useRefunds(user?.id || null, isAdmin && shouldFetchAdminData);

    // Meus Tickets
    const { data: myTickets = [], refetch: refetchMyTickets } = useTickets(user?.id || null, false);
    // Tickets Admin (Lazy)
    const { data: adminTickets = [], refetch: refetchAdminTickets } = useTickets(user?.id || null, isAdmin && shouldFetchAdminData);

    // Meus Saques
    const { data: myWithdrawRequests = [], refetch: refetchMyWithdrawRequests } = useWithdrawRequests(user?.id || null, false);
    // Saques Admin (Lazy)
    const { data: adminWithdrawRequests = [], refetch: refetchAdminWithdrawRequests } = useWithdrawRequests(user?.id || null, isAdmin && shouldFetchAdminData);


    const { data: productItems = [], refetch: refetchProductItems } = useAllProductItems(isAdmin && shouldFetchAdminData);
    const { data: deliveries = [], refetch: refetchDeliveries } = useAllDeliveries(isAdmin && shouldFetchAdminData);
    const { data: adminNotifications = [], refetch: refetchAdminNotifications } = useAdminNotifications(isAdmin && shouldFetchAdminData);
    const { data: inboundEmails = [], refetch: refetchInboundEmails } = useInboundEmails(isAdmin && shouldFetchAdminData);
    const { data: coupons = [], refetch: refetchCoupons } = useCoupons();
    const { data: affiliates = [], refetch: refetchAffiliates } = useAffiliates();

    // NOVO: Audit Logs (Lazy)
    const { data: auditLogs = [], refetch: refetchAuditLogs } = useAuditLogs(isAdmin && shouldFetchAdminData);

    // Dados de Afiliado do Usuário Logado
    // Usa currentUser?.auth_uid quando disponível, senão user?.id
    const affiliateUserId = currentUser?.auth_uid || user?.id || null;
    const affiliateRecord = affiliates.find(a => a.user_id === affiliateUserId);
    // Garante que affiliateAuthUid seja uma string válida ou null (não undefined)
    const affiliateAuthUid = (affiliateRecord?.user_id || affiliateUserId) && typeof (affiliateRecord?.user_id || affiliateUserId) === 'string' 
        ? (affiliateRecord?.user_id || affiliateUserId) 
        : null;

    const { data: affiliateEarnings = [], refetch: refetchAffiliateEarnings } = useAffiliateEarnings(affiliateAuthUid);
    const { data: adminAffiliateEarnings = [], refetch: refetchAdminAffiliateEarnings } = useAllAffiliateEarnings(isAdmin && shouldFetchAdminData);
    const { data: userReferrals = [], refetch: refetchUserReferrals } = useUserReferrals(affiliateAuthUid); // NOVO HOOK

    // --- Auth & Profile Logic ---

    // Removendo 'affiliates' da dependência para evitar loop
    const fetchAndSetUserProfile = useCallback(async (userId: string) => {
        console.log('[AUTH] fetchAndSetUserProfile called for:', userId);
        try {
            const profileData = await fetchUserProfile(userId);
            console.log('[AUTH] Profile data fetched:', profileData ? 'SUCCESS' : 'NULL', profileData);
            
            if (profileData) {
                setCurrentUser(profileData);
                console.log('[AUTH] currentUser state updated');
            } else {
                console.error('[AUTH] Profile data is null for user:', userId);
                setCurrentUser(null);
            }

            // Carrega favoritos
            const { data: favs, error: favError } = await supabase
                .from('favorites')
                .select('product_id')
                .eq('user_id', userId);

            if (!favError && favs) {
                setFavorites(favs.map(f => f.product_id));
            } else if (favError) {
                console.error('[AUTH] Error loading favorites:', favError);
            }
        } catch (error) {
            console.error('[AUTH] Error in fetchAndSetUserProfile:', error);
            setCurrentUser(null);
        }
    }, []); // Agora sem dependências externas instáveis

    // Effect separado para atualizar o código do afiliado quando o usuário ou a lista de afiliados mudar
    useEffect(() => {
        if (currentUser?.referrer_id && affiliates.length > 0) {
            const affiliate = affiliates.find(a => a.user_id === currentUser.referrer_id);
            if (affiliate) {
                setAffiliateCode(affiliate.code);
            }
        }
    }, [currentUser, affiliates]);

    useEffect(() => {
        const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
            console.log('[AUTH] Auth state changed:', event, session?.user?.id);
            setUser(session?.user ?? null);
            setLoadingAuth(false);
            if (session?.user) {
                // Passamos o ID do usuário para a função de fetch
                console.log('[AUTH] Fetching user profile for:', session.user.id);
                await fetchAndSetUserProfile(session.user.id);
            } else {
                setCurrentUser(null);
                setFavorites([]);
            }
        });

        supabase.auth.getSession().then(async ({ data: { session } }) => {
            console.log('[AUTH] Initial session check:', session?.user?.id);
            setUser(session?.user ?? null);
            setLoadingAuth(false);
            if (session?.user) {
                // Passamos o ID do usuário para a função de fetch
                await fetchAndSetUserProfile(session.user.id);
            }
        });

        return () => {
            authListener.subscription.unsubscribe();
        };
    }, [fetchAndSetUserProfile]); // fetchAndSetUserProfile é a única dependência aqui.

    const logout = async () => {
        await supabase.auth.signOut();
        setUser(null);
        setCurrentUser(null);
        setFavorites([]);
        setCart([]);
        setAffiliateCode(null);
        setShouldFetchAdminData(false); // Reset admin fetch state
    };

    // --- Data Refetch Function ---
    const refetchAllData = useCallback(async () => {
        // Primeiro, verifica e atualiza a sessão do usuário
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user && !user) {
            // Se há sessão mas o estado do usuário não foi atualizado, atualiza
            setUser(session.user);
            await fetchAndSetUserProfile(session.user.id);
        }
        
        await Promise.all([
            refetchCategories(),
            refetchActiveProducts(),
            refetchFeaturedProducts(),
            refetchReviews(),
            refetchMyOrders(), // User Orders
            refetchMyRefunds(), // User Refunds
            refetchMyTickets(), // User Tickets
            refetchCoupons(),
            refetchAffiliates(),
            refetchAffiliateEarnings(),
            shouldFetchAdminData ? refetchAdminAffiliateEarnings() : Promise.resolve(), // Admin affiliate earnings
            refetchMyWithdrawRequests(), // User Withdrawals
            refetchUserReferrals(),

            // Admin Data (only if enabled)
            shouldFetchAdminData ? refetchAllProducts() : Promise.resolve(),
            shouldFetchAdminData ? refetchUsers() : Promise.resolve(),
            shouldFetchAdminData ? refetchProductItems() : Promise.resolve(),
            shouldFetchAdminData ? refetchDeliveries() : Promise.resolve(),
            shouldFetchAdminData ? refetchAdminNotifications() : Promise.resolve(),
            shouldFetchAdminData ? refetchInboundEmails() : Promise.resolve(),
            shouldFetchAdminData ? refetchAuditLogs() : Promise.resolve(),
            shouldFetchAdminData ? refetchAdminOrders() : Promise.resolve(),
            shouldFetchAdminData ? refetchAdminRefunds() : Promise.resolve(),
            shouldFetchAdminData ? refetchAdminTickets() : Promise.resolve(),
            shouldFetchAdminData ? refetchAdminWithdrawRequests() : Promise.resolve(),
        ]);
        
        // Sempre atualiza o perfil do usuário após o refetch
        if (session?.user) {
            await fetchAndSetUserProfile(session.user.id);
        } else if (user) {
            // Fallback para o estado atual do usuário
            await fetchAndSetUserProfile(user.id);
        }
        toast.info("Dados atualizados com sucesso!");
    }, [
        user,
        refetchCategories, refetchActiveProducts, refetchFeaturedProducts, refetchReviews, refetchMyOrders, refetchMyRefunds, refetchMyTickets, refetchCoupons, refetchAffiliates, refetchAffiliateEarnings, refetchMyWithdrawRequests, fetchAndSetUserProfile, refetchUserReferrals,
        shouldFetchAdminData, refetchAllProducts, refetchUsers, refetchProductItems, refetchDeliveries, refetchAdminNotifications, refetchInboundEmails, refetchAuditLogs, refetchAdminOrders, refetchAdminRefunds, refetchAdminTickets, refetchAdminWithdrawRequests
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

    // Aplica automaticamente o cupom da URL quando disponível
    useEffect(() => {
        if (coupons.length === 0 || appliedCoupon) return; // Aguarda cupons carregarem ou já tem cupom aplicado
        
        const pendingCouponCode = localStorage.getItem("pending_coupon");
        if (pendingCouponCode) {
            const coupon = coupons.find(c => c.code.toUpperCase() === pendingCouponCode.toUpperCase());
            if (coupon && coupon.is_active) {
                // Verifica se o cupom não expirou
                if (!coupon.expiry_date || new Date(coupon.expiry_date) >= new Date()) {
                    // Verifica se não atingiu o limite de usos
                    if (coupon.max_uses === null || coupon.current_uses < coupon.max_uses) {
                        setAppliedCoupon(coupon as AppliedCoupon);
                        localStorage.removeItem("pending_coupon");
                        toast.success(`Cupom ${coupon.code} aplicado automaticamente!`);
                    } else {
                        localStorage.removeItem("pending_coupon");
                        toast.error("Este cupom atingiu o limite máximo de usos.");
                    }
                } else {
                    localStorage.removeItem("pending_coupon");
                    toast.error("Este cupom expirou.");
                }
            } else {
                localStorage.removeItem("pending_coupon");
                // Não mostra erro se o cupom não for encontrado (pode ser um cupom inválido)
            }
        }
    }, [coupons, appliedCoupon]);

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

        // ⚠️ SEGURANÇA: Valida preços antes de criar o pedido
        // Previne fraude de alteração de preços no frontend
        const cartItemsForValidation = cart.map(item => ({
            id: item.id,
            price: item.price,
            quantity: item.quantity,
            title: item.title
        }));

        // Valida preços usando função RPC
        const { data: priceValidation, error: validationError } = await supabase.rpc('validate_order_prices', {
            p_cart_items: cartItemsForValidation
        });

        if (validationError) {
            console.error("[SECURITY] Erro ao validar preços:", validationError);
            toast.error("Erro ao validar preços dos produtos. Tente novamente.");
            throw new Error("Falha na validação de preços.");
        }

        // Verifica se algum preço é inválido
        const invalidPrices = priceValidation?.filter((p: any) => !p.is_valid) || [];
        if (invalidPrices.length > 0) {
            const errorMsg = invalidPrices.map((p: any) => p.error_message).join('; ');
            console.error("[SECURITY] Preços inválidos detectados:", invalidPrices);
            toast.error(`Erro de segurança: ${errorMsg}. Os preços foram alterados. Recarregue a página.`);
            throw new Error("Preços inválidos detectados. Possível tentativa de fraude.");
        }

        const calculatedSubtotal = cart.reduce((sum, item) => {
            // Usa o preço validado do banco, não do carrinho
            const validatedPrice = priceValidation?.find((p: any) => p.product_id === item.id)?.valid_price || item.price;
            return sum + (validatedPrice * item.quantity);
        }, 0);

        const discount = appliedCoupon?.discount_type === 'percentage' 
            ? calculatedSubtotal * (appliedCoupon.discount_value / 100)
            : (appliedCoupon?.discount_value || 0);
        
        const total = calculatedSubtotal - discount;

        // Usa função RPC segura para criar pedido com validação
        const { data: orderId, error: orderError } = await supabase.rpc('create_order_with_validation', {
            p_user_id: user.id,
            p_cart_items: cartItemsForValidation,
            p_total: total,
            p_payment_method: paymentMethod,
            p_payment_ref: paymentRef,
            p_status: status,
            p_download_link: downloadLink || null,
            p_affiliate_code: affiliateCode || null,
            p_coupon_id: couponId || null
        });

        if (orderError || !orderId) {
            console.error("[SECURITY] Erro ao criar pedido:", orderError);
            throw new Error("Falha ao criar pedido no banco de dados.");
        }

        // A função RPC já atualiza o cupom, então não precisamos fazer isso aqui
        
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

        // 5.5. Cria comissão de afiliado (verifica AMBOS: referrer_id E cupom)
        // Prioridade: 1) referrer_id (link), 2) cupom aplicado
        // ⚠️ SEGURANÇA: Usa preços validados do banco, não do carrinho
        let affiliateId: string | null = null;
        let commissionRate = 0;
        let originalTotal = calculatedSubtotal; // Usa o subtotal calculado com preços validados do banco
        
        // MÉTODO 1: Verifica se o usuário foi referido por link (referrer_id)
        if (currentUser?.referrer_id) {
            try {
                const { data: affiliateByReferrer, error: referrerError } = await supabase
                    .from('affiliates')
                    .select('id, user_id, sales_count, is_active, commission_rate')
                    .eq('user_id', currentUser.referrer_id)
                    .eq('is_active', true)
                    .single();

                if (!referrerError && affiliateByReferrer) {
                    affiliateId = affiliateByReferrer.user_id;
                    // Calcula a taxa baseada no nível (sistema antigo)
                    const getCommissionRate = (salesCount: number): number => {
                        if (salesCount <= 5) return 0.10; // Básico: 10%
                        if (salesCount <= 20) return 0.15; // Intermediário: 15%
                        return 0.20; // Profissional: 20%
                    };
                    commissionRate = getCommissionRate(affiliateByReferrer.sales_count);
                }
            } catch (error) {
                console.error("Erro ao verificar afiliado por referrer_id:", error);
            }
        }
        
        // MÉTODO 2: Se não encontrou por referrer_id, verifica pelo cupom aplicado
        if (!affiliateId && appliedCoupon && appliedCoupon.code) {
            try {
                // O cupom de afiliado tem o formato AFF[código do afiliado]
                // Removemos o prefixo "AFF" para obter o código do afiliado
                if (appliedCoupon.code.startsWith('AFF')) {
                    const affiliateCode = appliedCoupon.code.substring(3); // Remove "AFF"
                    
                    const { data: affiliateByCoupon, error: couponError } = await supabase
                        .from('affiliates')
                        .select('id, user_id, sales_count, is_active, commission_rate')
                        .eq('code', affiliateCode)
                        .eq('is_active', true)
                        .single();

                    if (!couponError && affiliateByCoupon) {
                        affiliateId = affiliateByCoupon.user_id;
                        // A taxa vem do cupom se for porcentagem, senão usa a taxa do afiliado
                        if (appliedCoupon.discount_type === 'percentage') {
                            commissionRate = appliedCoupon.discount_value / 100; // Converte 10% para 0.10
                        } else {
                            commissionRate = affiliateByCoupon.commission_rate || 0.10;
                        }
                    }
                }
            } catch (error) {
                console.error("Erro ao verificar afiliado por cupom:", error);
            }
        }
        
        // Cria a comissão se encontrou um afiliado (por qualquer método)
        if (affiliateId && commissionRate > 0) {
            try {
                // Busca o registro completo do afiliado para atualizar sales_count
                const { data: affiliateData, error: affiliateError } = await supabase
                    .from('affiliates')
                    .select('id, sales_count')
                    .eq('user_id', affiliateId)
                    .single();

                if (!affiliateError && affiliateData) {
                    const commissionAmount = originalTotal * commissionRate;

                    // Verifica se já não existe uma comissão para este pedido (evitar duplicatas)
                    const { data: existingEarning } = await supabase
                        .from('affiliate_earnings')
                        .select('id')
                        .eq('order_id', orderId)
                        .eq('referrer_id', affiliateId)
                        .single();

                    if (!existingEarning) {
                        // Cria o registro de ganho do afiliado
                        const { error: earningsError } = await supabase
                            .from('affiliate_earnings')
                            .insert({
                                referrer_id: affiliateId,
                                buyer_id: user.id,
                                order_id: orderId,
                                amount_earned: commissionAmount,
                                status: 'pending',
                            });

                        if (earningsError) {
                            console.error("Erro ao criar ganho do afiliado:", earningsError);
                        } else {
                            // Atualiza o contador de vendas do afiliado
                            const { error: updateSalesError } = await supabase
                                .from('affiliates')
                                .update({ sales_count: affiliateData.sales_count + 1 })
                                .eq('id', affiliateData.id);

                            if (updateSalesError) {
                                console.error("Erro ao atualizar contador de vendas do afiliado:", updateSalesError);
                            } else {
                                // Atualiza os dados do afiliado após criar a comissão
                                await refetchAffiliateEarnings();
                                await refetchAffiliates();
                            }
                        }
                    }
                }
            } catch (error) {
                // Log mas não falha o checkout se houver erro no sistema de afiliados
                console.error("Erro ao processar comissão de afiliado:", error);
            }
        }

        // 6. Limpa o carrinho e o cupom
        setCart([]);
        setAppliedCoupon(null);

        // 7. Refetch dos dados do usuário (pedidos, etc.)
        refetchAllData();

        return orderId;
    }, [user, cart, appliedCoupon, products, refetchAllData, currentUser]);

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
        logout, // Use the local logout function that handles cleanup
        updateUserProfile,

        products,
        allProducts,
        featuredProducts,
        categories,
        reviews,
        orders: myOrders, // User's own orders
        adminOrders, // NEW: Admin's view of all orders
        refunds: myRefunds, // User's own refunds
        adminRefunds, // NEW: Admin's view of all refunds
        tickets: myTickets, // User's own tickets
        adminTickets, // NEW: Admin's view of all tickets
        users,
        productItems,
        deliveries,
        adminNotifications,
        inboundEmails,
        auditLogs,
        coupons,
        affiliates,
        affiliateEarnings, // Earnings do afiliado logado
        adminAffiliateEarnings, // TODOS os earnings (Admin)
        withdrawRequests: myWithdrawRequests, // User's own requests
        adminWithdrawRequests, // NEW: Admin's view of all requests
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
        enableAdminDataFetching, // NEW
        disableAdminDataFetching // NEW
    }), [
        currentUser, user, loadingAuth, isAdmin, updateUserProfile,
        products, allProducts, featuredProducts, categories, reviews, myOrders, adminOrders, myRefunds, adminRefunds, myTickets, adminTickets, users, productItems, deliveries, adminNotifications, inboundEmails, auditLogs, coupons, affiliates, affiliateEarnings, myWithdrawRequests, adminWithdrawRequests, userReferrals,
        loadingProducts, loadingCategories, loadingOrders, loadingUsers,
        fetchNextProducts, hasNextProducts, isFetchingProducts,
        fetchNextUsers, hasNextUsers, isFetchingUsers, totalUsersCount,
        cart, favorites, addToCart, removeFromCart, updateCartQuantity, toggleFavorite,
        appliedCoupon, affiliateCode, applyCoupon, removeCoupon, checkout,
        refetchAllData, updateUserAffiliation, enableAdminDataFetching, disableAdminDataFetching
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
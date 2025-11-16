import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from "react";
import { Product, Category, UserProfile, Order, Review, Refund, OrderItem, Ticket, Deliverable, Coupon, Affiliate, ProductItem, Delivery, AffiliateEarning, WithdrawRequest } from "@/types/data";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Session, User as SupabaseUser } from "@supabase/supabase-js";
import { useCategories, useActiveProducts, useAllProducts, useReviews, useOrders, useRefunds, fetchUserProfile, useAllUsers, useTickets, useAdminNotifications, AdminNotification, useInboundEmails, InboundEmail, useCoupons, useAffiliates, useFeaturedProducts, useAllProductItems, useAllDeliveries, useAffiliateEarnings, useWithdrawRequests } from "@/hooks/use-supabase-data";
import { useQueryClient } from "@tanstack/react-query";
import { logout as supabaseLogout } from "@/utils/auth";
import { formatMetical } from '@/lib/formatters';
import { sendEmailNotification } from "@/utils/email";
import { isPast } from "date-fns"; // Importando isPast

// --- Tipos ---
// Removido: selectedPlan e planPrice do CartItem, pois Product não tem mais plans
export type CartItem = Product & { quantity: number };

interface MarketplaceContextType {
  products: Product[];
  featuredProducts: Product[]; // NOVO: Produtos em destaque
  categories: Category[];
  orders: Order[];
  reviews: Review[];
  refunds: Refund[];
  tickets: Ticket[]; 
  productItems: ProductItem[]; // NOVO: Substitui deliverables
  deliveries: Delivery[]; // NOVO
  users: UserProfile[]; 
  adminNotifications: AdminNotification[];
  inboundEmails: InboundEmail[]; // Adicionado
  coupons: Coupon[]; // NOVO
  affiliates: Affiliate[]; // NOVO
  affiliateEarnings: AffiliateEarning[]; // NOVO
  withdrawRequests: WithdrawRequest[]; // NOVO
  cart: CartItem[];
  currentUser: UserProfile | null;
  session: Session | null;
  loadingAuth: boolean;
  loadingProducts: boolean; 
  loadingCategories: boolean; 
  appliedCoupon: Coupon | null; // NOVO
  affiliateCode: string | null; // NOVO
  // Removido selectedPlan e planPrice
  addToCart: (product: Product, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  checkout: (paymentMethod: string, paymentRef: string, status: Order['status'], downloadLink?: string, affiliateCode?: string | null, couponId?: string | null) => Promise<string | null>; // Checkout atualizado
  toggleFavorite: (productId: string) => void;
  updateUserProfile: (updatedFields: Partial<UserProfile>) => Promise<void>;
  applyCoupon: (code: string) => Promise<boolean>; // NOVO
  removeCoupon: () => void; // NOVO
  favorites: string[];
  isAdmin: boolean;
  refetchAllData: () => void;
  logout: () => void;
  getRealStock: (productId: string) => number; // NOVO: Função para obter o estoque real
}

const MarketplaceContext = createContext<MarketplaceContextType | undefined>(undefined);

const STORAGE_KEY_CART = "mozzcodes_cart";
const STORAGE_KEY_FAVORITES = "mozzcodes_favorites";
const STORAGE_KEY_AFFILIATE = "mozzcodes_affiliate"; // NOVO

export const MarketplaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = useQueryClient();
  
  const [session, setSession] = useState<Session | null>(null);
  const [supabaseUser, setSupabaseUser] = useState<SupabaseUser | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  const [cart, setCart] = useState<CartItem[]>(() => {
    const savedCart = localStorage.getItem(STORAGE_KEY_CART);
    return savedCart ? JSON.parse(savedCart) : [];
  });
  const [favorites, setFavorites] = useState<string[]>(() => {
    const savedFavorites = localStorage.getItem(STORAGE_KEY_FAVORITES);
    return savedFavorites ? JSON.parse(savedFavorites) : [];
  });
  
  // Estado para Cupons e Afiliados
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [affiliateCode, setAffiliateCode] = useState<string | null>(() => {
    return localStorage.getItem(STORAGE_KEY_AFFILIATE);
  });

  // --- Data Fetching Hooks ---
  const isAdmin = useMemo(() => currentUser?.role === "admin", [currentUser]);
  const authUid = supabaseUser?.id || null;

  // Busca produtos ativos para o frontend
  const { data: activeProducts = [], isLoading: loadingActiveProducts, refetch: refetchActiveProducts } = useActiveProducts();
  // Busca produtos em destaque
  const { data: featuredProducts = [], isLoading: loadingFeaturedProducts, refetch: refetchFeaturedProducts } = useFeaturedProducts();
  // Busca todos os produtos para o Admin
  const { data: allProducts = [], isLoading: loadingAllProducts, refetch: refetchAllProducts } = useAllProducts(isAdmin);
  
  // Define a lista de produtos visível no contexto (todos para admin, ativos para user)
  const products = isAdmin ? allProducts : activeProducts;
  const loadingProducts = isAdmin ? loadingAllProducts : loadingActiveProducts;


  const { data: categories = [], isLoading: loadingCategories, refetch: refetchCategories } = useCategories();
  const { data: reviews = [], isLoading: loadingReviews, refetch: refetchReviews } = useReviews();
  const { data: orders = [], isLoading: loadingOrders, refetch: refetchOrders } = useOrders(authUid, isAdmin);
  const { data: refunds = [], isLoading: loadingRefunds, refetch: refetchRefunds } = useRefunds(authUid, isAdmin);
  
  // Hooks que dependem de isAdmin
  const { data: users = [], isLoading: loadingUsers, refetch: refetchUsers } = useAllUsers(isAdmin); 
  const { data: tickets = [], isLoading: loadingTickets, refetch: refetchTickets } = useTickets(authUid, isAdmin); 
  
  // NOVO: Substituindo Deliverables por ProductItems e Deliveries
  const { data: productItems = [], isLoading: loadingProductItems, refetch: refetchProductItems } = useAllProductItems(isAdmin); 
  const { data: deliveries = [], isLoading: loadingDeliveries, refetch: refetchDeliveries } = useAllDeliveries(isAdmin); 
  
  const { data: adminNotifications = [], isLoading: loadingAdminNotifications, refetch: refetchAdminNotifications } = useAdminNotifications(isAdmin); 
  const { data: inboundEmails = [], isLoading: loadingInboundEmails, refetch: refetchInboundEmails } = useInboundEmails(isAdmin); 
  
  // Novos Hooks
  const { data: coupons = [], refetch: refetchCoupons } = useCoupons();
  const { data: affiliates = [], refetch: refetchAffiliates } = useAffiliates();
  
  // CORRIGIDO: Consumindo o hook useAffiliateEarnings
  const { data: affiliateEarnings = [], refetch: refetchAffiliateEarnings } = useAffiliateEarnings(authUid); 
  
  const { data: withdrawRequests = [], refetch: refetchWithdrawRequests } = useWithdrawRequests(authUid, isAdmin); 


  // --- Auth State Management ---
  useEffect(() => {
    const handleSession = async (session: Session | null) => {
      setSession(session);
      setSupabaseUser(session?.user || null);
      
      if (session?.user) {
        try {
          const profile = await fetchUserProfile(session.user.id);
          if (profile) {
            // is_active é adicionado no fetchUserProfile agora
            setCurrentUser({ ...profile, email: session.user.email || '' });
          } else {
            // Fallback if profile doesn't exist immediately (should be rare due to trigger)
            setCurrentUser({ 
              id: 'temp', // Placeholder ID (Note: This ID is NOT used for DB updates)
              auth_uid: session.user.id,
              full_name: session.user.email?.split('@')[0] || 'Usuário', 
              email: session.user.email || '',
              role: 'user', 
              phone: null, 
              avatar_url: null,
              payment_number: null,
              created_at: new Date().toISOString(),
              referrer_id: null, // Default referrer_id
            });
          }
        } catch (e) {
          console.error("Error fetching profile:", e);
          setCurrentUser(null);
        }
      } else {
        setCurrentUser(null);
      }
      setLoadingAuth(false);
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        // Clear state on sign out
        handleSession(null);
      } else if (session) {
        // Handle sign in, initial session, or token refresh
        handleSession(session);
      }
    });

    // Fetch initial session status and set loadingAuth to false afterwards
    supabase.auth.getSession().then(async ({ data: { session } }) => {
        await handleSession(session);
    }).catch((e) => {
        console.error("Error fetching initial session:", e);
        handleSession(null); // Ensure state is cleared on error
    }).finally(() => {
        setLoadingAuth(false);
    });

    return () => subscription.unsubscribe();
  }, [isAdmin]); // Adicionado isAdmin para garantir que o hook de dados seja reavaliado

  // --- Side Effects ---
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_CART, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_FAVORITES, JSON.stringify(favorites));
  }, [favorites]);
  
  useEffect(() => {
    if (affiliateCode) {
        localStorage.setItem(STORAGE_KEY_AFFILIATE, affiliateCode);
    } else {
        localStorage.removeItem(STORAGE_KEY_AFFILIATE);
    }
  }, [affiliateCode]);
  
  // Lógica para capturar código de afiliado da URL (utm_source)
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const utmSource = urlParams.get('utm_source');
    
    if (utmSource) {
        // Verifica se o utm_source corresponde a um código de afiliado ativo
        const affiliate = affiliates.find(a => a.code.toLowerCase() === utmSource.toLowerCase() && a.is_active);
        if (affiliate) {
            setAffiliateCode(affiliate.code);
            toast.info(`Código de Afiliado "${affiliate.code}" aplicado!`, { duration: 5000 });
        }
    }
  }, [affiliates]);


  const refetchAllData = () => {
    queryClient.invalidateQueries(); // Invalida todas as queries para forçar o refetch
    // Chamadas explícitas para garantir que os dados principais sejam atualizados
    refetchActiveProducts();
    refetchFeaturedProducts(); 
    refetchCategories();
    refetchReviews();
    refetchOrders();
    refetchRefunds();
    refetchTickets(); 
    refetchCoupons(); 
    refetchAffiliates(); 
    refetchAffiliateEarnings(); // NOVO
    refetchWithdrawRequests(); // NOVO
    if (isAdmin) {
        refetchUsers();
        refetchAllProducts();
        refetchProductItems(); // NOVO
        refetchDeliveries(); // NOVO
        refetchAdminNotifications();
        refetchInboundEmails();
    }
  };
  
  // --- NOVO: Função para calcular o estoque real ---
  const getRealStock = useCallback((productId: string): number => {
    const product = products.find(p => p.id === productId);
    if (!product) return 0;
    
    const itemsForProduct = productItems.filter(item => item.product_id === productId);
    
    // Função auxiliar para verificar se o item expirou
    const isItemExpired = (item: ProductItem) => {
        return item.expiry_date && isPast(new Date(item.expiry_date));
    };
    
    if (product.delivery_model === 'unit') {
        // Modelo Unit: Contagem de credenciais disponíveis (is_available = true E não expirado)
        return itemsForProduct.filter(item => 
            item.is_available && !isItemExpired(item)
        ).length;
    }
    
    // Modelo Fixed: Verifica se existe pelo menos UMA credencial reutilizável
    const availableFixedItem = itemsForProduct.find(item => 
        item.is_available && 
        item.delivery_count < item.max_deliveries &&
        !isItemExpired(item)
    );
    
    // Se houver pelo menos um item fixo disponível, consideramos o estoque como 1 (suficiente para comprar)
    return availableFixedItem ? 1 : 0; 
  }, [products, productItems]);
  // --- FIM: Função para calcular o estoque real ---


  // --- User Actions ---

  const logout = () => {
    supabaseLogout();
    // State updates handled by onAuthStateChange listener
  };

  const updateUserProfile = async (updatedFields: Partial<UserProfile>) => {
    if (!currentUser || !currentUser.auth_uid) {
      toast.error("Você precisa estar logado para atualizar o perfil.");
      return;
    }
    
    // Remove is_active do payload se estiver presente, pois a coluna não existe no DB
    const { is_active, ...fieldsToUpdate } = updatedFields;
    
    // We update the users_profiles table using the auth_uid, which is the user's ID in auth.users
    // This matches the RLS policy: USING (auth.uid() = auth_uid)
    const { error } = await supabase
      .from('users_profiles')
      .update(fieldsToUpdate)
      .eq('auth_uid', currentUser.auth_uid); // <-- CORRIGIDO: Usando auth_uid

    if (error) {
      toast.error("Erro ao atualizar perfil: " + error.message);
      throw error;
    }
    
    setCurrentUser(prev => prev ? { ...prev, ...updatedFields } : null);
    toast.success("Perfil atualizado com sucesso!");
    queryClient.invalidateQueries({ queryKey: ['users_profiles'] });
  };

  // Removido selectedPlan e planPrice
  const addToCart = (product: Product, quantity: number) => {
    // 1. Verificação de Estoque antes de adicionar
    const realStock = getRealStock(product.id);
    const productDetails = products.find(p => p.id === product.id);
    
    if (productDetails) {
        // Se for modelo 'unit', o estoque é a contagem de credenciais disponíveis
        if (productDetails.delivery_model === 'unit' && realStock < quantity) {
            toast.error(`Estoque insuficiente para ${product.title}. Disponível: ${realStock}`);
            return;
        }
        // Se for modelo 'fixed', o estoque real é 1 (ou 0). Se for 0, a verificação abaixo falha.
        if (productDetails.delivery_model === 'fixed' && realStock === 0) {
            toast.error(`${product.title} está esgotado no momento.`);
            return;
        }
    }
    
    setCart(prevCart => {
      // Use apenas o ID do produto para identificar itens únicos (já removemos planos)
      const uniqueId = product.id;
      
      const existingItem = prevCart.find(item => item.id === uniqueId);
      
      if (existingItem) {
        // 2. Verificação de Estoque ao aumentar quantidade
        if (productDetails && productDetails.delivery_model === 'unit' && realStock < existingItem.quantity + quantity) {
            toast.error(`A quantidade máxima para ${product.title} é ${realStock}.`);
            return prevCart; // Não altera o carrinho
        }
        
        // Se for modelo 'fixed', a quantidade máxima é sempre 1 no carrinho (não vendemos 2 acessos fixos)
        if (productDetails?.delivery_model === 'fixed' && existingItem.quantity + quantity > 1) {
            toast.error(`Você só pode adicionar 1 unidade de produtos de Acesso Fixo.`);
            return prevCart;
        }
        
        return prevCart.map(item =>
          item.id === uniqueId
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      } else {
        // Se for modelo 'fixed', a quantidade inicial deve ser 1
        const finalQuantity = productDetails?.delivery_model === 'fixed' ? 1 : quantity;
        
        return [...prevCart, { ...product, quantity: finalQuantity }];
      }
    });
    toast.success(`${product.title} adicionado ao carrinho!`);
  };

  const removeFromCart = (productId: string) => {
    // Note: This currently removes all items with the same product ID, regardless of plan.
    // For full accuracy, we should pass the unique identifier (product ID + plan).
    setCart(prevCart => prevCart.filter(item => item.id !== productId));
    toast.info("Item removido do carrinho.");
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    setCart(prevCart =>
      prevCart.map(item => {
        if (item.id === productId) {
            const newQuantity = Math.max(1, quantity);
            const productDetails = products.find(p => p.id === productId);
            const realStock = getRealStock(productId);
            
            // 3. Verificação de Estoque ao atualizar quantidade
            if (productDetails && productDetails.delivery_model === 'unit' && newQuantity > realStock) {
                toast.error(`A quantidade máxima para ${item.title} é ${realStock}.`);
                return item; // Retorna o item sem alteração
            }
            
            // Se for modelo 'fixed', a quantidade máxima é sempre 1
            if (productDetails?.delivery_model === 'fixed' && newQuantity > 1) {
                toast.error(`Você só pode comprar 1 unidade de produtos de Acesso Fixo.`);
                return item;
            }
            
            return { ...item, quantity: newQuantity };
        }
        return item;
      })
    );
  };
  
  // --- Lógica de Cupons ---
  const applyCoupon = async (code: string): Promise<boolean> => {
    const coupon = coupons.find(c => c.code.toLowerCase() === code.toLowerCase());
    
    if (!coupon) {
        toast.error("Cupom inválido.");
        return false;
    }
    
    if (!coupon.is_active || (coupon.expiry_date && isPast(new Date(coupon.expiry_date)))) {
        toast.error("Cupom expirado ou inativo.");
        return false;
    }
    
    if (coupon.max_uses !== null && coupon.current_uses >= coupon.max_uses) {
        toast.error("Este cupom atingiu o limite máximo de usos.");
        return false;
    }
    
    // Removido planPrice
    const subtotal = cart.reduce((sum, item) => sum + item.quantity * item.price, 0);
    if (subtotal < coupon.min_purchase) {
        toast.error(`O valor mínimo de compra para este cupom é ${formatMetical(coupon.min_purchase)}.`);
        return false;
    }
    
    setAppliedCoupon(coupon);
    toast.success(`Cupom "${coupon.code}" aplicado com sucesso!`);
    return true;
  };
  
  const removeCoupon = () => {
    setAppliedCoupon(null);
  };
  
  // Cálculo do Desconto
  const discount = useMemo(() => {
    if (!appliedCoupon || cart.length === 0) return 0;
    
    // Removido planPrice
    const subtotal = cart.reduce((sum, item) => sum + item.quantity * item.price, 0);
    
    if (appliedCoupon.discount_type === 'percentage') {
        return subtotal * (appliedCoupon.discount_value / 100);
    } else if (appliedCoupon.discount_type === 'fixed') {
        return appliedCoupon.discount_value;
    }
    return 0;
  }, [cart, appliedCoupon]);
  
  // --- Checkout Atualizado ---

  const checkout = async (paymentMethod: string, paymentRef: string, status: Order['status'], downloadLink?: string, affiliateCode: string | null = null, couponId: string | null = null): Promise<string | null> => {
    if (!currentUser || cart.length === 0 || !authUid) return null;

    // Removido planPrice
    const subtotal = cart.reduce((sum, item) => sum + item.quantity * item.price, 0);
    const finalTotal = subtotal - discount; // Usa o total com desconto
    
    const loadingToastId = toast.loading(`Criando pedido...`);

    try {
      // 0. Verificação final de estoque antes de criar o pedido
      const stockUpdates: { id: string; newStock: number }[] = [];
      for (const item of cart) {
          const productDetails = products.find(p => p.id === item.id);
          if (!productDetails) throw new Error(`Produto ${item.title} não encontrado.`);
          
          const realStock = getRealStock(item.id);
          
          // Se for modelo 'unit', o estoque é a contagem de credenciais disponíveis
          if (productDetails.delivery_model === 'unit' && realStock < item.quantity) {
              throw new Error(`Credenciais insuficientes para ${item.title}. Disponível: ${realStock}.`);
          }
          
          // Prepara a atualização de estoque (apenas para 'unit' se for necessário)
          if (productDetails.delivery_model === 'unit') {
              // Nota: A atualização de estoque no produto principal é feita aqui, mas a indisponibilidade é marcada no ProductItem via RPC.
              // Para manter a consistência do campo 'stock' do produto, calculamos o novo valor.
              stockUpdates.push({ id: item.id, newStock: realStock - item.quantity });
          }
          // Se for 'fixed', o estoque real é 1 (ou 0). Se for 0, a verificação acima já falhou.
      }
      
      // --- NOVO: Lógica de Alocação de Credenciais (Product Items) ---
      const allocatedItems: { productId: string; itemId: string; quantity: number }[] = [];
      let finalStatus = status; // Status pode ser rebaixado para Pending se a alocação falhar

      if (status === 'Completed') {
          try {
              for (const cartItem of cart) {
                  const productDetails = products.find(p => p.id === cartItem.id);
                  if (!productDetails) continue;

                  // 1. Constrói a query de busca de credenciais
                  let query = supabase
                      .from('product_items')
                      .select('id, delivery_count, max_deliveries')
                      .eq('product_id', cartItem.id)
                      .eq('is_available', true)
                      .limit(cartItem.quantity); 
                      
                  if (productDetails.delivery_model === 'fixed') {
                      // Modelo Fixed: Busca APENAS UMA credencial que ainda não atingiu o limite
                      query = supabase
                          .from('product_items')
                          .select('id, delivery_count, max_deliveries')
                          .eq('product_id', cartItem.id)
                          .eq('is_available', true)
                          .lt('delivery_count', productDetails.max_deliveries)
                          .limit(1); // Limita a 1, pois a mesma credencial será usada para todas as unidades
                  }
                  
                  const { data: availableItems, error: fetchError } = await query;

                  if (fetchError) {
                      console.error("Erro ao buscar credenciais:", fetchError);
                      throw new Error(`Erro ao buscar credenciais: ${fetchError.message}`);
                  }
                  
                  if (availableItems.length === 0) {
                      // Se não houver credenciais disponíveis, forçamos o pedido para Pending
                      console.warn(`Alocação falhou para ${cartItem.title}. Forçando status para Pending.`);
                      finalStatus = 'Pending';
                      break; // Sai do loop de alocação
                  }
                  
                  // 2. Aloca e prepara para atualização
                  if (productDetails.delivery_model === 'fixed') {
                      // Modelo Fixed: Aloca a mesma credencial para todas as unidades compradas
                      const singleItem = availableItems[0];
                      for (let i = 0; i < cartItem.quantity; i++) {
                          allocatedItems.push({
                              productId: cartItem.id,
                              itemId: singleItem.id,
                              quantity: 1, 
                          });
                      }
                  } else {
                      // Modelo Unit: Aloca uma credencial diferente para cada unidade
                      if (availableItems.length < cartItem.quantity) {
                          // Isso não deve acontecer se a verificação inicial de estoque estiver correta, mas é uma segurança
                          console.warn(`Estoque de credenciais insuficiente para ${cartItem.title} durante a alocação.`);
                          finalStatus = 'Pending';
                          break;
                      }
                      for (let i = 0; i < cartItem.quantity; i++) {
                          allocatedItems.push({
                              productId: cartItem.id,
                              itemId: availableItems[i].id,
                              quantity: 1, 
                          });
                      }
                  }
              }
          } catch (e) {
              // Se qualquer erro ocorrer durante a alocação, rebaixa o status
              console.error("Erro durante a alocação de credenciais:", e);
              finalStatus = 'Pending';
          }
      }
      // --- FIM da Lógica de Alocação ---
      
      
      // 1. Cria o Pedido (Order)
      let finalDownloadLink = downloadLink;
      
      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .insert({
          user_id: authUid, 
          total: finalTotal, // Usa o total com desconto
          status: finalStatus, // Usa o status determinado (Completed ou Pending)
          payment_method: paymentMethod,
          payment_ref: paymentRef, 
          download_link: finalDownloadLink, 
        })
        .select()
        .single();

      if (orderError || !orderData) throw new Error(orderError?.message || "Falha ao criar pedido.");

      const orderId = orderData.id;
      
      // 1b. Se o link for 'internal_deliverable', atualizamos o pedido com o ID real
      if (finalDownloadLink === 'internal_deliverable') {
          finalDownloadLink = `/deliverable/${orderId}`;
          const { error: updateLinkError } = await supabase
              .from('orders')
              .update({ download_link: finalDownloadLink })
              .eq('id', orderId);
              
          if (updateLinkError) throw new Error(updateLinkError.message);
          
          // Atualiza o objeto orderData localmente para a notificação
          orderData.download_link = finalDownloadLink;
      }
      
      // 1c. Se o pedido for concluído, registra notificações e entregas
      if (finalStatus === 'Completed') {
          const { error: notificationError } = await supabase
              .from('admin_notifications')
              .insert({
                  type: 'new_order',
                  title: `🎉 Novo Pedido Concluído: ${formatMetical(finalTotal)}`,
                  body: `O cliente ${currentUser.full_name} finalizou o pedido #${orderId.substring(0, 8)} via ${paymentMethod.toUpperCase()}.`,
                  related_id: orderId,
              });
          if (notificationError) console.error("Failed to log admin notification for new order:", notificationError);
          
          // 1d. Atualiza o uso do cupom (se aplicável)
          if (couponId) {
              const { error: couponUpdateError } = await supabase
                  .from('coupons')
                  .update({ current_uses: appliedCoupon!.current_uses + 1 })
                  .eq('id', couponId);
              if (couponUpdateError) console.error("Failed to update coupon usage:", couponUpdateError);
          }
          
          // --- NOVO: Lógica de Ganhos de Afiliado (10% Vitalício) ---
          if (currentUser.referrer_id) {
              const commissionRate = 0.10; // 10% fixo
              const amountEarned = finalTotal * commissionRate;
              
              const { error: earningError } = await supabase
                  .from('affiliate_earnings')
                  .insert({
                      referrer_id: currentUser.referrer_id,
                      buyer_id: authUid,
                      order_id: orderId,
                      amount_earned: amountEarned,
                      status: 'pending', // Sempre pendente até o admin pagar
                  });
                  
              if (earningError) {
                  console.error("Failed to insert affiliate earning:", earningError);
                  // Não lançamos erro fatal, mas logamos
              } else {
                  console.log(`[AFILIADO] Comissão de ${formatMetical(amountEarned)} registrada para o referrer ${currentUser.referrer_id}.`);
              }
          }
          // --- FIM da Lógica de Ganhos de Afiliado ---
          
          // --- 2. Registra Entregas e Atualiza Product Items (USANDO RPC) ---
          const deliveryPromises: Promise<any>[] = [];
          const itemUpdatePromises: Promise<any>[] = [];
          
          const itemsToUpdate = new Set<string>(); 
          
          for (const allocatedItem of allocatedItems) {
              // a) Registrar a entrega (uma entrega por unidade comprada)
              deliveryPromises.push(
                  supabase.from('deliveries').insert({
                      order_id: orderId,
                      user_id: authUid,
                      product_item_id: allocatedItem.itemId,
                  }).select() 
              );
              
              itemsToUpdate.add(allocatedItem.itemId);
          }
          
          // b) Atualizar o Product Item (is_available ou delivery_count) usando RPC
          for (const itemId of itemsToUpdate) {
              const productDetail = products.find(p => p.id === allocatedItems.find(a => a.itemId === itemId)?.productId);
              
              if (productDetail?.delivery_model === 'unit') {
                  // Modelo Unit: Marca como indisponível usando RPC
                  itemUpdatePromises.push(
                      supabase.rpc('mark_product_item_unavailable', { item_id: itemId }).select() 
                  );
              } else if (productDetail?.delivery_model === 'fixed') {
                  // Modelo Fixed: Incrementa o contador de entregas usando RPC
                  const totalQuantityForThisItem = allocatedItems.filter(a => a.itemId === itemId).length;
                  
                  for (let i = 0; i < totalQuantityForThisItem; i++) {
                      itemUpdatePromises.push(
                          supabase.rpc('increment_delivery_count', { item_id: itemId }).select() 
                      );
                  }
              }
          }
          
          // Executa todas as operações de entrega e atualização de itens
          const deliveryResults = await Promise.all([...deliveryPromises, ...itemUpdatePromises]);
          deliveryResults.forEach(result => {
              if (result.error) throw new Error(`Falha na entrega/atualização de credencial: ${result.error.message}`);
          });
          
          // 3. Atualiza o campo 'stock' do produto principal (apenas para 'unit')
          const updatePromises = stockUpdates.map(update => 
              supabase.from('products')
                  .update({ stock: update.newStock })
                  .eq('id', update.id)
          );
          const updateResults = await Promise.all(updatePromises);
          updateResults.forEach(result => {
              if (result.error) throw new Error(`Falha ao atualizar estoque: ${result.error.message}`);
          });
      }


      // 4. Cria os Itens do Pedido (Order Items)
      const orderItemsPayload = cart.map(item => ({
        order_id: orderId,
        product_id: item.id,
        product_name: item.title, // Removido planDetails
        price: item.price, // CORRIGIDO: Usando price
        quantity: item.quantity,
        plan_details: null, // Removido planDetails
      }));

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItemsPayload);

      if (itemsError) throw new Error(itemsError.message);
      
      // 5. Limpa e refetch
      setCart([]);
      removeCoupon(); // Remove o cupom após o checkout
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['active_products'] }); // Atualiza estoque no frontend
      queryClient.invalidateQueries({ queryKey: ['all_products'] });
      queryClient.invalidateQueries({ queryKey: ['admin_notifications'] }); // Invalida notificações
      queryClient.invalidateQueries({ queryKey: ['coupons'] }); // Invalida cupons para atualizar o uso
      queryClient.invalidateQueries({ queryKey: ['product_items'] }); // Invalida credenciais
      queryClient.invalidateQueries({ queryKey: ['deliveries'] }); // Invalida histórico de entregas
      queryClient.invalidateQueries({ queryKey: ['affiliate_earnings'] }); // NOVO
      
      toast.dismiss(loadingToastId);
      
      return orderId; // Retorna o ID do pedido do Supabase

    } catch (error) {
      toast.dismiss(loadingToastId);
      toast.error("Erro ao finalizar a compra.", {
        description: (error as Error).message,
      });
      throw error;
    }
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
        featuredProducts, // EXPORTADO
        categories,
        orders,
        reviews,
        refunds,
        tickets, 
        productItems, // EXPORTADO
        deliveries, // EXPORTADO
        users,
        adminNotifications,
        inboundEmails, 
        coupons, // Exportado
        affiliates, // Exportado
        affiliateEarnings, // EXPORTADO
        withdrawRequests, // EXPORTADO
        cart,
        currentUser,
        session,
        loadingAuth,
        loadingProducts, 
        loadingCategories, 
        appliedCoupon, // Exportado
        affiliateCode, // Exportado
        // Removido selectedPlan e planPrice
        addToCart: (product, quantity) => addToCart(product, quantity),
        removeFromCart,
        updateCartQuantity,
        checkout,
        toggleFavorite,
        updateUserProfile,
        applyCoupon, // Exportado
        removeCoupon, // Exportado
        favorites,
        isAdmin,
        refetchAllData,
        logout,
        getRealStock, // EXPORTADO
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
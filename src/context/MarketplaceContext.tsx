import React, { createContext, useContext, useState, useEffect, useMemo } from "react";
import { Product, Category, UserProfile, Order, Review, Refund, OrderItem, Ticket, Deliverable, Coupon, Affiliate, ProductItem, Delivery } from "@/types/data";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Session, User as SupabaseUser } from "@supabase/supabase-js";
import { useCategories, useActiveProducts, useAllProducts, useReviews, useOrders, useRefunds, fetchUserProfile, useAllUsers, useTickets, useAdminNotifications, AdminNotification, useInboundEmails, InboundEmail, useCoupons, useAffiliates, useFeaturedProducts, useAllProductItems, useAllDeliveries } from "@/hooks/use-supabase-data";
import { useQueryClient } from "@tanstack/react-query";
import { logout as supabaseLogout } from "@/utils/auth";
import { formatMetical } from '@/lib/formatters';
import { sendEmailNotification } from "@/utils/email";

// --- Tipos ---
export type CartItem = Product & { quantity: number; selectedPlan?: string; planPrice?: number };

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
  cart: CartItem[];
  currentUser: UserProfile | null;
  session: Session | null;
  loadingAuth: boolean;
  loadingProducts: boolean; 
  loadingCategories: boolean; 
  appliedCoupon: Coupon | null; // NOVO
  affiliateCode: string | null; // NOVO
  addToCart: (product: Product, quantity: number, selectedPlan?: string, planPrice?: number) => void;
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


  // --- Auth State Management ---
  useEffect(() => {
    const handleSession = async (session: Session | null) => {
      setSession(session);
      setSupabaseUser(session?.user || null);
      
      if (session?.user) {
        try {
          const profile = await fetchUserProfile(session.user.id);
          if (profile) {
            setCurrentUser({ ...profile, email: session.user.email || '' });
          } else {
            // Fallback if profile doesn't exist immediately (should be rare due to trigger)
            setCurrentUser({ 
              id: 'temp', // Placeholder ID (Note: This ID is NOT used for DB updates)
              auth_uid: session.user.id,
              full_name: session.user.email?.split('@')[0] || 'Usuário', 
              email: session.user.email || '',
              role: 'user', 
              is_active: true, 
              phone: null, 
              avatar_url: null,
              payment_number: null,
              created_at: new Date().toISOString(),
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
    if (isAdmin) {
        refetchUsers();
        refetchAllProducts();
        refetchProductItems(); // NOVO
        refetchDeliveries(); // NOVO
        refetchAdminNotifications();
        refetchInboundEmails();
    }
  };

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
    
    // We update the users_profiles table using the auth_uid, which is the user's ID in auth.users
    // This matches the RLS policy: USING (auth.uid() = auth_uid)
    const { error } = await supabase
      .from('users_profiles')
      .update(updatedFields)
      .eq('auth_uid', currentUser.auth_uid); // <-- CORRIGIDO: Usando auth_uid

    if (error) {
      toast.error("Erro ao atualizar perfil: " + error.message);
      throw error;
    }
    
    setCurrentUser(prev => prev ? { ...prev, ...updatedFields } : null);
    toast.success("Perfil atualizado com sucesso!");
    queryClient.invalidateQueries({ queryKey: ['users_profiles'] });
  };

  const addToCart = (product: Product, quantity: number, selectedPlan?: string, planPrice?: number) => {
    // 1. Verificação de Estoque antes de adicionar
    const productDetails = products.find(p => p.id === product.id);
    if (productDetails) {
        // Se for modelo 'unit', o estoque é o número de credenciais disponíveis
        if (productDetails.delivery_model === 'unit' && productDetails.stock < quantity) {
            toast.error(`Estoque insuficiente para ${product.title}. Disponível: ${productDetails.stock}`);
            return;
        }
        // Se for modelo 'fixed', o estoque é manual e não deve ser verificado aqui (assumimos que o admin gerencia o limite de max_deliveries)
    }
    
    setCart(prevCart => {
      // Use a combinação de ID do produto e plano para identificar itens únicos
      const uniqueId = product.id + (selectedPlan || "");
      
      const existingItem = prevCart.find(item => item.id + (item.selectedPlan || "") === uniqueId);
      
      if (existingItem) {
        // 2. Verificação de Estoque ao aumentar quantidade
        if (productDetails && productDetails.delivery_model === 'unit' && productDetails.stock < existingItem.quantity + quantity) {
            toast.error(`A quantidade máxima para ${product.title} é ${productDetails.stock}.`);
            return prevCart; // Não altera o carrinho
        }
        
        return prevCart.map(item =>
          item.id + (item.selectedPlan || "") === uniqueId
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      } else {
        return [...prevCart, { ...product, quantity, selectedPlan, planPrice }];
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
            
            // 3. Verificação de Estoque ao atualizar quantidade
            if (productDetails && productDetails.delivery_model === 'unit' && newQuantity > productDetails.stock) {
                toast.error(`A quantidade máxima para ${item.title} é ${productDetails.stock}.`);
                return item; // Retorna o item sem alteração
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
    
    if (!coupon.is_active || (coupon.expiry_date && new Date(coupon.expiry_date) < new Date())) {
        toast.error("Cupom expirado ou inativo.");
        return false;
    }
    
    if (coupon.max_uses !== null && coupon.current_uses >= coupon.max_uses) {
        toast.error("Este cupom atingiu o limite máximo de usos.");
        return false;
    }
    
    const subtotal = cart.reduce((sum, item) => sum + item.quantity * (item.planPrice || item.price), 0);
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
    
    const subtotal = cart.reduce((sum, item) => sum + item.quantity * (item.planPrice || item.price), 0);
    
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

    const subtotal = cart.reduce((sum, item) => sum + item.quantity * (item.planPrice || item.price), 0);
    const finalTotal = subtotal - discount; // Usa o total com desconto
    
    const loadingToastId = toast.loading(`Criando pedido...`);

    try {
      // 0. Verificação final de estoque antes de criar o pedido
      const stockUpdates: { id: string; newStock: number }[] = [];
      for (const item of cart) {
          const productDetails = products.find(p => p.id === item.id);
          if (!productDetails) throw new Error(`Produto ${item.title} não encontrado.`);
          
          // Se for modelo 'unit', o estoque é o número de credenciais disponíveis
          if (productDetails.delivery_model === 'unit' && productDetails.stock < item.quantity) {
              throw new Error(`Credenciais insuficientes para ${item.title}. Disponível: ${productDetails.stock}.`);
          }
          
          // Prepara a atualização de estoque (apenas para 'unit' se for necessário)
          if (productDetails.delivery_model === 'unit') {
              stockUpdates.push({ id: item.id, newStock: productDetails.stock - item.quantity });
          }
          // Se for 'fixed', o estoque é manual e não é reduzido aqui.
      }
      
      // --- NOVO: Lógica de Alocação de Credenciais (Product Items) ---
      const allocatedItems: { productId: string; itemId: string; quantity: number }[] = [];
      
      if (status === 'Completed') {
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
                  // Se for modelo 'unit', a mensagem de erro é sobre credenciais insuficientes
                  if (productDetails.delivery_model === 'unit') {
                      throw new Error(`Credenciais insuficientes para ${cartItem.title}. Disponível: 0.`);
                  }
                  // Se for modelo 'fixed', a mensagem de erro é sobre limite atingido ou falta de credenciais
                  if (productDetails.delivery_model === 'fixed') {
                      throw new Error(`Nenhuma credencial de acesso fixo disponível para ${cartItem.title}. Limite de uso atingido ou credencial não cadastrada.`);
                  }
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
                      throw new Error(`Estoque de credenciais insuficiente para ${cartItem.title}. Disponível: ${availableItems.length}.`);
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
      }
      // --- FIM da Lógica de Alocação ---
      
      
      // 1. Cria o Pedido (Order)
      let finalDownloadLink = downloadLink;
      
      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .insert({
          user_id: authUid, 
          total: finalTotal, // Usa o total com desconto
          status: status, 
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
      
      // 1c. Se o pedido for concluído, registra uma notificação para o Admin
      if (status === 'Completed') {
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
          
          // 1e. Registra a comissão do afiliado (Simulação: Apenas loga)
          if (affiliateCode) {
              const affiliateDetails = affiliates.find(a => a.code === affiliateCode);
              if (affiliateDetails) {
                  const commissionAmount = finalTotal * affiliateDetails.commission_rate;
                  console.log(`[AFILIADO] Comissão de ${formatMetical(commissionAmount)} registrada para o código ${affiliateCode}.`);
              }
          }
          
          // --- NOVO: 2. Registra Entregas e Atualiza Product Items (USANDO RPC) ---
          const deliveryPromises: Promise<any>[] = [];
          const itemUpdatePromises: Promise<any>[] = [];
          
          // Usamos um Set para garantir que cada Product Item seja atualizado apenas uma vez,
          // mesmo que tenha sido alocado várias vezes (modelo fixed).
          const itemsToUpdate = new Set<string>(); 
          
          for (const allocatedItem of allocatedItems) {
              // a) Registrar a entrega (uma entrega por unidade comprada)
              deliveryPromises.push(
                  supabase.from('deliveries').insert({
                      order_id: orderId,
                      user_id: authUid,
                      product_item_id: allocatedItem.itemId,
                  }).select() // FIX 2: Added .select()
              );
              
              itemsToUpdate.add(allocatedItem.itemId);
          }
          
          // b) Atualizar o Product Item (is_available ou delivery_count) usando RPC
          for (const itemId of itemsToUpdate) {
              const productDetail = products.find(p => p.id === allocatedItems.find(a => a.itemId === itemId)?.productId);
              
              if (productDetail?.delivery_model === 'unit') {
                  // Modelo Unit: Marca como indisponível usando RPC
                  itemUpdatePromises.push(
                      supabase.rpc('mark_product_item_unavailable', { item_id: itemId }).select() // FIX 3: Added .select()
                  );
              } else if (productDetail?.delivery_model === 'fixed') {
                  // Modelo Fixed: Incrementa o contador de entregas usando RPC
                  // O incremento deve ser feito pela quantidade total de unidades compradas que usaram este item.
                  const totalQuantityForThisItem = allocatedItems.filter(a => a.itemId === itemId).length;
                  
                  // Chamamos o RPC 'increment_delivery_count' totalQuantityForThisItem vezes.
                  // Se o RPC for simples (incrementa +1), precisamos chamá-lo N vezes.
                  // Se o RPC aceitasse a quantidade, seria mais eficiente.
                  // Assumindo que o RPC incrementa +1, vamos chamá-lo N vezes.
                  for (let i = 0; i < totalQuantityForThisItem; i++) {
                      itemUpdatePromises.push(
                          supabase.rpc('increment_delivery_count', { item_id: itemId }).select() // FIX 4: Added .select()
                      );
                  }
              }
          }
          
          // Executa todas as operações de entrega e atualização de itens
          const deliveryResults = await Promise.all([...deliveryPromises, ...itemUpdatePromises]);
          deliveryResults.forEach(result => {
              if (result.error) throw new Error(`Falha na entrega/atualização de credencial: ${result.error.message}`);
          });
          // --- FIM da Lógica de Entrega ---
      }


      // 3. Cria os Itens do Pedido (Order Items)
      const orderItemsPayload = cart.map(item => ({
        order_id: orderId,
        product_id: item.id,
        product_name: item.title + (item.selectedPlan ? ` (${item.selectedPlan})` : ""), // Usando product_name
        price: item.planPrice || item.price, // CORRIGIDO: Usando price
        quantity: item.quantity,
        plan_details: item.selectedPlan || null,
      }));

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItemsPayload);

      if (itemsError) throw new Error(itemsError.message);
      
      // 4. Reduz o Estoque (Apenas se o pedido for concluído imediatamente)
      // NOTA: Para 'unit', o estoque é atualizado automaticamente pelo Admin ao adicionar/remover credenciais.
      // Para 'fixed', o estoque é manual.
      if (status === 'Completed') {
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
      
      // 5. Prepara e envia o e-mail de confirmação
      const emailData = {
          customerName: currentUser.full_name,
          orderId: orderId,
          total: formatMetical(finalTotal),
          downloadLink: finalDownloadLink, 
          items: cart.map(item => ({
              name: item.title + (item.selectedPlan ? ` (${item.selectedPlan})` : ""),
              quantity: item.quantity,
              price: formatMetical(item.planPrice || item.price),
              productId: item.id, // Passando o ID do produto
              planDetails: item.selectedPlan || null, // Passando detalhes do plano
          }))
      };
      
      try {
          await sendEmailNotification({
              type: 'order_confirmation',
              data: emailData,
              recipientEmail: currentUser.email,
          });
      } catch (emailError) {
          console.error("FATAL ERROR: Failed to send order confirmation email:", emailError);
      }


      setCart([]);
      removeCoupon(); // Remove o cupom após o checkout
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['active_products'] }); // Atualiza estoque no frontend
      queryClient.invalidateQueries({ queryKey: ['all_products'] });
      queryClient.invalidateQueries({ queryKey: ['admin_notifications'] }); // Invalida notificações
      queryClient.invalidateQueries({ queryKey: ['coupons'] }); // Invalida cupons para atualizar o uso
      queryClient.invalidateQueries({ queryKey: ['product_items'] }); // Invalida credenciais
      queryClient.invalidateQueries({ queryKey: ['deliveries'] }); // Invalida histórico de entregas
      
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
        cart,
        currentUser,
        session,
        loadingAuth,
        loadingProducts, 
        loadingCategories, 
        appliedCoupon, // Exportado
        affiliateCode, // Exportado
        addToCart,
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
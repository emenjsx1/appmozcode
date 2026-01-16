import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useNavigate } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { HelmetProvider } from "react-helmet-async";
import { useEffect, lazy, Suspense } from "react";
import { MarketplaceProvider } from "./context/MarketplaceContext";
import Layout from "./components/Layout";
import PageLoader from "./components/PageLoader";
import { SearchCommandProvider } from "./hooks/use-search-command";
import { pushNotificationService } from "./services/pushNotifications";
import { deepLinkingService } from "./services/deepLinking";
import { syncManager } from "./services/syncManager";
import { checkForUpdates, promptUpdate, applyUpdate, setupAutoUpdateCheck } from "./services/appUpdate";
import { initializePrivacyProtection } from "./services/privacyProtection";
import { OfflineIndicator } from "./components/OfflineIndicator";
import { getPlatformInfo } from "./utils/platform";
import { supabase } from "./integrations/supabase/client";
import { toast } from "sonner";
import { SplashScreen } from "@capacitor/splash-screen";

// Lazy load route components for better performance
const Index = lazy(() => import("./pages/Index"));
const NotFound = lazy(() => import("./pages/NotFound"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const ProductPage = lazy(() => import("./pages/ProductPage"));
const CartPage = lazy(() => import("./pages/CartPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const CategoryPage = lazy(() => import("./pages/CategoryPage"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const ProtectedRoute = lazy(() => import("./components/ProtectedRoute"));
const ContactPage = lazy(() => import("./pages/ContactPage"));
const SupportPage = lazy(() => import("./pages/SupportPage"));
const CheckoutPage = lazy(() => import("./pages/CheckoutPage"));
const ForgotPasswordPage = lazy(() => import("./pages/ForgotPasswordPage"));
const UpdatePasswordPage = lazy(() => import("./pages/UpdatePasswordPage"));
const DeliverablePage = lazy(() => import("./pages/DeliverablePage"));

const queryClient = new QueryClient();

const AppContent = () => {
  // Removido: const isLoading = usePageTransition();
  const navigate = useNavigate();
  
  useEffect(() => {
    const initializeNativeServices = async () => {
      const platformInfo = getPlatformInfo();
      
      // Hide splash screen after app initialization (on native platforms)
      if (platformInfo.isNative) {
        try {
          // Wait a bit to ensure the app is fully loaded
          await new Promise(resolve => setTimeout(resolve, 500));
          await SplashScreen.hide();
          console.log('Splash screen hidden');
        } catch (error) {
          console.error('Failed to hide splash screen:', error);
        }
      }
      
      // Initialize sync manager (works on all platforms)
      try {
        await syncManager.initialize();
        console.log('Sync manager initialized successfully');
      } catch (error) {
        console.error('Failed to initialize sync manager:', error);
      }
      
      // Check for app updates on launch (works on all platforms)
      try {
        const versionInfo = await checkForUpdates({
          apiEndpoint: import.meta.env.VITE_APP_VERSION_API || '/api/app-version',
        });
        
        if (versionInfo.updateAvailable) {
          console.log('App update available:', versionInfo);
          
          // Show update prompt
          promptUpdate(
            versionInfo,
            () => {
              // User chose to update
              applyUpdate(versionInfo).catch((error) => {
                console.error('Failed to apply update:', error);
                toast.error('Erro ao atualizar', {
                  description: 'Não foi possível abrir a loja de aplicativos. Tente novamente mais tarde.',
                });
              });
            },
            () => {
              // User skipped update (only called if not forced)
              console.log('User skipped update');
            }
          );
        } else {
          console.log('App is up to date');
        }
      } catch (error) {
        console.error('Failed to check for updates:', error);
      }
      
      // Set up automatic update checking (every 6 hours)
      const stopAutoUpdateCheck = setupAutoUpdateCheck(
        {
          apiEndpoint: import.meta.env.VITE_APP_VERSION_API || '/api/app-version',
          checkInterval: 6 * 60 * 60 * 1000, // 6 hours
        },
        (versionInfo) => {
          console.log('Auto-check found update:', versionInfo);
          
          // Show update prompt
          promptUpdate(
            versionInfo,
            () => {
              applyUpdate(versionInfo).catch((error) => {
                console.error('Failed to apply update:', error);
                toast.error('Erro ao atualizar', {
                  description: 'Não foi possível abrir a loja de aplicativos. Tente novamente mais tarde.',
                });
              });
            },
            () => {
              console.log('User skipped auto-update');
            }
          );
        }
      );
      
      // Store cleanup function for auto-update check
      (window as any).__stopAutoUpdateCheck = stopAutoUpdateCheck;
      
      // Only initialize other native services on native platforms
      if (!platformInfo.isNative) {
        console.log('Native services not available on web platform');
        return;
      }

      try {
        // Initialize privacy protection
        await initializePrivacyProtection({
          protectedPaths: ['/profile', '/checkout', '/cart', '/admin', '/deliverable'],
        });
        console.log('Privacy protection initialized');
        
        // Initialize deep linking service
        await deepLinkingService.initialize();
        
        // Register deep link handler for navigation
        deepLinkingService.registerHandler((linkData) => {
          console.log('Deep link received:', linkData);
          
          // Handle different deep link patterns
          if (linkData.path.startsWith('/product/')) {
            navigate(linkData.path);
          } else if (linkData.path.startsWith('/category/')) {
            navigate(linkData.path);
          } else if (linkData.path.startsWith('/order/')) {
            // Redirect order links to deliverable page
            const orderId = linkData.path.split('/')[2];
            navigate(`/deliverable/${orderId}`);
          } else if (linkData.path.startsWith('/search')) {
            // Handle search deep links
            const searchQuery = linkData.queryParams.q;
            if (searchQuery) {
              navigate(`/?search=${encodeURIComponent(searchQuery)}`);
            } else {
              navigate('/');
            }
          } else if (linkData.path === '/' && linkData.queryParams.error === 'invalid_link') {
            // Handle invalid deep links
            toast.error('Link inválido', {
              description: 'O link que você clicou não é válido ou expirou.'
            });
            navigate('/');
          } else {
            // Default navigation for other paths
            navigate(linkData.path);
          }
        });
        
        // Initialize push notification service
        await pushNotificationService.initialize();
        
        // Set up notification received handler
        pushNotificationService.onNotificationReceived((notification) => {
          console.log('Notification received:', notification);
          
          // Show toast notification
          toast(notification.title, {
            description: notification.body,
            action: notification.data?.route ? {
              label: "Ver",
              onClick: () => {
                if (notification.data?.route) {
                  navigate(notification.data.route);
                }
              },
            } : undefined,
          });
        });
        
        // Set up notification tapped handler for navigation
        pushNotificationService.onNotificationTapped((notification) => {
          console.log('Notification tapped:', notification);
          
          // Handle deep linking and navigation
          if (notification.data?.route) {
            navigate(notification.data.route);
          } else if (notification.data?.deepLink) {
            // Handle deep link URLs through the deep linking service
            const deepLink = notification.data.deepLink as string;
            deepLinkingService.handleDeepLink(deepLink);
          } else if (notification.data?.productId) {
            // Navigate to product page
            navigate(`/product/${notification.data.productId}`);
          } else if (notification.data?.orderId) {
            // Navigate to order/deliverable page
            navigate(`/deliverable/${notification.data.orderId}`);
          }
        });
        
        console.log('Native services initialized successfully');
      } catch (error) {
        console.error('Failed to initialize native services:', error);
      }
    };

    // Check for user authentication and request permission
    const handleAuthStateChange = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user && getPlatformInfo().isNative) {
        try {
          // Request permission after user is logged in
          const granted = await pushNotificationService.requestPermission();
          
          if (granted) {
            console.log('Push notification permission granted');
            
            // Get current token and register device
            const token = pushNotificationService.getCurrentToken();
            if (token) {
              await pushNotificationService.registerDevice(token, user.id);
            }
          } else {
            console.log('Push notification permission denied');
          }
        } catch (error) {
          console.error('Error requesting push notification permission:', error);
        }
      }
    };

    // Initialize native services
    initializeNativeServices();

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        await handleAuthStateChange();
      }
    });

    // Check current auth state
    handleAuthStateChange();

    // Cleanup
    return () => {
      subscription.unsubscribe();
      pushNotificationService.cleanup();
      deepLinkingService.cleanup();
      syncManager.cleanup();
      
      // Stop auto-update check
      if ((window as any).__stopAutoUpdateCheck) {
        (window as any).__stopAutoUpdateCheck();
        delete (window as any).__stopAutoUpdateCheck;
      }
    };
  }, [navigate]);
  
  return (
    <HelmetProvider> {/* HelmetProvider movido para dentro do AppContent */}
      <OfflineIndicator />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Rotas de Autenticação */}
          <Route path="/login" element={<Layout><LoginPage /></Layout>} />
          <Route path="/forgot-password" element={<Layout><ForgotPasswordPage /></Layout>} />
          <Route path="/update-password" element={<Layout><UpdatePasswordPage /></Layout>} />
          
          {/* Rotas do Usuário */}
          <Route path="/" element={<Layout><Index /></Layout>} />
          <Route path="/product/:id" element={<Layout><ProductPage /></Layout>} />
          <Route path="/category/:slug" element={<Layout><CategoryPage /></Layout>} />
          <Route path="/cart" element={<Layout><CartPage /></Layout>} />
          <Route path="/checkout" element={<Layout><CheckoutPage /></Layout>} />
          <Route path="/contact" element={<Layout><ContactPage /></Layout>} />
          <Route path="/support" element={<Layout><SupportPage /></Layout>} />
          
          {/* Rotas Protegidas do Usuário */}
          <Route path="/profile/*" element={<ProtectedRoute allowedRoles={["user", "admin"]}><Layout><ProfilePage /></Layout></ProtectedRoute>} />
          
          {/* Rota de Entrega Protegida (AGORA É PÁGINA COMPLETA) */}
          <Route path="/deliverable/:orderId" element={<ProtectedRoute allowedRoles={["user", "admin"]}><Layout><DeliverablePage /></Layout></ProtectedRoute>} />

          {/* Rotas do Admin */}
          <Route path="/admin/*" element={<ProtectedRoute allowedRoles={["admin"]}><AdminDashboard /></ProtectedRoute>} />

          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </HelmetProvider>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <MarketplaceProvider>
          <SearchCommandProvider>
            <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
              <AppContent />
            </BrowserRouter>
          </SearchCommandProvider>
        </MarketplaceProvider>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
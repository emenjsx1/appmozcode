import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { HelmetProvider } from "react-helmet-async";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import { MarketplaceProvider } from "./context/MarketplaceContext";
import Layout from "./components/Layout";
import LoginPage from "./pages/LoginPage";
import ProductPage from "./pages/ProductPage";
import CartPage from "./pages/CartPage";
import ProfilePage from "./pages/ProfilePage";
import CategoryPage from "./pages/CategoryPage";
import AdminDashboard from "./pages/admin/AdminDashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import ContactPage from "./pages/ContactPage";
import SupportPage from "./pages/SupportPage";
import CheckoutPage from "./pages/CheckoutPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import UpdatePasswordPage from "./pages/UpdatePasswordPage";
import PageLoader from "./components/PageLoader";
import { usePageTransition } from "./hooks/use-page-transition";
import { SearchCommandProvider } from "./hooks/use-search-command";
import DeliverablePage from "./pages/DeliverablePage"; // Importado

const queryClient = new QueryClient();

const AppContent = () => {
  // Removido: const isLoading = usePageTransition();
  
  return (
    <>
      {/* Removido: {isLoading && <PageLoader />} */}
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
    </>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <HelmetProvider> {/* HelmetProvider movido para fora do BrowserRouter */}
          <MarketplaceProvider>
            <SearchCommandProvider>
              <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                <AppContent />
              </BrowserRouter>
            </SearchCommandProvider>
          </MarketplaceProvider>
        </HelmetProvider>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
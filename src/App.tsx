import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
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
import CheckoutPage from "./pages/CheckoutPage"; // Importando a nova página

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <MarketplaceProvider>
        <BrowserRouter>
          <Routes>
            {/* Rotas do Usuário */}
            <Route path="/" element={<Layout><Index /></Layout>} />
            <Route path="/login" element={<Layout><LoginPage /></Layout>} />
            <Route path="/product/:id" element={<Layout><ProductPage /></Layout>} />
            <Route path="/category/:slug" element={<Layout><CategoryPage /></Layout>} />
            <Route path="/cart" element={<Layout><CartPage /></Layout>} />
            <Route path="/checkout" element={<Layout><CheckoutPage /></Layout>} /> {/* Nova Rota */}
            <Route path="/contact" element={<Layout><ContactPage /></Layout>} />
            <Route path="/support" element={<Layout><SupportPage /></Layout>} />
            
            {/* Rotas Protegidas do Usuário */}
            <Route path="/profile/*" element={<ProtectedRoute allowedRoles={["user", "admin"]}><Layout><ProfilePage /></Layout></ProtectedRoute>} />

            {/* Rotas do Admin */}
            <Route path="/admin/*" element={<ProtectedRoute allowedRoles={["admin"]}><AdminDashboard /></ProtectedRoute>} />

            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </MarketplaceProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
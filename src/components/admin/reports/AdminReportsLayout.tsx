import React, { useState } from 'react';
import { Link, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { LayoutDashboard, ShoppingBag, Package, Users, Zap, DollarSign, Key, Shield, Activity, TrendingUp, Menu, Filter } from 'lucide-react';
import GeneralDashboard from './GeneralDashboard';
import SalesReports from './SalesReports';
import ProductReports from './ProductReports';
import CustomerReports from './CustomerReports';
import AffiliateReports from './AffiliateReports';
import PaymentReports from './PaymentReports';
import DeliveryReports from './DeliveryReports';
import SecurityReports from './SecurityReports';
import PerformanceReports from './PerformanceReports';
import AdvancedReports from './AdvancedReports';
import NotFound from '@/pages/NotFound';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

const reportNavItems = [
  { name: 'Visão Geral', path: '', icon: LayoutDashboard, element: <GeneralDashboard /> },
  { name: 'Vendas', path: 'sales', icon: ShoppingBag, element: <SalesReports /> },
  { name: 'Produtos', path: 'products', icon: Package, element: <ProductReports /> },
  { name: 'Clientes', path: 'customers', icon: Users, element: <CustomerReports /> },
  { name: 'Afiliados', path: 'affiliates', icon: Zap, element: <AffiliateReports /> },
  { name: 'Pagamentos', path: 'payments', icon: DollarSign, element: <PaymentReports /> },
  { name: 'Entregas', path: 'deliveries', icon: Key, element: <DeliveryReports /> },
  { name: 'Segurança & Logs', path: 'security', icon: Shield, element: <SecurityReports /> },
  { name: 'Performance', path: 'performance', icon: Activity, element: <PerformanceReports /> },
  { name: 'Avançado (Analytics)', path: 'advanced', icon: TrendingUp, element: <AdvancedReports /> },
];

const AdminReportsLayout: React.FC = () => {
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const basePath = '/admin/reports';

  const isActive = (path: string) => {
    const fullPath = `${basePath}/${path}`;
    // Handle the root path correctly
    if (path === '') {
        return location.pathname === basePath || location.pathname === `${basePath}/`;
    }
    return location.pathname.startsWith(fullPath);
  };
  
  const currentTitle = reportNavItems.find(item => isActive(item.path))?.name || 'Relatórios';

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold">{currentTitle}</h2>
      
      {/* Mobile Menu */}
      <div className="lg:hidden">
        <Button variant="outline" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="w-full justify-start">
          <Menu className="h-4 w-4 mr-2" /> Navegar em Relatórios
        </Button>
        {isMobileMenuOpen && (
          <Card className="mt-2">
            <CardContent className="p-2 flex flex-col space-y-1">
              {reportNavItems.map((item) => (
                <Link
                  key={item.path}
                  to={`${basePath}/${item.path}`}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 transition-all hover:bg-accent",
                    isActive(item.path) ? "bg-accent font-semibold text-primary" : "text-muted-foreground"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.name}
                </Link>
              ))}
            </CardContent>
          </Card>
        )}
      </div>

      <div className="grid lg:grid-cols-[200px_1fr] gap-6">
        {/* Desktop Sidebar */}
        <Card className="h-fit hidden lg:block">
          <CardContent className="p-4">
            <nav className="flex flex-col space-y-1">
              {reportNavItems.map((item) => (
                <Link
                  key={item.path}
                  to={`${basePath}/${item.path}`}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 transition-all hover:bg-accent",
                    isActive(item.path) ? "bg-accent font-semibold text-primary" : "text-muted-foreground"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.name}
                </Link>
              ))}
            </nav>
          </CardContent>
        </Card>

        {/* Content Area */}
        <div>
          <Routes>
            {reportNavItems.map(item => (
                <Route key={item.path} path={item.path} element={item.element} />
            ))}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </div>
    </div>
  );
};

export default AdminReportsLayout;
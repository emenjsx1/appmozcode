import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Button } from '@/components/ui/button';
import { Download, Zap, DollarSign, TrendingUp, Users, Percent } from 'lucide-react';
import { toast } from 'sonner';
import { formatMetical } from '@/lib/formatters';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Affiliate, AffiliateEarning } from '@/types/data';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ElementType;
  description: string;
  colorClass: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon: Icon, description, colorClass }) => (
  <Card className="hover:scale-[1.02] transition-transform duration-200 shadow-md">
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      <Icon className={cn("h-4 w-4", colorClass)} />
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold text-foreground">{value}</div>
      <p className="text-xs text-muted-foreground mt-1">{description}</p>
    </CardContent>
  </Card>
);

// Definição dos Níveis de Afiliado
const getAffiliateLevel = (salesCount: number) => {
    if (salesCount <= 5) return { name: 'Básico', rate: 0.10, color: 'bg-blue-500' };
    if (salesCount <= 20) return { name: 'Intermediário', rate: 0.15, color: 'bg-yellow-600' };
    return { name: 'Profissional', rate: 0.20, color: 'bg-green-600' };
};

interface AffiliateMetric {
    affiliate: Affiliate;
    user: { full_name: string; email: string };
    totalEarnings: number;
    paidCommission: number;
    pendingCommission: number;
    totalSales: number;
    level: ReturnType<typeof getAffiliateLevel>;
}

const AffiliateReports: React.FC = () => {
  const { affiliates, affiliateEarnings, withdrawRequests, users } = useMarketplace();
  const [sortKey, setSortKey] = useState<'sales' | 'pending' | 'paid'>('sales');

  // 1. Agregação de Dados por Afiliado
  const affiliateMetrics = useMemo(() => {
    const metrics: Record<string, AffiliateMetric> = {};

    affiliates.forEach(a => {
        const userProfile = users.find(u => u.auth_uid === a.user_id);
        if (userProfile) {
            const level = getAffiliateLevel(a.sales_count);
            
            // Filtra ganhos específicos deste afiliado
            const earnings = affiliateEarnings.filter(e => e.referrer_id === a.user_id);
            
            const totalEarnings = earnings.reduce((sum, e) => sum + e.amount_earned, 0);
            const paidCommission = earnings.filter(e => e.status === 'paid').reduce((sum, e) => sum + e.amount_earned, 0);
            const pendingCommission = earnings.filter(e => e.status === 'pending').reduce((sum, e) => sum + e.amount_earned, 0);
            
            metrics[a.user_id] = {
                affiliate: a,
                user: { full_name: userProfile.full_name, email: userProfile.email },
                totalEarnings,
                paidCommission,
                pendingCommission,
                totalSales: a.sales_count,
                level,
            };
        }
    });

    return Object.values(metrics);
  }, [affiliates, affiliateEarnings, users]);

  // 2. Ordenação
  const sortedAffiliates = useMemo(() => {
    return [...affiliateMetrics].sort((a, b) => {
      switch (sortKey) {
        case 'sales':
          return b.totalSales - a.totalSales;
        case 'pending':
          return b.pendingCommission - a.pendingCommission;
        case 'paid':
          return b.paidCommission - a.paidCommission;
        default:
          return 0;
      }
    });
  }, [affiliateMetrics, sortKey]);

  // 3. KPIs
  const totalAffiliates = affiliates.length;
  const totalPendingCommission = affiliateMetrics.reduce((sum, m) => sum + m.pendingCommission, 0);
  const totalPaidCommission = affiliateMetrics.reduce((sum, m) => sum + m.paidCommission, 0);
  const topAffiliate = sortedAffiliates[0];

  const stats = [
    { title: "Total de Afiliados", value: totalAffiliates, icon: Users, description: "Contas registradas como afiliado.", colorClass: "text-purple-500" },
    { title: "Comissão Pendente", value: formatMetical(totalPendingCommission), icon: DollarSign, description: "Ganhos aguardando saque.", colorClass: "text-yellow-600" },
    { title: "Comissão Paga", value: formatMetical(totalPaidCommission), icon: DollarSign, description: "Total já pago aos afiliados.", colorClass: "text-green-500" },
    { title: "Afiliado Top (Vendas)", value: topAffiliate?.user.full_name || 'N/A', icon: TrendingUp, description: `${topAffiliate?.totalSales || 0} vendas.`, colorClass: "text-primary" },
  ];

  const handleExport = () => {
    toast.success(`Relatório de Afiliados exportado com sucesso! (Simulação)`);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-2xl font-bold">Relatórios de Afiliados</h3>
        <Button variant="outline" onClick={handleExport}>
          <Download className="mr-2 h-4 w-4" /> Exportar Tabela
        </Button>
      </div>
      
      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </div>

      {/* Tabela de Afiliados */}
      <Card>
        <CardHeader>
          <CardTitle>Métricas por Afiliado ({totalAffiliates})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Afiliado</TableHead>
                  <TableHead>Código</TableHead>
                  <TableHead>Nível</TableHead>
                  <TableHead className="cursor-pointer" onClick={() => setSortKey('sales')}>Vendas <TrendingUp className="h-3 w-3 inline ml-1" /></TableHead>
                  <TableHead className="cursor-pointer" onClick={() => setSortKey('pending')}>Pendente <DollarSign className="h-3 w-3 inline ml-1" /></TableHead>
                  <TableHead className="cursor-pointer" onClick={() => setSortKey('paid')}>Pago <DollarSign className="h-3 w-3 inline ml-1" /></TableHead>
                  <TableHead>Taxa</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedAffiliates.map((metric) => (
                  <TableRow key={metric.affiliate.id}>
                    <TableCell className="font-medium">
                        {metric.user.full_name}
                        <p className="text-xs text-muted-foreground">{metric.user.email}</p>
                    </TableCell>
                    <TableCell className="font-mono text-sm">{metric.affiliate.code}</TableCell>
                    <TableCell>
                        <Badge className={metric.level.color}>{metric.level.name}</Badge>
                    </TableCell>
                    <TableCell>{metric.totalSales}</TableCell>
                    <TableCell className="font-semibold text-yellow-600">{formatMetical(metric.pendingCommission)}</TableCell>
                    <TableCell className="font-semibold text-green-600">{formatMetical(metric.paidCommission)}</TableCell>
                    <TableCell>{(metric.affiliate.commission_rate * 100).toFixed(0)}%</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AffiliateReports;
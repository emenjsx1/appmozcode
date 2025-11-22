import React, { useMemo, useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Button } from '@/components/ui/button';
import { Download, Zap, DollarSign, TrendingUp, Users, Percent, Filter } from 'lucide-react';
import { toast } from 'sonner';
import { formatMetical } from '@/lib/formatters';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Affiliate, AffiliateEarning } from '@/types/data';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import DateRangePicker from '../DateRangePicker';
import { DateRange } from 'react-day-picker';
import { isWithinInterval, startOfDay, endOfDay, subDays } from 'date-fns';
import ReportExportButton from '../ReportExportButton'; // Importado
import { supabase } from '@/integrations/supabase/client';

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
    referralCount: number;
    level: ReturnType<typeof getAffiliateLevel>;
}

const AffiliateReports: React.FC = () => {
  const { affiliates, affiliateEarnings, withdrawRequests, users } = useMarketplace();
  const [sortKey, setSortKey] = useState<'sales' | 'pending' | 'paid'>('sales');
  const [dateRange, setDateRange] = useState<DateRange | undefined>({ from: subDays(new Date(), 29), to: new Date() });

  // Filtra ganhos pelo intervalo de data
  const filteredEarnings = useMemo(() => {
    if (!dateRange?.from) return affiliateEarnings;
    
    const start = dateRange.from;
    const end = dateRange.to || new Date(); 
    
    return affiliateEarnings.filter(earning => 
        isWithinInterval(new Date(earning.created_at), { start: startOfDay(start), end: endOfDay(end) })
    );
  }, [affiliateEarnings, dateRange]);


  // Fetch all user profiles for affiliates (not limited by pagination)
  const [affiliateUsers, setAffiliateUsers] = useState<Record<string, { full_name: string; email: string }>>({});
  const [referralCounts, setReferralCounts] = useState<Record<string, number>>({});
  
  useEffect(() => {
    const fetchAffiliateData = async () => {
      if (affiliates.length === 0) return;
      
      const affiliateUserIds = affiliates.map(a => a.user_id);
      
      // Fetch affiliate user profiles
      const { data: affiliateProfiles, error: profilesError } = await supabase
        .from('users_profiles')
        .select('auth_uid, full_name, email')
        .in('auth_uid', affiliateUserIds);
        
      if (!profilesError && affiliateProfiles) {
        const userMap: Record<string, { full_name: string; email: string }> = {};
        affiliateProfiles.forEach(user => {
          userMap[user.auth_uid] = { full_name: user.full_name, email: user.email };
        });
        setAffiliateUsers(userMap);
      }
      
      // Fetch referral counts for each affiliate
      const { data: allUsers, error: usersError } = await supabase
        .from('users_profiles')
        .select('referrer_id')
        .in('referrer_id', affiliateUserIds);
        
      if (!usersError && allUsers) {
        const counts: Record<string, number> = {};
        affiliateUserIds.forEach(affiliateId => {
          counts[affiliateId] = allUsers.filter(u => u.referrer_id === affiliateId).length;
        });
        setReferralCounts(counts);
      }
    };
    
    fetchAffiliateData();
  }, [affiliates]);

  // 1. Agregação de Dados por Afiliado
  const affiliateMetrics = useMemo(() => {
    const metrics: Record<string, AffiliateMetric> = {};

    affiliates.forEach(a => {
        const userInfo = affiliateUsers[a.user_id] || users.find(u => u.auth_uid === a.user_id);
        if (userInfo) {
            const level = getAffiliateLevel(a.sales_count);
            
            // Filtra ganhos específicos deste afiliado NO PERÍODO
            const earningsInPeriod = filteredEarnings.filter(e => e.referrer_id === a.user_id);
            
            const totalEarnings = earningsInPeriod.reduce((sum, e) => sum + e.amount_earned, 0);
            const paidCommission = earningsInPeriod.filter(e => e.status === 'paid').reduce((sum, e) => sum + e.amount_earned, 0);
            const pendingCommission = earningsInPeriod.filter(e => e.status === 'pending').reduce((sum, e) => sum + e.amount_earned, 0);
            
            metrics[a.user_id] = {
                affiliate: a,
                user: { 
                  full_name: userInfo.full_name || 'N/A', 
                  email: userInfo.email || 'N/A' 
                },
                totalEarnings,
                paidCommission,
                pendingCommission,
                totalSales: earningsInPeriod.length, // Total de vendas no período
                referralCount: referralCounts[a.user_id] || 0,
                level,
            };
        }
    });

    return Object.values(metrics);
  }, [affiliates, filteredEarnings, affiliateUsers, users, referralCounts]);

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

  // Dados para exportação
  const exportData = useMemo(() => sortedAffiliates.map(m => ({
      nome: m.user.full_name,
      email: m.user.email,
      codigo: m.affiliate.code,
      nivel: m.level.name,
      vendas_periodo: m.totalSales,
      comissao_pendente: m.pendingCommission,
      comissao_paga: m.paidCommission,
      taxa_geral: m.affiliate.commission_rate * 100,
  })), [sortedAffiliates]);

  const stats = [
    { title: "Total de Afiliados", value: totalAffiliates, icon: Users, description: "Contas registradas como afiliado (Geral).", colorClass: "text-purple-500" },
    { title: "Comissão Pendente (Período)", value: formatMetical(totalPendingCommission), icon: DollarSign, description: "Ganhos pendentes no período.", colorClass: "text-yellow-600" },
    { title: "Comissão Paga (Período)", value: formatMetical(totalPaidCommission), icon: DollarSign, description: "Total pago no período.", colorClass: "text-green-500" },
    { title: "Afiliado Top (Vendas)", value: topAffiliate?.user.full_name || 'N/A', icon: TrendingUp, description: `${topAffiliate?.totalSales || 0} vendas no período.`, colorClass: "text-primary" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-2xl font-bold">Relatórios de Afiliados</h3>
        <ReportExportButton reportName="Relatório de Afiliados" data={exportData} dateRange={dateRange} />
      </div>
      
      {/* Filtro de Data */}
      <Card>
        <CardContent className="p-4 flex flex-wrap gap-4 items-center">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <DateRangePicker date={dateRange} setDate={setDateRange} />
        </CardContent>
      </Card>
      
      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </div>

      {/* Tabela de Afiliados */}
      <Card>
        <CardHeader>
          <CardTitle>Métricas por Afiliado (Ganhos no Período)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Afiliado</TableHead>
                  <TableHead>Código</TableHead>
                  <TableHead>Nível (Geral)</TableHead>
                  <TableHead className="cursor-pointer" onClick={() => setSortKey('sales')}>Vendas (Período) <TrendingUp className="h-3 w-3 inline ml-1" /></TableHead>
                  <TableHead>Usuários</TableHead>
                  <TableHead className="cursor-pointer" onClick={() => setSortKey('pending')}>Pendente (Período) <DollarSign className="h-3 w-3 inline ml-1" /></TableHead>
                  <TableHead className="cursor-pointer" onClick={() => setSortKey('paid')}>Pago (Período) <DollarSign className="h-3 w-3 inline ml-1" /></TableHead>
                  <TableHead>Taxa (Geral)</TableHead>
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
                    <TableCell className="font-semibold">{metric.totalSales}</TableCell>
                    <TableCell className="font-semibold text-primary">{metric.referralCount}</TableCell>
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
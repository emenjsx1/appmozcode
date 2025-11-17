import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Button } from '@/components/ui/button';
import { Download, Key, CheckCircle, AlertTriangle, Clock, RefreshCw, ListOrdered, Filter } from 'lucide-react';
import { toast } from 'sonner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ProductItem } from '@/types/data';
import { format, isWithinInterval, startOfDay, endOfDay, subDays } from 'date-fns';
import { cn } from '@/lib/utils';
import DateRangePicker from '../DateRangePicker';
import { DateRange } from 'react-day-picker';
import ReportExportButton from '../ReportExportButton'; // Importado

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

interface DeliveryMetric {
    deliveredCount: number;
    pendingCount: number;
    expiredCount: number;
    fixedLimitReachedCount: number;
}

const DeliveryReports: React.FC = () => {
  const { productItems, deliveries, orders, users, products } = useMarketplace();
  const [dateRange, setDateRange] = useState<DateRange | undefined>({ from: subDays(new Date(), 29), to: new Date() });

  // Filtra entregas pelo intervalo de data
  const filteredDeliveries = useMemo(() => {
    if (!dateRange?.from) return deliveries;
    
    const start = dateRange.from;
    const end = dateRange.to || new Date(); 
    
    return deliveries.filter(delivery => 
        isWithinInterval(new Date(delivery.delivered_at), { start: startOfDay(start), end: endOfDay(end) })
    );
  }, [deliveries, dateRange]);


  // 1. Agregação de Métricas de Entrega
  const metrics = useMemo(() => {
    let deliveredCount = filteredDeliveries.length;
    let pendingCount = 0;
    let expiredCount = 0;
    let fixedLimitReachedCount = 0;
    
    // Pedidos Concluídos que ainda não têm registro de entrega (deveria ser 0 se a lógica de checkout for perfeita)
    const completedOrderIds = new Set(orders.filter(o => o.status === 'Completed').map(o => o.id));
    const deliveredOrderIds = new Set(deliveries.map(d => d.order_id));
    pendingCount = completedOrderIds.size - deliveredOrderIds.size;
    pendingCount = Math.max(0, pendingCount); // Garante que não seja negativo

    // Análise de Product Items (Credenciais) - GERAL (não filtrado por data, pois o status é permanente)
    productItems.forEach(item => {
        if (item.expiry_date && new Date(item.expiry_date) < new Date()) {
            expiredCount++;
        }
        if (item.delivery_type === 'credentials' && item.delivery_count >= item.max_deliveries) {
            fixedLimitReachedCount++;
        }
    });

    return { deliveredCount, pendingCount, expiredCount, fixedLimitReachedCount };
  }, [productItems, deliveries, orders, users, products, filteredDeliveries]);
  
  // 2. KPIs
  const stats = [
    { title: "Produtos Entregues (Período)", value: metrics.deliveredCount, icon: CheckCircle, description: "Total de registros de entrega no período.", colorClass: "text-green-500" },
    { title: "Entregas Pendentes (Geral)", value: metrics.pendingCount, icon: AlertTriangle, description: "Pedidos concluídos sem registro de entrega.", colorClass: "text-red-500" },
    { title: "Credenciais Expiradas (Geral)", value: metrics.expiredCount, icon: Clock, description: "Itens com data de validade ultrapassada.", colorClass: "text-yellow-600" },
    { title: "Limite de Uso Atingido (Geral)", value: metrics.fixedLimitReachedCount, icon: ListOrdered, description: "Credenciais de acesso fixo esgotadas.", colorClass: "text-purple-500" },
  ];

  const getProductName = (productId: string) => {
      return products.find(p => p.id === productId)?.title || 'N/A';
  };
  
  const getUserName = (authUid: string) => {
      return users.find(u => u.auth_uid === authUid)?.full_name || 'N/A';
  };
  
  // Dados para exportação (Histórico de Entregas)
  const exportData = useMemo(() => filteredDeliveries.map(d => ({
      id_entrega: d.id,
      id_pedido: d.order_id,
      cliente: getUserName(d.orders?.user_id || ''),
      produto: d.product_items?.products?.title || 'N/A',
      id_credencial: d.product_item_id,
      data_entrega: new Date(d.delivered_at).toLocaleString(),
  })), [filteredDeliveries, users]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-2xl font-bold">Relatórios de Entregas</h3>
        <ReportExportButton reportName="Relatório de Entregas" data={exportData} dateRange={dateRange} />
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

      {/* Tabela de Credenciais (Product Items) com Status Crítico (Geral) */}
      <Card>
        <CardHeader>
          <CardTitle>Credenciais em Status Crítico (Expiradas ou Esgotadas)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produto</TableHead>
                  <TableHead>Plataforma</TableHead>
                  <TableHead>E-mail/Link</TableHead>
                  <TableHead>Uso</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Validade</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {productItems.filter(item => 
                    (item.expiry_date && new Date(item.expiry_date) < new Date()) || 
                    (item.delivery_count >= item.max_deliveries)
                ).slice(0, 10).map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{getProductName(item.product_id)}</TableCell>
                    <TableCell>{item.platform}</TableCell>
                    <TableCell className="font-mono text-xs max-w-[150px] truncate">{item.email || item.access_link}</TableCell>
                    <TableCell>{item.delivery_count}/{item.max_deliveries}</TableCell>
                    <TableCell>
                        <Badge variant="destructive">
                            {item.delivery_count >= item.max_deliveries ? 'Limite Atingido' : 'Expirado'}
                        </Badge>
                    </TableCell>
                    <TableCell>
                        {item.expiry_date ? format(new Date(item.expiry_date), 'dd/MM/yyyy') : 'N/A'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      
      {/* Tabela de Histórico de Entregas (Filtrado) */}
      <Card>
        <CardHeader>
          <CardTitle>Histórico de Entregas Recentes (Período)</CardTitle>
        </CardHeader>
        <CardContent>
            <div className="overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>ID Entrega</TableHead>
                            <TableHead>Cliente</TableHead>
                            <TableHead>Produto</TableHead>
                            <TableHead>Data</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredDeliveries.slice(0, 10).map((delivery) => (
                            <TableRow key={delivery.id}>
                                <TableCell className="font-mono text-xs">{delivery.id.substring(0, 8)}...</TableCell>
                                <TableCell>{getUserName(delivery.orders?.user_id || '')}</TableCell>
                                <TableCell>{delivery.product_items?.products?.title || 'N/A'}</TableCell>
                                <TableCell>{new Date(delivery.delivered_at).toLocaleString()}</TableCell>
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

export default DeliveryReports;
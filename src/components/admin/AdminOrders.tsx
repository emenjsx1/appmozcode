import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ArrowRight, CheckCircle, XCircle, Download, Filter } from 'lucide-react';
import { toast } from 'sonner';
import { formatMetical } from '@/lib/formatters';
import { Order } from '@/types/data';
import { supabase } from '@/integrations/supabase/client';
import OrderDetailModal from './OrderDetailModal';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { subDays, startOfDay, endOfDay } from 'date-fns';

// Tipos de filtro de data
type DateFilter = 'all' | 'today' | 'yesterday' | 'last_7' | 'last_14' | 'last_30' | 'last_90';

const getStatusBadge = (status: Order['status']) => {
  switch (status) {
    case 'Completed':
      return <Badge className="bg-green-500 hover:bg-green-500/90">Concluído</Badge>;
    case 'Pending':
      return <Badge variant="secondary" className="bg-yellow-500 hover:bg-yellow-500/90 text-black">Pendente</Badge>;
    case 'Cancelled':
      return <Badge variant="destructive">Cancelado</Badge>;
    case 'Refunded':
      return <Badge className="bg-red-700 hover:bg-red-700/90">Reembolsado</Badge>;
    default:
      return <Badge variant="outline">Desconhecido</Badge>;
  }
};

const AdminOrders = () => {
  const { orders, refetchAllData } = useMarketplace();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [dateFilter, setDateFilter] = useState<DateFilter>('last_30');
  const [statusFilter, setStatusFilter] = useState<'all' | Order['status']>('all');

  // Lógica de Filtragem de Data
  const filteredOrders = useMemo(() => {
    let filtered = [...orders];

    // 1. Filtragem por Status
    if (statusFilter !== 'all') {
        filtered = filtered.filter(order => order.status === statusFilter);
    }

    // 2. Filtragem por Data
    const now = new Date();
    let startDate: Date | null = null;
    
    switch (dateFilter) {
      case 'today':
        startDate = startOfDay(now);
        break;
      case 'yesterday':
        startDate = startOfDay(subDays(now, 1));
        break;
      case 'last_7':
        startDate = subDays(now, 7);
        break;
      case 'last_14':
        startDate = subDays(now, 14);
        break;
      case 'last_30':
        startDate = subDays(now, 30);
        break;
      case 'last_90':
        startDate = subDays(now, 90);
        break;
      case 'all':
      default:
        startDate = null;
        break;
    }

    if (startDate) {
      filtered = filtered.filter(order => new Date(order.created_at) >= startDate!);
    }

    // 3. Ordenação (mais recente primeiro)
    return filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [orders, dateFilter, statusFilter]);

  const handleUpdateStatus = async (order: Order, newStatus: Order['status']) => {
    const loadingToastId = toast.loading(`Atualizando status do Pedido #${order.id.substring(0, 8)}...`);
    
    try {
      const updatePayload: Partial<Order> = { status: newStatus };
      
      // Se concluindo, tenta buscar o file_url do primeiro item do pedido
      if (newStatus === 'Completed') {
        const firstItem = order.order_items?.[0];
        if (firstItem?.product_id) {
            const { data: productData } = await supabase.from('products').select('file_url').eq('id', firstItem.product_id).single();
            if (productData?.file_url) {
                updatePayload.download_link = productData.file_url;
            }
        }
      }

      const { error } = await supabase
        .from('orders')
        .update(updatePayload)
        .eq('id', order.id);

      if (error) throw new Error(error.message);

      toast.dismiss(loadingToastId);
      toast.success(`Status do Pedido #${order.id.substring(0, 8)} alterado para ${newStatus}.`);
      refetchAllData();

    } catch (error) {
      toast.dismiss(loadingToastId);
      toast.error("Erro ao atualizar status: " + (error as Error).message);
    }
  };
  
  const handleDownloadLink = (link: string) => {
    window.open(link, '_blank');
    toast.info("Download iniciado (Simulação).");
  };
  
  const handleViewDetails = (order: Order) => {
    setSelectedOrder(order);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold">Gerenciamento de Pedidos</h2>
      
      <Card>
        <CardHeader>
          <CardTitle>Lista de Pedidos ({filteredOrders.length} de {orders.length})</CardTitle>
        </CardHeader>
        <CardContent>
          
          {/* Filtros */}
          <div className="flex flex-wrap gap-4 mb-6">
            <div className="flex items-center space-x-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <Select value={dateFilter} onValueChange={(value) => setDateFilter(value as DateFilter)}>
                    <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="Filtrar por Data" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Todo o Período</SelectItem>
                        <SelectItem value="today">Hoje</SelectItem>
                        <SelectItem value="yesterday">Ontem</SelectItem>
                        <SelectItem value="last_7">Últimos 7 Dias</SelectItem>
                        <SelectItem value="last_14">Últimos 14 Dias</SelectItem>
                        <SelectItem value="last_30">Últimos 30 Dias</SelectItem>
                        <SelectItem value="last_90">Últimos 90 Dias</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            
            <div className="flex items-center space-x-2">
                <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as 'all' | Order['status'])}>
                    <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="Filtrar por Status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Todos os Status</SelectItem>
                        <SelectItem value="Completed">Concluído</SelectItem>
                        <SelectItem value="Pending">Pendente</SelectItem>
                        <SelectItem value="Cancelled">Cancelado</SelectItem>
                        <SelectItem value="Refunded">Reembolsado</SelectItem>
                    </SelectContent>
                </Select>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[100px]">ID</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Produto</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">{order.id.substring(0, 8)}...</TableCell>
                    <TableCell>{order.user_full_name || 'N/A'}</TableCell>
                    <TableCell className="max-w-[200px] truncate">
                        {order.order_items?.[0]?.product_name || 'N/A'}
                    </TableCell>
                    <TableCell>{new Date(order.created_at).toLocaleDateString()}</TableCell>
                    <TableCell className="text-right font-semibold">{formatMetical(order.total)}</TableCell>
                    <TableCell className="text-center">
                      {getStatusBadge(order.status)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        {order.status === 'Pending' && (
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => handleUpdateStatus(order, 'Completed')}
                          >
                            <CheckCircle className="h-4 w-4 mr-1" /> Concluir
                          </Button>
                        )}
                        {order.status === 'Completed' && order.download_link && (
                          <Button 
                            variant="secondary" 
                            size="sm" 
                            onClick={() => handleDownloadLink(order.download_link!)}
                          >
                            <Download className="h-4 w-4 mr-1" /> Link
                          </Button>
                        )}
                        {order.status !== 'Cancelled' && order.status !== 'Refunded' && (
                          <Button 
                            variant="destructive" 
                            size="sm" 
                            onClick={() => handleUpdateStatus(order, 'Cancelled')}
                          >
                            <XCircle className="h-4 w-4 mr-1" /> Cancelar
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" onClick={() => handleViewDetails(order)}>
                            <ArrowRight className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {filteredOrders.length === 0 && (
            <p className="text-center text-muted-foreground mt-4">Nenhum pedido encontrado com os filtros selecionados.</p>
          )}
        </CardContent>
      </Card>
      
      {/* Modal de Detalhes do Pedido */}
      <OrderDetailModal
        order={selectedOrder}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
};

export default AdminOrders;
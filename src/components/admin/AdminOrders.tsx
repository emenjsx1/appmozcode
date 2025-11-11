import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ArrowRight, CheckCircle, XCircle, Download } from 'lucide-react';
import { toast } from 'sonner';
import { formatMetical } from '@/lib/formatters';
import { Order } from '@/types/data';
import { supabase } from '@/integrations/supabase/client';
import OrderDetailModal from './OrderDetailModal'; // Importado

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
  
  // Ordenar pedidos do mais recente para o mais antigo (usando created_at)
  const sortedOrders = [...orders].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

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
          <CardTitle>Lista de Pedidos ({orders.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[100px]">ID</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">{order.id.substring(0, 8)}...</TableCell>
                    <TableCell>{order.user_full_name || 'N/A'}</TableCell>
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
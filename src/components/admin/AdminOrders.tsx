import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ArrowRight, CheckCircle, XCircle, Download, Filter, Key } from 'lucide-react';
import { toast } from 'sonner';
import { formatMetical } from '@/lib/formatters';
import { Order, Deliverable } from '@/types/data';
import { supabase } from '@/integrations/supabase/client';
import OrderDetailModal from './OrderDetailModal';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { isWithinInterval } from 'date-fns';
import { DateRange } from 'react-day-picker';
import DateRangePicker from './DateRangePicker'; // Importado
import { sendEmailNotification } from '@/utils/email'; // Importado

// Tipos de filtro de data (mantido para o Select de Status)
type DateFilter = 'all' | 'today' | 'yesterday' | 'last_7' | 'last_14' | 'last_30' | 'last_90';

const getStatusBadge = (status: Order['status']) => {
  switch (status) {
    case 'Completed':
      return <Badge className="bg-green-500 hover:bg-green-500/90">Concluído</Badge>;
    case 'Pending':
      return <Badge variant="secondary" className="bg-yellow-500 hover:bg-yellow-500/90 text-black">Pendente</Badge>;
    case 'Cancelled':
    case 'Refunded':
      return <Badge variant="destructive">Cancelado/Reembolsado</Badge>;
    default:
      return <Badge variant="outline">Desconhecido</Badge>;
  }
};

// Função auxiliar para verificar se o link é a rota interna de credenciais
const isInternalDeliverableLink = (link: string | null): boolean => {
    return !!link && link.startsWith('/deliverable/');
};


const AdminOrders = () => {
  const { orders, refetchAllData, products, users } = useMarketplace();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined); // Usando DateRange
  const [statusFilter, setStatusFilter] = useState<'all' | Order['status']>('all');

  // Lógica de Filtragem
  const filteredOrders = useMemo(() => {
    let filtered = [...orders];

    // 1. Filtragem por Status
    if (statusFilter !== 'all') {
        filtered = filtered.filter(order => order.status === statusFilter);
    }

    // 2. Filtragem por Intervalo de Data
    if (dateRange?.from) {
      const start = dateRange.from;
      // Se 'to' não estiver definido, filtramos apenas a partir de 'from'
      const end = dateRange.to || new Date(); 
      
      filtered = filtered.filter(order => {
        const orderDate = new Date(order.created_at);
        return isWithinInterval(orderDate, { start: start, end: end });
      });
    }

    // 3. Ordenação (mais recente primeiro)
    return filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [orders, dateRange, statusFilter]);

  const handleUpdateStatus = async (order: Order, newStatus: Order['status']) => {
    const loadingToastId = toast.loading(`Atualizando status do Pedido #${order.id.substring(0, 8)}...`);
    
    try {
      const updatePayload: Partial<Order> = { status: newStatus };
      
      // Se concluindo, garantimos que o download_link seja a rota interna
      if (newStatus === 'Completed') {
        // Como todos os produtos são de credenciais, forçamos o link interno
        updatePayload.download_link = `/deliverable/${order.id}`;
      }

      const { error } = await supabase
        .from('orders')
        .update(updatePayload)
        .eq('id', order.id);

      if (error) throw new Error(error.message);
      
      const customer = users.find(u => u.auth_uid === order.user_id);
      
      // --- Lógica de Notificação de Status ---
      if (customer) {
          if (newStatus === 'Cancelled') {
              await sendEmailNotification({
                  type: 'order_cancelled',
                  data: {
                      customerName: customer.full_name,
                      orderId: order.id,
                      reason: 'Cancelado pela administração.',
                  },
                  recipientEmail: customer.email,
              });
          } else if (newStatus === 'Completed') {
              // Prepara dados para confirmação (incluindo itens para a Edge Function buscar credenciais)
              const items = order.order_items?.map(item => ({
                  name: item.product_name,
                  quantity: item.quantity,
                  price: formatMetical(item.price),
                  productId: item.product_id,
                  planDetails: item.plan_details,
              })) || [];
              
              await sendEmailNotification({
                  type: 'order_confirmation',
                  data: {
                      customerName: customer.full_name,
                      orderId: order.id,
                      total: formatMetical(order.total),
                      downloadLink: updatePayload.download_link, // Passa o link atualizado
                      items: items,
                  },
                  recipientEmail: customer.email,
              });
          }
      }
      // --- Fim da Lógica de Notificação ---

      toast.dismiss(loadingToastId);
      toast.success(`Status do Pedido #${order.id.substring(0, 8)} alterado para ${newStatus}. Um e-mail foi enviado ao cliente.`);
      refetchAllData();

    } catch (error) {
      toast.dismiss(loadingToastId);
      toast.error("Erro ao atualizar status: " + (error as Error).message);
    }
  };
  
  const handleDownloadLink = (link: string) => {
    if (isInternalDeliverableLink(link)) {
        toast.info("Este é um link de acesso interno. O cliente deve usar o botão 'Abrir Produto'.");
        return;
    }
    
    window.open(link, '_blank');
    toast.info("Download iniciado (Simulação).");
  };
  
  const handleViewDetails = (order: Order) => {
    setSelectedOrder(order);
    setIsModalOpen(true);
  };
  
  // Função auxiliar para obter o telefone do usuário
  const getUserPhone = (userId: string) => {
      return users.find(u => u.auth_uid === userId)?.phone || 'N/A';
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
          <div className="flex flex-wrap gap-4 mb-6 items-center">
            <div className="flex items-center space-x-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <DateRangePicker date={dateRange} setDate={setDateRange} />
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
                  <TableHead>Telefone</TableHead> {/* NOVO CAMPO */}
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
                    <TableCell className="font-mono text-sm">{getUserPhone(order.user_id)}</TableCell> {/* EXIBIÇÃO DO TELEFONE */}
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
                            {isInternalDeliverableLink(order.download_link) ? <Key className="h-4 w-4 mr-1" /> : <Download className="h-4 w-4 mr-1" />}
                            Link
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
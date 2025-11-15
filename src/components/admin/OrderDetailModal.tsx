import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Order } from '@/types/data';
import { formatMetical } from '@/lib/formatters';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useMarketplace } from '@/context/MarketplaceContext'; // Importado

interface OrderDetailModalProps {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
}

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

const OrderDetailModal: React.FC<OrderDetailModalProps> = ({ order, isOpen, onClose }) => {
  const { users } = useMarketplace();
  
  if (!order) return null;
  
  // Busca o perfil do usuário para obter o telefone
  const customerProfile = users.find(u => u.auth_uid === order.user_id);
  const customerPhone = customerProfile?.phone || 'N/A';

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Detalhes do Pedido #{order.id.substring(0, 8)}...</DialogTitle>
          <DialogDescription>
            Informações completas sobre a transação e os itens comprados.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Cliente</p>
              <p className="font-semibold">{order.user_full_name || 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Status</p>
              {getStatusBadge(order.status)}
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Data</p>
              <p>{new Date(order.created_at).toLocaleString()}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Telefone</p>
              <p className="font-mono">{customerPhone}</p>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Método de Pagamento</p>
              <p>{order.payment_method || 'N/A'}</p>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Referência de Pagamento</p>
              <p className="break-all bg-muted p-2 rounded text-sm">{order.payment_ref || 'N/A'}</p>
            </div>
          </div>

          <Separator />

          <h3 className="text-lg font-bold">Itens do Pedido ({order.order_items?.length || 0})</h3>
          <div className="space-y-3 max-h-60 overflow-y-auto">
            {order.order_items?.map((item, index) => (
              <div key={index} className="flex justify-between items-center border-b pb-2 last:border-b-0">
                <div>
                  <p className="font-medium">{item.product_name}</p>
                  <p className="text-xs text-muted-foreground">Qtd: {item.quantity} | Plano: {item.plan_details || 'Padrão'}</p>
                </div>
                <span className="font-semibold">{formatMetical(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>

          <Separator />
          
          <div className="flex justify-between text-xl font-bold pt-2">
            <span>Total:</span>
            <span className="text-primary">{formatMetical(order.total)}</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default OrderDetailModal;
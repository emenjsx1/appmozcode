import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Check, X, DollarSign, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { formatMetical } from '@/lib/formatters';
import { Refund, Order } from '@/types/data';
import { supabase } from '@/integrations/supabase/client';

const getRefundStatusBadge = (status: Refund['status']) => {
  switch (status) {
    case 'Approved':
      return <Badge className="bg-green-500 hover:bg-green-500/90">Aprovado</Badge>;
    case 'Pending':
      return <Badge variant="secondary" className="bg-yellow-500 hover:bg-yellow-500/90 text-black">Pendente</Badge>;
    case 'Denied':
      return <Badge variant="destructive">Negado</Badge>;
    default:
      return <Badge variant="outline">Desconhecido</Badge>;
  }
};

const AdminRefunds = () => {
  const { refunds, orders, users, refetchAllData } = useMarketplace();

  const pendingRefunds = refunds.filter(r => r.status === 'Pending');
  const totalRefundsAmount = refunds.filter(r => r.status === 'Approved').reduce((sum, r) => sum + r.amount, 0);

  const getRequesterName = (authUid: string) => {
    return users.find(u => u.auth_uid === authUid)?.full_name || 'N/A';
  };

  const handleUpdateStatus = async (refund: Refund, newStatus: 'Approved' | 'Denied') => {
    const loadingToastId = toast.loading(`Processando reembolso #${refund.id.substring(0, 8)}...`);
    
    try {
      // 1. Atualiza o status do reembolso
      const { error: refundError } = await supabase
        .from('refunds')
        .update({ status: newStatus })
        .eq('id', refund.id);

      if (refundError) throw new Error(refundError.message);

      // 2. Se aprovado, atualiza o status do pedido para 'Refunded'
      if (newStatus === 'Approved') {
        const { error: orderError } = await supabase
          .from('orders')
          .update({ status: 'Refunded' })
          .eq('id', refund.order_id);
          
        if (orderError) throw new Error(orderError.message);
      }

      toast.dismiss(loadingToastId);
      toast.success(`Reembolso #${refund.id.substring(0, 8)} ${newStatus === 'Approved' ? 'aprovado' : 'negado'}.`);
      refetchAllData();

    } catch (error) {
      toast.dismiss(loadingToastId);
      toast.error("Erro ao processar reembolso: " + (error as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold">Faturamento e Reembolsos</h2>
      
      <div className="grid md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Reembolsado</CardTitle>
            <DollarSign className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">{formatMetical(totalRefundsAmount)}</div>
            <p className="text-xs text-muted-foreground">Valor total de reembolsos aprovados.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Reembolsos Pendentes</CardTitle>
            <RefreshCw className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingRefunds.length}</div>
            <p className="text-xs text-muted-foreground">Solicitações aguardando ação.</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabela de Reembolsos Pendentes */}
      <Card>
        <CardHeader>
          <CardTitle>Solicitações Pendentes ({pendingRefunds.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {pendingRefunds.length === 0 ? (
            <p className="text-muted-foreground">Nenhuma solicitação de reembolso pendente.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID Pedido</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                    <TableHead>Motivo</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingRefunds.map((refund) => (
                    <TableRow key={refund.id}>
                      <TableCell className="font-medium">{refund.order_id.substring(0, 8)}...</TableCell>
                      <TableCell>{getRequesterName(refund.requested_by)}</TableCell>
                      <TableCell className="text-right font-semibold text-red-500">{formatMetical(refund.amount)}</TableCell>
                      <TableCell className="max-w-[300px] truncate">{refund.reason}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end space-x-2">
                          <Button size="icon" onClick={() => handleUpdateStatus(refund, 'Approved')}>
                            <Check className="h-4 w-4" />
                          </Button>
                          <Button variant="destructive" size="icon" onClick={() => handleUpdateStatus(refund, 'Denied')}>
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div >
  );
};

export default AdminRefunds;
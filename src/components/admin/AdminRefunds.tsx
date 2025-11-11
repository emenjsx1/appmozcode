import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Check, X, DollarSign, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { formatMetical } from '@/lib/formatters';
import { Refund } from '@/data/mockData';

const getRefundStatusBadge = (status: Refund['status']) => {
  switch (status) {
    case 'Approved':
      return <Badge className="bg-green-500 hover:bg-green-500/90">Aprovado</Badge>;
    case 'Pending':
      return <Badge variant="secondary" className="bg-yellow-500 hover:bg-yellow-500/90 text-black">Pendente</Badge>;
    case 'Rejected':
      return <Badge variant="destructive">Rejeitado</Badge>;
    default:
      return <Badge variant="outline">Desconhecido</Badge>;
  }
};

const AdminRefunds = () => {
  const { refunds, orders } = useMarketplace();

  const pendingRefunds = refunds.filter(r => r.status === 'Pending');
  const totalRefundsAmount = refunds.reduce((sum, r) => sum + r.amount, 0);

  const handleApprove = (refundId: string) => {
    toast.success(`Simulação: Reembolso ${refundId} aprovado e processado.`);
    // Lógica real de atualização de status
  };

  const handleReject = (refundId: string) => {
    toast.warning(`Simulação: Reembolso ${refundId} rejeitado.`);
    // Lógica real de rejeição
  };

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold">Faturamento e Reembolsos</h2>
      
      <div className="grid md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Reembolsado (Simulado)</CardTitle>
            <DollarSign className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">{formatMetical(totalRefundsAmount)}</div>
            <p className="text-xs text-muted-foreground">Valor total de reembolsos processados.</p>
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
                      <TableCell className="font-medium">{refund.orderId}</TableCell>
                      <TableCell>{refund.userId}</TableCell>
                      <TableCell className="text-right font-semibold text-red-500">{formatMetical(refund.amount)}</TableCell>
                      <TableCell className="max-w-[300px] truncate">{refund.reason}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end space-x-2">
                          <Button size="icon" onClick={() => handleApprove(refund.id)}>
                            <Check className="h-4 w-4" />
                          </Button>
                          <Button variant="destructive" size="icon" onClick={() => handleReject(refund.id)}>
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
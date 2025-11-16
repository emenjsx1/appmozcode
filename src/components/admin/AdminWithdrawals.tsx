import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Check, X, DollarSign, RefreshCw, User, Phone } from 'lucide-react';
import { toast } from 'sonner';
import { formatMetical } from '@/lib/formatters';
import { WithdrawRequest } from '@/types/data';
import { supabase } from '@/integrations/supabase/client';

const getStatusBadge = (status: WithdrawRequest['status']) => {
  switch (status) {
    case 'paid':
      return <Badge className="bg-green-500 hover:bg-green-500/90">Pago</Badge>;
    case 'pending':
      return <Badge variant="secondary" className="bg-yellow-500 hover:bg-yellow-500/90 text-black">Pendente</Badge>;
    case 'failed':
      return <Badge variant="destructive">Falhou</Badge>;
    default:
      return <Badge variant="outline">Desconhecido</Badge>;
  }
};

const AdminWithdrawals: React.FC = () => {
  const { withdrawRequests, users, refetchAllData } = useMarketplace();

  const pendingRequests = withdrawRequests.filter(r => r.status === 'pending');
  const totalPaidAmount = withdrawRequests.filter(r => r.status === 'paid').reduce((sum, r) => sum + r.amount, 0);

  const getRequesterInfo = (authUid: string) => {
    const user = users.find(u => u.auth_uid === authUid);
    return {
        name: user?.full_name || 'N/A',
        email: user?.email || 'N/A',
        phone: user?.phone || 'N/A',
    };
  };

  const handleUpdateStatus = async (request: WithdrawRequest, newStatus: 'paid' | 'failed') => {
    const loadingToastId = toast.loading(`Processando saque #${request.id.substring(0, 8)}...`);
    
    try {
      // 1. Atualiza o status do pedido de saque
      const { error: requestError } = await supabase
        .from('withdraw_requests')
        .update({ status: newStatus })
        .eq('id', request.id);

      if (requestError) throw new Error(requestError.message);
      
      // 2. Se pago, atualiza o status de todas as comissões pendentes do usuário para 'paid'
      if (newStatus === 'paid') {
          const { error: earningsError } = await supabase
              .from('affiliate_earnings')
              .update({ status: 'paid' })
              .eq('referrer_id', request.user_id)
              .eq('status', 'pending');
              
          if (earningsError) console.error("Erro ao atualizar status dos ganhos:", earningsError);
      }

      toast.dismiss(loadingToastId);
      toast.success(`Saque #${request.id.substring(0, 8)} ${newStatus === 'paid' ? 'pago' : 'marcado como falha'}.`);
      refetchAllData();

    } catch (error) {
      toast.dismiss(loadingToastId);
      toast.error("Erro ao processar saque: " + (error as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold">Gerenciamento de Saques de Afiliados</h2>
      
      <div className="grid md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Pago</CardTitle>
            <DollarSign className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-500">{formatMetical(totalPaidAmount)}</div>
            <p className="text-xs text-muted-foreground">Valor total pago aos afiliados.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Saques Pendentes</CardTitle>
            <RefreshCw className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingRequests.length}</div>
            <p className="text-xs text-muted-foreground">Solicitações aguardando pagamento.</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabela de Saques Pendentes */}
      <Card>
        <CardHeader>
          <CardTitle>Solicitações Pendentes ({pendingRequests.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {pendingRequests.length === 0 ? (
            <p className="text-muted-foreground">Nenhuma solicitação de saque pendente.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Afiliado</TableHead>
                    <TableHead>Método</TableHead>
                    <TableHead>Nº Carteira</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingRequests.map((request) => {
                    const requester = getRequesterInfo(request.user_id);
                    return (
                      <TableRow key={request.id}>
                        <TableCell className="font-medium">
                            <div className="flex items-center">
                                <User className="h-4 w-4 mr-2 text-muted-foreground" />
                                {requester.name}
                            </div>
                            <p className="text-xs text-muted-foreground">{requester.email}</p>
                        </TableCell>
                        <TableCell className="uppercase font-semibold">{request.method}</TableCell>
                        <TableCell className="font-mono text-sm">{request.wallet_number}</TableCell>
                        <TableCell className="text-right font-semibold text-primary">{formatMetical(request.amount)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end space-x-2">
                            <Button size="icon" onClick={() => handleUpdateStatus(request, 'paid')} title="Marcar como Pago">
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button variant="destructive" size="icon" onClick={() => handleUpdateStatus(request, 'failed')} title="Marcar como Falha">
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div >
  );
};

export default AdminWithdrawals;
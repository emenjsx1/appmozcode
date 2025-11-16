import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { Zap, Link as LinkIcon, Copy, DollarSign, TrendingUp, Package, RefreshCw, Send, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { formatMetical } from '@/lib/formatters';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/integrations/supabase/client';
import { Affiliate } from '@/types/data';
import { Badge } from '@/components/ui/badge';

// Simulação de Saldo e Histórico de Saques
interface Payout {
    id: string;
    amount: number;
    status: 'Pending' | 'Processed' | 'Failed';
    requested_at: string;
    payment_details: string;
}

const ProfileAffiliate: React.FC = () => {
  const { currentUser, affiliates, products, orders, refetchAllData } = useMarketplace();
  
  // Encontra o registro de afiliado do usuário logado
  const affiliateRecord = affiliates.find(a => a.user_id === currentUser?.auth_uid);
  
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [isRequestingPayout, setIsRequestingPayout] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState(0);

  // --- Lógica de Cálculo de Saldo e Vendas (SIMULADA) ---
  const { affiliateSales, totalCommission, availableBalance } = useMemo(() => {
    if (!affiliateRecord) return { affiliateSales: [], totalCommission: 0, availableBalance: 0 };
    
    // 1. Simulação de Vendas Atribuídas (10% dos pedidos concluídos)
    const simulatedSales = orders.filter(order => order.status === 'Completed' && Math.random() < 0.1);
    
    const sales = simulatedSales.map(order => {
        const commissionRate = affiliateRecord.commission_rate;
        const commission = order.total * commissionRate;
        return {
            orderId: order.id.substring(0, 8),
            total: order.total,
            commission: commission,
            date: new Date(order.created_at).toLocaleDateString(),
        };
    });
    
    const totalComm = sales.reduce((sum, sale) => sum + sale.commission, 0);
    
    // 2. Simulação de Saldo Disponível (Total de Comissões - Saques Processados)
    const processedPayouts = payouts.filter(p => p.status === 'Processed').reduce((sum, p) => sum + p.amount, 0);
    const balance = totalComm - processedPayouts;
    
    return { affiliateSales: sales, totalCommission: totalComm, availableBalance: Math.max(0, balance) };
  }, [orders, affiliateRecord, payouts]);
  
  // --- Fetch de Payouts ---
  const fetchPayouts = React.useCallback(async () => {
      if (!currentUser?.auth_uid) return;
      
      try {
          const { data, error } = await supabase
              .from('affiliate_payouts')
              .select('id, amount, status, requested_at, payment_details')
              .eq('user_id', currentUser.auth_uid)
              .order('requested_at', { ascending: false });
              
          if (error) throw new Error(error.message);
          
          setPayouts(data as Payout[]);
      } catch (error) {
          console.error("Erro ao buscar saques:", error);
          toast.error("Erro ao carregar histórico de saques.");
      }
  }, [currentUser?.auth_uid]);
  
  useEffect(() => {
      fetchPayouts();
  }, [fetchPayouts]);
  
  // --- Ação de Saque ---
  const handleRequestPayout = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!affiliateRecord || !currentUser?.auth_uid || !currentUser.payment_number) {
          toast.error("Dados de perfil ou afiliado incompletos. Verifique seu número de pagamento no Perfil.");
          return;
      }
      if (payoutAmount <= 0 || payoutAmount > availableBalance) {
          toast.error(`O valor deve ser maior que zero e não pode exceder o saldo disponível (${formatMetical(availableBalance)}).`);
          return;
      }
      
      setIsRequestingPayout(true);
      const loadingToastId = toast.loading("Solicitando saque...");
      
      try {
          const { error } = await supabase
              .from('affiliate_payouts')
              .insert({
                  affiliate_id: affiliateRecord.id,
                  user_id: currentUser.auth_uid,
                  amount: payoutAmount,
                  payment_method: 'M-Pesa/e-Mola', // Simulação
                  payment_details: currentUser.payment_number,
                  status: 'Pending',
              });
              
          if (error) throw new Error(error.message);
          
          toast.dismiss(loadingToastId);
          toast.success(`Saque de ${formatMetical(payoutAmount)} solicitado com sucesso!`);
          setPayoutAmount(0);
          fetchPayouts(); // Atualiza a lista de saques
          refetchAllData(); // Atualiza o saldo (via refetch de orders)
          
      } catch (error) {
          toast.dismiss(loadingToastId);
          toast.error("Erro ao solicitar saque: " + (error as Error).message);
      } finally {
          setIsRequestingPayout(false);
      }
  };
  
  if (!affiliateRecord) {
    return (
      <Card>
        <CardHeader><CardTitle className="text-xl flex items-center"><Zap className="h-5 w-5 mr-2" /> Área de Afiliado</CardTitle></CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Você não está registrado como afiliado. Se você se cadastrou recentemente, aguarde a ativação ou entre em contato com o suporte.</p>
        </CardContent>
      </Card>
    );
  }
  
  const affiliateCode = affiliateRecord.code;
  const commissionRate = (affiliateRecord.commission_rate * 100).toFixed(0);
  
  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copiado para a área de transferência!`);
  };
  
  // Geração de Links de Afiliado
  const generateAffiliateLink = (productId: string) => {
    const product = products.find(p => p.id === productId);
    if (!product) return 'Produto não encontrado';
    
    const baseUrl = window.location.origin;
    return `${baseUrl}/product/${productId}?utm_source=${affiliateCode}&utm_medium=affiliate&utm_campaign=${product.slug}`;
  };
  
  const getPayoutStatusBadge = (status: Payout['status']) => {
    switch (status) {
        case 'Processed':
            return <Badge className="bg-green-500 hover:bg-green-500/90">Processado</Badge>;
        case 'Pending':
            return <Badge variant="secondary" className="bg-yellow-500 hover:bg-yellow-500/90 text-black">Pendente</Badge>;
        case 'Failed':
            return <Badge variant="destructive">Falhou</Badge>;
        default:
            return <Badge variant="outline">N/A</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold flex items-center">
        <Zap className="h-7 w-7 mr-3 text-primary" /> Painel de Afiliado
      </h2>
      
      {/* Estatísticas */}
      <div className="grid md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Seu Código</CardTitle>
            <LinkIcon className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold flex items-center justify-between">
                {affiliateCode}
                <Button size="icon" variant="ghost" onClick={() => handleCopy(affiliateCode, 'Código')}>
                    <Copy className="h-4 w-4" />
                </Button>
            </div>
            <p className="text-xs text-muted-foreground">Taxa: {commissionRate}%</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Comissão Total (Simulada)</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-500">{formatMetical(totalCommission)}</div>
            <p className="text-xs text-muted-foreground">{affiliateSales.length} vendas atribuídas.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Saldo Disponível</CardTitle>
            <DollarSign className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatMetical(availableBalance)}</div>
            <p className="text-xs text-muted-foreground">Pronto para saque.</p>
          </CardContent>
        </Card>
      </div>
      
      {/* Seção de Pagamentos/Saques */}
      <Card>
        <CardHeader><CardTitle className="text-xl flex items-center"><DollarSign className="h-5 w-5 mr-2" /> Solicitar Saque</CardTitle></CardHeader>
        <CardContent>
            <p className="text-muted-foreground mb-4">
                Seu saldo disponível é de <span className="font-bold text-primary">{formatMetical(availableBalance)}</span>. 
                O pagamento será enviado para o número de telefone cadastrado no seu perfil: 
                <span className="font-mono font-semibold ml-1">{currentUser?.payment_number || 'NÃO CADASTRADO'}</span>.
            </p>
            
            {!currentUser?.payment_number && (
                <div className="p-3 mb-4 bg-red-100/50 border border-red-500 rounded-lg text-red-800 dark:bg-red-900/50 dark:text-red-300">
                    <p className="text-sm font-medium">⚠️ Por favor, cadastre seu número de pagamento na seção <Link to="/profile" className="underline font-bold">Visão Geral do Perfil</Link> antes de solicitar um saque.</p>
                </div>
            )}
            
            <form onSubmit={handleRequestPayout} className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="payoutAmount">Valor do Saque (MT)</Label>
                    <Input 
                        id="payoutAmount" 
                        type="number" 
                        step="0.01" 
                        min="0.01"
                        max={availableBalance}
                        value={payoutAmount || ''} 
                        onChange={(e) => setPayoutAmount(parseFloat(e.target.value) || 0)}
                        required
                        disabled={isRequestingPayout || availableBalance <= 0 || !currentUser?.payment_number}
                    />
                </div>
                <Button 
                    type="submit" 
                    disabled={isRequestingPayout || availableBalance <= 0 || payoutAmount <= 0 || !currentUser?.payment_number}
                >
                    {isRequestingPayout ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                    Solicitar Saque
                </Button>
            </form>
            
            <Separator className="my-6" />
            
            <h3 className="text-lg font-semibold mb-3">Histórico de Saques</h3>
            {payouts.length === 0 ? (
                <p className="text-muted-foreground text-sm">Nenhuma solicitação de saque registrada.</p>
            ) : (
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Data</TableHead>
                            <TableHead className="text-right">Valor</TableHead>
                            <TableHead>Detalhes</TableHead>
                            <TableHead className="text-center">Status</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {payouts.map((payout) => (
                            <TableRow key={payout.id}>
                                <TableCell>{new Date(payout.requested_at).toLocaleDateString()}</TableCell>
                                <TableCell className="text-right font-semibold">{formatMetical(payout.amount)}</TableCell>
                                <TableCell className="font-mono text-xs">{payout.payment_details}</TableCell>
                                <TableCell className="text-center">{getPayoutStatusBadge(payout.status)}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            )}
        </CardContent>
      </Card>
      
      {/* Geração de Links */}
      <Card>
        <CardHeader><CardTitle className="text-xl flex items-center"><LinkIcon className="h-5 w-5 mr-2" /> Gerador de Links</CardTitle></CardHeader>
        <CardContent>
            <p className="text-muted-foreground mb-4">Selecione um produto para gerar seu link de afiliado exclusivo.</p>
            
            <div className="space-y-4">
                {products.filter(p => p.status === 'Active').slice(0, 5).map(product => {
                    const affiliateLink = generateAffiliateLink(product.id);
                    return (
                        <div key={product.id} className="border p-3 rounded-lg space-y-2">
                            <div className="flex items-center space-x-2">
                                <Package className="h-4 w-4 text-muted-foreground" />
                                <span className="font-semibold">{product.title}</span>
                            </div>
                            <div className="flex space-x-2">
                                <Input 
                                    value={affiliateLink} 
                                    readOnly 
                                    className="flex-grow text-xs font-mono bg-muted"
                                />
                                <Button size="sm" onClick={() => handleCopy(affiliateLink, 'Link de Afiliado')}>
                                    <Copy className="h-4 w-4 mr-1" /> Copiar
                                </Button>
                            </div>
                        </div>
                    );
                })}
            </div>
            <Separator className="my-4" />
            <Link to="/" className="text-sm text-primary hover:underline">Ver todos os produtos</Link>
        </CardContent>
      </Card>
      
      {/* Histórico de Comissões */}
      <Card>
        <CardHeader><CardTitle className="text-xl flex items-center"><DollarSign className="h-5 w-5 mr-2" /> Histórico de Comissões (Simulado)</CardTitle></CardHeader>
        <CardContent>
            {affiliateSales.length === 0 ? (
                <p className="text-muted-foreground">Nenhuma venda atribuída ao seu código ainda.</p>
            ) : (
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Pedido ID</TableHead>
                            <TableHead className="text-right">Valor Total</TableHead>
                            <TableHead className="text-right">Comissão ({commissionRate}%)</TableHead>
                            <TableHead>Data</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {affiliateSales.map((sale, index) => (
                            <TableRow key={index}>
                                <TableCell>{sale.orderId}...</TableCell>
                                <TableCell className="text-right">{formatMetical(sale.total)}</TableCell>
                                <TableCell className="text-right font-semibold text-green-600">{formatMetical(sale.commission)}</TableCell>
                                <TableCell>{sale.date}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ProfileAffiliate;
import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Button } from '@/components/ui/button';
import { Link, Navigate } from 'react-router-dom'; // Importando Navigate
import { Zap, Link as LinkIcon, Copy, DollarSign, TrendingUp, Users, Percent, RefreshCw, Send, Loader2, User, AlertTriangle, Tag } from 'lucide-react'; // Importando AlertTriangle e Tag
import { toast } from 'sonner';
import { formatMetical } from '@/lib/formatters';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/integrations/supabase/client';
import { Affiliate, AffiliateEarning, WithdrawRequest, UserProfile } from '@/types/data';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label'; // Importação garantida

// Tipo para o histórico de saques (WithdrawRequest)
type Payout = WithdrawRequest;

// Definição dos Níveis de Afiliado (Deve ser consistente com a lógica SQL)
const getAffiliateLevel = (salesCount: number) => {
    if (salesCount <= 5) return { name: 'Básico', rate: 0.10, color: 'bg-blue-500' };
    if (salesCount <= 20) return { name: 'Intermediário', rate: 0.15, color: 'bg-yellow-600' };
    return { name: 'Profissional', rate: 0.20, color: 'bg-green-600' };
};

const ProfileAffiliate: React.FC = () => {
  const { currentUser, affiliates, affiliateEarnings, withdrawRequests, users, userReferrals, refetchAllData } = useMarketplace();
  
  // Encontra o registro de afiliado do usuário logado
  const affiliateRecord = affiliates.find(a => a.user_id === currentUser?.auth_uid);
  
  const [isRequestingPayout, setIsRequestingPayout] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState(0);
  const [payoutMethod, setPayoutMethod] = useState<'mpesa' | 'emola'>('mpesa');
  
  // Estado para contagem correta de referidos (busca direta do banco)
  const [actualReferralCount, setActualReferralCount] = useState<number>(0);
  const [actualReferrals, setActualReferrals] = useState<UserProfile[]>([]);
  
  // Busca direta dos referidos do banco para garantir contagem correta
  const fetchActualReferrals = useCallback(async () => {
    if (!currentUser?.auth_uid || !affiliateRecord) {
      setActualReferralCount(0);
      setActualReferrals([]);
      return;
    }
    
    console.log(`[DEBUG] Buscando referidos para afiliado: ${currentUser.auth_uid}`);
    
    try {
      // Primeiro, tenta buscar usando a query direta (com RLS)
      const { data, error, count } = await supabase
        .from('users_profiles')
        .select('id, auth_uid, full_name, email, phone, role, avatar_url, payment_number, created_at, referrer_id', { count: 'exact' })
        .eq('referrer_id', currentUser.auth_uid)
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error("[DEBUG] Erro ao buscar referidos (query direta):", error);
        console.error("[DEBUG] Detalhes do erro:", {
          message: error.message,
          code: error.code,
          details: error.details,
          hint: error.hint
        });
        
        // Tenta usar uma função RPC como fallback
        try {
          const { data: rpcData, error: rpcError } = await supabase.rpc('get_affiliate_referrals', {
            p_affiliate_id: currentUser.auth_uid
          });
          
          if (!rpcError && rpcData) {
            console.log(`[DEBUG] Referidos encontrados via RPC: ${rpcData.length}`);
            setActualReferralCount(rpcData.length);
            setActualReferrals((rpcData || []) as UserProfile[]);
            return;
          } else {
            console.error("[DEBUG] Erro ao buscar via RPC:", rpcError);
          }
        } catch (rpcErr) {
          console.error("[DEBUG] Exceção ao tentar RPC:", rpcErr);
        }
        
        // Fallback para userReferrals se houver erro
        console.log(`[DEBUG] Usando fallback: ${userReferrals.length} referidos`);
        setActualReferralCount(userReferrals.length);
        setActualReferrals(userReferrals);
      } else {
        const referralCount = data?.length || 0;
        const exactCount = count || referralCount;
        console.log(`[DEBUG] Referidos encontrados: ${referralCount} (count exato: ${exactCount})`);
        console.log(`[DEBUG] Dados retornados:`, data?.slice(0, 3)); // Log dos primeiros 3 para debug
        
        setActualReferralCount(exactCount);
        setActualReferrals((data || []) as UserProfile[]);
      }
    } catch (error) {
      console.error("[DEBUG] Exceção ao buscar referidos:", error);
      // Fallback para userReferrals se houver erro
      setActualReferralCount(userReferrals.length);
      setActualReferrals(userReferrals);
    }
  }, [currentUser?.auth_uid, affiliateRecord, userReferrals]);

  useEffect(() => {
    fetchActualReferrals();
  }, [fetchActualReferrals]);

  // --- Lógica de Cálculo de Saldo e Vendas (REAL) ---
  const { totalCommission, availableBalance, pendingCommission, currentLevel, currentRatePercent, totalSalesCount } = useMemo(() => {
    if (!currentUser?.auth_uid || !affiliateRecord) return { 
        totalCommission: 0, 
        availableBalance: 0, 
        pendingCommission: 0, 
        currentLevel: { name: 'N/A', rate: 0, color: 'bg-gray-500' },
        currentRatePercent: '0',
        totalSalesCount: 0,
    };
    
    // Dados do registro de afiliado
    // Usa o número REAL de ganhos (affiliateEarnings.length) em vez de sales_count que pode estar desatualizado
    const totalSalesCount = affiliateEarnings.length; // Número real de vendas com comissão registrada
    const currentLevel = getAffiliateLevel(totalSalesCount);
    const currentRatePercent = (currentLevel.rate * 100).toFixed(0);
    
    // 1. Total Ganho (Comissões Pendentes + Pagas)
    const totalComm = affiliateEarnings.reduce((sum, earning) => sum + earning.amount_earned, 0);
    
    // 2. Saques Processados (Reduzidos do saldo)
    const processedPayouts = withdrawRequests
        .filter(p => p.status === 'paid')
        .reduce((sum, p) => sum + p.amount, 0);
        
    // 3. Saques Pendentes (Não podem ser sacados novamente)
    const pendingPayouts = withdrawRequests
        .filter(p => p.status === 'pending')
        .reduce((sum, p) => sum + p.amount, 0);
        
    // 4. Comissão Pendente (Ainda não sacada)
    const pendingComm = affiliateEarnings.filter(e => e.status === 'pending').reduce((sum, e) => sum + e.amount_earned, 0);
    
    // 5. Saldo Disponível (Total Ganho - Saques Processados - Saques Pendentes)
    const availableBalance = Math.max(0, totalComm - processedPayouts - pendingPayouts);
    
    return { 
        totalCommission: totalComm, 
        availableBalance: availableBalance, 
        pendingCommission: pendingComm,
        currentLevel,
        currentRatePercent,
        totalSalesCount,
    };
  }, [affiliateEarnings, withdrawRequests, currentUser?.auth_uid, affiliateRecord]);
  
  // --- Ação de Saque ---
  const handleRequestPayout = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!currentUser?.auth_uid || !currentUser.payment_number) {
          toast.error("Dados de perfil incompletos. Verifique seu número de pagamento no Perfil.");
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
              .from('withdraw_requests')
              .insert({
                  user_id: currentUser.auth_uid,
                  amount: payoutAmount,
                  method: payoutMethod,
                  wallet_number: currentUser.payment_number,
                  status: 'pending',
              });
              
          if (error) throw new Error(error.message);
          
          toast.dismiss(loadingToastId);
          toast.success(`Saque de ${formatMetical(payoutAmount)} solicitado com sucesso!`);
          setPayoutAmount(0);
          refetchAllData(); // Atualiza o saldo e a lista de saques
          
      } catch (error) {
          toast.dismiss(loadingToastId);
          toast.error("Erro ao solicitar saque: " + (error as Error).message);
      } finally {
          setIsRequestingPayout(false);
      }
  };
  
  if (!currentUser) return null; // Should be protected by ProfilePage
  
  // Se o usuário não tiver um registro de afiliado, redireciona ou mostra erro
  if (!affiliateRecord) {
      return (
          <Card className="p-6 text-center space-y-4">
              <AlertTriangle className="h-10 w-10 text-destructive mx-auto" />
              <CardTitle>Acesso Negado</CardTitle>
              <CardContent>
                  <p className="text-muted-foreground">Você não está registrado como afiliado. Se você se cadastrou como afiliado, entre em contato com o suporte.</p>
                  <Link to="/profile">
                      <Button className="mt-4">Voltar ao Perfil</Button>
                  </Link>
              </CardContent>
          </Card>
      );
  }
  
  // Usamos o cupom do afiliado (novo sistema baseado em cupons)
  const affiliateCoupon = affiliateRecord.coupons?.code || affiliateRecord.code; // Fallback para código se cupom não existir
  const affiliateCode = affiliateRecord.code; // Código do afiliado para o link
  const commissionRate = affiliateRecord.coupons?.discount_value || (affiliateRecord.commission_rate * 100);
  
  // Gera o link completo de afiliado com cupom
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const affiliateLink = `${baseUrl}/signup?ref=${affiliateCode}&coupon=${affiliateCoupon}`;
  const affiliateLinkWithCoupon = `${affiliateCoupon}\n\nLink: ${affiliateLink}`;
  
  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copiado para a área de transferência!`);
  };
  
  const handleCopyCouponWithLink = () => {
    navigator.clipboard.writeText(affiliateLinkWithCoupon);
    toast.success('Cupom e link copiados para a área de transferência!');
  };
  
  const handleCopyLink = () => {
    navigator.clipboard.writeText(affiliateLink);
    toast.success('Link de afiliado copiado para a área de transferência!');
  };
  
  const getPayoutStatusBadge = (status: Payout['status']) => {
    switch (status) {
        case 'paid':
            return <Badge className="bg-green-500 hover:bg-green-500/90">Pago</Badge>;
        case 'pending':
            return <Badge variant="secondary" className="bg-yellow-500 hover:bg-yellow-500/90 text-black">Pendente</Badge>;
        case 'failed':
            return <Badge variant="destructive">Falhou</Badge>;
        default:
            return <Badge variant="outline">N/A</Badge>;
    }
  };
  
  const getEarningStatusBadge = (status: AffiliateEarning['status']) => {
    switch (status) {
        case 'paid':
            return <Badge className="bg-green-500 hover:bg-green-500/90">Pago</Badge>;
        case 'pending':
            return <Badge variant="secondary" className="bg-yellow-500 hover:bg-yellow-500/90 text-black">Pendente</Badge>;
        default:
            return <Badge variant="outline">N/A</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold flex items-center">
          <Zap className="h-7 w-7 mr-3 text-primary" /> Painel de Afiliado
        </h2>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={async () => {
            await refetchAllData();
            await fetchActualReferrals();
          }}
          className="flex items-center gap-2"
        >
          <RefreshCw className="h-4 w-4" />
          Atualizar Dados
        </Button>
      </div>
      
      {/* Estatísticas */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Seu Cupom de Afiliado</CardTitle>
            <Tag className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold flex items-center justify-between font-mono">
                {affiliateCoupon}
                <Button size="icon" variant="ghost" onClick={handleCopyCouponWithLink} title="Copiar cupom e link">
                    <Copy className="h-4 w-4" />
                </Button>
            </div>
            <div className="text-xs text-muted-foreground flex items-center gap-2 mt-2">
              <span>Taxa de Comissão:</span>
              <Badge className={currentLevel.color}>{commissionRate}%</Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-2">Compartilhe este cupom com seus clientes!</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Seu Link de Afiliado</CardTitle>
            <LinkIcon className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-sm font-mono break-all flex items-center justify-between gap-2">
                <span className="truncate">{affiliateLink}</span>
                <Button size="icon" variant="ghost" onClick={handleCopyLink} title="Copiar link">
                    <Copy className="h-4 w-4 flex-shrink-0" />
                </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">Compartilhe este link para que pessoas se cadastrem e usem seu cupom automaticamente!</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Vendas Acumuladas</CardTitle>
            <TrendingUp className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalSalesCount}</div>
            <p className="text-xs text-muted-foreground">Próxima taxa: {currentLevel.rate === 0.20 ? 'Máxima' : `${((currentLevel.rate * 100) + 5)}%`}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Usuários Referidos</CardTitle>
            <Users className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-500">{actualReferralCount}</div>
            <p className="text-xs text-muted-foreground">Cadastrados pelo seu link</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Comissão Total</CardTitle>
            <DollarSign className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-500">{formatMetical(totalCommission)}</div>
            <p className="text-xs text-muted-foreground">Taxa atual: {currentRatePercent}%</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Saldo Disponível</CardTitle>
            <DollarSign className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatMetical(availableBalance)}</div>
            <p className="text-xs text-muted-foreground">{formatMetical(pendingCommission)} pendente de saque.</p>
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
                <div className="grid sm:grid-cols-3 gap-4">
                    <div className="space-y-2 sm:col-span-2">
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
                    <div className="space-y-2">
                        <Label htmlFor="payoutMethod">Método</Label>
                        <Select 
                            value={payoutMethod} 
                            onValueChange={(value) => setPayoutMethod(value as 'mpesa' | 'emola')}
                            disabled={isRequestingPayout || !currentUser?.payment_number}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Método" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="mpesa">M-Pesa</SelectItem>
                                <SelectItem value="emola">e-Mola</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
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
            {withdrawRequests.length === 0 ? (
                <p className="text-muted-foreground text-sm">Nenhuma solicitação de saque registrada.</p>
            ) : (
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Data</TableHead>
                            <TableHead>Método</TableHead>
                            <TableHead className="text-right">Valor</TableHead>
                            <TableHead className="text-center">Status</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {withdrawRequests.map((payout) => (
                            <TableRow key={payout.id}>
                                <TableCell>{new Date(payout.created_at).toLocaleDateString()}</TableCell>
                                <TableCell>{payout.method}</TableCell>
                                <TableCell className="text-right font-semibold">{formatMetical(payout.amount)}</TableCell>
                                <TableCell className="text-center">{getPayoutStatusBadge(payout.status)}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            )}
        </CardContent>
      </Card>
      
      {/* Histórico de Ganhos */}
      <Card>
        <CardHeader>
            <div className="flex items-center justify-between">
                <CardTitle className="text-xl flex items-center">
                    <DollarSign className="h-5 w-5 mr-2" /> Histórico de Ganhos
                </CardTitle>
                <div className="text-sm text-muted-foreground">
                    Total: {affiliateEarnings.length} {affiliateEarnings.length === 1 ? 'ganho' : 'ganhos'}
                </div>
            </div>
        </CardHeader>
        <CardContent>
            {affiliateEarnings.length === 0 ? (
                <div className="text-center py-8">
                    <DollarSign className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                    <p className="text-muted-foreground font-medium">Nenhum ganho registrado ainda</p>
                    <p className="text-sm text-muted-foreground mt-2">Compartilhe seu link de afiliado para começar a ganhar comissões!</p>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Comprador</TableHead>
                                <TableHead>Pedido ID</TableHead>
                                <TableHead className="text-right">Valor do Pedido</TableHead>
                                <TableHead className="text-right">Sua Comissão</TableHead>
                                <TableHead className="text-right">Taxa Aplicada</TableHead>
                                <TableHead>Data da Venda</TableHead>
                                <TableHead className="text-center">Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {affiliateEarnings.map((earning) => {
                                // Calcula a taxa de comissão aplicada para esta venda específica
                                const orderTotal = earning.orders?.total || 0;
                                const commissionRate = orderTotal > 0 ? earning.amount_earned / orderTotal : 0;
                                const commissionRatePercent = (commissionRate * 100).toFixed(1);
                                
                                return (
                                    <TableRow key={earning.id}>
                                        <TableCell className="font-medium">
                                            {earning.buyer_profile?.full_name || 'N/A'}
                                        </TableCell>
                                        <TableCell className="font-mono text-sm">
                                            {earning.order_id.substring(0, 8)}...
                                        </TableCell>
                                        <TableCell className="text-right font-medium">
                                            {formatMetical(orderTotal)}
                                        </TableCell>
                                        <TableCell className="text-right font-semibold text-green-600">
                                            {formatMetical(earning.amount_earned)}
                                        </TableCell>
                                        <TableCell className="text-right text-muted-foreground">
                                            {commissionRatePercent}%
                                        </TableCell>
                                        <TableCell>{new Date(earning.created_at).toLocaleDateString('pt-BR', { 
                                            day: '2-digit', 
                                            month: '2-digit', 
                                            year: 'numeric' 
                                        })}</TableCell>
                                        <TableCell className="text-center">{getEarningStatusBadge(earning.status)}</TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </div>
            )}
        </CardContent>
      </Card>
      
      {/* Lista de Convidados */}
      <Card>
        <CardHeader>
            <div className="flex items-center justify-between">
                <CardTitle className="text-xl flex items-center">
                    <User className="h-5 w-5 mr-2" /> Usuários Cadastrados pelo seu Link
                </CardTitle>
                <Badge variant="secondary" className="text-lg px-3 py-1">
                    {actualReferralCount} {actualReferralCount === 1 ? 'usuário' : 'usuários'}
                </Badge>
            </div>
        </CardHeader>
        <CardContent>
            {actualReferralCount === 0 ? (
                <div className="text-center py-8">
                    <Users className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                    <p className="text-muted-foreground font-medium">Nenhum usuário se registrou ainda</p>
                    <p className="text-sm text-muted-foreground mt-2">Compartilhe seu link de afiliado para que pessoas se cadastrem pelo seu link!</p>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Nome</TableHead>
                                <TableHead>E-mail</TableHead>
                                <TableHead>Data de Registro</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {actualReferrals.map((user) => (
                                <TableRow key={user.id}>
                                    <TableCell className="font-medium">{user.full_name}</TableCell>
                                    <TableCell>{user.email}</TableCell>
                                    <TableCell>{new Date(user.created_at).toLocaleDateString('pt-BR', { 
                                        day: '2-digit', 
                                        month: '2-digit', 
                                        year: 'numeric' 
                                    })}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ProfileAffiliate;
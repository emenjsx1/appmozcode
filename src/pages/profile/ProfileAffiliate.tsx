import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Button } from '@/components/ui/button';
import { Link, Navigate } from 'react-router-dom'; // Importando Navigate
import { Zap, Link as LinkIcon, Copy, DollarSign, TrendingUp, Users, Percent, RefreshCw, Send, Loader2, User, AlertTriangle } from 'lucide-react'; // Importando AlertTriangle
import { toast } from 'sonner';
import { formatMetical } from '@/lib/formatters';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/integrations/supabase/client';
import { Affiliate, AffiliateEarning, WithdrawRequest } from '@/types/data';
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
  const { currentUser, affiliates, affiliateEarnings, withdrawRequests, users, refetchAllData } = useMarketplace();
  
  // Encontra o registro de afiliado do usuário logado
  const affiliateRecord = affiliates.find(a => a.user_id === currentUser?.auth_uid);
  
  const [isRequestingPayout, setIsRequestingPayout] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState(0);
  const [payoutMethod, setPayoutMethod] = useState<'mpesa' | 'emola'>('mpesa');

  // --- Lógica de Cálculo de Saldo e Vendas (REAL) ---
  const { totalCommission, availableBalance, pendingCommission, registeredReferrals, currentLevel, currentRatePercent, totalSalesCount } = useMemo(() => {
    if (!currentUser?.auth_uid || !affiliateRecord) return { 
        totalCommission: 0, 
        availableBalance: 0, 
        pendingCommission: 0, 
        registeredReferrals: [],
        currentLevel: { name: 'N/A', rate: 0, color: 'bg-gray-500' },
        currentRatePercent: '0',
        totalSalesCount: 0,
    };
    
    // Dados do registro de afiliado
    const totalSalesCount = affiliateRecord.sales_count;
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
    
    // 6. Convidados Registrados
    const registeredReferrals = users.filter(u => u.referrer_id === currentUser.auth_uid);
    
    return { 
        totalCommission: totalComm, 
        availableBalance: availableBalance, 
        pendingCommission: pendingComm,
        registeredReferrals: registeredReferrals,
        currentLevel,
        currentRatePercent,
        totalSalesCount,
    };
  }, [affiliateEarnings, withdrawRequests, currentUser?.auth_uid, users, affiliateRecord]);
  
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
  
  // Usamos o código amigável do registro de afiliado
  const affiliateCode = affiliateRecord.code; 
  
  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copiado para a área de transferência!`);
  };
  
  // Geração de Links de Afiliado
  const generateAffiliateLink = () => {
    // O link agora aponta diretamente para a página de login/cadastro
    const baseUrl = "https://mozcodes.space"; 
    return `${baseUrl}/login?ref=${affiliateCode}`;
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
      <h2 className="text-3xl font-bold flex items-center">
        <Zap className="h-7 w-7 mr-3 text-primary" /> Painel de Afiliado
      </h2>
      
      {/* Estatísticas */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Seu Código de Afiliado</CardTitle>
            <LinkIcon className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold flex items-center justify-between">
                {affiliateCode}
                <Button size="icon" variant="ghost" onClick={() => handleCopy(generateAffiliateLink(), 'Link de Convite')}>
                    <Copy className="h-4 w-4" />
                </Button>
            </div>
            <p className="text-xs text-muted-foreground">Nível: <Badge className={currentLevel.color}>{currentLevel.name}</Badge></p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Vendas Acumuladas</CardTitle>
            <TrendingUp className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalSalesCount}</div>
            <p className="text-xs text-muted-foreground">Próxima taxa: {currentLevel.rate === 0.20 ? 'Máxima' : `${(currentLevel.rate + 0.05) * 100}%`}</p>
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
        <CardHeader><CardTitle className="text-xl flex items-center"><DollarSign className="h-5 w-5 mr-2" /> Histórico de Ganhos</CardTitle></CardHeader>
        <CardContent>
            {affiliateEarnings.length === 0 ? (
                <p className="text-muted-foreground">Nenhum ganho registrado ainda. Compartilhe seu link!</p>
            ) : (
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Comprador</TableHead>
                                <TableHead>Pedido ID</TableHead>
                                <TableHead className="text-right">Valor Pedido</TableHead>
                                <TableHead className="text-right">Comissão</TableHead>
                                <TableHead>Data</TableHead>
                                <TableHead className="text-center">Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {affiliateEarnings.map((earning) => {
                                // Calcula a taxa de comissão aplicada para esta venda específica
                                const commissionRate = earning.amount_earned / (earning.orders?.total || 1);
                                const commissionRatePercent = (commissionRate * 100).toFixed(0);
                                
                                return (
                                    <TableRow key={earning.id}>
                                        <TableCell>{earning.buyer_id?.full_name || 'N/A'}</TableCell>
                                        <TableCell>{earning.order_id.substring(0, 8)}...</TableCell>
                                        <TableCell className="text-right">{formatMetical(earning.orders?.total || 0)}</TableCell>
                                        <TableCell className="text-right font-semibold text-green-600">
                                            {formatMetical(earning.amount_earned)} ({commissionRatePercent}%)
                                        </TableCell>
                                        <TableCell>{new Date(earning.created_at).toLocaleDateString()}</TableCell>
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
        <CardHeader><CardTitle className="text-xl flex items-center"><User className="h-5 w-5 mr-2" /> Usuários Cadastrados pelo seu Link ({registeredReferrals.length})</CardTitle></CardHeader>
        <CardContent>
            {registeredReferrals.length === 0 ? (
                <p className="text-muted-foreground">Nenhum usuário se registrou usando seu link ainda.</p>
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
                            {registeredReferrals.map((user) => (
                                <TableRow key={user.id}>
                                    <TableCell>{user.full_name}</TableCell>
                                    <TableCell>{user.email}</TableCell>
                                    <TableCell>{new Date(user.created_at).toLocaleDateString()}</TableCell>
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
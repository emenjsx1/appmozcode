import React, { useState, useEffect, useMemo } from 'react';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Zap, DollarSign, Users, Plus, Loader2, Edit } from 'lucide-react';
import { Affiliate, Order } from '@/types/data';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { formatMetical } from '@/lib/formatters';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// Definição dos Níveis de Afiliado
const getAffiliateLevel = (salesCount: number) => {
    if (salesCount <= 5) return { name: 'Básico', rate: 0.10, color: 'bg-blue-500' };
    if (salesCount <= 20) return { name: 'Intermediário', rate: 0.15, color: 'bg-yellow-600' };
    return { name: 'Profissional', rate: 0.20, color: 'bg-green-600' };
};

interface AffiliateWithUser extends Affiliate {
    user?: { full_name: string; email: string };
}

// Manual Commission Assignment Modal
interface ManualCommissionModalProps {
    affiliate: AffiliateWithUser | null;
    orders: Order[];
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

const ManualCommissionModal: React.FC<ManualCommissionModalProps> = ({ affiliate, orders, isOpen, onClose, onSuccess }) => {
    const [selectedOrderId, setSelectedOrderId] = useState<string>('');
    const [commissionAmount, setCommissionAmount] = useState<number>(0);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (selectedOrderId && affiliate) {
            const order = orders.find(o => o.id === selectedOrderId);
            if (order) {
                const level = getAffiliateLevel(affiliate.sales_count);
                const calculatedAmount = order.total * level.rate;
                setCommissionAmount(calculatedAmount);
            }
        }
    }, [selectedOrderId, affiliate, orders]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!affiliate || !selectedOrderId || commissionAmount <= 0) {
            toast.error('Preencha todos os campos corretamente.');
            return;
        }

        setIsSubmitting(true);
        try {
            // 1. Verifica se já existe uma comissão para este pedido
            const { data: existingEarning } = await supabase
                .from('affiliate_earnings')
                .select('id')
                .eq('order_id', selectedOrderId)
                .eq('referrer_id', affiliate.user_id)
                .single();

            if (existingEarning) {
                toast.info('Já existe uma comissão registrada para este pedido. Verifique o dashboard do afiliado para ver a comissão existente.');
                setIsSubmitting(false);
                // Still call onSuccess to refresh data in case it's not showing
                onSuccess();
                return;
            }

            // 2. Busca o buyer_id do pedido
            const selectedOrder = orders.find(o => o.id === selectedOrderId);
            if (!selectedOrder) {
                toast.error('Pedido não encontrado.');
                return;
            }

            // 3. Cria o registro de ganho
            const { error: earningsError } = await supabase
                .from('affiliate_earnings')
                .insert({
                    referrer_id: affiliate.user_id,
                    buyer_id: selectedOrder.user_id,
                    order_id: selectedOrderId,
                    amount_earned: commissionAmount,
                    status: 'pending',
                });

            if (earningsError) throw earningsError;

            // 4. Atualiza o sales_count do afiliado
            const { error: updateError } = await supabase
                .from('affiliates')
                .update({ sales_count: affiliate.sales_count + 1 })
                .eq('id', affiliate.id);

            if (updateError) {
                console.error('Erro ao atualizar sales_count:', updateError);
                toast.warning('Comissão criada, mas houve erro ao atualizar contador de vendas.');
            }

            toast.success('Comissão atribuída manualmente com sucesso! A comissão aparecerá no dashboard do afiliado.');
            
            // Aguarda um pouco antes de fechar para garantir que o refetch aconteceu
            await new Promise(resolve => setTimeout(resolve, 500));
            
            onSuccess();
            onClose();
            setSelectedOrderId('');
            setCommissionAmount(0);
        } catch (error) {
            console.error('Erro ao criar comissão manual:', error);
            toast.error('Erro ao criar comissão: ' + (error as Error).message);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!affiliate) return null;

    const level = getAffiliateLevel(affiliate.sales_count);
    const availableOrders = orders.filter(o => 
        // Only show orders that don't already have a commission for this affiliate
        !o.user_id || true // We'll check on submit
    );

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Atribuir Comissão Manualmente</DialogTitle>
                    <DialogDescription>
                        Atribua uma comissão manualmente para o afiliado {affiliate.user?.full_name || affiliate.code}.
                        Use isso quando um pedido foi feito mas a comissão não foi registrada automaticamente.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label>Afiliado</Label>
                        <div className="p-3 bg-muted rounded-md space-y-2">
                            <p className="font-medium">{affiliate.user?.full_name || 'N/A'}</p>
                            <p className="text-sm text-muted-foreground">Código: {affiliate.code}</p>
                            <div className="text-sm text-muted-foreground flex items-center gap-2">
                                <span>Nível:</span>
                                <Badge className={level.color}>{level.name}</Badge>
                                <span>({level.rate * 100}%)</span>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="order-select">Pedido</Label>
                        <Select 
                            value={selectedOrderId} 
                            onValueChange={setSelectedOrderId}
                            disabled={isSubmitting}
                        >
                            <SelectTrigger id="order-select">
                                <SelectValue placeholder="Selecione um pedido" />
                            </SelectTrigger>
                            <SelectContent>
                                {availableOrders.map(order => (
                                    <SelectItem key={order.id} value={order.id}>
                                        {order.id.substring(0, 8)}... - {formatMetical(order.total)} - {new Date(order.created_at).toLocaleDateString()}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground">
                            Total de pedidos disponíveis: {availableOrders.length}
                        </p>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="commission-amount">Valor da Comissão (MT)</Label>
                        <Input
                            id="commission-amount"
                            type="number"
                            step="0.01"
                            min="0"
                            value={commissionAmount || ''}
                            onChange={(e) => setCommissionAmount(parseFloat(e.target.value) || 0)}
                            disabled={isSubmitting}
                            required
                        />
                        <p className="text-xs text-muted-foreground">
                            Taxa calculada: {level.rate * 100}% (você pode ajustar manualmente)
                        </p>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
                            Cancelar
                        </Button>
                        <Button type="submit" disabled={isSubmitting || !selectedOrderId || commissionAmount <= 0}>
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Processando...
                                </>
                            ) : (
                                <>
                                    <Plus className="mr-2 h-4 w-4" />
                                    Atribuir Comissão
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};

const AdminAffiliates: React.FC = () => {
    const { affiliates, adminOrders, refetchAllData } = useMarketplace();
    const [affiliateUsers, setAffiliateUsers] = useState<Record<string, { full_name: string; email: string }>>({});
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedAffiliate, setSelectedAffiliate] = useState<AffiliateWithUser | null>(null);

    // Fetch all user profiles for affiliates and count referrals
    const [referralCounts, setReferralCounts] = useState<Record<string, number>>({});
    
    useEffect(() => {
        const fetchAffiliateData = async () => {
            if (affiliates.length === 0) return;
            
            const affiliateUserIds = affiliates.map(a => a.user_id);
            
            // Fetch affiliate user profiles
            const { data: affiliateProfiles, error: profilesError } = await supabase
                .from('users_profiles')
                .select('auth_uid, full_name, email')
                .in('auth_uid', affiliateUserIds);
                
            if (!profilesError && affiliateProfiles) {
                const userMap: Record<string, { full_name: string; email: string }> = {};
                affiliateProfiles.forEach(user => {
                    userMap[user.auth_uid] = { full_name: user.full_name, email: user.email };
                });
                setAffiliateUsers(userMap);
            }
            
            // Fetch referral counts for each affiliate
            const { data: allUsers, error: usersError } = await supabase
                .from('users_profiles')
                .select('referrer_id')
                .in('referrer_id', affiliateUserIds);
                
            if (!usersError && allUsers) {
                const counts: Record<string, number> = {};
                affiliateUserIds.forEach(affiliateId => {
                    counts[affiliateId] = allUsers.filter(u => u.referrer_id === affiliateId).length;
                });
                setReferralCounts(counts);
            }
        };
        
        fetchAffiliateData();
    }, [affiliates]);

    // Combine affiliates with user data
    const affiliatesWithUsers = useMemo(() => {
        return affiliates.map(affiliate => ({
            ...affiliate,
            user: affiliateUsers[affiliate.user_id] || { full_name: 'N/A', email: 'N/A' }
        })) as AffiliateWithUser[];
    }, [affiliates, affiliateUsers]);

    const handleOpenModal = (affiliate: AffiliateWithUser) => {
        setSelectedAffiliate(affiliate);
        setIsModalOpen(true);
    };

    const handleModalSuccess = async () => {
        // Refetch all data to ensure everything is updated
        await refetchAllData();
        // Toast will be shown by the modal itself
    };

    // Total statistics
    const totalAffiliates = affiliates.length;
    const totalSales = affiliates.reduce((sum, a) => sum + a.sales_count, 0);
    const totalReferrals = Object.values(referralCounts).reduce((sum, count) => sum + count, 0);
    const activeAffiliates = affiliates.filter(a => a.is_active).length;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold flex items-center">
                    <Zap className="h-7 w-7 mr-3 text-primary" /> Gerenciar Afiliados
                </h2>
            </div>

            {/* Statistics Cards */}
            <div className="grid gap-4 md:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total de Afiliados</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{totalAffiliates}</div>
                        <p className="text-xs text-muted-foreground">
                            {activeAffiliates} ativos
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total de Vendas</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{totalSales}</div>
                        <p className="text-xs text-muted-foreground">
                            Vendas acumuladas
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total de Usuários Referidos</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{totalReferrals}</div>
                        <p className="text-xs text-muted-foreground">
                            Cadastros por links
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Pedidos Disponíveis</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{adminOrders.length}</div>
                        <p className="text-xs text-muted-foreground">
                            Para atribuição manual
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Affiliates Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Lista de Afiliados</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Nome</TableHead>
                                    <TableHead>E-mail</TableHead>
                                    <TableHead>Código</TableHead>
                                    <TableHead>Nível</TableHead>
                                    <TableHead>Vendas</TableHead>
                                    <TableHead>Usuários</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Ações</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {affiliatesWithUsers.map((affiliate) => {
                                    const level = getAffiliateLevel(affiliate.sales_count);
                                    return (
                                        <TableRow key={affiliate.id}>
                                            <TableCell className="font-medium">
                                                {affiliate.user?.full_name || 'N/A'}
                                            </TableCell>
                                            <TableCell>{affiliate.user?.email || 'N/A'}</TableCell>
                                            <TableCell className="font-mono text-sm">
                                                {affiliate.code}
                                            </TableCell>
                                            <TableCell>
                                                <Badge className={level.color}>{level.name}</Badge>
                                            </TableCell>
                                            <TableCell className="font-semibold">{affiliate.sales_count}</TableCell>
                                            <TableCell className="font-semibold text-primary">{referralCounts[affiliate.user_id] || 0}</TableCell>
                                            <TableCell>
                                                <Badge variant={affiliate.is_active ? 'default' : 'secondary'}>
                                                    {affiliate.is_active ? 'Ativo' : 'Inativo'}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => handleOpenModal(affiliate)}
                                                >
                                                    <Plus className="h-4 w-4 mr-2" />
                                                    Comissão Manual
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            <ManualCommissionModal
                affiliate={selectedAffiliate}
                orders={adminOrders}
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSuccess={handleModalSuccess}
            />
        </div>
    );
};

export default AdminAffiliates;

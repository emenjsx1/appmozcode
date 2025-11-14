import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { Zap, Link as LinkIcon, Copy, DollarSign, TrendingUp, Package } from 'lucide-react';
import { toast } from 'sonner';
import { formatMetical } from '@/lib/formatters';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';

const ProfileAffiliate: React.FC = () => {
  const { currentUser, affiliates, products, orders } = useMarketplace();
  
  // Encontra o registro de afiliado do usuário logado
  const affiliateRecord = affiliates.find(a => a.user_id === currentUser?.auth_uid);
  
  // Simulação de comissões e vendas
  const affiliateSales = useMemo(() => {
    if (!affiliateRecord) return [];
    
    // Na vida real, orders precisaria de um campo 'affiliate_code'
    // Aqui, simulamos que 10% dos pedidos são atribuídos a este afiliado para fins de demonstração.
    const simulatedSales = orders.filter(order => order.status === 'Completed' && Math.random() < 0.1);
    
    return simulatedSales.map(order => {
        const commissionRate = affiliateRecord.commission_rate;
        const commission = order.total * commissionRate;
        return {
            orderId: order.id.substring(0, 8),
            total: order.total,
            commission: commission,
            date: new Date(order.created_at).toLocaleDateString(),
        };
    });
  }, [orders, affiliateRecord]);
  
  const totalCommission = affiliateSales.reduce((sum, sale) => sum + sale.commission, 0);
  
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
            <p className="text-xs text-muted-foreground">Use este código em seus links (utm_source).</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Comissão Padrão</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-500">{commissionRate}%</div>
            <p className="text-xs text-muted-foreground">Taxa de comissão por venda.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Comissão Total (Simulada)</CardTitle>
            <DollarSign className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatMetical(totalCommission)}</div>
            <p className="text-xs text-muted-foreground">{affiliateSales.length} vendas atribuídas.</p>
          </CardContent>
        </Card>
      </div>
      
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
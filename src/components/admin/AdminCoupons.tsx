import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PlusCircle, Edit, Trash2, Tag, DollarSign, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { formatMetical } from '@/lib/formatters';
import { Coupon } from '@/types/data';
import { supabase } from '@/integrations/supabase/client';
import CouponForm from './CouponForm';
import { format, isPast } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const getStatusBadge = (coupon: Coupon) => {
  if (!coupon.is_active) {
    return <Badge variant="destructive">Inativo</Badge>;
  }
  if (coupon.expiry_date && isPast(new Date(coupon.expiry_date))) {
    return <Badge variant="destructive">Expirado</Badge>;
  }
  if (coupon.max_uses !== null && coupon.current_uses >= coupon.max_uses) {
    return <Badge variant="destructive">Esgotado</Badge>;
  }
  return <Badge className="bg-green-500 hover:bg-green-500/90">Ativo</Badge>;
};

const AdminCoupons: React.FC = () => {
  const { coupons, refetchAllData } = useMarketplace();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCoupon, setSelectedCoupon] = useState<Coupon | undefined>(undefined);

  const handleAdd = () => {
    setSelectedCoupon(undefined);
    setIsModalOpen(true);
  };

  const handleEdit = (coupon: Coupon) => {
    setSelectedCoupon(coupon);
    setIsModalOpen(true);
  };

  const handleRemove = async (couponId: string, code: string) => {
    if (!window.confirm(`Tem certeza que deseja remover o cupom ${code}?`)) {
      return;
    }
    
    const loadingToastId = toast.loading(`Removendo cupom ${code}...`);
    
    try {
      const { error } = await supabase
        .from('coupons')
        .delete()
        .eq('id', couponId);

      if (error) throw new Error(error.message);

      toast.dismiss(loadingToastId);
      toast.success(`Cupom ${code} removido.`);
      refetchAllData();
      
    } catch (error) {
      toast.dismiss(loadingToastId);
      toast.error("Erro ao remover cupom: " + (error as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold flex items-center">
            <Tag className="h-7 w-7 mr-3" /> Gerenciamento de Cupons
        </h2>
        <Button onClick={handleAdd} className="rounded-2xl">
          <PlusCircle className="mr-2 h-4 w-4" /> Criar Novo Cupom
        </Button>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>Lista de Cupons ({coupons.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {coupons.length === 0 ? (
            <p className="text-muted-foreground">Nenhum cupom de desconto cadastrado.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Código</TableHead>
                    <TableHead>Desconto</TableHead>
                    <TableHead>Uso</TableHead>
                    <TableHead>Mínimo</TableHead>
                    <TableHead>Expiração</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {coupons.map((coupon) => (
                    <TableRow key={coupon.id}>
                      <TableCell className="font-mono font-semibold">{coupon.code}</TableCell>
                      <TableCell>
                        {coupon.discount_type === 'percentage' 
                            ? `${coupon.discount_value}%` 
                            : formatMetical(coupon.discount_value)}
                      </TableCell>
                      <TableCell>{coupon.current_uses} / {coupon.max_uses || '∞'}</TableCell>
                      <TableCell>{formatMetical(coupon.min_purchase)}</TableCell>
                      <TableCell>
                        {coupon.expiry_date 
                            ? format(new Date(coupon.expiry_date), 'dd/MM/yyyy', { locale: ptBR }) 
                            : 'Nunca Expira'}
                      </TableCell>
                      <TableCell className="text-center">
                        {getStatusBadge(coupon)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end space-x-2">
                          <Button variant="outline" size="icon" onClick={() => handleEdit(coupon)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="destructive" size="icon" onClick={() => handleRemove(coupon.id, coupon.code)}>
                            <Trash2 className="h-4 w-4" />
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
      
      <CouponForm
        coupon={selectedCoupon}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
};

export default AdminCoupons;
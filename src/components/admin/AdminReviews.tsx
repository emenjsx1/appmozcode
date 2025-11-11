import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Check, X, Star } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';

const AdminReviews = () => {
  const { reviews, products, refetchAllData } = useMarketplace();
  const queryClient = useQueryClient();

  const getProductName = (productId: string) => {
    return products.find(p => p.id === productId)?.title || 'Produto Desconhecido';
  };

  const handleUpdateStatus = async (reviewId: string, newStatus: 'Approved' | 'Rejected') => {
    const loadingToastId = toast.loading(`Atualizando review...`);
    
    try {
      const { error } = await supabase
        .from('reviews')
        .update({ status: newStatus })
        .eq('id', reviewId);

      if (error) throw new Error(error.message);

      toast.dismiss(loadingToastId);
      toast.success(`Review ${reviewId.substring(0, 8)} ${newStatus === 'Approved' ? 'aprovado' : 'rejeitado'}.`);
      refetchAllData();
      
    } catch (error) {
      toast.dismiss(loadingToastId);
      toast.error("Erro ao atualizar review: " + (error as Error).message);
    }
  };

  const pendingReviews = reviews.filter(r => r.status === 'Pending');
  const approvedReviews = reviews.filter(r => r.status === 'Approved');

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold">Gerenciamento de Reviews</h2>
      
      {/* Reviews Pendentes */}
      <Card>
        <CardHeader>
          <CardTitle>Reviews Pendentes ({pendingReviews.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {pendingReviews.length === 0 ? (
            <p className="text-muted-foreground">Nenhum review pendente de aprovação.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Produto</TableHead>
                    <TableHead>Usuário</TableHead>
                    <TableHead>Nota</TableHead>
                    <TableHead>Comentário</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingReviews.map((review) => (
                    <TableRow key={review.id}>
                      <TableCell className="font-medium">{getProductName(review.product_id)}</TableCell>
                      <TableCell>{review.users_profiles?.full_name || 'Usuário Desconhecido'}</TableCell>
                      <TableCell>
                        <div className="flex items-center">
                          {review.rating} <Star className="h-3 w-3 ml-1 fill-yellow-400 text-yellow-400" />
                        </div>
                      </TableCell>
                      <TableCell className="max-w-[300px] truncate">{review.comment}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end space-x-2">
                          <Button size="icon" onClick={() => handleUpdateStatus(review.id, 'Approved')}>
                            <Check className="h-4 w-4" />
                          </Button>
                          <Button variant="destructive" size="icon" onClick={() => handleUpdateStatus(review.id, 'Rejected')}>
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

      {/* Reviews Aprovados */}
      <Card>
        <CardHeader>
          <CardTitle>Reviews Aprovados ({approvedReviews.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Lista de reviews já aprovados (ocultada para brevidade).</p>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminReviews;
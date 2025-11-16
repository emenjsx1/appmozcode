import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PlusCircle, Edit, Trash2, Star, Key } from 'lucide-react';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { formatMetical } from '@/lib/formatters';
import ProductEditForm from './ProductEditForm';
import ProductAddForm from './ProductAddForm'; // Importado
import { Product } from '@/types/data';
import { supabase } from '@/integrations/supabase/client';

const getStatusBadge = (status: Product['status']) => {
    switch (status) {
        case 'Active':
            return <Badge className="bg-green-500 hover:bg-green-500/90">Disponível</Badge>;
        case 'Paused':
            return <Badge variant="secondary" className="bg-yellow-500 hover:bg-yellow-500/90 text-black">Indisponível</Badge>;
        case 'Removed':
            return <Badge variant="destructive">Removido</Badge>;
        default:
            return <Badge variant="outline">N/A</Badge>;
    }
};

const getDeliveryModelBadge = (model: Product['delivery_model']) => {
    switch (model) {
        case 'unit':
            return <Badge variant="secondary" className="bg-blue-500 hover:bg-blue-500/90 text-white">Unidade Única</Badge>;
        case 'fixed':
            return <Badge variant="secondary" className="bg-purple-500 hover:bg-purple-500/90 text-white">Acesso Fixo</Badge>;
        default:
            return <Badge variant="outline">N/A</Badge>;
    }
};

const AdminProducts = () => {
  const { products, categories, refetchAllData } = useMarketplace();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false); // Novo estado para adição
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const getCategoryName = (categoryId: string | null) => {
    return categories.find(c => c.id === categoryId)?.name || 'N/A';
  };

  const handleEdit = (product: Product) => {
    setSelectedProduct(product);
    setIsEditModalOpen(true);
  };

  const handleRemove = async (productId: string, productName: string) => {
    if (!window.confirm(`Tem certeza que deseja remover o produto ${productName}?`)) {
      return;
    }
    
    const loadingToastId = toast.loading(`Removendo produto ${productName}...`);
    
    try {
      const { error } = await supabase
        .from('products')
        .update({ status: 'Removed' }) // Soft delete
        .eq('id', productId);

      if (error) throw new Error(error.message);

      toast.dismiss(loadingToastId);
      toast.success(`Produto ${productName} marcado como removido.`);
      refetchAllData();
      
    } catch (error) {
      toast.dismiss(loadingToastId);
      toast.error("Erro ao remover produto: " + (error as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-foreground">Gerenciamento de Produtos</h2>
        <Button onClick={() => setIsAddModalOpen(true)} className="rounded-2xl">
          <PlusCircle className="mr-2 h-4 w-4" /> Adicionar Produto
        </Button>
      </div>
      
      <Card className="bg-card text-foreground border-border">
        <CardHeader>
          <CardTitle>Lista de Produtos ({products.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-accent">
                  <TableHead className="w-[80px]">Imagem</TableHead>
                  <TableHead>Nome</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead className="text-right">Preço</TableHead>
                  <TableHead className="text-center">Estoque</TableHead>
                  <TableHead className="text-center">Modelo</TableHead> {/* NOVO CAMPO */}
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((product) => (
                  <TableRow key={product.id} className="hover:bg-accent/50">
                    <TableCell>
                      <img src={product.thumbnail_url || '/placeholder.svg'} alt={product.title} className="w-10 h-10 object-cover rounded" />
                    </TableCell>
                    <TableCell className="font-medium">{product.title}</TableCell>
                    <TableCell>{getCategoryName(product.category_id)}</TableCell>
                    <TableCell className="text-right">{formatMetical(product.price)}</TableCell>
                    <TableCell className="text-center font-semibold">
                        {product.stock}
                    </TableCell>
                    <TableCell className="text-center">
                        {getDeliveryModelBadge(product.delivery_model)}
                    </TableCell>
                    <TableCell className="text-center">
                        {getStatusBadge(product.status)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Button variant="outline" size="icon" onClick={() => handleEdit(product)} className="rounded-2xl">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="destructive" size="icon" onClick={() => handleRemove(product.id, product.title)} className="rounded-2xl">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      
      {/* Modal de Edição */}
      {selectedProduct && (
        <ProductEditForm
          product={selectedProduct}
          categories={categories}
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
        />
      )}
      
      {/* Modal de Adição */}
      <ProductAddForm
        categories={categories}
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
      />
    </div>
  );
};

export default AdminProducts;
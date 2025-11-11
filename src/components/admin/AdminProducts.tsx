import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PlusCircle, Edit, Trash2, Star } from 'lucide-react';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { formatMetical } from '@/lib/formatters';
import ProductEditForm from './ProductEditForm';
import { Product } from '@/data/mockData';

const AdminProducts = () => {
  const { products, categories } = useMarketplace();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const handleEdit = (product: Product) => {
    setSelectedProduct(product);
    setIsModalOpen(true);
  };

  const handleRemove = (productId: string) => {
    if (window.confirm(`Tem certeza que deseja remover o produto ${productId}? (Simulação)`)) {
      toast.success(`Simulação: Produto ${productId} removido.`);
      // Em um app real, a lógica de remoção seria executada aqui.
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-sidebar-foreground">Gerenciamento de Produtos</h2>
        <Button onClick={() => toast.info("Simulação: Abrir formulário de Adicionar Produto")} className="rounded-2xl">
          <PlusCircle className="mr-2 h-4 w-4" /> Adicionar Produto
        </Button>
      </div>
      
      <Card className="bg-sidebar-accent text-sidebar-foreground border-sidebar-border">
        <CardHeader>
          <CardTitle>Lista de Produtos ({products.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-sidebar-accent">
                  <TableHead className="w-[80px]">Imagem</TableHead>
                  <TableHead>Nome</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead className="text-right">Preço</TableHead>
                  <TableHead className="text-center">Destaque</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((product) => (
                  <TableRow key={product.id} className="hover:bg-sidebar">
                    <TableCell>
                      <img src={product.imageUrl} alt={product.name} className="w-10 h-10 object-cover rounded" />
                    </TableCell>
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell>{product.categorySlug}</TableCell>
                    <TableCell className="text-right">{formatMetical(product.price)}</TableCell>
                    <TableCell className="text-center">
                      {product.isFeatured ? (
                        <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300">
                          <Star className="h-3 w-3 mr-1 fill-yellow-500 text-yellow-500" /> Sim
                        </Badge>
                      ) : (
                        <Badge variant="outline">Não</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Button variant="outline" size="icon" onClick={() => handleEdit(product)} className="rounded-2xl">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="destructive" size="icon" onClick={() => handleRemove(product.id)} className="rounded-2xl">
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
      
      {selectedProduct && (
        <ProductEditForm
          product={selectedProduct}
          categories={categories}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
        />
      )}
    </div>
  );
};

export default AdminProducts;
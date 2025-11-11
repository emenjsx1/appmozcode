import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { PlusCircle, Edit, Trash2, Tag, Tv, Cpu, Gift, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Category } from '@/data/mockData';

// Mapeamento de ícones para exibição
const ICON_MAP: { [key: string]: React.ElementType } = {
  Tv, Cpu, Gift, Zap, Tag
};

const AdminCategories = () => {
  const { categories } = useMarketplace();
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategorySlug, setNewCategorySlug] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const generateSlug = (name: string) => {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    setNewCategoryName(name);
    setNewCategorySlug(generateSlug(name));
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName || !newCategorySlug) {
      toast.error("Nome e Slug da categoria são obrigatórios.");
      return;
    }
    
    setIsSubmitting(true);
    
    // Simulação de adição de categoria
    setTimeout(() => {
      toast.success(`Categoria "${newCategoryName}" adicionada com sucesso! (Simulação)`);
      setNewCategoryName('');
      setNewCategorySlug('');
      setIsSubmitting(false);
    }, 1000);
  };

  const handleRemove = (categoryId: string) => {
    if (window.confirm(`Tem certeza que deseja remover a categoria ${categoryId}? (Simulação)`)) {
      toast.success(`Simulação: Categoria ${categoryId} removida.`);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold">Gerenciamento de Categorias</h2>
      
      {/* Formulário de Adição */}
      <Card>
        <CardHeader>
          <CardTitle className="text-xl flex items-center"><PlusCircle className="mr-2 h-5 w-5" /> Adicionar Nova Categoria</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAddCategory} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="categoryName">Nome da Categoria</Label>
                <Input id="categoryName" value={newCategoryName} onChange={handleNameChange} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="categorySlug">Slug (URL)</Label>
                <Input id="categorySlug" value={newCategorySlug} onChange={(e) => setNewCategorySlug(e.target.value)} required />
              </div>
            </div>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Adicionando..." : "Adicionar Categoria"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Lista de Categorias Existentes */}
      <Card>
        <CardHeader>
          <CardTitle>Lista de Categorias ({categories.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]">Ícone</TableHead>
                  <TableHead>Nome</TableHead>
                  <TableHead>Slug</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.map((category) => {
                  const IconComponent = ICON_MAP[category.icon.name] || Tag;
                  return (
                    <TableRow key={category.id}>
                      <TableCell><IconComponent className="h-5 w-5 text-primary" /></TableCell>
                      <TableCell className="font-medium">{category.name}</TableCell>
                      <TableCell>{category.slug}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end space-x-2">
                          <Button variant="outline" size="icon" onClick={() => toast.info(`Simulação: Editar ${category.name}`)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="destructive" size="icon" onClick={() => handleRemove(category.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminCategories;
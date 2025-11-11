import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { PlusCircle, Edit, Trash2, Tag, Tv, Cpu, Gift, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Category, ICON_MAP } from '@/types/data';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import CategoryEditForm from './CategoryEditForm'; // Importado

// Lista de ícones disponíveis para seleção (simulação)
const AVAILABLE_ICONS = ['Tv', 'Cpu', 'Gift', 'Zap', 'Tag'];

const AdminCategories = () => {
  const { categories, refetchAllData } = useMarketplace();
  const queryClient = useQueryClient();
  
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategorySlug, setNewCategorySlug] = useState('');
  const [newCategoryIcon, setNewCategoryIcon] = useState(AVAILABLE_ICONS[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [isEditModalOpen, setIsEditModalOpen] = useState(false); // Novo estado para modal de edição
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null); // Categoria selecionada

  const generateSlug = (name: string) => {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    setNewCategoryName(name);
    setNewCategorySlug(generateSlug(name));
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName || !newCategorySlug) {
      toast.error("Nome e Slug da categoria são obrigatórios.");
      return;
    }
    
    setIsSubmitting(true);
    
    try {
        const { error } = await supabase
            .from('categories')
            .insert({
                name: newCategoryName,
                slug: newCategorySlug,
                icon_name: newCategoryIcon,
            });
            
        if (error) throw new Error(error.message);
        
        toast.success(`Categoria "${newCategoryName}" adicionada com sucesso!`);
        setNewCategoryName('');
        setNewCategorySlug('');
        setNewCategoryIcon(AVAILABLE_ICONS[0]);
        refetchAllData(); // Atualiza a lista de categorias
        
    } catch (error) {
        toast.error("Erro ao adicionar categoria: " + (error as Error).message);
    } finally {
        setIsSubmitting(false);
    }
  };
  
  const handleEdit = (category: Category) => {
    setSelectedCategory(category);
    setIsEditModalOpen(true);
  };

  const handleRemove = async (categoryId: string, categoryName: string) => {
    if (!window.confirm(`Tem certeza que deseja remover a categoria ${categoryName}? Isso pode afetar produtos associados.`)) {
      return;
    }
    
    const loadingToastId = toast.loading(`Removendo categoria ${categoryName}...`);
    
    try {
        // A remoção em cascata deve ser configurada no DB, mas aqui fazemos a remoção direta.
        const { error } = await supabase
            .from('categories')
            .delete()
            .eq('id', categoryId);
            
        if (error) throw new Error(error.message);
        
        toast.dismiss(loadingToastId);
        toast.success(`Categoria ${categoryName} removida.`);
        refetchAllData(); // Atualiza a lista de categorias
        
    } catch (error) {
        toast.dismiss(loadingToastId);
        toast.error("Erro ao remover categoria: " + (error as Error).message);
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
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="space-y-2 sm:col-span-1">
                <Label htmlFor="categoryName">Nome da Categoria</Label>
                <Input id="categoryName" value={newCategoryName} onChange={handleNameChange} required disabled={isSubmitting} />
              </div>
              <div className="space-y-2 sm:col-span-1">
                <Label htmlFor="categorySlug">Slug (URL)</Label>
                <Input id="categorySlug" value={newCategorySlug} onChange={(e) => setNewCategorySlug(e.target.value)} required disabled={isSubmitting} />
              </div>
              <div className="space-y-2 sm:col-span-1">
                <Label htmlFor="categoryIcon">Ícone (Simulado)</Label>
                <select 
                    id="categoryIcon" 
                    value={newCategoryIcon} 
                    onChange={(e) => setNewCategoryIcon(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={isSubmitting}
                >
                    {AVAILABLE_ICONS.map(iconName => (
                        <option key={iconName} value={iconName}>{iconName}</option>
                    ))}
                </select>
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
                  const IconComponent = category.icon || ICON_MAP.Tag;
                  return (
                    <TableRow key={category.id}>
                      <TableCell><IconComponent className="h-5 w-5 text-primary" /></TableCell>
                      <TableCell className="font-medium">{category.name}</TableCell>
                      <TableCell>{category.slug}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end space-x-2">
                          <Button variant="outline" size="icon" onClick={() => handleEdit(category)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="destructive" size="icon" onClick={() => handleRemove(category.id, category.name)}>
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
      
      {/* Modal de Edição de Categoria */}
      {selectedCategory && (
        <CategoryEditForm
          category={selectedCategory}
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
        />
      )}
    </div>
  );
};

export default AdminCategories;
import React, { useState, useEffect } from 'react';
import { Category } from '@/types/data';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useMarketplace } from '@/context/MarketplaceContext';

interface CategoryEditFormProps {
  category: Category;
  isOpen: boolean;
  onClose: () => void;
}

// Lista de ícones disponíveis para seleção (deve ser a mesma usada em AdminCategories)
const AVAILABLE_ICONS = ['Tv', 'Cpu', 'Gift', 'Zap', 'Tag'];

const CategoryEditForm: React.FC<CategoryEditFormProps> = ({ category, isOpen, onClose }) => {
  const { refetchAllData } = useMarketplace();
  const [formData, setFormData] = useState({
    name: category.name,
    slug: category.slug,
    description: category.description || '',
    icon_name: category.icon_name || AVAILABLE_ICONS[0],
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setFormData({
      name: category.name,
      slug: category.slug,
      description: category.description || '',
      icon_name: category.icon_name || AVAILABLE_ICONS[0],
    });
  }, [category]);

  const generateSlug = (name: string) => {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    setFormData(prev => ({
      ...prev,
      name: name,
      slug: generateSlug(name),
    }));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    if (!formData.name || !formData.slug) {
        toast.error("Nome e Slug da categoria são obrigatórios.");
        setIsSubmitting(false);
        return;
    }

    try {
      const { error } = await supabase
        .from('categories')
        .update({
          name: formData.name,
          slug: formData.slug,
          description: formData.description,
          icon_name: formData.icon_name,
        })
        .eq('id', category.id);

      if (error) throw new Error(error.message);

      toast.success(`Categoria "${formData.name}" atualizada com sucesso!`);
      refetchAllData();
      onClose();
    } catch (error) {
      toast.error("Erro ao salvar categoria: " + (error as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[450px] bg-card text-foreground border-border">
        <DialogHeader>
          <DialogTitle className="text-foreground">Editar Categoria: {category.name}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          
          <div className="space-y-2">
            <Label htmlFor="name">Nome da Categoria</Label>
            <Input id="name" name="name" value={formData.name} onChange={handleNameChange} required className="bg-input" />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="slug">Slug (URL)</Label>
            <Input id="slug" name="slug" value={formData.slug} onChange={handleChange} required className="bg-input" />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="description">Descrição (Opcional)</Label>
            <Textarea id="description" name="description" value={formData.description} onChange={handleChange} rows={3} className="bg-input" />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="icon_name">Ícone</Label>
            <select 
                id="icon_name" 
                name="icon_name"
                value={formData.icon_name} 
                onChange={(e) => setFormData(prev => ({ ...prev, icon_name: e.target.value }))}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={isSubmitting}
            >
                {AVAILABLE_ICONS.map(iconName => (
                    <option key={iconName} value={iconName}>{iconName}</option>
                ))}
            </select>
          </div>

          <DialogFooter className="pt-6">
            <Button type="button" variant="outline" onClick={onClose} className="rounded-2xl">Cancelar</Button>
            <Button type="submit" disabled={isSubmitting} className="rounded-2xl">
              {isSubmitting ? "Salvando..." : "Salvar Alterações"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CategoryEditForm;
import React, { useState, useEffect } from 'react';
import { Product, Category } from '@/types/data';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { Image as ImageIcon } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import DeliverableManagement from './DeliverableManagement';

interface ProductEditFormProps {
  product: Product;
  categories: Category[];
  isOpen: boolean;
  onClose: () => void;
}

// Tipos de produto simulados
const PRODUCT_TYPES = ["streaming", "software", "giftcard", "credit", "music", "course", "other"];
const PRODUCT_STATUSES = ["Active", "Paused", "Removed"];

const ProductEditForm: React.FC<ProductEditFormProps> = ({ product, categories, isOpen, onClose }) => {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    title: product.title,
    slug: product.slug,
    description: product.description || '',
    long_description: product.long_description || '',
    price: product.price,
    stock: product.stock,
    status: product.status,
    category_id: product.category_id || categories[0]?.id || '',
    type: product.type || PRODUCT_TYPES[0],
    thumbnail_url: product.thumbnail_url || '',
    is_featured: product.is_featured,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imagePreview, setImagePreview] = useState(product.thumbnail_url);

  useEffect(() => {
    setFormData({
      title: product.title,
      slug: product.slug,
      description: product.description || '',
      long_description: product.long_description || '',
      price: product.price,
      stock: product.stock,
      status: product.status,
      category_id: product.category_id || categories[0]?.id || '',
      type: product.type || PRODUCT_TYPES[0],
      thumbnail_url: product.thumbnail_url || '',
      is_featured: product.is_featured,
    });
    setImagePreview(product.thumbnail_url);
  }, [product, categories]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseFloat(value) || 0 : value,
    }));
  };

  const handleCheckboxChange = (name: keyof typeof formData, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      [name]: checked,
    }));
  };

  const handleSelectChange = (name: keyof typeof formData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };
  
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
        toast.info("Imagem carregada para pré-visualização.");
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Se for um produto de credencial, definimos o download_link para a rota interna
    const isCredentialProduct = ['streaming', 'software', 'giftcard', 'credit'].includes(formData.type);
    
    // Se for credencial, o download_link do PRODUTO deve ser a rota interna.
    // Se não for credencial, usamos o file_url original.
    const downloadLink = isCredentialProduct ? `/deliverable/${product.id}` : product.file_url; 

    const payload = {
      title: formData.title,
      slug: formData.slug,
      description: formData.description,
      long_description: formData.long_description,
      price: formData.price,
      stock: formData.stock,
      status: formData.status,
      category_id: formData.category_id,
      type: formData.type,
      thumbnail_url: imagePreview,
      is_featured: formData.is_featured,
      // Atualiza o download_link para a rota interna se for credencial
      download_link: downloadLink, 
    };

    try {
      const { error } = await supabase
        .from('products')
        .update(payload)
        .eq('id', product.id);

      if (error) throw new Error(error.message);

      toast.success(`Produto "${formData.title}" atualizado com sucesso!`);
      queryClient.invalidateQueries({ queryKey: ['products'] });
      onClose();
    } catch (error) {
      toast.error("Erro ao salvar produto: " + (error as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] bg-card text-foreground border-border max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-foreground">Editar Produto: {product.title}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4 overflow-y-auto flex-grow">
          
          {/* Imagem e Preview */}
          <div className="space-y-2">
            <Label>Imagem do Produto</Label>
            <div className="flex items-center space-x-4">
              <div className="w-24 h-24 border border-border rounded-lg flex items-center justify-center overflow-hidden bg-muted">
                {imagePreview ? (
                  <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon className="h-8 w-8 text-muted-foreground" />
                )}
              </div>
              <div className="flex-grow">
                <Input 
                  id="imageUpload" 
                  type="file" 
                  accept="image/*" 
                  onChange={handleImageUpload} 
                  className="file:text-primary file:bg-accent file:border-border"
                />
                <p className="text-xs text-muted-foreground mt-1">Upload com preview antes de salvar.</p>
              </div>
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="title">Nome do Produto</Label>
            <Input id="title" name="title" value={formData.title} onChange={handleChange} required className="bg-input" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Descrição Curta</Label>
            <Textarea id="description" name="description" value={formData.description} onChange={handleChange} required rows={2} className="bg-input" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="long_description">Descrição Detalhada</Label>
            <Textarea id="long_description" name="long_description" value={formData.long_description} onChange={handleChange} required rows={4} className="bg-input" />
          </div>
          
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="price">Preço (MT)</Label>
              <Input id="price" name="price" type="number" step="0.01" value={formData.price} onChange={handleChange} required className="bg-input" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="stock">Estoque</Label>
              <Input id="stock" name="stock" type="number" step="1" value={formData.stock} onChange={handleChange} required className="bg-input" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Disponibilidade</Label>
              <Select 
                value={formData.status} 
                onValueChange={(value) => handleSelectChange('status', value)}
              >
                <SelectTrigger className="bg-input">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent className="bg-card">
                  {PRODUCT_STATUSES.map(status => (
                    <SelectItem key={status} value={status}>
                        {status === 'Active' ? 'Disponível' : status === 'Paused' ? 'Indisponível' : 'Removido'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="category_id">Categoria</Label>
              <Select 
                value={formData.category_id} 
                onValueChange={(value) => handleSelectChange('category_id', value)}
              >
                <SelectTrigger className="bg-input">
                  <SelectValue placeholder="Selecione a Categoria" />
                </SelectTrigger>
                <SelectContent className="bg-card">
                  {categories.map(cat => (
                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="type">Tipo de Produto</Label>
              <Select 
                value={formData.type} 
                onValueChange={(value) => handleSelectChange('type', value)}
              >
                <SelectTrigger className="bg-input">
                  <SelectValue placeholder="Selecione o Tipo" />
                </SelectTrigger>
                <SelectContent className="bg-card">
                  {PRODUCT_TYPES.map(type => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center space-x-2 pt-2">
            <Checkbox
              id="is_featured"
              checked={formData.is_featured}
              onCheckedChange={(checked) => handleCheckboxChange('is_featured', checked as boolean)}
              className="border-border data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
            />
            <Label htmlFor="is_featured">Produto em Destaque</Label>
          </div>
          
          <Separator className="my-6" />
          
          {/* Gerenciamento de Credenciais (Sempre visível) */}
          <DeliverableManagement 
            productId={product.id} 
            isSubmitting={isSubmitting} 
          />

          <DialogFooter className="pt-6 flex-shrink-0">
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

export default ProductEditForm;
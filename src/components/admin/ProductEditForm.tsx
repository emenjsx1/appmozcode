import React, { useState, useEffect } from 'react';
import { Product, Category } from '@/data/mockData';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Upload, Image as ImageIcon } from 'lucide-react';

interface ProductEditFormProps {
  product: Product;
  categories: Category[];
  isOpen: boolean;
  onClose: () => void;
}

// Tipos de produto simulados
const PRODUCT_TYPES = ["Streaming", "Software", "AI", "Gift Card", "Credits"];

const ProductEditForm: React.FC<ProductEditFormProps> = ({ product, categories, isOpen, onClose }) => {
  const [formData, setFormData] = useState({
    ...product,
    type: PRODUCT_TYPES[0], // Simulação de campo 'type'
    deliveryUrl: 'https://delivery.link/simulado', // Simulação de campo 'deliveryUrl'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imagePreview, setImagePreview] = useState(product.imageUrl);

  useEffect(() => {
    setFormData({
      ...product,
      type: PRODUCT_TYPES[0], 
      deliveryUrl: 'https://delivery.link/simulado',
    });
    setImagePreview(product.imageUrl);
  }, [product]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseFloat(value) || 0 : value,
    }));
  };

  const handleCheckboxChange = (name: keyof Product, checked: boolean) => {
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
        // Em um cenário real, você faria o upload e obteria a URL final aqui.
        toast.info("Imagem carregada para pré-visualização.");
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Simulação de salvamento
    setTimeout(() => {
      toast.success(`Produto "${formData.name}" atualizado com sucesso! (Simulação)`);
      setIsSubmitting(false);
      onClose();
    }, 1000);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] bg-sidebar-accent text-sidebar-foreground border-sidebar-border">
        <DialogHeader>
          <DialogTitle className="text-sidebar-foreground">Editar Produto: {product.name}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          
          {/* Imagem e Preview */}
          <div className="space-y-2">
            <Label>Imagem do Produto</Label>
            <div className="flex items-center space-x-4">
              <div className="w-24 h-24 border border-sidebar-border rounded-lg flex items-center justify-center overflow-hidden bg-sidebar">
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
                  className="file:text-sidebar-primary file:bg-sidebar-accent file:border-sidebar-border"
                />
                <p className="text-xs text-muted-foreground mt-1">Upload com preview antes de salvar.</p>
              </div>
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="name">Nome do Produto</Label>
            <Input id="name" name="name" value={formData.name} onChange={handleChange} required className="bg-sidebar" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Descrição Curta</Label>
            <Textarea id="description" name="description" value={formData.description} onChange={handleChange} required rows={2} className="bg-sidebar" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="longDescription">Descrição Detalhada</Label>
            <Textarea id="longDescription" name="longDescription" value={formData.longDescription} onChange={handleChange} required rows={4} className="bg-sidebar" />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="price">Preço (MT)</Label>
              <Input id="price" name="price" type="number" step="0.01" value={formData.price} onChange={handleChange} required className="bg-sidebar" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="categorySlug">Categoria</Label>
              <Select 
                value={formData.categorySlug} 
                onValueChange={(value) => handleSelectChange('categorySlug', value)}
              >
                <SelectTrigger className="bg-sidebar">
                  <SelectValue placeholder="Selecione a Categoria" />
                </SelectTrigger>
                <SelectContent className="bg-sidebar-accent">
                  {categories.map(cat => (
                    <SelectItem key={cat.slug} value={cat.slug}>{cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="type">Tipo de Produto</Label>
              <Select 
                value={formData.type} 
                onValueChange={(value) => handleSelectChange('type', value)}
              >
                <SelectTrigger className="bg-sidebar">
                  <SelectValue placeholder="Selecione o Tipo" />
                </SelectTrigger>
                <SelectContent className="bg-sidebar-accent">
                  {PRODUCT_TYPES.map(type => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="deliveryUrl">Link de Entrega (URL)</Label>
              <Input id="deliveryUrl" name="deliveryUrl" value={formData.deliveryUrl} onChange={handleChange} required className="bg-sidebar" />
            </div>
          </div>

          <div className="flex items-center space-x-2 pt-2">
            <Checkbox
              id="isFeatured"
              checked={formData.isFeatured}
              onCheckedChange={(checked) => handleCheckboxChange('isFeatured', checked as boolean)}
              className="border-sidebar-border data-[state=checked]:bg-sidebar-primary data-[state=checked]:text-sidebar-primary-foreground"
            />
            <Label htmlFor="isFeatured">Produto em Destaque</Label>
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

export default ProductEditForm;
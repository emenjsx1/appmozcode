import React, { useState, useEffect, useMemo } from 'react';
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
import { useMarketplace } from '@/context/MarketplaceContext'; // Importado

interface ProductAddFormProps {
  categories: Category[];
  isOpen: boolean;
  onClose: () => void;
}

// Tipos de produto simulados (Todos são credenciais)
const PRODUCT_TYPES = ["streaming", "software", "giftcard", "credit", "other"]; 
const PRODUCT_STATUSES = ["Active", "Paused", "Removed"];
const DELIVERY_MODELS = ["unit", "fixed"];

const initialFormData = {
  title: '',
  slug: '',
  description: '',
  long_description: '',
  price: 0,
  stock: 0,
  status: 'Active' as Product['status'],
  category_id: '',
  type: PRODUCT_TYPES[0], // Padrão para o primeiro tipo de credencial
  thumbnail_url: '',
  is_featured: false,
  // NOVOS CAMPOS
  delivery_model: 'unit' as 'unit' | 'fixed',
  max_deliveries: 1,
};

const ProductAddForm: React.FC<ProductAddFormProps> = ({ categories, isOpen, onClose }) => {
  const queryClient = useQueryClient();
  const { productItems } = useMarketplace(); // Usando productItems do contexto
  
  const [formData, setFormData] = useState(initialFormData);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imagePreview, setImagePreview] = useState('');
  const [newProductId, setNewProductId] = useState<string | null>(null); // Para passar ao DeliverableManagement

  // Calcula o estoque real de credenciais disponíveis (apenas para modelo 'unit')
  const availableUnitStock = useMemo(() => {
    if (formData.delivery_model === 'unit' && newProductId) {
        return productItems.filter(item => item.product_id === newProductId && item.is_available).length;
    }
    return formData.stock; // Mantém o valor manual para 'fixed' ou 0 se não houver ID
  }, [productItems, newProductId, formData.delivery_model, formData.stock]);


  useEffect(() => {
    // Reset form when opening for a new product
    if (isOpen) {
      setFormData({
        ...initialFormData,
        category_id: categories[0]?.id || '',
        type: PRODUCT_TYPES[0], 
        delivery_model: 'unit',
        max_deliveries: 1,
      });
      setImagePreview('');
      setNewProductId(null);
    }
  }, [isOpen, categories]);

  const generateSlug = (name: string) => {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    setFormData(prev => ({
      ...prev,
      title: name,
      slug: generateSlug(name),
    }));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseFloat(value) || 0 : value,
    }));
  };

  const handleCheckboxChange = (name: keyof typeof initialFormData, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      [name]: checked,
    }));
  };

  const handleSelectChange = (name: keyof typeof initialFormData, value: string) => {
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
        toast.info("Imagem carregada para pré-visualização. Salve para persistir.");
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    if (!formData.title || !formData.price || !formData.category_id) {
        toast.error("Preencha todos os campos obrigatórios (Título, Preço, Categoria).");
        setIsSubmitting(false);
        return;
    }
    
    const initialDownloadLink = `/deliverable/temp-id`; 
    
    // Se for 'unit', o estoque inicial é 0, pois as credenciais ainda não foram adicionadas.
    const initialStock = formData.delivery_model === 'unit' ? 0 : formData.stock;

    const payload = {
      title: formData.title,
      slug: formData.slug,
      description: formData.description,
      long_description: formData.long_description,
      price: formData.price,
      stock: initialStock, // Estoque inicial
      status: formData.status,
      category_id: formData.category_id,
      type: formData.type,
      thumbnail_url: imagePreview || '/placeholder.svg',
      is_featured: formData.is_featured,
      currency: 'MZN',
      download_link: initialDownloadLink, 
      // NOVOS CAMPOS
      delivery_model: formData.delivery_model,
      max_deliveries: formData.max_deliveries,
    };

    try {
      const { data, error } = await supabase
        .from('products')
        .insert(payload)
        .select('id')
        .single();

      if (error) throw new Error(error.message);
      
      const productId = data.id;
      
      // Atualiza o produto com o ID real na rota interna
      const finalDownloadLink = `/deliverable/${productId}`;
      const { error: updateError } = await supabase
          .from('products')
          .update({ download_link: finalDownloadLink })
          .eq('id', productId);
          
      if (updateError) throw new Error(updateError.message);
      
      // Armazena o ID para o DeliverableManagement
      setNewProductId(productId);

      toast.success(`Produto "${formData.title}" adicionado com sucesso! Agora adicione as credenciais.`);
      queryClient.invalidateQueries({ queryKey: ['products'] });
      
    } catch (error) {
      toast.error("Erro ao adicionar produto: " + (error as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] bg-card text-foreground border-border max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-foreground">Adicionar Novo Produto</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4 overflow-y-auto flex-grow">
          
          {/* Seção de Detalhes do Produto (Sempre visível) */}
          <div className="space-y-2">
            <Label htmlFor="title">Nome do Produto</Label>
            <Input id="title" name="title" value={formData.title} onChange={handleNameChange} required className="bg-input" disabled={!!newProductId} />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="description">Descrição Curta</Label>
            <Textarea id="description" name="description" value={formData.description} onChange={handleChange} required rows={2} className="bg-input" disabled={!!newProductId} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="long_description">Descrição Detalhada</Label>
            <Textarea id="long_description" name="long_description" value={formData.long_description} onChange={handleChange} required rows={4} className="bg-input" disabled={!!newProductId} />
          </div>
          
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="price">Preço (MT)</Label>
              <Input id="price" name="price" type="number" step="0.01" value={formData.price} onChange={handleChange} required className="bg-input" disabled={!!newProductId} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="stock">Estoque</Label>
              <Input 
                id="stock" 
                name="stock" 
                type="number" 
                step="1" 
                value={formData.delivery_model === 'unit' ? availableUnitStock : formData.stock} 
                onChange={handleChange} 
                required 
                className="bg-input" 
                disabled={formData.delivery_model === 'unit' || !!newProductId} // Desabilita se for 'unit' ou se o produto já foi criado
              />
              {formData.delivery_model === 'unit' && (
                  <p className="text-xs text-muted-foreground">Estoque calculado automaticamente pelo número de credenciais disponíveis.</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Disponibilidade</Label>
              <Select 
                value={formData.status} 
                onValueChange={(value) => handleSelectChange('status', value)}
                disabled={!!newProductId}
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
                disabled={!!newProductId}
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
              <Label htmlFor="type">Tipo de Produto (Credencial)</Label>
              <Select 
                value={formData.type} 
                onValueChange={(value) => handleSelectChange('type', value)}
                disabled={!!newProductId}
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
          
          <Separator className="my-6" />
          
          {/* Configuração do Modelo de Entrega */}
          <h3 className="text-xl font-bold flex items-center text-primary">
            Modelo de Entrega
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="delivery_model">Modelo</Label>
              <Select 
                value={formData.delivery_model} 
                onValueChange={(value) => handleSelectChange('delivery_model', value)}
                disabled={!!newProductId}
              >
                <SelectTrigger className="bg-input">
                  <SelectValue placeholder="Modelo de Entrega" />
                </SelectTrigger>
                <SelectContent className="bg-card">
                  <SelectItem value="unit">Unidade Única (1:1)</SelectItem>
                  <SelectItem value="fixed">Acesso Fixo (1:N)</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {formData.delivery_model === 'unit' 
                    ? 'Cada credencial é entregue uma única vez.' 
                    : 'Credenciais são reutilizadas até o limite de entregas.'}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="max_deliveries">Máx. Entregas (Acesso Fixo)</Label>
              <Input 
                id="max_deliveries" 
                name="max_deliveries" 
                type="number" 
                step="1" 
                min="1"
                value={formData.max_deliveries} 
                onChange={handleChange} 
                required 
                className="bg-input" 
                disabled={!!newProductId || formData.delivery_model === 'unit'}
              />
              <p className="text-xs text-muted-foreground">Máximo de vezes que uma credencial pode ser entregue (modelo Fixo).</p>
            </div>
          </div>

          <div className="flex items-center space-x-2 pt-2">
            <Checkbox
              id="is_featured"
              checked={formData.is_featured}
              onCheckedChange={(checked) => handleCheckboxChange('is_featured', checked as boolean)}
              className="border-border data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
              disabled={!!newProductId}
            />
            <Label htmlFor="is_featured">Produto em Destaque</Label>
          </div>
          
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
                  disabled={!!newProductId}
                />
                <p className="text-xs text-muted-foreground mt-1">Upload com preview antes de salvar.</p>
              </div>
            </div>
          </div>
          
          <Separator className="my-6" />
          
          {/* Botão de Adicionar Produto (Visível apenas se não tiver ID) */}
          {!newProductId && (
            <Button type="submit" disabled={isSubmitting} className="rounded-2xl w-full">
              {isSubmitting ? "Adicionando..." : "1. Adicionar Produto (Próximo: Credenciais)"}
            </Button>
          )}
          
          {/* Gerenciamento de Credenciais (Visível após a criação do produto) */}
          {newProductId && (
            <DeliverableManagement 
              productId={newProductId} 
              isSubmitting={isSubmitting} 
              deliveryModel={formData.delivery_model}
              maxDeliveries={formData.max_deliveries}
            />
          )}

          <DialogFooter className="pt-6 flex-shrink-0">
            <Button type="button" variant="outline" onClick={onClose} className="rounded-2xl">
                {newProductId ? "Fechar e Atualizar Lista" : "Cancelar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ProductAddForm;
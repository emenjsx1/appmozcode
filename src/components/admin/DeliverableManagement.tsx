import React, { useState, useEffect } from 'react';
import { ProductItem } from '@/types/data';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Key, Loader2, AlertTriangle, Copy, CheckCircle, Link as LinkIcon, Trash2, Edit, PlusCircle, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { format, isPast } from 'date-fns';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useMarketplace } from '@/context/MarketplaceContext';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge'; // IMPORTAÇÃO ADICIONADA

interface DeliverableManagementProps {
  productId: string; 
  isSubmitting: boolean;
  deliveryModel: 'unit' | 'fixed';
  maxDeliveries: number;
}

// Regras Padrão
const DEFAULT_RULES = `
⚠️ A senha NÃO PODE SER ALTERADA em hipótese alguma.
Qualquer tentativa resultará em bloqueio imediato da conta e perda do direito a reembolso.

🔒 Cada conta é pessoal e limitada ao grupo de X pessoas.
Divulgação ou partilha externa = banimento automático.

🕒 Por motivos de segurança, a senha será alterada automaticamente a cada 30 dias.
O novo acesso será reenviado pelo entregador ou atualizado automaticamente na plataforma.

💬 Se tiver dificuldade de acesso, contacte o suporte pelo WhatsApp: 258834175268
`;

// Estado inicial para um novo item
const initialItemData = {
    platform: '',
    email: '',
    password: '',
    expiry_date: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'), // 30 dias padrão
    rules_text: DEFAULT_RULES.trim(),
    access_link: '',
    delivery_type: 'credentials' as 'credentials' | 'link',
};

// Componente para adicionar/editar um único ProductItem
interface ItemFormModalProps {
    item: ProductItem | null;
    productId: string;
    deliveryModel: 'unit' | 'fixed';
    maxDeliveries: number;
    isOpen: boolean;
    onClose: (saved: boolean) => void;
    refetch: () => void;
}

const ItemFormModal: React.FC<ItemFormModalProps> = ({ item, productId, deliveryModel, maxDeliveries, isOpen, onClose, refetch }) => {
    const isEdit = !!item;
    const [formData, setFormData] = useState(initialItemData);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (isOpen) {
            if (item) {
                setFormData({
                    platform: item.platform || '',
                    email: item.email || '',
                    password: item.password || '',
                    expiry_date: item.expiry_date ? format(new Date(item.expiry_date), 'yyyy-MM-dd') : '',
                    rules_text: item.rules_text || DEFAULT_RULES.trim(),
                    access_link: item.access_link || '',
                    delivery_type: item.delivery_type || 'credentials',
                });
            } else {
                setFormData(initialItemData);
            }
        }
    }, [isOpen, item]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };
    
    const handleSelectChange = (name: keyof typeof formData, value: string) => {
        setFormData(prev => ({ ...prev, [name]: value }));
    };
    
    const handleAutoRenew = () => {
        const newExpiryDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        setFormData(prev => ({
            ...prev,
            expiry_date: format(newExpiryDate, 'yyyy-MM-dd')
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        
        if (formData.delivery_type === 'credentials' && (!formData.platform || !formData.email || !formData.password)) {
            toast.error("Preencha Plataforma, E-mail e Senha.");
            setIsSaving(false);
            return;
        }
        
        if (formData.delivery_type === 'link' && (!formData.platform || !formData.access_link)) {
            toast.error("Preencha Plataforma e Link de Acesso.");
            setIsSaving(false);
            return;
        }
        
        const payload = {
            product_id: productId,
            platform: formData.platform,
            email: formData.delivery_type === 'link' ? null : formData.email,
            password: formData.delivery_type === 'link' ? null : formData.password,
            access_link: formData.delivery_type === 'credentials' ? null : formData.access_link,
            delivery_type: formData.delivery_type,
            expiry_date: formData.expiry_date ? new Date(formData.expiry_date).toISOString() : null,
            rules_text: formData.rules_text,
            // Campos de controle de entrega
            is_available: true,
            delivery_count: isEdit ? item?.delivery_count || 0 : 0,
            max_deliveries: deliveryModel === 'fixed' ? maxDeliveries : 1,
        };

        try {
            let error;
            if (isEdit) {
                ({ error } = await supabase
                    .from('product_items')
                    .update(payload)
                    .eq('id', item.id));
            } else {
                ({ error } = await supabase
                    .from('product_items')
                    .insert(payload));
            }

            if (error) throw new Error(error.message);

            toast.success(`Credencial ${isEdit ? 'atualizada' : 'adicionada'} com sucesso!`);
            refetch();
            onClose(true);
        } catch (error) {
            toast.error("Erro ao salvar credencial: " + (error as Error).message);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose(false)}>
            <DialogContent className="sm:max-w-[550px] bg-card text-foreground border-border max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle className="text-foreground flex items-center">
                        <Key className="h-5 w-5 mr-2" /> {isEdit ? 'Editar Credencial' : 'Adicionar Nova Credencial'}
                    </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 py-4 overflow-y-auto flex-grow">
                    
                    <div className="space-y-2">
                        <Label htmlFor="delivery_type">Tipo de Entrega</Label>
                        <Select 
                            value={formData.delivery_type} 
                            onValueChange={(value) => handleSelectChange('delivery_type', value)}
                            disabled={isSaving}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Selecione o Tipo" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="credentials">E-mail e Senha (Conta Partilhada)</SelectItem>
                                <SelectItem value="link">Link de Acesso Direto (Chave/URL)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="platform">Plataforma (Ex: Netflix)</Label>
                            <Input id="platform" name="platform" value={formData.platform} onChange={handleChange} required disabled={isSaving} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="expiry_date">Validade / Renovação</Label>
                            <div className="flex space-x-2">
                                <Input id="expiry_date" name="expiry_date" type="date" value={formData.expiry_date} onChange={handleChange} disabled={isSaving} />
                                <Button type="button" variant="secondary" onClick={handleAutoRenew} title="Definir para 30 dias a partir de hoje" disabled={isSaving}>
                                    <RefreshCw className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    </div>
                    
                    {formData.delivery_type === 'credentials' ? (
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="email">E-MAIL da Conta</Label>
                                <Input id="email" name="email" type="email" value={formData.email} onChange={handleChange} required disabled={isSaving} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="password">SENHA da Conta</Label>
                                <Input id="password" name="password" type="text" value={formData.password} onChange={handleChange} required disabled={isSaving} />
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <Label htmlFor="access_link">Link de Acesso Direto (URL)</Label>
                            <Input id="access_link" name="access_link" type="url" value={formData.access_link} onChange={handleChange} required disabled={isSaving} placeholder="https://link-de-acesso.com/chave-unica" />
                        </div>
                    )}
                    
                    <div className="space-y-2">
                        <Label htmlFor="rules_text">Regras e Penalidades</Label>
                        <Textarea id="rules_text" name="rules_text" value={formData.rules_text} onChange={handleChange} rows={5} disabled={isSaving} className="font-mono text-xs" />
                    </div>

                    <DialogFooter className="pt-6 flex-shrink-0">
                        <Button type="button" variant="outline" onClick={() => onClose(false)}>Cancelar</Button>
                        <Button type="submit" disabled={isSaving}>
                            {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : "Salvar Credencial"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};


const DeliverableManagement: React.FC<DeliverableManagementProps> = ({ productId, isSubmitting, deliveryModel, maxDeliveries }) => {
  const { productItems, refetchAllData } = useMarketplace();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ProductItem | null>(null);
  
  // Filtra os itens pertencentes a este produto
  const itemsForProduct = productItems.filter(item => item.product_id === productId);
  
  // Calcula o estoque total disponível (apenas para modelo 'unit')
  const availableUnitStock = itemsForProduct.filter(item => item.is_available).length;
  
  // Calcula o estoque total (para modelo 'fixed', é o número de credenciais)
  const totalCredentials = itemsForProduct.length;

  const handleEdit = (item: ProductItem) => {
    setSelectedItem(item);
    setIsModalOpen(true);
  };
  
  const handleAdd = () => {
    setSelectedItem(null);
    setIsModalOpen(true);
  };
  
  const handleRemove = async (itemId: string) => {
    if (!window.confirm("Tem certeza que deseja remover esta credencial? Isso pode afetar pedidos futuros.")) {
      return;
    }
    
    const loadingToastId = toast.loading("Removendo credencial...");
    
    try {
      const { error } = await supabase
        .from('product_items')
        .delete()
        .eq('id', itemId);

      if (error) throw new Error(error.message);

      toast.dismiss(loadingToastId);
      toast.success("Credencial removida.");
      refetchAllData();
      
    } catch (error) {
      toast.dismiss(loadingToastId);
      toast.error("Erro ao remover credencial: " + (error as Error).message);
    }
  };
  
  const getStatusBadge = (item: ProductItem) => {
    if (!item.is_available) {
        return <Badge variant="destructive">Indisponível</Badge>;
    }
    if (item.expiry_date && isPast(new Date(item.expiry_date))) {
        return <Badge variant="destructive">Expirado</Badge>;
    }
    if (deliveryModel === 'fixed' && item.delivery_count >= item.max_deliveries) {
        return <Badge variant="destructive">Limite Atingido</Badge>;
    }
    if (deliveryModel === 'fixed') {
        return <Badge className="bg-yellow-500 hover:bg-yellow-500/90 text-black">Uso: {item.delivery_count}/{item.max_deliveries}</Badge>;
    }
    return <Badge className="bg-green-500 hover:bg-green-500/90">Disponível</Badge>;
  };

  return (
    <div className="space-y-4 border p-4 rounded-lg bg-muted/50">
      <h3 className="text-xl font-bold flex items-center text-primary">
        <Key className="h-5 w-5 mr-2" /> Credenciais de Entrega ({deliveryModel === 'unit' ? 'Unidade Única' : 'Acesso Fixo'})
      </h3>
      
      <div className="flex justify-between items-center flex-wrap gap-2">
        <p className="text-sm text-muted-foreground">
            {deliveryModel === 'unit' 
                ? `Unidades disponíveis: ${availableUnitStock}`
                : `Credenciais cadastradas: ${totalCredentials} (Máx. Entregas por credencial: ${maxDeliveries})`
            }
        </p>
        <Button 
            type="button" 
            onClick={handleAdd} 
            size="sm" 
            className="rounded-2xl"
        >
          <PlusCircle className="h-4 w-4 mr-2" /> Adicionar Credencial
        </Button>
      </div>
      
      <Separator />
      
      {itemsForProduct.length === 0 ? (
        <div className="p-4 bg-yellow-100/50 border border-yellow-300 rounded-lg text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300">
            <p className="text-sm font-medium">Nenhuma credencial cadastrada para este produto. Adicione uma para que as vendas possam ser concluídas automaticamente.</p>
        </div>
      ) : (
        <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
            {itemsForProduct.map(item => (
                <div key={item.id} className="flex justify-between items-center p-3 border rounded-lg bg-card shadow-sm">
                    <div className="flex flex-col space-y-1 min-w-0 flex-grow">
                        <div className="flex items-center space-x-2">
                            <span className="font-semibold truncate">{item.platform}</span>
                            {getStatusBadge(item)}
                        </div>
                        <p className="text-xs text-muted-foreground font-mono truncate">
                            {item.delivery_type === 'credentials' ? item.email : item.access_link}
                        </p>
                    </div>
                    <div className="flex space-x-2 flex-shrink-0 ml-4">
                        <Button size="icon" variant="outline" onClick={() => handleEdit(item)}>
                            <Edit className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="destructive" onClick={() => handleRemove(item.id)}>
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            ))}
        </div>
      )}
      
      {/* Modal de Adição/Edição */}
      <ItemFormModal
        item={selectedItem}
        productId={productId}
        deliveryModel={deliveryModel}
        maxDeliveries={maxDeliveries}
        isOpen={isModalOpen}
        onClose={(saved) => {
            setIsModalOpen(false);
            if (saved) refetchAllData(); // Refetch geral para atualizar o estoque do produto
        }}
        refetch={refetchAllData}
      />
    </div>
  );
};

export default DeliverableManagement;
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Key, RefreshCw, Edit, Loader2, AlertTriangle, PlusCircle, ListOrdered, User, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ProductItem, Delivery } from '@/types/data';
import { format, isPast, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import DeliverableManagement from './DeliverableManagement'; 
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

// Componente Modal para visualizar o histórico de entregas de um ProductItem
interface DeliveryHistoryModalProps {
    item: ProductItem | null;
    deliveries: Delivery[];
    isOpen: boolean;
    onClose: () => void;
}

const DeliveryHistoryModal: React.FC<DeliveryHistoryModalProps> = ({ item, deliveries, isOpen, onClose }) => {
    if (!item) return null;
    
    const itemDeliveries = deliveries.filter(d => d.product_item_id === item.id);
    
    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[600px] max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle className="text-foreground">Histórico de Entregas: {item.platform}</DialogTitle>
                </DialogHeader>
                
                <div className="space-y-4 py-4 overflow-y-auto flex-grow">
                    <p className="text-sm text-muted-foreground">
                        Esta credencial foi entregue <strong>{itemDeliveries.length}</strong> vezes.
                        (Máx: {item.max_deliveries})
                    </p>
                    
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Pedido ID</TableHead>
                                <TableHead>Cliente ID</TableHead>
                                <TableHead>Data de Entrega</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {itemDeliveries.map((delivery) => (
                                <TableRow key={delivery.id}>
                                    <TableCell>{delivery.order_id.substring(0, 8)}...</TableCell>
                                    <TableCell>{delivery.orders?.user_id.substring(0, 8)}...</TableCell>
                                    <TableCell>{format(new Date(delivery.delivered_at), 'dd/MM/yyyy HH:mm', { locale: ptBR })}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
                
                <DialogFooter className="pt-4 flex-shrink-0">
                    <Button type="button" variant="outline" onClick={onClose}>Fechar</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};


const getExpiryBadge = (expiryDate: string | null) => {
  if (!expiryDate) return <Badge variant="secondary">Sem Validade</Badge>;
  
  const date = new Date(expiryDate);
  const daysUntil = differenceInDays(date, new Date());

  if (isPast(date)) {
    return <Badge variant="destructive">Expirado ({format(date, 'dd/MM')})</Badge>;
  }
  if (daysUntil <= 7) {
    return <Badge className="bg-yellow-600 hover:bg-yellow-600/90 text-white">Expira em {daysUntil} dias</Badge>;
  }
  return <Badge className="bg-green-500 hover:bg-green-500/90">Válido até {format(date, 'dd/MM')}</Badge>;
};

// Componente para listar todas as credenciais (Product Items)
const ProductItemsList: React.FC<{ items: ProductItem[], deliveries: Delivery[], refetch: () => void }> = ({ items, deliveries, refetch }) => {
    const { products } = useMarketplace();
    const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState<ProductItem | null>(null);
    
    // Estado para o modal de edição (reutiliza o ItemFormModal)
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [itemToEdit, setItemToEdit] = useState<ProductItem | null>(null);

    const handleOpenHistory = (item: ProductItem) => {
        setSelectedItem(item);
        setIsHistoryModalOpen(true);
    };
    
    const handleEdit = (item: ProductItem) => {
        setItemToEdit(item);
        setIsEditModalOpen(true);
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
          refetch();
          
        } catch (error) {
          toast.dismiss(loadingToastId);
          toast.error("Erro ao remover credencial: " + (error as Error).message);
        }
    };
    
    // Componente de formulário de item (copiado do DeliverableManagement para evitar importação circular)
    const ItemFormModal: React.FC<any> = ({ item, productId, deliveryModel, maxDeliveries, isOpen, onClose, refetch }) => {
        const isEdit = !!item;
        const [formData, setFormData] = useState({
            platform: '',
            email: '',
            password: '',
            expiry_date: '',
            rules_text: '',
            access_link: '',
            delivery_type: 'credentials' as 'credentials' | 'link',
        });
        const [isSaving, setIsSaving] = useState(false);
        
        const DEFAULT_RULES = `
⚠️ A senha NÃO PODE SER ALTERADA em hipótese alguma.
Qualquer tentativa resultará em bloqueio imediato da conta e perda do direito a reembolso.

🔒 Cada conta é pessoal e limitada ao grupo de X pessoas.
Divulgação ou partilha externa = banimento automático.

🕒 Por motivos de segurança, a senha será alterada automaticamente a cada 30 dias.
O novo acesso será reenviado pelo entregador ou atualizado automaticamente na plataforma.

💬 Se tiver dificuldade de acesso, contacte o suporte pelo WhatsApp: 258834175268
`;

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
                    setFormData({
                        platform: '',
                        email: '',
                        password: '',
                        expiry_date: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
                        rules_text: DEFAULT_RULES.trim(),
                        access_link: '',
                        delivery_type: 'credentials',
                    });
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


    const getStatusBadge = (item: ProductItem) => {
        if (!item.is_available) {
            return <Badge variant="destructive">Indisponível</Badge>;
        }
        if (item.expiry_date && isPast(new Date(item.expiry_date))) {
            return <Badge variant="destructive">Expirado</Badge>;
        }
        const product = products.find(p => p.id === item.product_id);
        const isFixed = product?.delivery_model === 'fixed';
        
        if (isFixed && item.delivery_count >= item.max_deliveries) {
            return <Badge variant="destructive">Limite Atingido</Badge>;
        }
        if (isFixed) {
            return <Badge className="bg-yellow-500 hover:bg-yellow-500/90 text-black">Uso: {item.delivery_count}/{item.max_deliveries}</Badge>;
        }
        return <Badge className="bg-green-500 hover:bg-green-500/90">Disponível</Badge>;
    };

    return (
        <>
            <div className="overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Produto</TableHead>
                            <TableHead>Plataforma</TableHead>
                            <TableHead>Credencial</TableHead>
                            <TableHead>Renovação</TableHead>
                            <TableHead className="text-center">Status</TableHead>
                            <TableHead className="text-right">Ações</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {items.map((item) => {
                            const product = products.find(p => p.id === item.product_id);
                            const isFixed = product?.delivery_model === 'fixed';
                            
                            return (
                                <TableRow key={item.id}>
                                    <TableCell className="font-medium">{product?.title || 'N/A'}</TableCell>
                                    <TableCell>{item.platform}</TableCell>
                                    <TableCell className="font-mono text-sm max-w-[200px] truncate">
                                        {item.delivery_type === 'credentials' ? item.email : item.access_link}
                                    </TableCell>
                                    <TableCell>
                                        {item.expiry_date ? format(new Date(item.expiry_date), 'dd/MM/yyyy', { locale: ptBR }) : 'N/A'}
                                    </TableCell>
                                    <TableCell className="text-center">
                                        {getStatusBadge(item)}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end space-x-2">
                                            {isFixed && (
                                                <Button size="icon" variant="secondary" onClick={() => handleOpenHistory(item)} title="Ver Histórico de Entregas">
                                                    <ListOrdered className="h-4 w-4" />
                                                </Button>
                                            )}
                                            <Button size="icon" variant="outline" onClick={() => handleEdit(item)}>
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                            <Button size="icon" variant="destructive" onClick={() => handleRemove(item.id)}>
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
            
            <DeliveryHistoryModal
                item={selectedItem}
                deliveries={deliveries}
                isOpen={isHistoryModalOpen}
                onClose={() => setIsHistoryModalOpen(false)}
            />
            
            {itemToEdit && (
                <ItemFormModal
                    item={itemToEdit}
                    productId={itemToEdit.product_id}
                    deliveryModel={products.find(p => p.id === itemToEdit.product_id)?.delivery_model || 'unit'}
                    maxDeliveries={products.find(p => p.id === itemToEdit.product_id)?.max_deliveries || 1}
                    isOpen={isEditModalOpen}
                    onClose={() => {
                        setIsEditModalOpen(false);
                        setItemToEdit(null);
                        refetch();
                    }}
                    refetch={refetch}
                />
            )}
        </>
    );
};


const DeliveriesHistoryList: React.FC<{ deliveries: Delivery[], users: any[] }> = ({ deliveries, users }) => {
    
    const getUserName = (authUid: string) => {
        return users.find(u => u.auth_uid === authUid)?.full_name || 'N/A';
    };
    
    return (
        <div className="overflow-x-auto">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Pedido ID</TableHead>
                        <TableHead>Cliente</TableHead>
                        <TableHead>Produto</TableHead>
                        <TableHead>Credencial ID</TableHead>
                        <TableHead>Data Entrega</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {deliveries.map((delivery) => (
                        <TableRow key={delivery.id}>
                            <TableCell>{delivery.order_id.substring(0, 8)}...</TableCell>
                            <TableCell className="flex items-center">
                                <User className="h-4 w-4 mr-2 text-muted-foreground" />
                                {getUserName(delivery.orders?.user_id || '')}
                            </TableCell>
                            <TableCell>{delivery.product_items?.products?.title || 'N/A'}</TableCell>
                            <TableCell className="font-mono text-xs">{delivery.product_item_id.substring(0, 8)}...</TableCell>
                            <TableCell>{format(new Date(delivery.delivered_at), 'dd/MM/yyyy HH:mm', { locale: ptBR })}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
};


const AdminDeliverables: React.FC = () => {
  const { isAdmin, products, users, refetchAllData, productItems, deliveries } = useMarketplace();
  
  const [selectedProduct, setSelectedProduct] = useState<string | 'all'>('all');
  
  const filteredItems = selectedProduct === 'all' 
    ? productItems 
    : productItems.filter(item => item.product_id === selectedProduct);
    
  const totalItems = productItems.length;
  const totalDeliveries = deliveries.length;

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold flex items-center">
        <Key className="h-7 w-7 mr-3" /> Gerenciamento de Entregáveis
      </h2>
      <p className="text-muted-foreground">Gerencie as credenciais de acesso (Product Items) e o histórico de entregas (Deliveries).</p>
      
      <Tabs defaultValue="items">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="items">Credenciais ({totalItems})</TabsTrigger>
          <TabsTrigger value="history">Histórico de Entregas ({totalDeliveries})</TabsTrigger>
        </TabsList>
        
        <TabsContent value="items" className="mt-4">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>Credenciais Cadastradas</CardTitle>
                    <div className="flex space-x-2">
                        <Select value={selectedProduct} onValueChange={setSelectedProduct}>
                            <SelectTrigger className="w-[200px]">
                                <SelectValue placeholder="Filtrar por Produto" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todos os Produtos</SelectItem>
                                <Separator />
                                {products.map(p => (
                                    <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {/* Botão de Adicionar Credencial (Abre o modal de adição) */}
                        <Button onClick={() => toast.info("Use o formulário de Edição/Adição de Produto para gerenciar credenciais.")} disabled>
                            <PlusCircle className="h-4 w-4" />
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {filteredItems.length === 0 ? (
                        <p className="text-muted-foreground">Nenhuma credencial encontrada para o filtro selecionado.</p>
                    ) : (
                        <ProductItemsList items={filteredItems} deliveries={deliveries} refetch={refetchAllData} />
                    )}
                </CardContent>
            </Card>
        </TabsContent>
        
        <TabsContent value="history" className="mt-4">
            <Card>
                <CardHeader>
                    <CardTitle>Histórico Completo de Entregas</CardTitle>
                </CardHeader>
                <CardContent>
                    {deliveries.length === 0 ? (
                        <p className="text-muted-foreground">Nenhuma entrega registrada ainda.</p>
                    ) : (
                        <DeliveriesHistoryList deliveries={deliveries} users={users} />
                    )}
                </CardContent>
            </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminDeliverables;
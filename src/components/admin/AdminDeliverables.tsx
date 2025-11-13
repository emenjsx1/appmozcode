import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { PlusCircle, Edit, Trash2, Key, Copy, AlertTriangle, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';
import { Deliverable, Product } from '@/types/data';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { format } from 'date-fns';

// Regras Padrão (com o número de suporte substituído pela rota)
const DEFAULT_RULES = `
A senha NÃO PODE SER ALTERADA em hipótese alguma pelo cliente.
Qualquer tentativa de alteração resultará em bloqueio imediato da conta e perda automática do direito a reembolso.

Cada conta é pessoal e compartilhada apenas com o grupo de até X pessoas (conforme política interna).
Divulgação não autorizada, venda ou compartilhamento externo resultará em banimento permanente.

Em caso de dificuldade de acesso, o cliente deve contactar o suporte através da Central de Suporte (/support) antes de tentar qualquer modificação ou redefinição de senha.

Por motivos de segurança, a senha será alterada automaticamente a cada 30 dias.
Após a alteração, o novo acesso será reenviado ao cliente pelo entregador oficial.
Nenhuma ação manual deve ser feita pelo cliente.

O entregador é responsável por confirmar que o cliente recebeu e leu todas as regras antes da entrega final.
`;

interface DeliverableFormProps {
  deliverable?: Deliverable | null;
  products: Product[];
  isOpen: boolean;
  onClose: () => void;
  refetch: () => void;
}

const DeliverableForm: React.FC<DeliverableFormProps> = ({ deliverable, products, isOpen, onClose, refetch }) => {
  const isEditing = !!deliverable;
  const [formData, setFormData] = useState({
    product_id: deliverable?.product_id || products[0]?.id || '',
    platform: deliverable?.platform || '',
    email: deliverable?.email || '',
    password: deliverable?.password || '',
    expiry_date: deliverable?.expiry_date ? format(new Date(deliverable.expiry_date), 'yyyy-MM-dd') : '',
    delivery_agent: deliverable?.delivery_agent || 'MOZCODES',
    rules_text: deliverable?.rules_text || DEFAULT_RULES.trim(),
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  React.useEffect(() => {
    if (deliverable) {
      setFormData({
        product_id: deliverable.product_id || products[0]?.id || '',
        platform: deliverable.platform || '',
        email: deliverable.email || '',
        password: deliverable.password || '',
        expiry_date: deliverable.expiry_date ? format(new Date(deliverable.expiry_date), 'yyyy-MM-dd') : '',
        delivery_agent: deliverable.delivery_agent || 'MOZCODES',
        rules_text: deliverable.rules_text || DEFAULT_RULES.trim(),
      });
    } else if (products.length > 0) {
        setFormData(prev => ({
            ...prev,
            product_id: products[0].id,
            rules_text: DEFAULT_RULES.trim(),
        }));
    }
  }, [deliverable, products]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };
  
  const handleSelectChange = (name: keyof typeof formData, value: string) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const payload = {
      ...formData,
      expiry_date: formData.expiry_date ? new Date(formData.expiry_date).toISOString() : null,
    };

    try {
      let error;
      if (isEditing) {
        ({ error } = await supabase.from('deliverables').update(payload).eq('id', deliverable.id));
      } else {
        ({ error } = await supabase.from('deliverables').insert(payload));
      }

      if (error) throw new Error(error.message);

      toast.success(`Entregável ${isEditing ? 'atualizado' : 'adicionado'} com sucesso!`);
      refetch();
      onClose();
    } catch (error) {
      toast.error("Erro ao salvar entregável: " + (error as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] bg-card text-foreground border-border">
        <DialogHeader>
          <DialogTitle className="text-foreground">{isEditing ? 'Editar Entregável' : 'Adicionar Novo Entregável'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4 overflow-y-auto max-h-[70vh]">
          
          <div className="space-y-2">
            <Label htmlFor="product_id">Produto Associado</Label>
            <Select 
              value={formData.product_id} 
              onValueChange={(value) => handleSelectChange('product_id', value)}
              required
            >
              <SelectTrigger className="bg-input">
                <SelectValue placeholder="Selecione o Produto" />
              </SelectTrigger>
              <SelectContent className="bg-card">
                {products.map(p => (
                  <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="platform">Plataforma (Ex: Netflix)</Label>
              <Input id="platform" name="platform" value={formData.platform} onChange={handleChange} required className="bg-input" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="expiry_date">Validade / Renovação</Label>
              <Input id="expiry_date" name="expiry_date" type="date" value={formData.expiry_date} onChange={handleChange} className="bg-input" />
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="email">E-MAIL da Conta</Label>
              <Input id="email" name="email" type="email" value={formData.email} onChange={handleChange} required className="bg-input" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">SENHA da Conta</Label>
              <Input id="password" name="password" type="text" value={formData.password} onChange={handleChange} required className="bg-input" />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="delivery_agent">Entregador</Label>
            <Input id="delivery_agent" name="delivery_agent" value={formData.delivery_agent} onChange={handleChange} className="bg-input" />
          </div>
          
          <Separator />
          
          <div className="space-y-2">
            <Label htmlFor="rules_text">Regras e Penalidades (Texto Completo)</Label>
            <Textarea id="rules_text" name="rules_text" value={formData.rules_text} onChange={handleChange} rows={10} className="bg-input font-mono text-xs" />
            <p className="text-xs text-muted-foreground">Use a Central de Suporte (/support) como link de contato.</p>
          </div>

          <DialogFooter className="pt-6">
            <Button type="button" variant="outline" onClick={onClose} className="rounded-2xl">Cancelar</Button>
            <Button type="submit" disabled={isSubmitting} className="rounded-2xl">
              {isSubmitting ? "Salvando..." : "Salvar Entregável"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};


const DeliverableDisplay: React.FC<{ deliverable: Deliverable }> = ({ deliverable }) => {
    const rules = deliverable.rules_text || DEFAULT_RULES;
    
    const handleCopy = (text: string, label: string) => {
        navigator.clipboard.writeText(text);
        toast.info(`${label} copiado!`);
    };
    
    const formattedExpiry = deliverable.expiry_date 
        ? format(new Date(deliverable.expiry_date), 'dd/MM/yyyy') 
        : 'N/A';

    return (
        <Card className="shadow-lg border-2 border-primary/50">
            <CardHeader className="bg-primary/10">
                <CardTitle className="text-2xl text-primary flex items-center">
                    <Key className="h-6 w-6 mr-2" /> {deliverable.platform} - Credenciais
                </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
                
                {/* Dados da Conta */}
                <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label className="text-sm font-medium text-muted-foreground">E-MAIL:</Label>
                        <div className="flex items-center space-x-2">
                            <Input value={deliverable.email} readOnly className="font-mono bg-muted" />
                            <Button size="icon" variant="secondary" onClick={() => handleCopy(deliverable.email, 'E-mail')}>
                                <Copy className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label className="text-sm font-medium text-muted-foreground">SENHA:</Label>
                        <div className="flex items-center space-x-2">
                            <Input value={deliverable.password} readOnly className="font-mono bg-muted" />
                            <Button size="icon" variant="secondary" onClick={() => handleCopy(deliverable.password, 'Senha')}>
                                <Copy className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                        <Label className="text-sm font-medium text-muted-foreground">PLATAFORMA:</Label>
                        <p className="font-semibold">{deliverable.platform}</p>
                    </div>
                    <div>
                        <Label className="text-sm font-medium text-muted-foreground">VALIDADE / RENOVAÇÃO:</Label>
                        <p className="font-semibold">{formattedExpiry}</p>
                    </div>
                    <div>
                        <Label className="text-sm font-medium text-muted-foreground">ENTREGADOR:</Label>
                        <p className="font-semibold">{deliverable.delivery_agent}</p>
                    </div>
                </div>

                <Separator />

                {/* Regras e Penalidades */}
                <div className="p-4 bg-destructive/10 border border-destructive rounded-lg space-y-3">
                    <h3 className="text-lg font-bold text-destructive flex items-center">
                        <AlertTriangle className="h-5 w-5 mr-2" /> Nota B — Regras e Penalidades
                    </h3>
                    <div className="text-sm text-destructive space-y-2 whitespace-pre-wrap">
                        {rules}
                    </div>
                    <Link to="/support" className="text-xs text-primary hover:underline flex items-center">
                        <MessageSquare className="h-3 w-3 mr-1" /> Central de Suporte
                    </Link>
                </div>
            </CardContent>
        </Card>
    );
};


const AdminDeliverables = () => {
  const { products } = useMarketplace();
  const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDeliverable, setSelectedDeliverable] = useState<Deliverable | null>(null);

  const fetchDeliverables = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('deliverables')
      .select('*, products(title)')
      .order('created_at', { ascending: false });

    if (error) {
      toast.error("Erro ao carregar entregáveis: " + error.message);
      setDeliverables([]);
    } else {
      setDeliverables(data as Deliverable[]);
    }
    setIsLoading(false);
  };

  React.useEffect(() => {
    fetchDeliverables();
  }, []);
  
  const handleEdit = (deliverable: Deliverable) => {
    setSelectedDeliverable(deliverable);
    setIsModalOpen(true);
  };

  const handleRemove = async (id: string) => {
    if (!window.confirm("Tem certeza que deseja remover este entregável?")) return;
    
    const loadingToastId = toast.loading("Removendo entregável...");
    try {
      const { error } = await supabase.from('deliverables').delete().eq('id', id);
      if (error) throw new Error(error.message);
      
      toast.dismiss(loadingToastId);
      toast.success("Entregável removido com sucesso.");
      fetchDeliverables();
    } catch (error) {
      toast.dismiss(loadingToastId);
      toast.error("Erro ao remover: " + (error as Error).message);
    }
  };

  const handleCloseModal = () => {
    setSelectedDeliverable(null);
    setIsModalOpen(false);
  };

  if (isLoading) {
    return <div className="text-center py-12"><Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" /> Carregando Entregáveis...</div>;
  }
  
  // Exibe o primeiro entregável em destaque (para mostrar o design)
  const featuredDeliverable = deliverables[0];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold">Gerenciamento de Entregáveis (Contas/Credenciais)</h2>
        <Button onClick={() => { setSelectedDeliverable(null); setIsModalOpen(true); }} className="rounded-2xl">
          <PlusCircle className="mr-2 h-4 w-4" /> Adicionar Credencial
        </Button>
      </div>
      
      {/* Seção de Visualização (Design Solicitado) */}
      {featuredDeliverable && (
          <section className="space-y-4">
              <h3 className="text-2xl font-bold">Visualização do Entregável (Exemplo)</h3>
              <DeliverableDisplay deliverable={featuredDeliverable} />
          </section>
      )}

      {/* Tabela de Gerenciamento */}
      <Card>
        <CardHeader>
          <CardTitle>Lista de Credenciais ({deliverables.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Plataforma</TableHead>
                  <TableHead>Produto</TableHead>
                  <TableHead>E-mail</TableHead>
                  <TableHead>Validade</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {deliverables.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="font-medium">{d.platform}</TableCell>
                    <TableCell>{d.products?.title || 'N/A'}</TableCell>
                    <TableCell>{d.email}</TableCell>
                    <TableCell>{d.expiry_date ? new Date(d.expiry_date).toLocaleDateString() : 'Permanente'}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Button variant="outline" size="icon" onClick={() => handleEdit(d)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="destructive" size="icon" onClick={() => handleRemove(d.id)}>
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
      
      {/* Modal de Adição/Edição */}
      <DeliverableForm
        deliverable={selectedDeliverable}
        products={products}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        refetch={fetchDeliverables}
      />
    </div>
  );
};

export default AdminDeliverables;
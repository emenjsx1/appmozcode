import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MessageSquare, Send, Loader2, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { Ticket } from '@/types/data';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input'; // Importação adicionada
import { cn } from '@/lib/utils';
import { sendEmailNotification } from '@/utils/email'; 
import { Separator } from '@/components/ui/separator'; 

const getStatusBadge = (status: Ticket['status']) => {
  switch (status) {
    case 'Open':
      return <Badge variant="destructive">Aberto</Badge>;
    case 'In Progress':
      return <Badge className="bg-yellow-500 hover:bg-yellow-500/90 text-black">Em Progresso</Badge>;
    case 'Closed':
      return <Badge className="bg-green-500 hover:bg-green-500/90">Fechado</Badge>;
    default:
      return <Badge variant="outline">Desconhecido</Badge>;
  }
};

const getPriorityBadge = (priority: Ticket['priority']) => {
  switch (priority) {
    case 'High':
      return <Badge variant="destructive" className="bg-red-700 hover:bg-red-700/90">Alta</Badge>;
    case 'Medium':
      return <Badge className="bg-yellow-600 hover:bg-yellow-600/90 text-white">Média</Badge>;
    case 'Low':
      return <Badge variant="secondary">Baixa</Badge>;
    default:
      return <Badge variant="outline">N/A</Badge>;
  }
};

interface ResponseModalProps {
  ticket: Ticket;
  isOpen: boolean;
  onClose: () => void;
  refetch: () => void;
}

const ResponseModal: React.FC<ResponseModalProps> = ({ ticket, isOpen, onClose, refetch }) => {
  const { users } = useMarketplace();
  const [response, setResponse] = useState(ticket.admin_response || '');
  const [status, setStatus] = useState<Ticket['status']>(ticket.status);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Determina o e-mail do destinatário
  const recipient = users.find(u => u.auth_uid === ticket.user_id);
  const recipientEmail = recipient?.email || ticket.users_profiles?.email; // Fallback para o email do join (se o ticket for de um usuário logado)
  const customerName = recipient?.full_name || 'Cliente';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const loadingToastId = toast.loading(`Atualizando Ticket #${ticket.id.substring(0, 8)}...`);
    
    const finalResponse = response || 'Seu ticket está sendo analisado pela nossa equipe.';

    try {
      const { error } = await supabase
        .from('tickets')
        .update({ 
          admin_response: finalResponse,
          status: status,
        })
        .eq('id', ticket.id);

      if (error) throw new Error(error.message);
      
      // Envio de E-mail de Resposta (NOVO)
      if (recipientEmail) {
          await sendEmailNotification({
              type: 'ticket_response',
              data: {
                  customerName: customerName,
                  ticketId: ticket.id,
                  subject: ticket.subject,
                  status: status,
                  adminResponse: finalResponse,
              },
              recipientEmail: recipientEmail,
          });
      } else {
          toast.warning("E-mail do destinatário não encontrado. Resposta enviada, mas e-mail pulado.");
      }

      toast.dismiss(loadingToastId);
      toast.success(`Ticket #${ticket.id.substring(0, 8)} atualizado e respondido.`);
      refetch();
      onClose();
    } catch (error) {
      toast.dismiss(loadingToastId);
      toast.error("Erro ao responder ticket: " + (error as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Responder Ticket: {ticket.subject}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          
          {/* Detalhes do Ticket */}
          <Card className="bg-muted/50">
            <CardContent className="p-4 text-sm space-y-2">
              <p><strong>Cliente:</strong> {ticket.users_profiles?.full_name || 'N/A'} ({ticket.users_profiles?.email || 'E-mail não disponível'})</p>
              <p><strong>Criado em:</strong> {new Date(ticket.created_at).toLocaleString()}</p>
              <Separator />
              <p className="font-semibold">Descrição:</p>
              <p className="whitespace-pre-wrap text-muted-foreground">{ticket.description}</p>
            </CardContent>
          </Card>
          
          {/* Resposta do Admin */}
          <div className="space-y-2">
            <Label htmlFor="response">Sua Resposta (Visível para o Cliente)</Label>
            <Textarea 
              id="response" 
              value={response} 
              onChange={(e) => setResponse(e.target.value)} 
              rows={5} 
              placeholder="Digite a resposta para o cliente..."
              required
            />
          </div>
          
          {/* Status e Prioridade */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select value={status} onValueChange={(value) => setStatus(value as Ticket['status'])}>
                <SelectTrigger>
                  <SelectValue placeholder="Mudar Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Open">Aberto</SelectItem>
                  <SelectItem value="In Progress">Em Progresso</SelectItem>
                  <SelectItem value="Closed">Fechado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Prioridade</Label>
              <Input value={ticket.priority} disabled className="bg-muted" />
            </div>
          </div>

          <DialogFooter className="pt-6">
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
              Enviar Resposta e Atualizar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};


const AdminTickets = () => {
  const { tickets, refetchAllData } = useMarketplace();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);

  const openTickets = tickets.filter(t => t.status === 'Open' || t.status === 'In Progress');
  const closedTickets = tickets.filter(t => t.status === 'Closed');

  const handleOpenResponse = (ticket: Ticket) => {
    setSelectedTicket(ticket);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold">Gerenciamento de Tickets de Suporte</h2>
      
      {/* Estatísticas Rápidas */}
      <div className="grid md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tickets Abertos</CardTitle>
            <MessageSquare className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{openTickets.length}</div>
            <p className="text-xs text-muted-foreground">Aguardando resposta</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tickets Fechados</CardTitle>
            <Mail className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{closedTickets.length}</div>
            <p className="text-xs text-muted-foreground">Resolvidos</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabela de Tickets Abertos/Em Progresso */}
      <Card>
        <CardHeader>
          <CardTitle>Tickets Ativos ({openTickets.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {openTickets.length === 0 ? (
            <p className="text-muted-foreground">Nenhum ticket ativo no momento.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Assunto</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Prioridade</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {openTickets.map((ticket) => (
                    <TableRow key={ticket.id}>
                      <TableCell className="font-medium">{ticket.id.substring(0, 8)}...</TableCell>
                      <TableCell>{ticket.subject}</TableCell>
                      <TableCell>{ticket.users_profiles?.full_name || 'N/A'}</TableCell>
                      <TableCell>{getStatusBadge(ticket.status)}</TableCell>
                      <TableCell>{getPriorityBadge(ticket.priority)}</TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" onClick={() => handleOpenResponse(ticket)}>
                          <Send className="h-4 w-4 mr-1" /> Responder
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
      
      {/* Modal de Resposta */}
      {selectedTicket && (
        <ResponseModal
          ticket={selectedTicket}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          refetch={refetchAllData}
        />
      )}
    </div>
  );
};

export default AdminTickets;
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MessageSquare, Send, Loader2, Mail, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Ticket } from '@/types/data';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { sendEmailNotification } from '@/utils/email'; 
import { Separator } from '@/components/ui/separator'; 
import TicketChat from '../TicketChat'; // Importado com caminho relativo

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
  const { users, currentUser } = useMarketplace();
  const [status, setStatus] = useState<Ticket['status']>(ticket.status);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Determina o e-mail do destinatário (para notificação de status)
  const recipientEmail = ticket.users_profiles?.email;
  const customerName = ticket.users_profiles?.full_name || 'Cliente';

  React.useEffect(() => {
      setStatus(ticket.status);
  }, [ticket]);

  const handleUpdateStatus = async () => {
    if (status === ticket.status) {
        toast.info("Nenhuma mudança de status detectada.");
        return;
    }
    
    setIsSubmitting(true);
    const loadingToastId = toast.loading(`Atualizando status do Ticket #${ticket.id.substring(0, 8)}...`);

    try {
      const { error } = await supabase
        .from('tickets')
        .update({ 
          status: status,
        })
        .eq('id', ticket.id);

      if (error) throw new Error(error.message);
      
      // Envio de E-mail de Notificação de Status (Opcional)
      if (recipientEmail) {
          // Simulação de envio de notificação de status (usando o template de resposta, mas sem admin_response)
          await sendEmailNotification({
              type: 'ticket_response',
              data: {
                  customerName: customerName,
                  ticketId: ticket.id,
                  subject: ticket.subject,
                  status: status,
                  adminResponse: `O status do seu ticket foi alterado para ${status}. Verifique o histórico de mensagens para mais detalhes.`,
              },
              recipientEmail: recipientEmail,
          });
      }

      toast.dismiss(loadingToastId);
      toast.success(`Status do Ticket #${ticket.id.substring(0, 8)} alterado para ${status}.`);
      refetch();
      onClose();
    } catch (error) {
      toast.dismiss(loadingToastId);
      toast.error("Erro ao atualizar status: " + (error as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Função para ser chamada pelo TicketChat quando uma nova mensagem for enviada
  const handleMessageSent = () => {
      refetch();
      // Se o admin envia uma mensagem, o status deve ir para 'In Progress' se estiver 'Open'
      if (ticket.status === 'Open') {
          setStatus('In Progress');
      }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[800px] h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Ticket #{ticket.id.substring(0, 8)}: {ticket.subject}</DialogTitle>
        </DialogHeader>
        
        <div className="grid lg:grid-cols-3 gap-4 flex-grow overflow-hidden">
            
            {/* Coluna 1: Chat */}
            <div className="lg:col-span-2 h-full">
                <TicketChat 
                    ticket={ticket} 
                    onMessageSent={handleMessageSent} 
                    isAdminView={true} 
                />
            </div>
            
            {/* Coluna 2: Detalhes e Ações */}
            <div className="lg:col-span-1 space-y-4 flex flex-col">
                <Card className="flex-shrink-0">
                    <CardHeader className="p-3 pb-0"><CardTitle className="text-base">Detalhes</CardTitle></CardHeader>
                    <CardContent className="p-3 text-sm space-y-2">
                        <p><strong>Cliente:</strong> {customerName}</p>
                        <p><strong>E-mail:</strong> {ticket.users_profiles?.email || 'N/A'}</p>
                        <p><strong>Criado em:</strong> {new Date(ticket.created_at).toLocaleDateString()}</p>
                        <p><strong>Prioridade:</strong> {getPriorityBadge(ticket.priority)}</p>
                    </CardContent>
                </Card>
                
                <Card className="flex-shrink-0">
                    <CardHeader className="p-3 pb-0"><CardTitle className="text-base">Gerenciar Status</CardTitle></CardHeader>
                    <CardContent className="p-3 space-y-3">
                        <div className="space-y-2">
                            <Label htmlFor="status">Status Atual: {getStatusBadge(ticket.status)}</Label>
                            <Select value={status} onValueChange={(value) => setStatus(value as Ticket['status'])} disabled={isSubmitting}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Mudar Status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Open">Aberto</SelectItem>
                                    <SelectItem value="In Progress">Em Progresso</SelectItem>
                                    <SelectItem value="Closed">Fechado (Resolvido)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <Button 
                            onClick={handleUpdateStatus} 
                            disabled={isSubmitting || status === ticket.status}
                            className="w-full"
                        >
                            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle className="h-4 w-4 mr-2" />}
                            Salvar Status
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>

        <DialogFooter className="pt-4 flex-shrink-0">
          <Button type="button" variant="outline" onClick={onClose}>Fechar</Button>
        </DialogFooter>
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
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Mail, Eye, Loader2, CheckCircle, MessageSquare } from 'lucide-react';
import { InboundEmail } from '@/hooks/use-supabase-data';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

interface EmailViewModalProps {
    email: InboundEmail | null;
    isOpen: boolean;
    onClose: () => void;
    refetch: () => void;
}

const EmailViewModal: React.FC<EmailViewModalProps> = ({ email, isOpen, onClose, refetch }) => {
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    if (!email) return null;
    
    const handleMarkAsProcessed = async () => {
        setIsSubmitting(true);
        try {
            const { error } = await supabase
                .from('inbound_emails')
                .update({ is_processed: true })
                .eq('id', email.id);
                
            if (error) throw new Error(error.message);
            
            toast.success("E-mail marcado como processado.");
            refetch();
            onClose();
        } catch (error) {
            toast.error("Erro ao atualizar status: " + (error as Error).message);
        } finally {
            setIsSubmitting(false);
        }
    };
    
    // Simulação de criação de ticket a partir do e-mail
    const handleCreateTicket = async () => {
        setIsSubmitting(true);
        const loadingToastId = toast.loading("Criando ticket a partir do e-mail...");
        
        try {
            const { error } = await supabase
                .from('tickets')
                .insert({
                    user_id: null, // Usuário anônimo (não logado)
                    subject: `[EMAIL] ${email.subject}`,
                    description: `E-mail de: ${email.sender_email}\n\n---\n\n${email.body_text}`,
                    priority: 'Medium',
                    status: 'Open',
                });
                
            if (error) throw new Error(error.message);
            
            // Marca o e-mail como processado após a criação do ticket
            await supabase
                .from('inbound_emails')
                .update({ is_processed: true })
                .eq('id', email.id);
                
            toast.dismiss(loadingToastId);
            toast.success("Ticket criado com sucesso! E-mail marcado como processado.");
            refetch();
            onClose();
        } catch (error) {
            toast.dismiss(loadingToastId);
            toast.error("Erro ao criar ticket: " + (error as Error).message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[800px] max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle className="flex items-center space-x-2">
                        <Mail className="h-5 w-5" /> 
                        <span>{email.subject}</span>
                    </DialogTitle>
                </DialogHeader>
                
                <div className="flex-grow overflow-y-auto p-4 space-y-4 border-t">
                    <div className="text-sm space-y-1">
                        <p><strong>De:</strong> {email.sender_email}</p>
                        <p><strong>Recebido em:</strong> {format(new Date(email.received_at), 'dd/MM/yyyy HH:mm', { locale: ptBR })}</p>
                        <p><strong>Status:</strong> {email.is_processed ? <Badge variant="secondary">Processado</Badge> : <Badge variant="destructive">Novo</Badge>}</p>
                    </div>
                    
                    <Separator />
                    
                    <div className="bg-muted p-4 rounded-lg whitespace-pre-wrap text-sm">
                        {email.body_text}
                    </div>
                </div>

                <DialogFooter className="pt-4 flex-shrink-0 flex justify-between">
                    <Button 
                        type="button" 
                        variant="secondary" 
                        onClick={handleCreateTicket}
                        disabled={isSubmitting || email.is_processed}
                    >
                        <MessageSquare className="h-4 w-4 mr-2" /> 
                        {isSubmitting ? "Criando Ticket..." : "Criar Ticket de Suporte"}
                    </Button>
                    <div className="flex space-x-2">
                        <Button type="button" variant="outline" onClick={onClose}>Fechar</Button>
                        {!email.is_processed && (
                            <Button 
                                onClick={handleMarkAsProcessed} 
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle className="h-4 w-4 mr-2" />}
                                Marcar como Processado
                            </Button>
                        )}
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};


const AdminInboundEmails: React.FC = () => {
  const { inboundEmails, refetchAllData } = useMarketplace();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEmail, setSelectedEmail] = useState<InboundEmail | null>(null);

  const unreadEmails = inboundEmails.filter(e => !e.is_processed);

  const handleViewEmail = (email: InboundEmail) => {
    setSelectedEmail(email);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold flex items-center">
        <Mail className="h-7 w-7 mr-3" /> E-mails Recebidos (Inbound)
      </h2>
      <p className="text-muted-foreground">E-mails enviados diretamente para o seu endereço de suporte via Resend Webhook.</p>
      
      <Card>
        <CardHeader>
          <CardTitle>Caixa de Entrada ({unreadEmails.length} não processados)</CardTitle>
        </CardHeader>
        <CardContent>
          {inboundEmails.length === 0 ? (
            <p className="text-muted-foreground">Nenhum e-mail recebido ainda.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[150px]">Status</TableHead>
                    <TableHead>Assunto</TableHead>
                    <TableHead>Remetente</TableHead>
                    <TableHead>Recebido em</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inboundEmails.map((email) => (
                    <TableRow key={email.id} className={!email.is_processed ? "bg-accent/50 hover:bg-accent" : "hover:bg-accent/50"}>
                      <TableCell>{email.is_processed ? <Badge variant="secondary">Processado</Badge> : <Badge variant="destructive">Novo</Badge>}</TableCell>
                      <TableCell className="font-medium max-w-[300px] truncate">{email.subject}</TableCell>
                      <TableCell>{email.sender_email}</TableCell>
                      <TableCell>{format(new Date(email.received_at), 'dd/MM/yyyy HH:mm', { locale: ptBR })}</TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" onClick={() => handleViewEmail(email)}>
                          <Eye className="h-4 w-4 mr-1" /> Ver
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
      
      <EmailViewModal
        email={selectedEmail}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        refetch={refetchAllData}
      />
    </div>
  );
};

export default AdminInboundEmails;
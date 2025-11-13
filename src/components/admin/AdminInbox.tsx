import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Mail, MessageSquare, Send, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Ticket } from '@/types/data';

const getStatusBadge = (status: Ticket['status']) => {
  switch (status) {
    case 'Open':
      return <Badge variant="destructive">Novo</Badge>;
    case 'In Progress':
      return <Badge className="bg-yellow-500 hover:bg-yellow-500/90 text-black">Em Progresso</Badge>;
    case 'Closed':
      return <Badge className="bg-green-500 hover:bg-green-500/90">Fechado</Badge>;
    default:
      return <Badge variant="outline">Desconhecido</Badge>;
  }
};

const AdminInbox: React.FC = () => {
  const { tickets } = useMarketplace();
  
  // Filtra tickets abertos e em progresso, ordenados por data de criação
  const activeTickets = tickets
    .filter(t => t.status === 'Open' || t.status === 'In Progress')
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold flex items-center">
        <Mail className="h-7 w-7 mr-3" /> Caixa de Entrada (Tickets Ativos)
      </h2>
      
      <Card>
        <CardHeader>
          <CardTitle>Mensagens de Clientes ({activeTickets.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {activeTickets.length === 0 ? (
            <p className="text-muted-foreground">Nenhuma mensagem nova na caixa de entrada.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[150px]">Status</TableHead>
                    <TableHead>Assunto</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activeTickets.map((ticket) => (
                    <TableRow key={ticket.id} className="cursor-pointer hover:bg-accent/50">
                      <TableCell>{getStatusBadge(ticket.status)}</TableCell>
                      <TableCell className="font-medium max-w-[300px] truncate">{ticket.subject}</TableCell>
                      <TableCell>{ticket.users_profiles?.full_name || 'Anônimo'}</TableCell>
                      <TableCell>{new Date(ticket.created_at).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right">
                        <Link to="/admin/tickets">
                            <Button size="sm" variant="secondary">
                              <Send className="h-4 w-4 mr-1" /> Responder
                            </Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
      
      <div className="text-center pt-4">
        <Link to="/admin/tickets">
            <Button variant="outline">
                <MessageSquare className="h-4 w-4 mr-2" /> Ver Gerenciamento Completo de Tickets
            </Button>
        </Link>
      </div>
    </div>
  );
};

export default AdminInbox;
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Mail, CheckCircle, AlertTriangle, Key, ShoppingBag, Trash2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { AdminNotification } from '@/hooks/use-supabase-data';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

const getNotificationIcon = (type: string) => {
  switch (type) {
    case 'renewal_alert':
      return <Key className="h-5 w-5 text-yellow-600" />;
    case 'new_order':
      return <ShoppingBag className="h-5 w-5 text-green-600" />;
    case 'new_refund':
      return <AlertTriangle className="h-5 w-5 text-red-600" />;
    default:
      return <Mail className="h-5 w-5 text-primary" />;
  }
};

const getNotificationBadge = (isRead: boolean) => {
  return isRead 
    ? <Badge variant="secondary">Lida</Badge> 
    : <Badge className="bg-destructive hover:bg-destructive/90 animate-pulse">Nova</Badge>;
};

const AdminNotificationsPage: React.FC = () => {
  const { adminNotifications, refetchAllData } = useMarketplace();
  const [isUpdating, setIsUpdating] = useState(false);

  const unreadCount = adminNotifications.filter(n => !n.is_read).length;

  const handleMarkAsRead = async (notificationId: string) => {
    setIsUpdating(true);
    try {
      const { error } = await supabase
        .from('admin_notifications')
        .update({ is_read: true })
        .eq('id', notificationId);

      if (error) throw new Error(error.message);
      
      toast.success("Notificação marcada como lida.");
      refetchAllData();
    } catch (error) {
      toast.error("Erro ao marcar como lida: " + (error as Error).message);
    } finally {
      setIsUpdating(false);
    }
  };
  
  const handleDelete = async (notificationId: string) => {
    if (!window.confirm("Tem certeza que deseja deletar esta notificação?")) return;
    
    setIsUpdating(true);
    try {
      const { error } = await supabase
        .from('admin_notifications')
        .delete()
        .eq('id', notificationId);

      if (error) throw new Error(error.message);
      
      toast.success("Notificação deletada.");
      refetchAllData();
    } catch (error) {
      toast.error("Erro ao deletar: " + (error as Error).message);
    } finally {
      setIsUpdating(false);
    }
  };
  
  const getActionLink = (notification: AdminNotification) => {
      if (!notification.related_id) return null;
      
      switch (notification.type) {
          case 'new_order':
              return '/admin/orders'; // Redireciona para a lista de pedidos
          case 'renewal_alert':
              return '/admin/deliverables'; // Redireciona para a lista de entregáveis
          case 'new_refund':
              return '/admin/refunds';
          default:
              return null;
      }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold flex items-center">
        <Mail className="h-7 w-7 mr-3" /> Notificações do Sistema
      </h2>
      
      <Card>
        <CardHeader>
          <CardTitle>Alertas Importantes ({unreadCount} não lidos)</CardTitle>
        </CardHeader>
        <CardContent>
          {adminNotifications.length === 0 ? (
            <p className="text-muted-foreground">Nenhum alerta de sistema no momento.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]"></TableHead>
                    <TableHead>Título</TableHead>
                    <TableHead>Corpo</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {adminNotifications.map((notification) => {
                    const actionLink = getActionLink(notification);
                    return (
                      <TableRow key={notification.id} className={cn(!notification.is_read && "bg-accent/50 hover:bg-accent")}>
                        <TableCell>{getNotificationIcon(notification.type)}</TableCell>
                        <TableCell className="font-medium">{notification.title}</TableCell>
                        <TableCell className="max-w-[300px] truncate text-sm text-muted-foreground">{notification.body}</TableCell>
                        <TableCell>{format(new Date(notification.created_at), 'dd/MM/yyyy HH:mm', { locale: ptBR })}</TableCell>
                        <TableCell className="text-center">{getNotificationBadge(notification.is_read)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end space-x-2">
                            {actionLink && (
                                <Link to={actionLink}>
                                    <Button size="sm" variant="secondary">
                                        Ver Detalhes
                                    </Button>
                                </Link>
                            )}
                            {!notification.is_read && (
                              <Button size="icon" onClick={() => handleMarkAsRead(notification.id)} disabled={isUpdating}>
                                <CheckCircle className="h-4 w-4" />
                              </Button>
                            )}
                            <Button size="icon" variant="destructive" onClick={() => handleDelete(notification.id)} disabled={isUpdating}>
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
          )}
        </CardContent>
      </Card>
      
      {isUpdating && (
          <div className="fixed inset-0 bg-background/50 z-[9999] flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
      )}
    </div>
  );
};

export default AdminNotificationsPage;
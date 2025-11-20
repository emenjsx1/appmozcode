import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, Lock, User, Edit, AlertTriangle } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useMarketplace } from '@/context/MarketplaceContext';
import { format, subDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const SecurityReports: React.FC = () => {
  const { auditLogs } = useMarketplace();
  const now = new Date();
  const yesterday = subDays(now, 1);

  // Filtra logs das últimas 24 horas
  const logsLast24Hours = useMemo(() => {
    return auditLogs.filter(log => new Date(log.timestamp) > yesterday);
  }, [auditLogs]);

  const failedLogins = logsLast24Hours.filter(log => log.action === 'Login Attempt' && log.status === 'Failed');
  const adminActions = logsLast24Hours.filter(log => log.is_admin_action);
  
  const lastAdminAction = adminActions[0];

  return (
    <div className="space-y-6">
      <h3 className="text-2xl font-bold flex items-center"><Shield className="h-6 w-6 mr-2" /> Segurança & Auditoria</h3>
      <p className="text-muted-foreground">Monitoramento de acessos, tentativas falhadas e ações administrativas.</p>
      
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Tentativas de Login Falhadas (24h)</CardTitle></CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{failedLogins.length}</div>
            <p className="text-xs text-muted-foreground">Ações suspeitas registradas nas últimas 24h.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Última Ação Admin</CardTitle></CardHeader>
          <CardContent>
            <div className="text-sm font-bold line-clamp-1">{lastAdminAction?.action || 'N/A'}</div>
            <p className="text-xs text-muted-foreground">
                {lastAdminAction?.timestamp ? format(new Date(lastAdminAction.timestamp), 'dd/MM/yyyy HH:mm', { locale: ptBR }) : 'N/A'}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Logs de Auditoria Recentes ({auditLogs.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {auditLogs.length === 0 ? (
            <p className="text-muted-foreground">Nenhum log de auditoria encontrado.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data/Hora</TableHead>
                    <TableHead>Usuário/E-mail</TableHead>
                    <TableHead>Ação</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {auditLogs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="font-mono text-xs">
                        {format(new Date(log.timestamp), 'dd/MM/yyyy HH:mm', { locale: ptBR })}
                      </TableCell>
                      <TableCell>{log.user_email || log.user_id?.substring(0, 8) || 'N/A'}</TableCell>
                      <TableCell>{log.action}</TableCell>
                      <TableCell>
                          <Badge variant={log.status === 'Success' ? 'default' : log.status === 'Failed' ? 'destructive' : 'secondary'}>
                              {log.status}
                          </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default SecurityReports;
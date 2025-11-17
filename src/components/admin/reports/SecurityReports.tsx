import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, Lock, User, Edit, AlertTriangle } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

const SecurityReports: React.FC = () => {
  // Simulação de Logs de Auditoria
  const auditLogs = [
    { id: 1, timestamp: '2024-08-15 10:30', user: 'admin@mozcodes.space', action: 'Produto Editado: Netflix Premium', status: 'Success' },
    { id: 2, timestamp: '2024-08-15 09:45', user: 'joao.silva@email.com', action: 'Login', status: 'Success' },
    { id: 3, timestamp: '2024-08-15 09:40', user: 'unknown_ip', action: 'Tentativa de Login', status: 'Failed', details: 'Credenciais inválidas' },
    { id: 4, timestamp: '2024-08-14 18:00', user: 'admin@mozcodes.space', action: 'Categoria Criada: Jogos', status: 'Success' },
  ];
  
  // Simulação de Logins Falhados
  const failedLogins = auditLogs.filter(log => log.status === 'Failed');

  return (
    <div className="space-y-6">
      <h3 className="text-2xl font-bold flex items-center"><Shield className="h-6 w-6 mr-2" /> Segurança & Auditoria</h3>
      <p className="text-muted-foreground">Monitoramento de acessos, tentativas falhadas e ações administrativas.</p>
      
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Tentativas de Login Falhadas (24h)</CardTitle></CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{failedLogins.length}</div>
            <p className="text-xs text-muted-foreground">Ações suspeitas registradas.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Última Ação Admin</CardTitle></CardHeader>
          <CardContent>
            <div className="text-sm font-bold line-clamp-1">{auditLogs[0]?.action || 'N/A'}</div>
            <p className="text-xs text-muted-foreground">{auditLogs[0]?.timestamp || 'N/A'}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Logs de Auditoria Recentes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data/Hora</TableHead>
                  <TableHead>Usuário/IP</TableHead>
                  <TableHead>Ação</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auditLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="font-mono text-xs">{log.timestamp}</TableCell>
                    <TableCell>{log.user}</TableCell>
                    <TableCell>{log.action}</TableCell>
                    <TableCell>
                        <Badge variant={log.status === 'Success' ? 'default' : 'destructive'}>
                            {log.status}
                        </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SecurityReports;
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Activity, Clock, Zap, Smartphone, AlertTriangle } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

const PerformanceReports: React.FC = () => {
  // Simulação de Métricas de Performance
  const performanceMetrics = [
    { metric: 'Tempo de Resposta da API (Média)', value: '150 ms', status: 'Good' },
    { metric: 'Latência do Supabase (Média)', value: '80 ms', status: 'Good' },
    { metric: 'Requisições por Minuto (Pico)', value: '450 RPM', status: 'Good' },
    { metric: 'Erros 500 (Últimas 24h)', value: '2', status: 'Warning' },
    { metric: 'Erros 404 (Últimas 24h)', value: '12', status: 'Good' },
  ];
  
  // Simulação de Estatísticas por Dispositivo
  const deviceStats = [
      { device: 'Mobile', sessions: 75, conversion: '2.1%' },
      { device: 'Desktop', sessions: 20, conversion: '3.5%' },
      { device: 'Tablet', sessions: 5, conversion: '1.0%' },
  ];

  return (
    <div className="space-y-6">
      <h3 className="text-2xl font-bold flex items-center"><Activity className="h-6 w-6 mr-2" /> Performance do Sistema</h3>
      <p className="text-muted-foreground">Monitoramento da saúde e velocidade da aplicação.</p>
      
      <Card>
        <CardHeader><CardTitle>Métricas de Latência e Erros</CardTitle></CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-4">
            {performanceMetrics.map((metric, index) => (
              <Card key={index} className="p-4">
                <p className="text-sm font-medium text-muted-foreground">{metric.metric}</p>
                <div className="text-xl font-bold mt-1 flex items-center">
                    {metric.value}
                    <Badge variant={metric.status === 'Good' ? 'default' : 'destructive'} className="ml-2">
                        {metric.status}
                    </Badge>
                </div>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader><CardTitle>Estatísticas por Dispositivo (Simulado)</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Dispositivo</TableHead>
                  <TableHead>Sessões %</TableHead>
                  <TableHead>Taxa de Conversão</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {deviceStats.map((stat) => (
                  <TableRow key={stat.device}>
                    <TableCell className="font-medium flex items-center">
                        <Smartphone className="h-4 w-4 mr-2" /> {stat.device}
                    </TableCell>
                    <TableCell>{stat.sessions}%</TableCell>
                    <TableCell>{stat.conversion}</TableCell>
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

export default PerformanceReports;
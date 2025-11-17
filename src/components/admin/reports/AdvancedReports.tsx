import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, Filter, Tag, MousePointerClick } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { formatMetical } from '@/lib/formatters';

const AdvancedReports: React.FC = () => {
  // Simulação de Funil de Compra
  const funnelData = [
    { step: 'Visualização (Home/Categoria)', count: 1000, total: 1000, icon: TrendingUp },
    { step: 'Clique no Produto', count: 500, total: 1000, icon: MousePointerClick },
    { step: 'Adicionar ao Carrinho', count: 150, total: 1000, icon: Filter }, // Usando Filter como substituto
    { step: 'Pagamento Iniciado', count: 100, total: 1000, icon: Filter }, // Usando Filter como substituto
    { step: 'Pedido Concluído', count: 80, total: 1000, icon: Filter }, // Usando Filter como substituto
  ];
  
  // Simulação de Origem de Tráfego (UTMs)
  const utmData = [
      { source: 'facebook', campaign: 'promo_verao', sales: 50, revenue: 35000 },
      { source: 'google', campaign: 'search_ads', sales: 20, revenue: 15000 },
      { source: 'afiliado_joao', campaign: 'link_direto', sales: 10, revenue: 7000 },
  ];

  return (
    <div className="space-y-6">
      <h3 className="text-2xl font-bold flex items-center"><TrendingUp className="h-6 w-6 mr-2" /> Relatórios Avançados (Analytics)</h3>
      <p className="text-muted-foreground">Análise de funis de conversão e rastreamento de origem de tráfego (UTMs).</p>
      
      <Card>
        <CardHeader><CardTitle>Funil de Compra (Simulado)</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {funnelData.map((data, index) => {
            const percentage = (data.count / data.total) * 100;
            const dropOff = index > 0 ? 100 - (data.count / funnelData[index - 1].count) * 100 : 0;
            
            return (
              <div key={index} className="space-y-1">
                <div className="flex justify-between items-center">
                    <span className="font-semibold flex items-center">
                        <data.icon className="h-4 w-4 mr-2 text-primary" /> {data.step} ({data.count})
                    </span>
                    <span className="text-sm text-muted-foreground">
                        {percentage.toFixed(1)}%
                        {index > 0 && (
                            <span className="ml-2 text-destructive">
                                (-{dropOff.toFixed(1)}% drop)
                            </span>
                        )}
                    </span>
                </div>
                <Progress value={percentage} className="h-2" />
              </div>
            );
          })}
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader><CardTitle>Origem do Tráfego (UTM Source)</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Origem (Source)</TableHead>
                  <TableHead>Campanha</TableHead>
                  <TableHead>Vendas</TableHead>
                  <TableHead>Receita</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {utmData.map((data, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-medium flex items-center">
                        <Tag className="h-4 w-4 mr-2 text-teal-500" /> {data.source}
                    </TableCell>
                    <TableCell>{data.campaign}</TableCell>
                    <TableCell>{data.sales}</TableCell>
                    <TableCell>{formatMetical(data.revenue)}</TableCell>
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

export default AdvancedReports;
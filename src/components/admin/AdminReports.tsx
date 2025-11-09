import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const AdminReports = () => {
  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold">Relatórios e Estatísticas</h2>
      <Card>
        <CardHeader>
          <CardTitle>Relatório de Vendas por Categoria</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Gráficos simulados (a ser implementado).</p>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminReports;
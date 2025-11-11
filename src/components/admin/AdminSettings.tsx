import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Settings } from 'lucide-react';

const AdminSettings = () => {
  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold">Configurações do Sistema</h2>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center"><Settings className="mr-2 h-5 w-5" /> Configurações Gerais (Simulado)</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Aqui seriam configuradas taxas, integrações de pagamento e variáveis globais.
          </p>
          <p className="mt-2 text-sm text-primary">Funcionalidade a ser implementada.</p>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminSettings;
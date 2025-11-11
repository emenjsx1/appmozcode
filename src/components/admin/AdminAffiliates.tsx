import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Zap, Settings } from 'lucide-react';

const AdminAffiliates = () => {
  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold">Gerenciamento de Afiliados</h2>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center"><Zap className="mr-2 h-5 w-5" /> Afiliados (Simulado)</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Esta seção gerenciaria links de afiliados e comissões.
          </p>
          <p className="mt-2 text-sm text-primary">Funcionalidade a ser implementada.</p>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminAffiliates;
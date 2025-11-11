import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Settings } from 'lucide-react';

const AdminVendors = () => {
  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold">Gerenciamento de Vendedores</h2>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center"><Users className="mr-2 h-5 w-5" /> Vendedores (Simulado)</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Esta seção listaria e gerenciaria parceiros e vendedores.
          </p>
          <p className="mt-2 text-sm text-primary">Funcionalidade a ser implementada.</p>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminVendors;
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const AdminReviews = () => {
  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold">Gerenciamento de Reviews</h2>
      <Card>
        <CardHeader>
          <CardTitle>Reviews Pendentes</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Lista de reviews para aprovação (a ser implementada).</p>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminReviews;
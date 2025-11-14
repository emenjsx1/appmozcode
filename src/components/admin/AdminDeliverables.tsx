import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMarketplace } from '@/context/MarketplaceContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Key, RefreshCw, Edit, Loader2, AlertTriangle, PlusCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Deliverable } from '@/types/data';
import { supabase } from '@/integrations/supabase/client';
import { useAllDeliverables } from '@/hooks/use-supabase-data';
import { format, isPast, isFuture, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import DeliverableEditModal from './DeliverableEditModal'; 
import DeliverableAddModal from './DeliverableAddModal'; // Importado

const getExpiryBadge = (expiryDate: string | null) => {
  if (!expiryDate) return <Badge variant="secondary">Sem Validade</Badge>;
  
  const date = new Date(expiryDate);
  const daysUntil = differenceInDays(date, new Date());

  if (isPast(date)) {
    return <Badge variant="destructive">Expirado ({format(date, 'dd/MM')})</Badge>;
  }
  if (daysUntil <= 7) {
    return <Badge className="bg-yellow-600 hover:bg-yellow-600/90 text-white">Expira em {daysUntil} dias</Badge>;
  }
  return <Badge className="bg-green-500 hover:bg-green-500/90">Válido até {format(date, 'dd/MM')}</Badge>;
};

const AdminDeliverables: React.FC = () => {
  const { isAdmin, products } = useMarketplace();
  const { data: deliverables = [], isLoading, refetch } = useAllDeliverables(isAdmin);
  
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false); // Novo estado para adição
  const [selectedDeliverable, setSelectedDeliverable] = useState<Deliverable | null>(null);

  const handleEdit = (deliverable: Deliverable) => {
    setSelectedDeliverable(deliverable);
    setIsEditModalOpen(true);
  };
  
  if (isLoading) {
    return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold flex items-center">
          <Key className="h-7 w-7 mr-3" /> Gerenciamento de Entregáveis
        </h2>
        <Button onClick={() => setIsAddModalOpen(true)} className="rounded-2xl">
          <PlusCircle className="mr-2 h-4 w-4" /> Adicionar Credencial
        </Button>
      </div>
      <p className="text-muted-foreground">Gerencie as credenciais de acesso e datas de renovação dos produtos digitais.</p>
      
      <Card>
        <CardHeader>
          <CardTitle>Lista de Credenciais ({deliverables.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {deliverables.length === 0 ? (
            <p className="text-muted-foreground">Nenhuma credencial de entrega configurada.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Produto</TableHead>
                    <TableHead>Plataforma</TableHead>
                    <TableHead>E-mail</TableHead>
                    <TableHead>Renovação</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {deliverables.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell className="font-medium">{d.products?.title || 'N/A'}</TableCell>
                      <TableCell>{d.platform}</TableCell>
                      <TableCell className="font-mono text-sm">{d.email}</TableCell>
                      <TableCell>
                        {d.expiry_date ? format(new Date(d.expiry_date), 'dd/MM/yyyy', { locale: ptBR }) : 'N/A'}
                      </TableCell>
                      <TableCell className="text-center">
                        {getExpiryBadge(d.expiry_date)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button size="icon" variant="outline" onClick={() => handleEdit(d)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
      
      {selectedDeliverable && (
        <DeliverableEditModal
          deliverable={selectedDeliverable}
          isOpen={isEditModalOpen}
          onClose={() => {
            setIsEditModalOpen(false);
            setSelectedDeliverable(null);
            refetch(); // Refetch data after closing modal
          }}
        />
      )}
      
      <DeliverableAddModal
        products={products}
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          refetch();
        }}
        refetch={refetch}
      />
    </div>
  );
};

export default AdminDeliverables;
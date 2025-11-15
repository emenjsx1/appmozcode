import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Mail, Bell, MessageSquare } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import AdminEmailSender from './AdminEmailSender';
import AdminPushSender from './AdminPushSender';

const AdminCommunication: React.FC = () => {
  return (
    <div className="space-y-8">
      <h2 className="text-3xl font-bold flex items-center">
        <MessageSquare className="h-7 w-7 mr-3" /> Ferramentas de Comunicação
      </h2>
      <p className="text-muted-foreground">Gerencie o envio de mensagens diretas e notificações para seus clientes.</p>
      
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Coluna 1: E-mail Sender */}
        <AdminEmailSender />
        
        {/* Coluna 2: Push Sender */}
        <AdminPushSender />
      </div>
    </div>
  );
};

export default AdminCommunication;
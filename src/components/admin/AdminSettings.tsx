import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Settings, DollarSign, RefreshCw, Bell, Zap, SlidersHorizontal, Mail } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom'; 
import AdminEmailSender from './AdminEmailSender'; 
import AdminPushSender from './AdminPushSender'; // Importado

const GeneralSettings = () => (
  <div className="space-y-4">
    <h3 className="text-xl font-semibold">Geral</h3>
    <p className="text-muted-foreground">Configurações básicas do marketplace, como nome do site e moeda padrão.</p>
    <div className="flex space-x-2">
      <Button variant="outline" disabled>Salvar Configurações Gerais</Button>
      <Link to="/">
        <Button variant="secondary">Voltar ao Site</Button>
      </Link>
    </div>
  </div>
);

const PaymentSettings = () => (
  <div className="space-y-4">
    <h3 className="text-xl font-semibold">Pagamentos</h3>
    <p className="text-muted-foreground">Gerencie métodos de pagamento (M-Pesa, e-Mola) e taxas de transação.</p>
    <Button variant="outline" disabled>Configurar Gateways</Button>
  </div>
);

const RefundSettings = () => (
  <div className="space-y-4">
    <h3 className="text-xl font-semibold">Reembolsos</h3>
    <p className="text-muted-foreground">Defina políticas e prazos para processamento de reembolsos.</p>
    <Button variant="outline" disabled>Ajustar Políticas</Button>
  </div>
);

const NotificationSettings = () => (
  <div className="space-y-4">
    <h3 className="text-xl font-semibold">Notificações</h3>
    <p className="text-muted-foreground">Configure alertas por e-mail para novos pedidos, reviews e reembolsos.</p>
    <Button variant="outline" disabled>Gerenciar Alertas</Button>
  </div>
);

const IntegrationSettings = () => (
  <div className="space-y-4">
    <h3 className="text-xl font-semibold">Integrações</h3>
    <p className="text-muted-foreground">Conecte serviços externos, como ferramentas de análise ou CRM.</p>
    <Button variant="outline" disabled>Adicionar Integração</Button>
  </div>
);

const CommunicationSettings = () => (
  <div className="space-y-6">
    <h3 className="text-xl font-semibold">Comunicação por E-mail</h3>
    <p className="text-muted-foreground">Envie e-mails manuais para clientes específicos ou para toda a base de usuários.</p>
    <AdminEmailSender />
    
    <Separator />
    
    <h3 className="text-xl font-semibold">Comunicação por Push Notification</h3>
    <p className="text-muted-foreground">Envie alertas instantâneos para todos os usuários que permitiram notificações.</p>
    <AdminPushSender />
  </div>
);


const AdminSettings = () => {
  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold">Configurações do Sistema</h2>
      
      <Card>
        <CardContent className="p-6">
          <Tabs defaultValue="general" orientation="vertical" className="flex flex-col lg:flex-row">
            
            {/* Tabs List (Vertical on Desktop, Horizontal on Mobile) */}
            <TabsList className="flex flex-row lg:flex-col lg:w-48 h-auto p-1 overflow-x-auto lg:overflow-y-auto lg:space-y-1 lg:space-x-0 mb-4 lg:mb-0 lg:mr-6">
              <TabsTrigger value="general" className="justify-start flex-shrink-0">
                <Settings className="mr-2 h-4 w-4" /> Geral
              </TabsTrigger>
              <TabsTrigger value="payments" className="justify-start flex-shrink-0">
                <DollarSign className="mr-2 h-4 w-4" /> Pagamentos
              </TabsTrigger>
              <TabsTrigger value="refunds" className="justify-start flex-shrink-0">
                <RefreshCw className="mr-2 h-4 w-4" /> Reembolsos
              </TabsTrigger>
              <TabsTrigger value="notifications" className="justify-start flex-shrink-0">
                <Bell className="mr-2 h-4 w-4" /> Notificações
              </TabsTrigger>
              <TabsTrigger value="communication" className="justify-start flex-shrink-0">
                <Mail className="mr-2 h-4 w-4" /> Comunicação
              </TabsTrigger>
              <TabsTrigger value="integrations" className="justify-start flex-shrink-0">
                <Zap className="mr-2 h-4 w-4" /> Integrações
              </TabsTrigger>
            </TabsList>

            {/* Tabs Content */}
            <div className="flex-grow">
              <TabsContent value="general">
                <GeneralSettings />
              </TabsContent>
              <TabsContent value="payments">
                <PaymentSettings />
              </TabsContent>
              <TabsContent value="refunds">
                <RefundSettings />
              </TabsContent>
              <TabsContent value="notifications">
                <NotificationSettings />
              </TabsContent>
              <TabsContent value="communication">
                <CommunicationSettings />
              </TabsContent>
              <TabsContent value="integrations">
                <IntegrationSettings />
              </TabsContent>
            </div>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminSettings;
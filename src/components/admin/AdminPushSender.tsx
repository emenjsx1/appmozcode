import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Send, Loader2, Bell } from 'lucide-react';
import { toast } from 'sonner';
import { Separator } from '@/components/ui/separator';

// URL de envio de notificação PushAlert (Simulação)
// Na produção, isso deveria ser um endpoint seguro no backend/Edge Function
const PUSHALERT_API_URL = "https://api.pushalert.co/api/v1/send"; 

const AdminPushSender: React.FC = () => {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title || !message) {
      toast.error("Título e Mensagem são obrigatórios.");
      return;
    }
    
    setIsSubmitting(true);
    const loadingToastId = toast.loading("Enviando notificação push para todos os inscritos...");
    
    // --- SIMULAÇÃO DE ENVIO ---
    try {
        // Na vida real, você faria uma chamada segura para o seu backend/Edge Function
        // que usaria a API Key do PushAlert para enviar a notificação.
        
        // Exemplo de payload (requer API Key real):
        /*
        const payload = {
            title: title,
            message: message,
            url: targetUrl || window.location.origin,
            // api_key: "SUA_CHAVE_AQUI", 
            // auth_token: "SEU_TOKEN_AQUI"
        };
        
        const response = await fetch(PUSHALERT_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        
        if (!response.ok) throw new Error("Falha na API PushAlert.");
        */
        
        await new Promise(resolve => setTimeout(resolve, 2000)); // Simula delay de API

        toast.dismiss(loadingToastId);
        toast.success(`Notificação push enviada com sucesso!`, {
            description: `Título: "${title}". Mensagem: "${message}".`,
            duration: 5000,
        });
        
        setTitle('');
        setMessage('');
        setTargetUrl('');
        
    } catch (error) {
        toast.dismiss(loadingToastId);
        toast.error("Erro ao enviar notificação push: " + (error as Error).message);
    } finally {
        setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center text-xl">
          <Bell className="h-5 w-5 mr-2" /> Envio Manual de Push Notification
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          
          <div className="space-y-2">
            <Label htmlFor="title">Título da Notificação (Máx 50 caracteres)</Label>
            <Input 
                id="title" 
                value={title} 
                onChange={(e) => setTitle(e.target.value)} 
                required 
                maxLength={50}
                disabled={isSubmitting} 
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="message">Mensagem (Corpo da Notificação)</Label>
            <Textarea 
                id="message" 
                value={message} 
                onChange={(e) => setMessage(e.target.value)} 
                required 
                rows={3} 
                disabled={isSubmitting} 
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="targetUrl">URL de Destino (Opcional)</Label>
            <Input 
                id="targetUrl" 
                type="url"
                value={targetUrl} 
                onChange={(e) => setTargetUrl(e.target.value)} 
                placeholder="Ex: /product/novo-lancamento"
                disabled={isSubmitting} 
            />
            <p className="text-xs text-muted-foreground">O cliente será redirecionado para esta URL ao clicar na notificação.</p>
          </div>
          
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
            Enviar Push para Todos
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default AdminPushSender;
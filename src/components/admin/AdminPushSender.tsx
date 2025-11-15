import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Send, Loader2, Bell, AlertTriangle, Image as ImageIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Separator } from '@/components/ui/separator';

// URL de envio de notificação PushAlert (Simulação)
const PUSHALERT_API_URL = "https://api.pushalert.co/api/v1/send"; 

const AdminPushSender: React.FC = () => {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [imageUrl, setImageUrl] = useState(''); // NOVO: URL da Imagem
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title || !message) {
      toast.error("Título e Mensagem são obrigatórios.");
      return;
    }
    
    setIsSubmitting(true);
    const loadingToastId = toast.loading("Simulando envio de notificação PushAlert...");
    
    // --- SIMULAÇÃO DE ENVIO VIA PUSHALERT ---
    try {
        // No backend, você enviaria a URL da imagem no payload para o PushAlert
        /*
        const payload = {
            title: title,
            message: message,
            url: targetUrl || window.location.origin,
            image: imageUrl, // Campo de imagem
            // ...
        };
        */
        
        await new Promise(resolve => setTimeout(resolve, 2000)); // Simula delay de API

        toast.dismiss(loadingToastId);
        toast.success(`Notificação PushAlert simulada com sucesso!`, {
            description: `Título: "${title}". Mensagem: "${message}".`,
            duration: 5000,
        });
        
        setTitle('');
        setMessage('');
        setTargetUrl('');
        setImageUrl('');
        
    } catch (error) {
        toast.dismiss(loadingToastId);
        toast.error("Erro na simulação de envio: " + (error as Error).message);
    } finally {
        setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center text-xl">
          <Bell className="h-5 w-5 mr-2" /> Envio Manual de Push Notification (PushAlert)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="p-3 mb-4 bg-yellow-100/50 border border-yellow-300 rounded-lg text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300">
            <p className="text-sm font-medium flex items-center">
                <AlertTriangle className="h-4 w-4 mr-2 flex-shrink-0" /> 
                Atenção: O envio real de Push Notifications requer a configuração da API Key do PushAlert em um endpoint seguro (backend/Edge Function). Esta interface apenas simula o sucesso.
            </p>
        </div>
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
            <Label htmlFor="imageUrl">URL da Imagem/Ícone (Opcional)</Label>
            <div className="flex items-center space-x-2">
                <Input 
                    id="imageUrl" 
                    type="url"
                    value={imageUrl} 
                    onChange={(e) => setImageUrl(e.target.value)} 
                    placeholder="Ex: https://mozcodes.space/promo.png"
                    disabled={isSubmitting} 
                />
                <ImageIcon className="h-5 w-5 text-muted-foreground flex-shrink-0" />
            </div>
            <p className="text-xs text-muted-foreground">Use uma imagem atraente para melhorar o visual da notificação.</p>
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
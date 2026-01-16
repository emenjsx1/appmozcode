import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Send, Loader2, Bell, AlertTriangle, Image as ImageIcon, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Separator } from '@/components/ui/separator';

// ⚠️ ARQUIVO PROTEGIDO - NÃO EDITAR MANUALMENTE
// URL da Edge Function carregada de variável de ambiente
const EDGE_FUNCTION_BASE_URL = import.meta.env.VITE_SUPABASE_EDGE_FUNCTION_BASE_URL || "https://weguvybnxlujnopqrvsd.supabase.co/functions/v1";
const EDGE_FUNCTION_URL = `${EDGE_FUNCTION_BASE_URL}/send-push-notification`; 

const AdminPushSender: React.FC = () => {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title || !message) {
      toast.error("Título e Mensagem são obrigatórios.");
      return;
    }
    
    setIsSubmitting(true);
    const loadingToastId = toast.loading("Enviando notificação PushAlert...");
    
    try {
        const payload = {
            title: title,
            message: message,
            url: targetUrl,
            image: imageUrl,
        };
        
        const response = await fetch(EDGE_FUNCTION_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        });

        const result = await response.json();
        
        if (!response.ok || result.error) {
            throw new Error(result.error || "Erro desconhecido ao enviar push.");
        }

        toast.dismiss(loadingToastId);
        toast.success(`Notificação PushAlert enviada com sucesso!`, {
            description: `Título: "${title}". Mensagem: "${message}".`,
            duration: 5000,
        });
        
        setTitle('');
        setMessage('');
        setTargetUrl('');
        setImageUrl('');
        
    } catch (error) {
        toast.dismiss(loadingToastId);
        toast.error("Erro ao enviar notificação: " + (error as Error).message);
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
        <div className="p-3 mb-4 bg-blue-100/50 border border-blue-300 rounded-lg text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
            <p className="text-sm font-medium flex items-center">
                <CheckCircle className="h-4 w-4 mr-2 flex-shrink-0" /> 
                O envio agora é feito de forma segura através de uma Edge Function do Supabase. Certifique-se de que a chave `PUSHALERT_API_KEY` esteja configurada como segredo.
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
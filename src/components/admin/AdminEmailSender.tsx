import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Mail, Send, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useMarketplace } from '@/context/MarketplaceContext';
import { sendEmailNotification } from '@/utils/email';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const AdminEmailSender: React.FC = () => {
  const { users } = useMarketplace();
  const [recipientEmail, setRecipientEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Opções de destinatário: Todos os usuários ou um usuário específico
  const userOptions = users.map(u => ({
    email: u.email,
    name: u.full_name,
  }));
  
  const handleSelectRecipient = (email: string) => {
    setRecipientEmail(email);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!recipientEmail || !subject || !body) {
      toast.error("Preencha o destinatário, assunto e corpo do e-mail.");
      return;
    }
    
    setIsSubmitting(true);
    const loadingToastId = toast.loading("Enviando e-mail manual...");
    
    // Se o destinatário for 'all', enviamos para todos os usuários
    const recipients = recipientEmail === 'all' 
        ? userOptions.map(u => u.email) 
        : [recipientEmail];
        
    let successCount = 0;
    let failureCount = 0;

    for (const email of recipients) {
        try {
            const success = await sendEmailNotification({
                type: 'manual_email',
                data: {
                    subject: subject,
                    body: body.replace(/\n/g, '<br>'), // Converte quebras de linha para HTML
                },
                recipientEmail: email,
            });
            if (success) {
                successCount++;
            } else {
                failureCount++;
            }
        } catch (error) {
            failureCount++;
            console.error(`Erro ao enviar para ${email}:`, error);
        }
    }

    toast.dismiss(loadingToastId);
    
    if (failureCount === 0) {
        toast.success(`E-mail enviado com sucesso para ${successCount} destinatário(s)!`);
        setSubject('');
        setBody('');
        if (recipientEmail !== 'all') setRecipientEmail('');
    } else {
        toast.warning(`Envio concluído. ${successCount} sucesso(s) e ${failureCount} falha(s).`);
    }
    
    setIsSubmitting(false);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center text-xl">
          <Mail className="h-5 w-5 mr-2" /> Envio Manual de E-mail
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          
          <div className="space-y-2">
            <Label htmlFor="recipient">Destinatário</Label>
            <Select 
              value={recipientEmail} 
              onValueChange={handleSelectRecipient} 
              required 
              disabled={isSubmitting}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione o Destinatário" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os Clientes ({users.length})</SelectItem>
                {userOptions.map(user => (
                  <SelectItem key={user.email} value={user.email}>
                    {user.name} ({user.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="subject">Assunto</Label>
            <Input id="subject" value={subject} onChange={(e) => setSubject(e.target.value)} required disabled={isSubmitting} />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="body">Corpo do E-mail (Texto Simples)</Label>
            <Textarea id="body" value={body} onChange={(e) => setBody(e.target.value)} required rows={8} disabled={isSubmitting} />
            <p className="text-xs text-muted-foreground">Quebras de linha serão convertidas para HTML.</p>
          </div>
          
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
            Enviar E-mail
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default AdminEmailSender;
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
import { Separator } from '@/components/ui/separator';

// Assuntos e Mensagens Pré-escritas
const PRESET_EMAILS = [
    { 
        id: 'promo_geral', 
        subject: '🎉 Grande Promoção: Descontos de até 50%!', 
        body: 'Olá,\n\nEstamos com uma super promoção em todo o nosso catálogo! Não perca a chance de adquirir seus produtos digitais favoritos com até 50% de desconto.\n\nVisite o site e confira as ofertas!\n\nAtenciosamente,\nEquipe MozCodes' 
    },
    { 
        id: 'manutencao', 
        subject: '⚠️ Aviso de Manutenção Programada', 
        body: 'Prezado(a) cliente,\n\nInformamos que o marketplace passará por uma breve manutenção programada no dia [DATA] às [HORA]. O serviço pode ficar indisponível por [TEMPO].\n\nPedimos desculpas pelo inconveniente.\n\nAtenciosamente,\nEquipe MozCodes' 
    },
    { 
        id: 'reembolso_processado', 
        subject: '💰 Seu Reembolso Foi Processado', 
        body: 'Olá,\n\nConfirmamos que o reembolso referente ao seu pedido [ID DO PEDIDO] no valor de [VALOR] foi processado com sucesso.\n\nO valor deve ser creditado na sua conta em até [PRAZO] dias úteis.\n\nSe tiver dúvidas, entre em contato.\n\nAtenciosamente,\nEquipe MozCodes' 
    },
    { 
        id: 'novo_produto_lancamento', 
        subject: '🚀 Lançamento Exclusivo: Conheça o [NOME DO PRODUTO]!', 
        body: 'Olá,\n\nTemos o prazer de anunciar o lançamento de um novo produto exclusivo: [NOME DO PRODUTO].\n\nEste produto oferece [BENEFÍCIO PRINCIPAL].\n\nConfira os detalhes e garanta o seu com preço especial de lançamento!\n\nAtenciosamente,\nEquipe MozCodes' 
    },
    { 
        id: 'carrinho_abandonado', 
        subject: '🛒 Você esqueceu algo no seu carrinho?', 
        body: 'Olá,\n\nNotamos que você deixou alguns itens no seu carrinho. Não perca a chance de finalizar sua compra!\n\nSe precisar de ajuda ou tiver alguma dúvida, estamos à disposição.\n\nAtenciosamente,\nEquipe MozCodes' 
    },
];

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
  
  const handleSelectPreset = (presetId: string) => {
      const preset = PRESET_EMAILS.find(p => p.id === presetId);
      if (preset) {
          setSubject(preset.subject);
          setBody(preset.body);
      }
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
                <Separator />
                {userOptions.map(user => (
                  <SelectItem key={user.email} value={user.email}>
                    {user.name} ({user.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <Separator className="my-4" />
          
          <div className="space-y-2">
            <Label htmlFor="preset">Mensagens Pré-escritas</Label>
            <Select 
              onValueChange={handleSelectPreset} 
              disabled={isSubmitting}
            >
              <SelectTrigger>
                <SelectValue placeholder="Carregar Modelo de Mensagem" />
              </SelectTrigger>
              <SelectContent>
                {PRESET_EMAILS.map(preset => (
                  <SelectItem key={preset.id} value={preset.id}>{preset.subject}</SelectItem>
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
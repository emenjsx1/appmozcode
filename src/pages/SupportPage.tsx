import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { MessageSquare, Ticket, Bot, Send, Lightbulb, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { useMarketplace } from '@/context/MarketplaceContext';
import { supabase } from '@/integrations/supabase/client';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Ticket as TicketType } from '@/types/data';
import { Badge } from '@/components/ui/badge'; // Importado

// Webhook URL fornecida pelo usuário
const WEBHOOK_URL = 'https://n8n.ejss.space/webhook/a24b851d-bdf7-4fde-8d8e-7a09bed6dc54';
const USER_ID = 'Marketplace_User'; // Identificador simulado

// Assuntos predefinidos
const TICKET_SUBJECTS = [
  { value: 'Problema com Login/Conta', label: 'Problema com Login/Conta' },
  { value: 'Solicitação de Reembolso', label: 'Solicitação de Reembolso' },
  { value: 'Erro no Download/Acesso', label: 'Erro no Download/Acesso' },
  { value: 'Dúvida sobre Produto', label: 'Dúvida sobre Produto' },
  { value: 'Outro Assunto', label: 'Outro Assunto' },
];

// Função de Badge (Copiada de ProfilePage/AdminTickets)
const getStatusBadge = (status: TicketType['status']) => {
  switch (status) {
    case 'Open':
      return <Badge variant="destructive">Aberto</Badge>;
    case 'In Progress':
      return <Badge className="bg-yellow-500 hover:bg-yellow-500/90 text-black">Em Progresso</Badge>;
    case 'Closed':
      return <Badge className="bg-green-500 hover:bg-green-500/90">Fechado</Badge>;
    default:
      return <Badge variant="outline">Desconhecido</Badge>;
  }
};


// Simulação de Assistente Virtual
const VirtualAssistant = () => {
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<{ sender: 'user' | 'bot', message: string }[]>([
    { sender: 'bot', message: 'Olá! Eu sou o MozBot. Como posso ajudar você hoje? (Ex: "status do pedido", "problema com login")' }
  ]);
  const [isTyping, setIsTyping] = useState(false);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (chatInput.trim() === '') return;

    const userMessage = chatInput.trim();
    setChatHistory(prev => [...prev, { sender: 'user', message: userMessage }]);
    setChatInput('');
    setIsTyping(true);

    try {
      const payload = {
        user_message: userMessage,
        timestamp: new Date().toISOString(),
        user_id: USER_ID,
      };

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // Timeout de 10 segundos

      const response = await fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);

      if (!response.ok) {
        // Tenta ler o corpo da resposta mesmo em caso de erro HTTP
        const errorBody = await response.text();
        console.error(`Webhook retornou status ${response.status}. Corpo da resposta:`, errorBody);
        throw new Error(`Webhook retornou status ${response.status}`);
      }

      const data = await response.json();
      
      // CORREÇÃO: Prioriza response_message, mas usa 'output' se estiver presente (vindo do N8N)
      const botResponse = data.response_message || data.output || "Ocorreu um erro ao processar sua solicitação no servidor.";

      if (!data.response_message && !data.output) {
        console.warn("Webhook retornou sucesso, mas o campo de mensagem ('response_message' ou 'output') está ausente ou vazio. Verifique a estrutura do JSON retornado pelo N8N.", data);
      }

      setChatHistory(prev => [...prev, { sender: 'bot', message: botResponse }]);

    } catch (error) {
      let botResponse = 'Estamos processando sua solicitação, tente novamente em alguns segundos.';
      if (error instanceof DOMException && error.name === 'AbortError') {
        console.error("Webhook Timeout:", error);
      } else {
        console.error("Erro ao comunicar com o webhook:", error);
      }
      
      setChatHistory(prev => [...prev, { sender: 'bot', message: botResponse }]);
      toast.error("Falha na comunicação com o assistente virtual.");
      
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <Card className="h-[500px] flex flex-col">
      <CardHeader>
        <CardTitle className="flex items-center text-xl">
          <Bot className="h-5 w-5 mr-2" /> MozBot - Assistente Virtual
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-grow overflow-y-auto p-4 space-y-3 border-t">
        {chatHistory.map((chat, index) => (
          <div key={index} className={`flex ${chat.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={cn(
              "max-w-[80%] p-3 rounded-lg shadow-md",
              chat.sender === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
            )}>
              {chat.message}
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-muted text-muted-foreground p-3 rounded-lg shadow-md">
              MozBot está digitando...
            </div>
          </div>
        )}
      </CardContent>
      <div className="p-4 border-t">
        <form onSubmit={handleSendMessage} className="flex space-x-2">
          <Input
            placeholder="Digite sua mensagem..."
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            disabled={isTyping}
          />
          <Button type="submit" size="icon" disabled={isTyping || chatInput.trim() === ''}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </Card>
  );
};

// Criação de Tickets (Refatorado para Supabase)
const TicketCreation = () => {
  const { currentUser, refetchAllData } = useMarketplace();
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [priority, setPriority] = useState<TicketType['priority']>('Medium');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Atualiza o email se o usuário logar/deslogar
  React.useEffect(() => {
    setEmail(currentUser?.email || '');
  }, [currentUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (subject.trim() === '' || description.trim() === '') {
      toast.error("Preencha o assunto e a descrição.");
      return;
    }
    if (email.trim() === '' && !currentUser) {
      toast.error("O e-mail é obrigatório para que possamos responder.");
      return;
    }
    
    setIsSubmitting(true);
    const loadingToastId = toast.loading("Criando ticket de suporte...");
    
    // Se o usuário estiver logado, usamos o auth_uid. Caso contrário, é NULL.
    const userId = currentUser?.auth_uid || null;

    try {
      const { error } = await supabase
        .from('tickets')
        .insert({
          user_id: userId,
          subject: subject,
          description: description,
          priority: priority,
          status: 'Open',
        });

      if (error) throw new Error(error.message);

      toast.dismiss(loadingToastId);
      
      // Mensagem de sucesso adaptada para anônimos
      const successMessage = currentUser 
        ? "Ticket criado com sucesso! Você pode acompanhar o status na sua área de perfil."
        : `Ticket criado com sucesso! Responderemos em breve no e-mail: ${email}.`;
        
      toast.success(successMessage);
      
      setSubject('');
      setDescription('');
      setPriority('Medium');
      // Mantemos o email se o usuário estiver logado, limpamos se for anônimo
      if (!currentUser) setEmail(''); 
      refetchAllData(); 
      
    } catch (error) {
      toast.dismiss(loadingToastId);
      toast.error("Erro ao criar ticket: " + (error as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center text-xl">
          <Ticket className="h-5 w-5 mr-2" /> Abrir Novo Ticket de Suporte
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {!currentUser && (
            <div className="space-y-2">
              <Label htmlFor="email">Seu E-mail para Resposta</Label>
              <Input 
                id="email" 
                type="email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                required 
                placeholder="seu@email.com"
                disabled={isSubmitting}
              />
              <p className="text-xs text-muted-foreground">Usaremos este e-mail para responder ao seu ticket.</p>
            </div>
          )}
          
          <div className="space-y-2">
            <Label htmlFor="subject">Assunto</Label>
            <Select value={subject} onValueChange={setSubject} required disabled={isSubmitting}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o Assunto" />
              </SelectTrigger>
              <SelectContent>
                {TICKET_SUBJECTS.map(item => (
                  <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="priority">Prioridade Estimada</Label>
            <Select value={priority} onValueChange={(value) => setPriority(value as TicketType['priority'])} required disabled={isSubmitting}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione a Prioridade" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Low">Baixa (Dúvidas gerais)</SelectItem>
                <SelectItem value="Medium">Média (Problemas não urgentes)</SelectItem>
                <SelectItem value="High">Alta (Problemas críticos de acesso/pagamento)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="description">Descrição Detalhada</Label>
            <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} required rows={6} disabled={isSubmitting} />
          </div>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Criando Ticket..." : "Criar Ticket"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

// Seção de Recomendações
const RecommendationBox = () => {
  const { currentUser } = useMarketplace();
  const [recommendation, setRecommendation] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      toast.error("Faça login para enviar uma recomendação.");
      return;
    }
    if (recommendation.trim() === '') {
      toast.error("A recomendação não pode estar vazia.");
      return;
    }
    
    setIsSubmitting(true);
    
    // Simulação de envio de recomendação (não salva no DB, apenas notifica)
    setTimeout(() => {
      toast.success("Obrigado pela sua sugestão! Valorizamos seu feedback.");
      setRecommendation('');
      setIsSubmitting(false);
    }, 1500);
  };
  
  if (!currentUser) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center text-xl">
          <Lightbulb className="h-5 w-5 mr-2 text-yellow-500" /> Caixa de Sugestões
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Tem uma ideia de produto, melhoria ou parceria? Envie sua recomendação diretamente para a equipe.
          </p>
          <div className="space-y-2">
            <Label htmlFor="recommendation">Sua Sugestão</Label>
            <Textarea id="recommendation" value={recommendation} onChange={(e) => setRecommendation(e.target.value)} required rows={4} disabled={isSubmitting} />
          </div>
          <Button type="submit" variant="secondary" disabled={isSubmitting}>
            {isSubmitting ? "Enviando..." : "Enviar Sugestão"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

// Histórico de Tickets do Usuário
const UserTicketHistory = () => {
  const { tickets, currentUser } = useMarketplace();
  
  // Se o usuário não estiver logado, não mostramos o histórico aqui.
  if (!currentUser) return (
    <Card>
      <CardHeader><CardTitle className="text-xl">Histórico de Tickets</CardTitle></CardHeader>
      <CardContent><p className="text-muted-foreground">Faça login para ver seu histórico de tickets.</p></CardContent>
    </Card>
  );
  
  // Filtra tickets do usuário logado (RLS já deve fazer isso, mas filtramos por segurança/UI)
  const userTickets = tickets.filter(t => t.user_id === currentUser?.auth_uid).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Meus Tickets Abertos ({userTickets.length})</CardTitle>
      </CardHeader>
      <CardContent>
        {userTickets.length === 0 ? (
          <p className="text-muted-foreground">Você não tem tickets de suporte abertos.</p>
        ) : (
          <div className="space-y-4">
            {userTickets.map(ticket => (
              <div key={ticket.id} className="border p-3 rounded-lg bg-muted/50">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-sm line-clamp-1">{ticket.subject}</span>
                  {getStatusBadge(ticket.status)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">Criado em: {new Date(ticket.created_at).toLocaleDateString()}</p>
                <p className="text-sm mt-2 line-clamp-2">{ticket.description}</p>
                
                {/* Acesso seguro a users_profiles */}
                {ticket.users_profiles?.full_name && (
                    <p className="text-xs text-muted-foreground mt-1">Cliente: {ticket.users_profiles.full_name}</p>
                )}
                
                {ticket.admin_response && (
                  <div className="mt-3 p-3 bg-card border-l-4 border-primary rounded-r-md">
                    <p className="font-medium text-sm flex items-center text-primary">
                      <CheckCircle className="h-4 w-4 mr-1" /> Resposta da Equipe:
                    </p>
                    <p className="text-sm whitespace-pre-wrap mt-1">{ticket.admin_response}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};


const SupportPage = () => {
  return (
    <div className="space-y-8">
      <h1 className="text-4xl font-bold text-center">Central de Suporte</h1>
      <p className="text-center text-muted-foreground max-w-2xl mx-auto">
        Encontre respostas rápidas com nosso assistente virtual ou abra um ticket para falar com nossa equipe.
      </p>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Assistente Virtual */}
        <VirtualAssistant />

        {/* Criação de Tickets e Recomendações */}
        <div className="space-y-6">
          <TicketCreation />
          <UserTicketHistory />
          <RecommendationBox />
        </div>
      </div>
    </div>
  );
};

export default SupportPage;
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { MessageSquare, Ticket, Bot, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

// Webhook URL fornecida pelo usuário
const WEBHOOK_URL = 'https://n8n.ejss.space/webhook/a24b851d-bdf7-4fde-8d8e-7a09bed6dc54';
const USER_ID = 'Marketplace_User'; // Identificador simulado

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

// Simulação de Criação de Tickets
const TicketCreation = () => {
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (subject.trim() === '' || description.trim() === '') {
      toast.error("Preencha todos os campos.");
      return;
    }
    setIsSubmitting(true);

    // Simulação de envio de ticket
    setTimeout(() => {
      toast.success(`Ticket #${Math.floor(Math.random() * 1000)} criado com sucesso! Responderemos em 24h.`);
      setSubject('');
      setDescription('');
      setIsSubmitting(false);
    }, 1500);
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
          <div className="space-y-2">
            <Label htmlFor="subject">Assunto</Label>
            <Input id="subject" value={subject} onChange={(e) => setSubject(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Descrição Detalhada</Label>
            <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} required rows={6} />
          </div>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Criando Ticket..." : "Criar Ticket"}
          </Button>
        </form>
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

        {/* Criação de Tickets */}
        <div className="space-y-6">
          <TicketCreation />
          
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Meus Tickets Abertos</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Aqui seria exibida a lista de tickets abertos e seus status. (Simulado)
              </p>
              <Button variant="outline" className="mt-4" disabled>Ver Histórico de Tickets</Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default SupportPage;
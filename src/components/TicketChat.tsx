import React, { useState, useRef, useEffect } from 'react';
import { Ticket } from '@/types/data';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Send, Loader2, User, Shield } from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useMarketplace } from '@/context/MarketplaceContext';

// Tipo para uma mensagem de chat (simulada no admin_response por enquanto)
interface ChatMessage {
    id: number;
    sender: 'user' | 'admin';
    content: string;
    timestamp: string;
}

interface TicketChatProps {
    ticket: Ticket;
    isAdminView: boolean;
    onMessageSent: () => void;
}

// Por enquanto, o chat é simulado usando o campo admin_response
// Em uma implementação real, usaríamos uma tabela 'ticket_messages'
const TicketChat: React.FC<TicketChatProps> = ({ ticket, isAdminView, onMessageSent }) => {
    const { currentUser } = useMarketplace();
    const [message, setMessage] = useState('');
    const [isSending, setIsSending] = useState(false);
    const chatEndRef = useRef<HTMLDivElement>(null);

    // Simulação de histórico de chat:
    // 1. Mensagem inicial do usuário (descrição do ticket)
    // 2. Resposta do admin (se houver admin_response)
    const chatHistory: ChatMessage[] = [
        {
            id: 1,
            sender: 'user',
            content: ticket.description,
            timestamp: new Date(ticket.created_at).toISOString(),
        }
    ];
    
    if (ticket.admin_response) {
        // Se houver resposta do admin, adicionamos como a segunda mensagem
        chatHistory.push({
            id: 2,
            sender: 'admin',
            content: ticket.admin_response,
            timestamp: new Date().toISOString(), // Usamos a data atual como placeholder
        });
    }
    
    // Scroll para o final do chat
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [chatHistory]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (message.trim() === '' || isSending || !currentUser) return;

        setIsSending(true);
        
        // Em vez de uma tabela de mensagens, atualizamos o campo admin_response
        // com a nova mensagem concatenada.
        
        const senderName = isAdminView ? currentUser.full_name : (ticket.users_profiles?.full_name || 'Você');
        const prefix = isAdminView ? `[ADMIN - ${senderName}]: ` : `[CLIENTE - ${senderName}]: `;
        
        const newMessage = `${prefix}${message.trim()}\n`;
        
        // Concatenamos a nova mensagem com a resposta existente (ou a descrição inicial)
        const newAdminResponse = (ticket.admin_response || ticket.description) + '\n\n' + newMessage;

        try {
            const { error } = await supabase
                .from('tickets')
                .update({ 
                    admin_response: newAdminResponse,
                    // Se o cliente responder, o status volta para 'In Progress'
                    status: (ticket.status === 'Closed' && !isAdminView) ? 'In Progress' : ticket.status,
                })
                .eq('id', ticket.id);

            if (error) throw new Error(error.message);

            setMessage('');
            toast.success("Mensagem enviada.");
            onMessageSent(); // Notifica o pai para refetch dos dados
            
        } catch (error) {
            toast.error("Erro ao enviar mensagem: " + (error as Error).message);
        } finally {
            setIsSending(false);
        }
    };
    
    // Se o ticket tiver sido atualizado, o histórico de chat precisa ser reconstruído
    // Para fins de demonstração, vamos usar o campo admin_response como o histórico completo
    const fullHistory = (ticket.admin_response || ticket.description || '').split('\n').filter(line => line.trim() !== '');
    
    const parsedHistory: ChatMessage[] = fullHistory.map((line, index) => {
        let sender: 'user' | 'admin' = 'user';
        let content = line;
        
        if (line.startsWith('[ADMIN')) {
            sender = 'admin';
            content = line.replace(/\[ADMIN - .*?\]: /, '');
        } else if (line.startsWith('[CLIENTE')) {
            sender = 'user';
            content = line.replace(/\[CLIENTE - .*?\]: /, '');
        } else if (index === 0 && !ticket.admin_response) {
            // Primeira linha é a descrição original do ticket
            sender = 'user';
        }
        
        return {
            id: index + 1,
            sender: sender,
            content: content,
            timestamp: new Date(ticket.created_at).toISOString(), // Simplificado
        };
    });


    return (
        <Card className="h-full flex flex-col">
            <CardContent className="flex-grow overflow-y-auto p-4 space-y-4">
                {parsedHistory.map((chat, index) => (
                    <div key={index} className={cn(
                        "flex",
                        chat.sender === 'user' ? 'justify-end' : 'justify-start'
                    )}>
                        <div className={cn(
                            "max-w-[80%] p-3 rounded-xl shadow-md text-sm",
                            chat.sender === 'user' 
                                ? 'bg-primary text-primary-foreground rounded-br-none' 
                                : 'bg-muted text-muted-foreground rounded-tl-none'
                        )}>
                            <div className="flex items-center mb-1 font-semibold text-xs opacity-80">
                                {chat.sender === 'admin' ? (
                                    <Shield className="h-3 w-3 mr-1" />
                                ) : (
                                    <User className="h-3 w-3 mr-1" />
                                )}
                                {chat.sender === 'admin' ? 'Equipe de Suporte' : (ticket.users_profiles?.full_name || 'Você')}
                            </div>
                            <p className="whitespace-pre-wrap">{chat.content}</p>
                            <span className="block text-right text-[10px] opacity-60 mt-1">
                                {new Date(chat.timestamp).toLocaleTimeString()}
                            </span>
                        </div>
                    </div>
                ))}
                <div ref={chatEndRef} />
            </CardContent>
            
            <form onSubmit={handleSendMessage} className="p-4 border-t flex space-x-2 flex-shrink-0">
                <Input
                    placeholder="Digite sua resposta..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    disabled={isSending || ticket.status === 'Closed'}
                    className="flex-grow"
                />
                <Button type="submit" size="icon" disabled={isSending || message.trim() === '' || ticket.status === 'Closed'}>
                    {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
            </form>
            {ticket.status === 'Closed' && (
                <div className="p-2 text-center text-sm bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">
                    Este ticket está Fechado.
                </div>
            )}
        </Card>
    );
};

export default TicketChat;
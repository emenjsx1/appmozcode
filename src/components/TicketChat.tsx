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

// Tipo para uma mensagem de chat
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

// Função utilitária para analisar o histórico de chat
const parseChatHistory = (ticket: Ticket): ChatMessage[] => {
    const history: ChatMessage[] = [];
    
    // 1. Adiciona a descrição inicial do ticket como a primeira mensagem do usuário
    if (ticket.description) {
        history.push({
            id: 0,
            sender: 'user',
            content: ticket.description,
            timestamp: new Date(ticket.created_at).toISOString(),
        });
    }
    
    // 2. Analisa o campo admin_response para mensagens subsequentes
    if (ticket.admin_response) {
        const lines = ticket.admin_response.split('\n').filter(line => line.trim() !== '');
        
        lines.forEach((line, index) => {
            let sender: 'user' | 'admin' = 'user';
            let content = line;
            
            // Ignora a primeira linha se for a descrição inicial (já adicionada acima)
            if (index === 0 && line === ticket.description) {
                return;
            }
            
            // Verifica se a linha é uma mensagem formatada
            if (line.startsWith('[ADMIN -')) {
                sender = 'admin';
                content = line.replace(/\[ADMIN - .*?\]: /, '').trim();
            } else if (line.startsWith('[CLIENTE -')) {
                sender = 'user';
                content = line.replace(/\[CLIENTE - .*?\]: /, '').trim();
            } else {
                // Se não for formatada e não for a descrição inicial, ignora
                return;
            }
            
            if (content) {
                history.push({
                    id: history.length,
                    sender: sender,
                    content: content,
                    timestamp: new Date().toISOString(), // Simplificado
                });
            }
        });
    }
    
    // Remove duplicatas (se a descrição inicial foi acidentalmente incluída no admin_response)
    const uniqueHistory = history.reduce((acc, current) => {
        const isDuplicate = acc.some(item => item.content === current.content && item.sender === current.sender);
        if (!isDuplicate) {
            acc.push(current);
        }
        return acc;
    }, [] as ChatMessage[]);
    
    // Garante que a descrição inicial seja a primeira, se existir
    if (ticket.description && uniqueHistory[0]?.content !== ticket.description) {
        return [{
            id: 0,
            sender: 'user',
            content: ticket.description,
            timestamp: new Date(ticket.created_at).toISOString(),
        }, ...uniqueHistory];
    }
    
    return uniqueHistory;
};


const TicketChat: React.FC<TicketChatProps> = ({ ticket, isAdminView, onMessageSent }) => {
    const { currentUser } = useMarketplace();
    const [message, setMessage] = useState('');
    const [isSending, setIsSending] = useState(false);
    const chatEndRef = useRef<HTMLDivElement>(null);

    // Recalcula o histórico sempre que o ticket mudar
    const parsedHistory = React.useMemo(() => parseChatHistory(ticket), [ticket]);
    
    // Scroll para o final do chat
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [parsedHistory]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (message.trim() === '' || isSending || !currentUser) return;

        setIsSending(true);
        
        const senderName = isAdminView ? currentUser.full_name : (ticket.users_profiles?.full_name || 'Cliente');
        const prefix = isAdminView ? `[ADMIN - ${senderName}]: ` : `[CLIENTE - ${senderName}]: `;
        
        const newMessage = `${prefix}${message.trim()}`;
        
        // Concatenamos a nova mensagem com o histórico existente (admin_response)
        // Se admin_response for nulo, usamos a descrição inicial como ponto de partida, formatando-a.
        let baseHistory = ticket.admin_response || ticket.description || '';
        
        // Se a baseHistory for apenas a descrição inicial, garantimos que ela seja formatada como [CLIENTE - ...]:
        if (!ticket.admin_response && ticket.description) {
            const clientName = ticket.users_profiles?.full_name || 'Cliente';
            baseHistory = `[CLIENTE - ${clientName}]: ${ticket.description}`;
        }
        
        // Adiciona a nova mensagem, garantindo que haja pelo menos uma quebra de linha
        const newAdminResponse = baseHistory + '\n\n' + newMessage;

        try {
            const { error } = await supabase
                .from('tickets')
                .update({ 
                    admin_response: newAdminResponse,
                    // Se o cliente responder, o status volta para 'In Progress' se estiver 'Closed'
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
    
    // Determina se o chat está ativo para o usuário atual
    const isChatActive = ticket.status !== 'Closed' || isAdminView;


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
                    placeholder={ticket.status === 'Closed' ? "Este ticket está fechado." : "Digite sua resposta..."}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    disabled={isSending || !isChatActive}
                    className="flex-grow"
                />
                <Button type="submit" size="icon" disabled={isSending || message.trim() === '' || !isChatActive}>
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
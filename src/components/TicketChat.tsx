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
            
            if (line.startsWith('[ADMIN')) {
                sender = 'admin';
                content = line.replace(/\[ADMIN - .*?\]: /, '').trim();
            } else if (line.startsWith('[CLIENTE')) {
                sender = 'user';
                content = line.replace(/\[CLIENTE - .*?\]: /, '').trim();
            } else {
                // Ignora linhas que não são mensagens formatadas, exceto a primeira (descrição)
                if (index === 0 && history.length === 0) {
                    // Se a descrição não foi adicionada acima, adiciona a primeira linha como user
                    history.push({
                        id: index,
                        sender: 'user',
                        content: line,
                        timestamp: new Date(ticket.created_at).toISOString(),
                    });
                    return;
                }
                // Se a linha não for formatada e não for a descrição inicial, ignora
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
    
    // Remove a descrição inicial se ela foi duplicada ou se o admin_response já contém o histórico completo
    // Para simplificar, vamos apenas garantir que a descrição inicial seja a primeira mensagem
    const uniqueHistory = history.reduce((acc, current) => {
        const x = acc.find(item => item.content === current.content && item.sender === current.sender);
        if (!x) {
            return acc.concat([current]);
        }
        return acc;
    }, [] as ChatMessage[]);
    
    // Se o admin_response existe, ele é o histórico completo. Se não, a descrição é a única mensagem.
    if (ticket.admin_response) {
        // Se o admin_response existe, ele já contém a descrição inicial (ou deveria).
        // Vamos usar a lógica de parsing mais simples que concatena.
        
        const lines = ticket.admin_response.split('\n').filter(line => line.trim() !== '');
        
        return lines.map((line, index) => {
            let sender: 'user' | 'admin' = 'user';
            let content = line;
            
            if (line.startsWith('[ADMIN')) {
                sender = 'admin';
                content = line.replace(/\[ADMIN - .*?\]: /, '').trim();
            } else if (line.startsWith('[CLIENTE')) {
                sender = 'user';
                content = line.replace(/\[CLIENTE - .*?\]: /, '').trim();
            } else if (index === 0) {
                // A primeira linha não formatada é a descrição original
                sender = 'user';
            }
            
            return {
                id: index,
                sender: sender,
                content: content,
                timestamp: new Date(ticket.created_at).toISOString(), // Simplificado
            };
        });
    }
    
    // Se não houver admin_response, apenas a descrição inicial
    return [{
        id: 0,
        sender: 'user',
        content: ticket.description,
        timestamp: new Date(ticket.created_at).toISOString(),
    }];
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
        // Se admin_response for nulo, usamos a descrição inicial como ponto de partida.
        let baseHistory = ticket.admin_response || ticket.description || '';
        
        // Se a baseHistory for apenas a descrição inicial, garantimos que ela seja a primeira linha
        if (!ticket.admin_response && ticket.description) {
            baseHistory = ticket.description;
        }
        
        const newAdminResponse = baseHistory + '\n\n' + newMessage;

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
import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Key, Mail, Lock, AlertTriangle, MessageSquare, Copy } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';

interface DeliverableData {
    platform: string;
    email: string;
    password: string;
    rules_text: string;
    expiry_date: string | null;
}

interface DeliverableDisplayProps {
    data: DeliverableData;
    isOpen: boolean;
    onClose: () => void;
    productName: string;
}

const DeliverableDisplay: React.FC<DeliverableDisplayProps> = ({ data, isOpen, onClose, productName }) => {
    const handleCopy = (text: string, label: string) => {
        navigator.clipboard.writeText(text);
        toast.info(`${label} copiado para a área de transferência!`);
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center text-primary">
                        <Key className="h-6 w-6 mr-2" /> Acesso ao Produto: {productName}
                    </DialogTitle>
                    <DialogDescription>
                        Suas credenciais de acesso e regras de uso. Guarde estas informações com segurança.
                    </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4 py-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Plataforma e Validade */}
                        <div>
                            <p className="text-sm font-medium text-muted-foreground">Plataforma</p>
                            <p className="font-semibold text-lg">{data.platform}</p>
                        </div>
                        <div>
                            <p className="text-sm font-medium text-muted-foreground">Validade</p>
                            <p className="font-semibold text-lg">
                                {data.expiry_date ? new Date(data.expiry_date).toLocaleDateString() : 'Permanente'}
                            </p>
                        </div>
                    </div>

                    <Separator />

                    {/* E-mail e Senha */}
                    <div className="space-y-3">
                        <div className="flex justify-between items-center p-3 bg-muted rounded-lg">
                            <div className="flex items-center space-x-2">
                                <Mail className="h-5 w-5 text-primary" />
                                <div>
                                    <p className="text-sm font-medium">E-mail de Acesso</p>
                                    <p className="font-mono text-sm break-all">{data.email}</p>
                                </div>
                            </div>
                            <Button size="sm" variant="secondary" onClick={() => handleCopy(data.email, 'E-mail')}>
                                <Copy className="h-4 w-4" />
                            </Button>
                        </div>

                        <div className="flex justify-between items-center p-3 bg-muted rounded-lg">
                            <div className="flex items-center space-x-2">
                                <Lock className="h-5 w-5 text-primary" />
                                <div>
                                    <p className="text-sm font-medium">Senha</p>
                                    <p className="font-mono text-sm break-all">{data.password}</p>
                                </div>
                            </div>
                            <Button size="sm" variant="secondary" onClick={() => handleCopy(data.password, 'Senha')}>
                                <Copy className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>

                    <Separator />

                    {/* Regras */}
                    <div className="p-4 bg-destructive/10 border border-destructive rounded-lg space-y-3">
                        <h4 className="text-lg font-bold text-destructive flex items-center">
                            <AlertTriangle className="h-5 w-5 mr-2" /> Regras de Uso (LEIA COM ATENÇÃO)
                        </h4>
                        <div className="text-sm text-destructive space-y-2 whitespace-pre-wrap">
                            {data.rules_text}
                        </div>
                        <Link to="/support" className="text-xs text-primary hover:underline flex items-center">
                            <MessageSquare className="h-3 w-3 mr-1" /> Central de Suporte
                        </Link>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default DeliverableDisplay;
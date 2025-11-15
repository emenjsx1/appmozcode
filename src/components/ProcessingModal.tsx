import React from 'react';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';

interface ProcessingModalProps {
    isOpen: boolean;
    timer: number;
    paymentMethod: 'mpesa' | 'emola';
}

const ProcessingModal: React.FC<ProcessingModalProps> = React.memo(({ isOpen, timer, paymentMethod }) => {
    if (!isOpen) return null;

    const minutes = Math.floor(timer / 60).toString().padStart(2, '0');
    const seconds = Math.floor(timer % 60).toString().padStart(2, '0');

    return (
        <AlertDialog open={isOpen}>
            <AlertDialogContent className="w-full max-w-sm text-center p-6">
                <AlertDialogHeader>
                    <AlertDialogTitle className="text-primary flex flex-col items-center">
                        <Loader2 className="h-10 w-10 animate-spin mb-3" />
                        Processando pagamento...
                    </AlertDialogTitle>
                    <AlertDialogDescription className="text-muted-foreground">
                        Enviando pedido via <b>{paymentMethod.toUpperCase()}</b>.
                        <p className="mt-2 font-medium text-foreground">Aguarde a confirmação após digitar o PIN no seu telefone.</p>
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <Separator />
                <div className="text-sm text-destructive font-semibold">
                    Tempo restante: {minutes}:{seconds}
                </div>
                <AlertDialogFooter className="flex justify-center">
                    {/* Não permite fechar o modal durante o processamento */}
                    <Button variant="outline" disabled>Aguardando...</Button>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
});

ProcessingModal.displayName = 'ProcessingModal';

export default ProcessingModal;
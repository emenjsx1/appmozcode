import React from 'react';
import { Button } from '@/components/ui/button';
import { formatMetical } from '@/lib/formatters';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CheckoutSummaryMobileProps {
  total: number;
  isProcessing: boolean;
  selectedPaymentMethod: string;
  onSubmit: (e: React.FormEvent) => void;
}

const CheckoutSummaryMobile: React.FC<CheckoutSummaryMobileProps> = ({ total, isProcessing, selectedPaymentMethod, onSubmit }) => {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t shadow-2xl p-4 lg:hidden">
      <div className="flex justify-between items-center">
        <div>
          <p className="text-sm text-muted-foreground">Total a Pagar:</p>
          <p className="text-2xl font-extrabold text-primary">{formatMetical(total)}</p>
        </div>
        <Button 
          type="button" // Mudando para type="button" e usando onClick para chamar onSubmit, já que está fora do form
          size="lg" 
          className={cn(
            "w-1/2 bg-destructive hover:bg-destructive/90", // Usando cor destrutiva (vermelho)
            isProcessing && "opacity-70 cursor-not-allowed"
          )}
          disabled={isProcessing}
          onClick={onSubmit}
        >
          {isProcessing ? "Processando..." : (
            <>
              Pagar <ArrowRight className="ml-2 h-4 w-4" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
};

export default CheckoutSummaryMobile;
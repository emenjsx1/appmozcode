import React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Copy } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface DetailItemProps {
    icon: React.ElementType;
    label: string;
    value: string;
    onCopy?: () => void;
    isMonospace?: boolean;
    isDate?: boolean;
}

const DeliverableDetailItem: React.FC<DetailItemProps> = ({ icon: Icon, label, value, onCopy, isMonospace, isDate }) => {
    
    const handleCopy = () => {
        if (onCopy) {
            onCopy();
        } else {
            navigator.clipboard.writeText(value);
            toast.info(`${label} copiado!`);
        }
    };
    
    return (
        <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground flex items-center">
                <Icon className="h-4 w-4 mr-2" /> {label}
            </p>
            <div className="flex items-center space-x-2">
                <Input 
                    value={value} 
                    readOnly 
                    className={cn(
                        "bg-muted font-semibold", 
                        isMonospace && "font-mono text-sm",
                        isDate && "text-primary"
                    )} 
                />
                {onCopy && (
                    <Button size="icon" variant="secondary" type="button" onClick={handleCopy}>
                        <Copy className="h-4 w-4" />
                    </Button>
                )}
            </div>
        </div>
    );
};

export default DeliverableDetailItem;
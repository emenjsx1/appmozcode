import * as React from "react";
import { format, subDays, startOfDay, endOfDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Calendar as CalendarIcon } from "lucide-react";
import { DateRange } from "react-day-picker";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

interface DateRangePickerProps extends React.HTMLAttributes<HTMLDivElement> {
  date: DateRange | undefined;
  setDate: (date: DateRange | undefined) => void;
}

const DateRangePicker: React.FC<DateRangePickerProps> = ({ className, date, setDate }) => {
  const handlePresetSelect = (value: string) => {
    const now = new Date();
    let newDate: DateRange | undefined = undefined;

    switch (value) {
      case 'today':
        newDate = { from: startOfDay(now), to: endOfDay(now) };
        break;
      case 'yesterday':
        newDate = { from: startOfDay(subDays(now, 1)), to: endOfDay(subDays(now, 1)) };
        break;
      case 'last_7':
        newDate = { from: subDays(now, 6), to: endOfDay(now) };
        break;
      case 'last_30':
        newDate = { from: subDays(now, 29), to: endOfDay(now) };
        break;
      case 'last_90':
        newDate = { from: subDays(now, 89), to: endOfDay(now) };
        break;
      case 'all':
        newDate = undefined;
        break;
    }
    setDate(newDate);
  };

  const displayValue = React.useMemo(() => {
    if (!date?.from) return "Todo o Período";
    
    const from = format(date.from, "dd/MM/yyyy", { locale: ptBR });
    
    if (!date.to) return `A partir de ${from}`;
    
    const to = format(date.to, "dd/MM/yyyy", { locale: ptBR });
    
    if (from === to) return from;
    
    return `${from} - ${to}`;
  }, [date]);

  return (
    <div className={cn("grid gap-2", className)}>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            id="date"
            variant={"outline"}
            className={cn(
              "w-[300px] justify-start text-left font-normal",
              !date && "text-muted-foreground"
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {displayValue}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <div className="flex flex-col sm:flex-row">
            {/* Presets */}
            <div className="p-3 border-b sm:border-b-0 sm:border-r">
              <h4 className="text-sm font-semibold mb-2">Intervalos Rápidos</h4>
              <div className="flex flex-col space-y-1">
                <Button variant="ghost" size="sm" onClick={() => handlePresetSelect('today')}>Hoje</Button>
                <Button variant="ghost" size="sm" onClick={() => handlePresetSelect('yesterday')}>Ontem</Button>
                <Button variant="ghost" size="sm" onClick={() => handlePresetSelect('last_7')}>Últimos 7 Dias</Button>
                <Button variant="ghost" size="sm" onClick={() => handlePresetSelect('last_30')}>Últimos 30 Dias</Button>
                <Button variant="ghost" size="sm" onClick={() => handlePresetSelect('all')}>Todo o Período</Button>
              </div>
              <Separator className="my-2" />
              <Button variant="secondary" size="sm" onClick={() => setDate(undefined)} className="w-full">Limpar Seleção</Button>
            </div>
            
            {/* Calendar */}
            <Calendar
              initialFocus
              mode="range"
              defaultMonth={date?.from}
              selected={date}
              onSelect={setDate}
              numberOfMonths={2}
              locale={ptBR}
            />
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
};

export default DateRangePicker;
import React, { useState, useMemo } from "react";
import { Search, Package, Tag, X } from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { useMarketplace } from "@/context/MarketplaceContext";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { formatMetical } from "@/lib/formatters";

const SearchCommand = () => {
  const [open, setOpen] = useState(false);
  const { products, categories } = useMarketplace();
  const navigate = useNavigate();

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const handleSelect = (path: string) => {
    setOpen(false);
    navigate(path);
  };

  return (
    <>
      <Button
        variant="outline"
        className="w-full justify-start text-sm text-muted-foreground hidden md:flex"
        onClick={() => setOpen(true)}
      >
        <Search className="mr-2 h-4 w-4" />
        Buscar produtos...
        <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100">
          <span className="text-xs">⌘</span>K
        </kbd>
      </Button>
      
      {/* Botão de busca para mobile */}
      <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setOpen(true)}>
        <Search className="h-5 w-5" />
      </Button>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Busque por produtos, categorias ou termos..." />
        <CommandList>
          <CommandEmpty>Nenhum resultado encontrado.</CommandEmpty>

          <CommandGroup heading="Categorias">
            {categories.map((category) => (
              <CommandItem
                key={category.id}
                onSelect={() => handleSelect(`/category/${category.slug}`)}
                className="cursor-pointer"
              >
                <Tag className="mr-2 h-4 w-4" />
                <span>{category.name}</span>
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Produtos">
            {products.slice(0, 8).map((product) => (
              <CommandItem
                key={product.id}
                onSelect={() => handleSelect(`/product/${product.id}`)}
                className="cursor-pointer"
              >
                <Package className="mr-2 h-4 w-4" />
                <span>{product.name}</span>
                <span className="ml-auto text-xs text-muted-foreground">{formatMetical(product.price)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
};

export default SearchCommand;
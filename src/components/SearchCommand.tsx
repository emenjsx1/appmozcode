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
import { Input } from "@/components/ui/input";
import { useSearchCommand } from "@/hooks/use-search-command"; // Importado

const SearchCommand = () => {
  const { isSearchOpen: open, setSearchOpen: setOpen } = useSearchCommand();
  const { products, categories } = useMarketplace();
  const navigate = useNavigate();

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open: boolean) => !open); // Corrigido: Adicionando tipagem para 'open'
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [setOpen]);

  const handleSelect = (path: string) => {
    setOpen(false);
    navigate(path);
  };

  return (
    <>
      {/* Desktop Search Input */}
      <div 
        className="relative flex items-center w-full cursor-pointer"
        onClick={() => setOpen(true)}
      >
        <Input
          placeholder="Buscar produtos, categorias e vendedores..."
          className="w-full pr-10 cursor-pointer"
          readOnly
        />
        <Search className="absolute right-3 h-4 w-4 text-muted-foreground" />
      </div>
      
      <CommandDialog open={open} onOpenChange={setOpen}>
        {/* CORREÇÃO: Adicionando autoFocus={false} para evitar flickering no Android */}
        <CommandInput placeholder="Busque por produtos, categorias ou termos..." autoFocus={false} />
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
                <span>{product.title}</span>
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
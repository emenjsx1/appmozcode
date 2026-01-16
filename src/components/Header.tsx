import React from "react";
import { Link } from "react-router-dom";
import { ShoppingCart, User, Search, Heart, ChevronDown, Menu, ListOrdered, LifeBuoy, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useMarketplace } from "@/context/MarketplaceContext";
import { CATEGORIES } from "@/data/mockData";
import SearchCommand from "./SearchCommand";
import { cn } from "@/lib/utils";
import ThemeToggle from "./ThemeToggle";
import { getSafeAreaStyles } from "@/hooks/use-platform-ui";
import { isIOS } from "@/utils/platform";

const CategoryDropdown = () => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button variant="ghost" className="hidden lg:flex items-center space-x-1">
        Categorias <ChevronDown className="ml-1 h-4 w-4" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="start" className="w-56">
      <DropdownMenuLabel>Explorar Produtos</DropdownMenuLabel>
      <DropdownMenuSeparator />
      {CATEGORIES.map((category) => (
        <DropdownMenuItem key={category.slug} asChild>
          <Link to={`/category/${category.slug}`} className="flex items-center">
            <category.icon className="mr-2 h-4 w-4 text-primary" />
            {category.name}
          </Link>
        </DropdownMenuItem>
      ))}
    </DropdownMenuContent>
  </DropdownMenu>
);

const Header = () => {
  const { currentUser, logout, cart, isAdmin } = useMarketplace();

  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const ActionIcons = () => (
    <div className="flex items-center space-x-1 sm:space-x-2"> {/* Reduzindo espaço entre ícones no mobile */}
      
      {/* Theme Toggle */}
      <ThemeToggle />
      
      {/* Favorites Button (Heart) */}
      <Link to="/profile/favorites" className="hidden md:block">
        <Button variant="ghost" size="icon" title="Favoritos">
          <Heart className="h-5 w-5" />
        </Button>
      </Link>
      
      {/* Orders Button */}
      <Link to="/profile/orders" className="hidden md:block">
        <Button variant="ghost" size="icon" title="Pedidos">
          <ListOrdered className="h-5 w-5" />
        </Button>
      </Link>

      {/* Cart Button */}
      <Link to="/cart">
        <Button variant="ghost" size="icon" className="relative" title="Carrinho">
          <ShoppingCart className="h-5 w-5" />
          {cartItemCount > 0 && (
            <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white transform translate-x-1/2 -translate-y-1/2 bg-destructive rounded-full">
              {cartItemCount}
            </span>
          )}
        </Button>
      </Link>

      {/* User Dropdown / Login */}
      {currentUser ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="rounded-full" title="Perfil">
              <User className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{currentUser.full_name}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            
            {/* Botão de Acesso Rápido ao Admin */}
            {isAdmin && (
              <>
                <DropdownMenuItem asChild className="font-semibold text-primary">
                  <Link to="/admin/dashboard" className="flex items-center">
                    <LayoutDashboard className="mr-2 h-4 w-4" /> Painel Admin
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            )}
            
            <DropdownMenuItem asChild>
              <Link to="/profile">Perfil</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/profile/orders">Histórico de Compras</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/profile/favorites">Favoritos</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={logout}>Sair</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <Link to="/login">
          <Button variant="ghost" size="icon" title="Login">
            <User className="h-5 w-5" />
          </Button>
        </Link>
      )}
    </div>
  );

  return (
    <header 
      className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60"
      style={isIOS() ? getSafeAreaStyles({ bottom: false, left: false, right: false }) : {}}
    >
      {/* Desktop: h-24 (96px), Mobile: h-20 (80px) */}
      <div className="container flex h-20 lg:h-24 items-center justify-between px-4 md:px-6">
        
        {/* Logo and Catalog Button (Desktop) */}
        <div className="flex items-center space-x-4">
          <Link to="/" className="flex items-center space-x-2">
            {/* Logo: h-20 (mobile) / h-24 (desktop) */}
            <img src="/logo.png" alt="MOZCODES Logo" className="h-20 lg:h-24 w-auto" />
          </Link>
          
          {/* Catalog Button (Desktop) */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button className="hidden md:flex bg-primary hover:bg-primary/90 text-primary-foreground font-semibold">
                <Menu className="mr-2 h-5 w-5" /> Catálogo
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuLabel>Explorar Categorias</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {CATEGORIES.map((category) => (
                <DropdownMenuItem key={category.slug} asChild>
                  <Link to={`/category/${category.slug}`} className="flex items-center">
                    <category.icon className="mr-2 h-4 w-4 text-primary" />
                    {category.name}
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Search Bar (Desktop) */}
        <div className="hidden md:block flex-grow max-w-xl mx-4">
          <SearchCommand />
        </div>

        {/* Actions (Desktop & Mobile) */}
        <ActionIcons />
      </div>
      
      {/* Mobile Search Bar (Below Header) */}
      <div className="md:hidden p-3 border-t">
        <SearchCommand />
      </div>
      
      {/* Secondary Category Navigation (Desktop) */}
      <div className="hidden md:block border-t">
        <div className="container flex h-10 items-center space-x-6 overflow-x-auto whitespace-nowrap px-4 md:px-6">
          {CATEGORIES.map((category) => (
            <Link
              key={category.slug}
              to={`/category/${category.slug}`}
              className="flex items-center text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
            >
              <category.icon className="mr-1 h-4 w-4" />
              {category.name}
            </Link>
          ))}
        </div>
      </div>
    </header>
  );
};

export default Header;
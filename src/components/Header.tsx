import React from "react";
import { Link } from "react-router-dom";
import { ShoppingCart, User, Search, Menu, X, Heart, ChevronDown, Phone, LifeBuoy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useMarketplace } from "@/context/MarketplaceContext";
import { CATEGORIES } from "@/data/mockData";
import SearchCommand from "./SearchCommand";
import { cn } from "@/lib/utils";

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

  const NavLinks = () => (
    <nav className="flex flex-col lg:flex-row lg:space-x-4 space-y-2 lg:space-y-0 p-4 lg:p-0">
      <Link
        to="/contact"
        className="text-sm font-medium transition-colors hover:text-primary flex items-center"
      >
        <Phone className="h-4 w-4 mr-2 lg:hidden" /> Contato
      </Link>
      <Link
        to="/support"
        className="text-sm font-medium transition-colors hover:text-primary flex items-center"
      >
        <LifeBuoy className="h-4 w-4 mr-2 lg:hidden" /> Suporte
      </Link>
      {isAdmin && (
        <Link
          to="/admin/dashboard"
          className="text-sm font-bold text-destructive transition-colors hover:text-destructive/80 flex items-center"
        >
          Admin Dashboard
        </Link>
      )}
    </nav>
  );

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between px-4 md:px-6">
        {/* Logo and Mobile Menu */}
        <div className="flex items-center space-x-4">
          <Sheet>
            <SheetTrigger asChild className="lg:hidden">
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[300px] sm:w-[400px]">
              <Link to="/" className="flex items-center space-x-2 mb-6">
                <span className="font-bold text-xl text-primary">MOZCODES</span>
              </Link>
              <CategoryDropdown />
              <DropdownMenuSeparator className="lg:hidden" />
              <NavLinks />
            </SheetContent>
          </Sheet>

          <Link to="/" className="flex items-center space-x-2">
            <span className="font-bold text-xl text-primary">MOZCODES</span>
          </Link>
        </div>

        {/* Desktop Navigation (Categories + Links) */}
        <div className="hidden lg:flex items-center space-x-2">
          <CategoryDropdown />
          <NavLinks />
        </div>

        {/* Search and Actions */}
        <div className="flex items-center space-x-2 md:space-x-4">
          {/* Search Command */}
          <div className="hidden lg:block w-[250px]">
            <SearchCommand />
          </div>
          <div className="lg:hidden">
            <SearchCommand />
          </div>

          {/* Favorites Button */}
          <Link to="/profile/favorites">
            <Button variant="ghost" size="icon">
              <Heart className="h-5 w-5" />
            </Button>
          </Link>
          
          {/* Cart Button */}
          <Link to="/cart">
            <Button variant="ghost" size="icon" className="relative">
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
                <Button variant="secondary" size="icon" className="rounded-full">
                  <User className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>{currentUser.name}</DropdownMenuLabel>
                <DropdownMenuSeparator />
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
              <Button size="sm" className="bg-primary hover:bg-primary/90">
                Login / Criar Conta
              </Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ShoppingCart, User, Search, Menu, X, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useMarketplace } from "@/context/MarketplaceContext";
import { CATEGORIES } from "@/data/mockData";
import { cn } from "@/lib/utils";
import SearchCommand from "./SearchCommand"; // Importando o novo componente

const Header = () => {
  const { currentUser, logout, cart, isAdmin } = useMarketplace();

  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const NavLinks = () => (
    <nav className="flex flex-col lg:flex-row lg:space-x-6 space-y-2 lg:space-y-0 p-4 lg:p-0">
      {CATEGORIES.map((category) => (
        <Link
          key={category.slug}
          to={`/category/${category.slug}`}
          className="text-sm font-medium transition-colors hover:text-primary"
        >
          {category.name}
        </Link>
      ))}
      {isAdmin && (
        <Link
          to="/admin/dashboard"
          className="text-sm font-bold text-red-500 transition-colors hover:text-red-700"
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
                <span className="font-bold text-xl">MozCodes</span>
              </Link>
              <NavLinks />
            </SheetContent>
          </Sheet>

          <Link to="/" className="flex items-center space-x-2">
            <span className="font-bold text-xl">MozCodes</span>
          </Link>
        </div>

        {/* Desktop Navigation */}
        <div className="hidden lg:flex items-center space-x-6">
          <NavLinks />
        </div>

        {/* Search and Actions */}
        <div className="flex items-center space-x-2 md:space-x-4">
          {/* Search Command (Desktop & Mobile Trigger) */}
          <div className="hidden lg:block w-[300px]">
            <SearchCommand />
          </div>
          <div className="lg:hidden">
            <SearchCommand />
          </div>

          {/* Cart Button */}
          <Link to="/cart">
            <Button variant="ghost" size="icon" className="relative">
              <ShoppingCart className="h-5 w-5" />
              {cartItemCount > 0 && (
                <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-red-100 transform translate-x-1/2 -translate-y-1/2 bg-red-600 rounded-full">
                  {cartItemCount}
                </span>
              )}
            </Button>
          </Link>
          
          {/* Favorites Button */}
          <Link to="/profile/favorites">
            <Button variant="ghost" size="icon">
              <Heart className="h-5 w-5" />
            </Button>
          </Link>

          {/* User Dropdown */}
          {currentUser ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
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
              <Button variant="outline" size="sm">
                Login
              </Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
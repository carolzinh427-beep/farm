import React, { useState } from 'react';
import { Logo } from './Logo';
import { formatEmailOptimized } from '../lib/supabase';
import { 
  Search, 
  MapPin, 
  FileText, 
  User, 
  Package, 
  ShoppingBasket,
  ChevronDown, 
  Menu, 
  X,
  Truck,
  Clock,
  Building2,
  PhoneCall,
  Pill,
  Sparkles,
  Smile,
  Baby,
  Heart,
  Tag
} from 'lucide-react';
import { CartItem } from '../types';

interface NavbarProps {
  cartItems: CartItem[];
  onOpenCart: () => void;
  onOpenPrescription: () => void;
  onOpenLocation: () => void;
  onOpenAuth: () => void;
  onOpenOrders: () => void;
  selectedCity: string;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  userEmail?: string | null;
}

export const Navbar: React.FC<NavbarProps> = ({
  cartItems,
  onOpenCart,
  onOpenPrescription,
  onOpenLocation,
  onOpenAuth,
  onOpenOrders,
  selectedCity,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onSelectCategory,
  userEmail
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const totalItemsCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const totalPrice = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);

  const categories = [
    { id: 'todos', label: 'Todos os Departamentos', icon: Pill },
    { id: 'medicamentos', label: 'Medicamentos e Genéricos', icon: Pill },
    { id: 'dermocosmeticos', label: 'Dermocosméticos', icon: Sparkles },
    { id: 'cuidados', label: 'Cuidados Diários e Higiene', icon: Smile },
    { id: 'mamae-bebe', label: 'Mamãe e Bebê', icon: Baby },
    { id: 'vitaminas', label: 'Vitaminas e Suplementos', icon: Heart },
    { id: 'ofertas', label: 'Ofertas da Semana', icon: Tag }
  ];

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
      {/* ======================================================== */}
      {/* 1. MOBILE HEADER (GREEN FARMES) */}
      {/* ======================================================== */}
      <div className="lg:hidden w-full">
        {/* Sub-bar: 'Ver cupons', 'Acompanhar pedido' e e-mail otimizado quando logado */}
        <div className="bg-[#004D29] text-emerald-100 px-3 py-1.5 flex items-center justify-around border-b border-emerald-500/20 text-[11px] font-semibold gap-2">
          <button
            onClick={() => onSelectCategory('ofertas')}
            className="flex items-center gap-1 hover:text-white cursor-pointer shrink-0"
          >
            <Tag className="w-3.5 h-3.5 text-emerald-300" />
            <span>Ver cupons</span>
          </button>
          <span className="text-emerald-600/60">|</span>
          {userEmail ? (
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-1 text-[#9BFF5C] hover:text-white cursor-pointer truncate max-w-[165px]"
              title={formatEmailOptimized(userEmail)}
            >
              <User className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{formatEmailOptimized(userEmail)}</span>
            </button>
          ) : (
            <button
              onClick={onOpenOrders}
              className="flex items-center gap-1 hover:text-white cursor-pointer shrink-0"
            >
              <Package className="w-3.5 h-3.5 text-emerald-300" />
              <span>Acompanhar pedido</span>
            </button>
          )}
        </div>

        {/* Main Brand Green Header Bar (+3mm vertical, +2mm gap from logo to search, perfectly centered) */}
        <div className="bg-[#006837] px-3.5 pt-4 pb-4 text-white space-y-4 border-b-2 border-[#4CC31E]">
          <div className="flex items-center justify-between">
            {/* Left anchor: Hamburger Button */}
            <div className="flex items-center w-16">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-1 text-white hover:text-emerald-200 cursor-pointer"
                aria-label="Abrir Menu"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6 stroke-[2.2]" />}
              </button>
            </div>

            {/* Center anchor: Green Farmes Logo (Optical & Mathematical Center) */}
            <div className="flex-1 flex items-center justify-center">
              <a href="#" className="flex items-center justify-center">
                <Logo size="md" variant="white" />
              </a>
            </div>

            {/* Right anchor: User Profile & Cart Basket (balanced width for perfect center) */}
            <div className="flex items-center justify-end gap-2.5 w-16">
              <button
                onClick={onOpenAuth}
                className="p-1 text-white hover:text-emerald-200 relative cursor-pointer"
                aria-label={userEmail ? `Conta: ${formatEmailOptimized(userEmail)}` : 'Entrar ou cadastrar'}
                title={userEmail ? formatEmailOptimized(userEmail) : 'Entrar ou cadastrar'}
              >
                <User className="w-6 h-6 stroke-[2]" />
                {userEmail && (
                  <span className="absolute top-0.5 right-0.5 w-2.5 h-2.5 rounded-full bg-[#4CC31E] ring-2 ring-[#006837]" />
                )}
              </button>

              <button
                onClick={onOpenCart}
                className="p-1 text-white hover:text-emerald-200 relative cursor-pointer"
                aria-label="Abrir Cesta"
              >
                <ShoppingBasket className="w-6 h-6 stroke-[2]" />
                {totalItemsCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-[#4CC31E] text-black font-black text-[9px] w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                    {totalItemsCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* White Capsule Search Bar: 'Busque por produto ou marca' */}
          <div className="relative w-full">
            <input
              type="text"
              placeholder="Busque por produto ou marca"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full bg-white text-slate-800 placeholder:text-slate-400 pl-4 pr-10 py-2.5 rounded-full shadow-xs text-xs border border-transparent focus:outline-none focus:ring-2 focus:ring-emerald-400"
            />
            <button
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
              aria-label="Buscar"
            >
              <Search className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* Mobile Location Strip */}
        <div className="bg-[#053820] text-emerald-100 px-4 py-1.5 flex items-center justify-between text-[11px] border-t border-emerald-700/40">
          <button
            onClick={onOpenLocation}
            className="flex items-center gap-1.5 text-white font-medium cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5 text-emerald-300" />
            <span>Entregar em: <strong>{selectedCity}, ES</strong></span>
            <ChevronDown className="w-3 h-3 text-emerald-300" />
          </button>
          <span className="text-[10px] text-emerald-300 font-bold bg-white/10 px-2 py-0.5 rounded">
            Entrega Rápida
          </span>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 2. DESKTOP HEADER (GREEN FARMES) */}
      {/* ======================================================== */}
      <div className="hidden lg:block">
        {/* Top Strip */}
        <div className="bg-[#004D29] text-emerald-100 text-xs py-1.5 px-4 border-b border-emerald-500/20">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5 font-semibold text-white">
                <Truck className="w-3.5 h-3.5 text-emerald-300" />
                Entrega Rápida na Grande Vitória • ES
              </span>
              <span className="text-emerald-600/60">|</span>
              <span className="flex items-center gap-1 text-emerald-100/90">
                <Clock className="w-3.5 h-3.5 text-emerald-300" />
                Plantão Farmacêutico 24 Horas
              </span>
            </div>

            <div className="flex items-center gap-4 text-xs">
              <button 
                onClick={onOpenLocation}
                className="hover:text-white flex items-center gap-1 text-emerald-100 font-medium transition-colors cursor-pointer"
              >
                <Building2 className="w-3.5 h-3.5 text-emerald-300" />
                <span>Nossas Lojas no ES</span>
              </button>
              <span className="text-emerald-600/60">|</span>
              <a 
                href="tel:+5527995019111" 
                className="hover:text-white flex items-center gap-1 text-white font-semibold transition-colors"
              >
                <PhoneCall className="w-3 h-3 text-emerald-300" />
                <span>Televendas: (27) 99501-9111</span>
              </a>
            </div>
          </div>
        </div>

        {/* Main Desktop Header (Fundo Verde Escuro) */}
        <div className="bg-[#006837] text-white border-b-2 border-[#4CC31E]">
          <div className="max-w-7xl mx-auto px-4 py-3.5">
            <div className="flex items-center justify-between gap-6">
              <a href="#" className="flex-shrink-0">
                <Logo size="md" variant="white" />
              </a>

              {/* Search Bar */}
              <div className="flex-1 max-w-xl mx-2 relative">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Buscar na Green Farmes..."
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    className="w-full bg-white text-slate-900 placeholder:text-slate-400 pl-4 pr-10 py-2.5 rounded-full border border-transparent focus:ring-2 focus:ring-emerald-400 text-sm transition-all outline-none shadow-xs"
                  />
                  <button 
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-emerald-700"
                    aria-label="Buscar"
                  >
                    <Search className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* 4 Action Items */}
              <div className="flex items-center gap-5 xl:gap-7 flex-shrink-0">
                {/* Compra rápida */}
                <button
                  onClick={onOpenPrescription}
                  className="flex items-center gap-2 hover:opacity-85 transition-opacity text-left group cursor-pointer"
                >
                  <div className="text-emerald-300 group-hover:scale-105 transition-transform">
                    <FileText className="w-6 h-6 stroke-[1.8]" />
                  </div>
                  <div className="leading-tight">
                    <span className="text-[11px] text-emerald-200/90 block">Compra rápida</span>
                    <span className="text-xs font-bold text-white block whitespace-nowrap">com receita</span>
                  </div>
                </button>

                {/* Boas-vindas! Entrar ou cadastrar / E-mail otimizado quando logado */}
                <button
                  onClick={onOpenAuth}
                  className="flex items-center gap-2 hover:opacity-85 transition-opacity text-left group cursor-pointer"
                >
                  <div className="text-emerald-300 group-hover:scale-105 transition-transform relative">
                    <User className="w-6 h-6 stroke-[1.8]" />
                    {userEmail && (
                      <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#4CC31E] ring-2 ring-[#006837]" />
                    )}
                  </div>
                  <div className="leading-tight">
                    {userEmail ? (
                      <>
                        <span className="text-[11px] text-[#4CC31E] font-bold block">Conectado</span>
                        <span className="text-xs font-bold text-white block max-w-[135px] truncate">
                          {formatEmailOptimized(userEmail)}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-[11px] text-emerald-200/90 block">Boas-vindas!</span>
                        <span className="text-xs font-bold text-white block whitespace-nowrap">Entrar ou cadastrar</span>
                      </>
                    )}
                  </div>
                </button>

                {/* Acompanhar pedidos */}
                <button
                  onClick={onOpenOrders}
                  className="flex items-center gap-2 hover:opacity-85 transition-opacity text-left group cursor-pointer"
                >
                  <div className="text-emerald-300 group-hover:scale-105 transition-transform">
                    <Package className="w-6 h-6 stroke-[1.8]" />
                  </div>
                  <div className="leading-tight">
                    <span className="text-[11px] text-emerald-200/90 block">Acompanhar</span>
                    <span className="text-xs font-bold text-white block whitespace-nowrap">pedidos</span>
                  </div>
                </button>

                {/* Cesta */}
                <button
                  onClick={onOpenCart}
                  className="flex items-center gap-2 hover:opacity-85 transition-opacity text-left group relative cursor-pointer"
                >
                  <div className="text-emerald-300 group-hover:scale-105 transition-transform relative">
                    <ShoppingBasket className="w-6 h-6 stroke-[1.8]" />
                    {totalItemsCount > 0 && (
                      <span className="absolute -top-1.5 -right-2 bg-[#4CC31E] text-black font-black text-[9px] w-4 h-4 rounded-full flex items-center justify-center">
                        {totalItemsCount}
                      </span>
                    )}
                  </div>
                  <div className="leading-tight">
                    <span className="text-[11px] text-emerald-200/90 block">Cesta</span>
                    <span className="text-xs font-bold text-white block whitespace-nowrap">
                      {totalPrice > 0 ? `R$ ${totalPrice.toFixed(2).replace('.', ',')}` : 'R$ 0,00'}
                    </span>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Category Horizontal Ribbon on Desktop */}
        <nav className="border-t border-slate-200 bg-white">
          <div className="max-w-7xl mx-auto px-4">
            <div className="flex items-center gap-1 overflow-x-auto py-2 scrollbar-none text-xs font-semibold text-slate-600">
              {categories.map((cat) => {
                const active = selectedCategory === cat.id;
                const Icon = cat.icon;
                return (
                  <button
                    key={cat.id}
                    onClick={() => onSelectCategory(cat.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                      active 
                        ? 'bg-[#006837] text-white font-bold' 
                        : 'hover:bg-emerald-50 text-slate-700 hover:text-[#006837]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </nav>
      </div>

      {/* Mobile Drawer Menu (When hamburger clicked) */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-4 space-y-3 shadow-xl">
          <div className="grid grid-cols-2 gap-2 pb-3 border-b border-slate-100">
            <button
              onClick={() => { onOpenAuth(); setMobileMenuOpen(false); }}
              className="flex items-center justify-center gap-1.5 py-2 px-3 bg-emerald-50 text-[#006837] rounded-lg font-bold text-xs truncate"
            >
              <User className="w-4 h-4 shrink-0" />
              <span className="truncate">
                {userEmail ? formatEmailOptimized(userEmail) : 'Entrar / Cadastrar'}
              </span>
            </button>
            <button
              onClick={() => { onOpenOrders(); setMobileMenuOpen(false); }}
              className="flex items-center justify-center gap-1.5 py-2 px-3 bg-slate-100 text-slate-700 rounded-lg font-bold text-xs"
            >
              <Package className="w-4 h-4" />
              <span>Meus Pedidos</span>
            </button>
          </div>

          <button
            onClick={() => { onOpenPrescription(); setMobileMenuOpen(false); }}
            className="w-full flex items-center justify-center gap-2 bg-emerald-700 text-white py-2.5 rounded-lg font-bold text-xs"
          >
            <FileText className="w-4 h-4" />
            Compra rápida com receita
          </button>

          <div className="pt-2">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">Departamentos</div>
            <div className="grid grid-cols-1 gap-1">
              {categories.map((cat) => {
                const Icon = cat.icon;
                return (
                  <button
                    key={cat.id}
                    onClick={() => { onSelectCategory(cat.id); setMobileMenuOpen(false); }}
                    className={`flex items-center gap-2.5 p-2 rounded-lg text-xs font-semibold text-left transition-colors ${
                      selectedCategory === cat.id ? 'bg-emerald-50 text-[#006837] font-bold' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-slate-500" />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Plus,
  Search,
  Edit3,
  Trash2,
  LogOut,
  Lock,
  Mail,
  Image as ImageIcon,
  Check,
  Loader2,
  X,
  Save,
  Package,
  AlertCircle,
  Sparkles,
  ExternalLink,
  RefreshCw,
  Database,
  Ban,
  CheckCircle2
} from 'lucide-react';
import { Product } from '../types';
import { SiteSectionsData } from '../data/siteSections';
import { Logo } from './Logo';
import { AdminSiteSectionsTab } from './AdminSiteSectionsTab';
import {
  supabase,
  isSupabaseConfigured,
  verifyIsAdmin,
  upsertProductInSupabase,
  deleteProductFromSupabase
} from '../lib/supabase';

interface ImageOption {
  url: string;
  thumb: string;
  title: string;
}

interface AdminPanelProps {
  products: Product[];
  onProductsChange: (products: Product[]) => void;
  siteSections: SiteSectionsData;
  onSiteSectionsChange: (next: SiteSectionsData) => void;
  onClose: () => void;
  isSupabaseSynced: boolean;
  onRefreshFromSupabase: () => Promise<void>;
}

const CATEGORIES: Array<{ value: Product['category']; label: string }> = [
  { value: 'medicamentos', label: 'Medicamentos' },
  { value: 'dermocosmeticos', label: 'Dermocosméticos' },
  { value: 'cuidados', label: 'Cuidados Diários' },
  { value: 'vitaminas', label: 'Vitaminas & Imunidade' },
  { value: 'mamae-bebe', label: 'Mamãe & Bebê' },
  { value: 'ofertas', label: 'Promoções do Dia' }
];

const EMPTY_PRODUCT: Product = {
  id: '',
  name: '',
  category: 'medicamentos',
  brand: '',
  description: '',
  price: 0,
  originalPrice: undefined,
  discountPercentage: undefined,
  dosage: '',
  rating: 4.9,
  reviewsCount: 1,
  image: '',
  isGeneric: false,
  requiresPrescription: false,
  stockCount: 50,
  tag: '',
  verticalBadge: ''
};

export const AdminPanel: React.FC<AdminPanelProps> = ({
  products,
  onProductsChange,
  siteSections,
  onSiteSectionsChange,
  onClose,
  isSupabaseSynced,
  onRefreshFromSupabase
}) => {
  const [activeTab, setActiveTab] = useState<'products' | 'sections'>('products');
  // Auth state (100% Supabase Auth + verificação na tabela admin_users, sem credenciais no código)
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // List & filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('todos');
  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Editor modal state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [priceInput, setPriceInput] = useState('');
  const [originalPriceInput, setOriginalPriceInput] = useState('');

  // Auto Google/Web Image Search state
  const [imageQuery, setImageQuery] = useState('');
  const [imageResults, setImageResults] = useState<ImageOption[]>([]);
  const [searchingImages, setSearchingImages] = useState(false);
  const [imageSearchError, setImageSearchError] = useState<string | null>(null);
  const searchDebounceRef = useRef<number | null>(null);

  // Confirm delete
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  // Check existing Supabase session + admin_users authorization on mount
  useEffect(() => {
    let mounted = true;
    const checkSession = async () => {
      try {
        if (!isSupabaseConfigured) {
          if (mounted) setIsAuthenticated(false);
          return;
        }
        const { data } = await supabase.auth.getSession();
        if (mounted && data.session) {
          const isAdmin = await verifyIsAdmin();
          if (mounted) {
            if (isAdmin) {
              setIsAuthenticated(true);
            } else {
              await supabase.auth.signOut().catch(() => {});
              setIsAuthenticated(false);
            }
          }
        }
      } catch {
        if (mounted) setIsAuthenticated(false);
      } finally {
        if (mounted) setCheckingSession(false);
      }
    };
    checkSession();
    return () => {
      mounted = false;
    };
  }, []);

  // Perform secure login strictly via Supabase Auth + admin_users RLS
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (!isSupabaseConfigured) {
      setAuthError('Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY nas Environment Variables da Vercel.');
      return;
    }

    setAuthLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password
      });

      if (error || !data.session) {
        setAuthError('E-mail ou senha inválidos.');
        return;
      }

      const isAdmin = await verifyIsAdmin();
      if (!isAdmin) {
        await supabase.auth.signOut().catch(() => {});
        setAuthError('Esta conta não tem permissão de administrador.');
        return;
      }

      setIsAuthenticated(true);
      await onRefreshFromSupabase();
    } catch {
      setAuthError('Não foi possível conectar ao servidor de autenticação.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut().catch(() => {});
    setIsAuthenticated(false);
    setPassword('');
  };

  // Alternar rapidamente entre Esgotado (0) e Disponível (20) com 1 clique
  const handleToggleOutOfStock = async (product: Product) => {
    const isCurrentlyOut = product.stockCount <= 0;
    const updated: Product = {
      ...product,
      stockCount: isCurrentlyOut ? 20 : 0
    };

    setSaving(true);
    try {
      const { error } = await upsertProductInSupabase(updated);
      if (error) {
        showToast('Erro ao atualizar estoque. Verifique sua conexão.');
        return;
      }
      onProductsChange(products.map((p) => (p.id === updated.id ? updated : p)));
      showToast(isCurrentlyOut ? 'Produto recolocado em estoque (20 un.)!' : 'Produto marcado como ESGOTADO!');
    } finally {
      setSaving(false);
    }
  };

  // Search images via serverless API
  const fetchImages = async (query: string) => {
    const clean = query.trim();
    if (clean.length < 3) {
      setImageResults([]);
      return;
    }

    setSearchingImages(true);
    setImageSearchError(null);

    try {
      const res = await fetch(`/api/image-search?q=${encodeURIComponent(clean + ' farmacia')}`);
      if (!res.ok) throw new Error('API indisponível');
      const data = (await res.json()) as { images?: ImageOption[] };
      const list = data.images ?? [];
      setImageResults(list);
      if (list.length === 0) {
        setImageSearchError('Nenhuma imagem encontrada para este termo. Tente um nome mais curto.');
      }
    } catch {
      setImageSearchError('Busca automática ativa na Vercel. Você também pode colar a URL da imagem abaixo.');
      setImageResults([]);
    } finally {
      setSearchingImages(false);
    }
  };

  // Trigger image search automatically whenever product name changes
  useEffect(() => {
    if (!editingProduct) return;
    if (searchDebounceRef.current) {
      window.clearTimeout(searchDebounceRef.current);
    }
    const q = imageQuery.trim();
    if (q.length < 3) return;

    searchDebounceRef.current = window.setTimeout(() => {
      fetchImages(q);
    }, 550);

    return () => {
      if (searchDebounceRef.current) {
        window.clearTimeout(searchDebounceRef.current);
      }
    };
  }, [imageQuery, Boolean(editingProduct)]);

  const openCreateModal = () => {
    const nextId = String(Date.now());
    setEditingProduct({ ...EMPTY_PRODUCT, id: nextId });
    setPriceInput('');
    setOriginalPriceInput('');
    setImageQuery('');
    setImageResults([]);
    setImageSearchError(null);
    setIsNewProduct(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct({ ...product });
    setPriceInput(product.price.toFixed(2).replace('.', ','));
    setOriginalPriceInput(
      product.originalPrice ? product.originalPrice.toFixed(2).replace('.', ',') : ''
    );
    setImageQuery(product.name);
    setImageResults([]);
    setImageSearchError(null);
    setIsNewProduct(false);
  };

  const parseCurrency = (val: string): number => {
    const normalized = val.replace(/[^\d.,]/g, '').replace(',', '.');
    const parsed = parseFloat(normalized);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    const price = parseCurrency(priceInput);
    const originalPrice = originalPriceInput.trim() ? parseCurrency(originalPriceInput) : undefined;

    if (!editingProduct.name.trim()) {
      showToast('Informe o nome do produto.');
      return;
    }
    if (price <= 0) {
      showToast('Informe um preço válido maior que zero.');
      return;
    }

    const discountPercentage =
      originalPrice && originalPrice > price
        ? Math.round(((originalPrice - price) / originalPrice) * 100)
        : undefined;

    const finalProduct: Product = {
      ...editingProduct,
      name: editingProduct.name.trim(),
      brand: editingProduct.brand.trim() || 'Green Farmes',
      description: editingProduct.description?.trim() || '',
      dosage: editingProduct.dosage?.trim() || '',
      image: editingProduct.image.trim() || '/products/dipirona.webp',
      price,
      originalPrice: originalPrice && originalPrice > price ? originalPrice : undefined,
      discountPercentage
    };

    setSaving(true);
    try {
      const { error } = await upsertProductInSupabase(finalProduct);

      const updatedList = isNewProduct
        ? [finalProduct, ...products]
        : products.map((p) => (p.id === finalProduct.id ? finalProduct : p));

      onProductsChange(updatedList);
      setEditingProduct(null);

      if (error) {
        showToast('Salvo localmente! Execute o SQL no Supabase para sincronizar na nuvem.');
      } else {
        showToast(isNewProduct ? 'Produto adicionado no Supabase!' : 'Produto atualizado no Supabase!');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    setSaving(true);
    try {
      const { error } = await deleteProductFromSupabase(id);
      const updatedList = products.filter((p) => p.id !== id);
      onProductsChange(updatedList);
      setConfirmDeleteId(null);

      if (error) {
        showToast('Removido localmente! Execute o SQL no Supabase para sincronizar.');
      } else {
        showToast('Produto excluído com sucesso!');
      }
    } finally {
      setSaving(false);
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchCat = categoryFilter === 'todos' || p.category === categoryFilter;
    const q = searchTerm.trim().toLowerCase();
    const matchSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      (p.description || '').toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  // Loading screen
  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#004D29] flex items-center justify-center p-4">
        <Loader2 className="w-8 h-8 text-[#4CC31E] animate-spin" />
      </div>
    );
  }

  // LOGIN SCREEN (Mobile-first)
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#006837] via-[#004D29] to-[#00331B] flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden border border-white/10">
          {/* Header Verde Escuro com Logo */}
          <div className="bg-[#006837] px-6 py-6 text-center border-b-2 border-[#4CC31E]">
            <div className="flex justify-center mb-2">
              <Logo size="md" variant="white" />
            </div>
            <p className="text-emerald-100 text-xs font-medium mt-2">
              Painel Administrativo • Gestão de Produtos
            </p>
          </div>

          <form onSubmit={handleLogin} className="p-6 space-y-4">
            {authError && (
              <div className="bg-amber-50 border border-amber-300 text-amber-900 rounded-xl p-3 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <span>{authError}</span>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1.5">
                E-mail do Administrador
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  className="w-full pl-10 pr-3 py-3 text-sm border border-slate-300 rounded-xl focus:border-[#006837] focus:ring-2 focus:ring-[#006837]/20 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1.5">
                Senha
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3 py-3 text-sm border border-slate-300 rounded-xl focus:border-[#006837] focus:ring-2 focus:ring-[#006837]/20 outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full bg-[#006837] hover:bg-[#004D29] active:scale-[0.99] text-white font-extrabold py-3.5 rounded-xl shadow-md text-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {authLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
              <span>{authLoading ? 'Entrando...' : 'Entrar no Painel'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 text-xs font-bold text-slate-500 hover:text-[#006837] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Voltar para a loja</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  // AUTHENTICATED ADMIN DASHBOARD (Mobile-first)
  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 pb-24">
      {/* Toast */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[120] bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-xl shadow-2xl border border-[#4CC31E]/40 max-w-[90vw] text-center">
          {toast}
        </div>
      )}

      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 bg-[#006837] text-white border-b-2 border-[#4CC31E] shadow-md">
        <div className="max-w-5xl mx-auto px-3 sm:px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 transition-all cursor-pointer shrink-0"
              aria-label="Voltar para loja"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold leading-tight truncate">
                Painel Admin • Green Farmes
              </h1>
              <div className="flex items-center gap-1.5 text-[10px] text-emerald-100">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isSupabaseSynced ? 'bg-[#4CC31E]' : 'bg-amber-400'
                  }`}
                />
                <span>
                  {isSupabaseSynced
                    ? 'Conectado ao Supabase'
                    : 'Sincronizando...'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={async () => {
                await onRefreshFromSupabase();
                showToast('Catálogo sincronizado!');
              }}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 transition-all cursor-pointer"
              title="Sincronizar com Supabase"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1 px-2.5 py-2 rounded-xl bg-black/30 hover:bg-black/50 text-xs font-bold cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
        {/* Mobile-First Top Tabs: Produtos | Imagens & Textos */}
        <div className="bg-[#004D29] border-t border-white/10">
          <div className="max-w-5xl mx-auto px-3 sm:px-4 py-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('products')}
              className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                activeTab === 'products'
                  ? 'bg-white text-[#006837] shadow-sm'
                  : 'bg-white/10 text-emerald-100 hover:bg-white/15'
              }`}
            >
              <Package className="w-4 h-4" />
              <span>Produtos ({products.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('sections')}
              className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                activeTab === 'sections'
                  ? 'bg-white text-[#006837] shadow-sm'
                  : 'bg-white/10 text-emerald-100 hover:bg-white/15'
              }`}
            >
              <ImageIcon className="w-4 h-4" />
              <span>Imagens & Textos</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-3 sm:px-4 py-4 space-y-4">
        {/* Status Banner if Supabase env vars missing */}
        {!isSupabaseConfigured && (
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3.5 text-xs text-amber-950 flex items-start gap-2.5">
            <Database className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">Variáveis de ambiente do Supabase não configuradas</p>
              <p className="text-[11px] leading-relaxed">
                Adicione <code className="bg-amber-100 px-1 rounded font-mono">VITE_SUPABASE_URL</code> e <code className="bg-amber-100 px-1 rounded font-mono">VITE_SUPABASE_ANON_KEY</code> na Vercel.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'sections' ? (
          <AdminSiteSectionsTab
            siteSections={siteSections}
            onSiteSectionsChange={onSiteSectionsChange}
            onNotify={showToast}
          />
        ) : (
          <>

        {/* Quick Stats & Add Button */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <div className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-2xs">
            <div className="text-[11px] font-bold text-slate-500 uppercase">Total de Itens</div>
            <div className="text-2xl font-black text-[#006837] mt-0.5">{products.length}</div>
          </div>
          <div className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-2xs">
            <div className="text-[11px] font-bold text-slate-500 uppercase">Em Oferta</div>
            <div className="text-2xl font-black text-slate-900 mt-0.5">
              {products.filter((p) => (p.discountPercentage || 0) > 0).length}
            </div>
          </div>
          <button
            onClick={openCreateModal}
            className="col-span-2 sm:col-span-1 bg-[#006837] hover:bg-[#004D29] active:scale-[0.98] text-white rounded-2xl p-3.5 shadow-md flex items-center justify-center gap-2 font-extrabold text-sm cursor-pointer transition-all"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            <span>Adicionar Produto</span>
          </button>
        </div>

        {/* Search & Category Filter */}
        <div className="bg-white rounded-2xl p-3 border border-slate-200 shadow-2xs space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar produto para editar ou excluir..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#006837] outline-none"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => setCategoryFilter('todos')}
              className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                categoryFilter === 'todos'
                  ? 'bg-[#006837] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Todos ({products.length})
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat.value}
                onClick={() => setCategoryFilter(cat.value)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  categoryFilter === cat.value
                    ? 'bg-[#006837] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Products List (Mobile-optimized Cards) */}
        <div className="space-y-2.5">
          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-slate-200">
              <Package className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700">Nenhum produto encontrado</p>
              <p className="text-xs text-slate-500 mt-1">
                Tente outro termo ou clique em Adicionar Produto.
              </p>
            </div>
          ) : (
            filteredProducts.map((product) => (
              <div
                key={product.id}
                className="bg-white rounded-2xl p-3 border border-slate-200 shadow-2xs flex items-center gap-3"
              >
                {/* Product Thumb */}
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-slate-50 border border-slate-100 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-full h-full object-contain"
                    loading="lazy"
                  />
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-[#006837] px-2 py-0.5 rounded-full">
                      {CATEGORIES.find((c) => c.value === product.category)?.label || product.category}
                    </span>
                    {product.stockCount <= 0 ? (
                      <span className="text-[10px] font-extrabold bg-black text-white px-1.5 py-0.5 rounded">
                        ESGOTADO
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                        Est: {product.stockCount}
                      </span>
                    )}
                  </div>
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-2 leading-snug">
                    {product.name}
                  </h3>
                  {product.description && (
                    <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                      {product.description}
                    </p>
                  )}
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-sm sm:text-base font-black text-[#006837]">
                      R$ {product.price.toFixed(2).replace('.', ',')}
                    </span>
                    {product.originalPrice && (
                      <span className="text-[11px] text-slate-400 line-through">
                        R$ {product.originalPrice.toFixed(2).replace('.', ',')}
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-1.5 shrink-0">
                  <button
                    onClick={() => openEditModal(product)}
                    className="flex items-center justify-center gap-1 px-3 py-1.5 rounded-xl bg-[#006837] hover:bg-[#004D29] text-white text-[11px] font-bold active:scale-95 transition-all cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Editar</span>
                  </button>
                  <button
                    onClick={() => handleToggleOutOfStock(product)}
                    disabled={saving}
                    className={`flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold active:scale-95 transition-all cursor-pointer disabled:opacity-50 ${
                      product.stockCount <= 0
                        ? 'bg-[#4CC31E] hover:bg-[#3FA614] text-black'
                        : 'bg-black hover:bg-slate-800 text-white'
                    }`}
                  >
                    {product.stockCount <= 0 ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Repor</span>
                      </>
                    ) : (
                      <>
                        <Ban className="w-3.5 h-3.5" />
                        <span>Esgotar</span>
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => setConfirmDeleteId(product.id)}
                    className="flex items-center justify-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold active:scale-95 transition-all cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Excluir</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
          </>
        )}
      </main>

      {/* Floating Add Button on Mobile (apenas na aba Produtos) */}
      {activeTab === 'products' && (
        <button
          onClick={openCreateModal}
          className="sm:hidden fixed bottom-5 right-5 z-30 bg-[#006837] hover:bg-[#004D29] text-white w-14 h-14 rounded-full shadow-2xl flex items-center justify-center border-2 border-[#4CC31E] active:scale-90 transition-all cursor-pointer"
          aria-label="Adicionar novo produto"
        >
          <Plus className="w-7 h-7 stroke-[2.5]" />
        </button>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xs w-full p-5 space-y-4 shadow-2xl">
            <h3 className="text-base font-black text-slate-900">Excluir produto?</h3>
            <p className="text-xs text-slate-600">
              Tem certeza que deseja remover este produto do catálogo da Green Farmes?
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={() => handleDeleteProduct(confirmDeleteId)}
                disabled={saving}
                className="py-2.5 rounded-xl bg-black hover:bg-slate-800 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Excluindo...' : 'Sim, excluir'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FULL-SCREEN MOBILE FRIENDLY PRODUCT EDITOR MODAL */}
      {editingProduct && (
        <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4">
          <div className="bg-white w-full sm:max-w-xl h-[94vh] sm:h-auto sm:max-h-[90vh] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="bg-[#006837] text-white px-4 py-3.5 flex items-center justify-between border-b-2 border-[#4CC31E] shrink-0">
              <h2 className="text-sm sm:text-base font-extrabold">
                {isNewProduct ? 'Novo Produto' : 'Editar Produto'}
              </h2>
              <button
                onClick={() => setEditingProduct(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form onSubmit={handleSaveProduct} className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Nome do Produto (dispara busca automática de imagens!) */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  Nome do Produto *
                </label>
                <input
                  type="text"
                  required
                  value={editingProduct.name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setEditingProduct({ ...editingProduct, name: val });
                    setImageQuery(val);
                  }}
                  placeholder="Ex: Dipirona 500mg Gotas Medley"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#006837] focus:ring-2 focus:ring-[#006837]/20 outline-none"
                />
                <p className="text-[10px] text-[#006837] font-semibold mt-1 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  Ao digitar o nome, as imagens são pesquisadas automaticamente abaixo!
                </p>
              </div>

              {/* BUSCA AUTOMÁTICA DE IMAGENS (CLICAR E ADICIONAR) */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-[#006837]" />
                    Escolher Imagem (clique para selecionar)
                  </span>
                  {imageQuery.trim().length >= 2 && (
                    <a
                      href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(imageQuery)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[10px] font-bold text-[#006837] hover:underline flex items-center gap-0.5"
                    >
                      <span>Google</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                {/* Preview da imagem atual + pesquisa manual */}
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-xl bg-white border-2 border-[#006837] p-1 flex items-center justify-center shrink-0 overflow-hidden">
                    {editingProduct.image ? (
                      <img
                        src={editingProduct.image}
                        alt="Preview"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <ImageIcon className="w-6 h-6 text-slate-300" />
                    )}
                  </div>

                  <div className="flex-1 flex gap-1.5">
                    <input
                      type="text"
                      value={imageQuery}
                      onChange={(e) => setImageQuery(e.target.value)}
                      placeholder="Pesquisar imagem..."
                      className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:border-[#006837] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => fetchImages(imageQuery)}
                      className="px-3 py-2 bg-[#006837] text-white rounded-xl text-xs font-bold shrink-0 cursor-pointer"
                    >
                      {searchingImages ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Search className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Grade de imagens retornadas */}
                {searchingImages ? (
                  <div className="py-5 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[#006837]" />
                    <span>Buscando imagens para "{imageQuery}"...</span>
                  </div>
                ) : imageResults.length > 0 ? (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-52 overflow-y-auto pt-1">
                    {imageResults.map((img, idx) => {
                      const isSelected = editingProduct.image === img.url;
                      return (
                        <button
                          key={`${img.url}-${idx}`}
                          type="button"
                          onClick={() => setEditingProduct({ ...editingProduct, image: img.url })}
                          className={`relative aspect-square rounded-xl bg-white p-1.5 border-2 transition-all overflow-hidden cursor-pointer ${
                            isSelected
                              ? 'border-[#4CC31E] ring-2 ring-[#4CC31E]/40 scale-[0.98]'
                              : 'border-slate-200 hover:border-[#006837]'
                          }`}
                        >
                          <img
                            src={img.thumb}
                            alt={img.title}
                            className="w-full h-full object-contain"
                            loading="lazy"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).style.display = 'none';
                            }}
                          />
                          {isSelected && (
                            <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#4CC31E] text-white flex items-center justify-center shadow">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : imageSearchError ? (
                  <p className="text-[11px] text-slate-500">{imageSearchError}</p>
                ) : null}

                {/* URL direta (opcional) */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    Ou cole o link direto da imagem
                  </label>
                  <input
                    type="text"
                    value={editingProduct.image}
                    onChange={(e) => setEditingProduct({ ...editingProduct, image: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:border-[#006837] outline-none"
                  />
                </div>
              </div>

              {/* Preços (Valor Atual e Valor Anterior) */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                    Preço de Venda (R$) *
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    value={priceInput}
                    onChange={(e) => setPriceInput(e.target.value)}
                    placeholder="29,90"
                    className="w-full px-3.5 py-2.5 text-sm font-bold text-[#006837] border border-slate-300 rounded-xl focus:border-[#006837] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                    Preço "De" (Opcional)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={originalPriceInput}
                    onChange={(e) => setOriginalPriceInput(e.target.value)}
                    placeholder="39,90"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#006837] outline-none"
                  />
                </div>
              </div>

              {/* Categoria & Marca */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                    Categoria *
                  </label>
                  <select
                    value={editingProduct.category}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        category: e.target.value as Product['category']
                      })
                    }
                    className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:border-[#006837] outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                    Marca / Laboratório
                  </label>
                  <input
                    type="text"
                    value={editingProduct.brand}
                    onChange={(e) => setEditingProduct({ ...editingProduct, brand: e.target.value })}
                    placeholder="Ex: Medley, CeraVe"
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#006837] outline-none"
                  />
                </div>
              </div>

              {/* Dosagem / Embalagem & Estoque */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                    Embalagem / Dosagem
                  </label>
                  <input
                    type="text"
                    value={editingProduct.dosage || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, dosage: e.target.value })}
                    placeholder="Ex: Frasco 20ml, 30 CPR"
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#006837] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                    Estoque
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editingProduct.stockCount}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        stockCount: Math.max(0, Number(e.target.value) || 0)
                      })
                    }
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#006837] outline-none"
                  />
                </div>
              </div>

              {/* Descrição */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  Descrição do Produto
                </label>
                <textarea
                  rows={3}
                  value={editingProduct.description || ''}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, description: e.target.value })
                  }
                  placeholder="Indicação, benefícios e informações importantes do produto..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#006837] outline-none resize-none"
                />
              </div>

              {/* Etiqueta & Toggles */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                    Etiqueta (Tag)
                  </label>
                  <input
                    type="text"
                    value={editingProduct.tag || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, tag: e.target.value })}
                    placeholder="Ex: Oferta do Dia"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:border-[#006837] outline-none"
                  />
                </div>
                <div className="flex flex-col justify-center gap-2 pt-2">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingProduct.stockCount <= 0}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          stockCount: e.target.checked ? 0 : Math.max(10, editingProduct.stockCount || 10)
                        })
                      }
                      className="w-4 h-4 accent-black rounded"
                    />
                    <span>Marcar como Esgotado</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editingProduct.isGeneric)}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, isGeneric: e.target.checked })
                      }
                      className="w-4 h-4 accent-[#006837] rounded"
                    />
                    <span>Medicamento Genérico</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editingProduct.requiresPrescription)}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          requiresPrescription: e.target.checked
                        })
                      }
                      className="w-4 h-4 accent-[#006837] rounded"
                    />
                    <span>Exige Receita Médica</span>
                  </label>
                </div>
              </div>

              {/* Sticky Footer Save Button */}
              <div className="pt-2 pb-2 sticky bottom-0 bg-white border-t border-slate-100 flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="flex-1 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-[2] py-3 rounded-xl bg-[#006837] hover:bg-[#004D29] text-white font-extrabold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>{saving ? 'Salvando...' : 'Salvar Produto'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

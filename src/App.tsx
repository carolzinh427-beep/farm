import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { PRODUCTS, ES_CITIES } from './data/products';
import { DEFAULT_SITE_SECTIONS, SiteSectionsData } from './data/siteSections';
import { Product, CartItem } from './types';
import {
  supabase,
  isSupabaseConfigured,
  fetchProductsFromSupabase,
  fetchSiteSectionsFromSupabase,
  decrementProductsStockInSupabase,
  recordCustomerOrder
} from './lib/supabase';
import { AdminPanel } from './components/AdminPanel';
import { Navbar } from './components/Navbar';
import { HeroSlider } from './components/HeroSlider';
import { BenefitStrip } from './components/BenefitStrip';
import { StoryCategoryBubbles } from './components/StoryCategoryBubbles';
import { ProductCard } from './components/ProductCard';
import { ProductCarousel } from './components/ProductCarousel';
import { CareBannerCarousel } from './components/CareBannerCarousel';
import { HealthServicesCarousel } from './components/HealthServicesCarousel';
import { BlackFridayCampaignCards } from './components/BlackFridayCampaignCards';
import { EcosystemCards } from './components/EcosystemCards';
import { CartDrawer } from './components/CartDrawer';
import { PrescriptionModal } from './components/PrescriptionModal';
import { LocationModal } from './components/LocationModal';
import { AuthModal } from './components/AuthModal';
import { OrdersModal } from './components/OrdersModal';
import { Footer } from './components/Footer';
import {
  ShieldCheck,
  CheckCircle,
  Home,
  Grid,
  ShoppingCart,
  PhoneCall,
  Search
} from 'lucide-react';

export const App: React.FC = () => {
  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const cached = localStorage.getItem('gf_products_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return PRODUCTS;
  });
  const [siteSections, setSiteSections] = useState<SiteSectionsData>(() => {
    try {
      const cached = localStorage.getItem('gf_sections_cache');
      if (cached) {
        return { ...DEFAULT_SITE_SECTIONS, ...JSON.parse(cached) };
      }
    } catch {
      // ignore
    }
    return DEFAULT_SITE_SECTIONS;
  });
  const [isSupabaseSynced, setIsSupabaseSynced] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.location.pathname === '/admin' || window.location.hash === '#admin';
  });

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isPrescriptionOpen, setIsPrescriptionOpen] = useState(false);
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [selectedCity, setSelectedCity] = useState('Vitória');
  const [selectedCategory, setSelectedCategory] = useState('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  // Sincroniza sessão do cliente autenticado via Supabase Auth
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        setUserEmail(data.session.user.email || null);
        setUserId(data.session.user.id);
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email || null);
      setUserId(session?.user?.id || null);
    });
    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const loadFromSupabase = useCallback(async () => {
    const [remote, remoteSections] = await Promise.all([
      fetchProductsFromSupabase(),
      fetchSiteSectionsFromSupabase()
    ]);
    if (remote && remote.length > 0) {
      setProducts(remote);
      setIsSupabaseSynced(true);
      try {
        localStorage.setItem('gf_products_cache', JSON.stringify(remote));
      } catch {
        // ignore
      }
    }
    if (remoteSections) {
      setSiteSections(remoteSections);
      try {
        localStorage.setItem('gf_sections_cache', JSON.stringify(remoteSections));
      } catch {
        // ignore
      }
    }
  }, []);

  useEffect(() => {
    loadFromSupabase();
  }, [loadFromSupabase]);

  useEffect(() => {
    const checkRoute = () => {
      const open = window.location.pathname === '/admin' || window.location.hash === '#admin';
      setIsAdminOpen(open);
    };
    window.addEventListener('hashchange', checkRoute);
    window.addEventListener('popstate', checkRoute);
    return () => {
      window.removeEventListener('hashchange', checkRoute);
      window.removeEventListener('popstate', checkRoute);
    };
  }, []);

  const handleOpenAdmin = () => {
    window.location.hash = '#admin';
    setIsAdminOpen(true);
  };

  const handleCloseAdmin = () => {
    if (window.location.pathname === '/admin') {
      window.history.pushState({}, '', '/');
    } else if (window.location.hash === '#admin') {
      window.history.pushState({}, '', window.location.pathname);
    }
    setIsAdminOpen(false);
  };

  const handleProductsChange = (nextProducts: Product[]) => {
    setProducts(nextProducts);
    try {
      localStorage.setItem('gf_products_cache', JSON.stringify(nextProducts));
    } catch {
      // ignore
    }
  };

  const handleSiteSectionsChange = (next: SiteSectionsData) => {
    setSiteSections(next);
    try {
      localStorage.setItem('gf_sections_cache', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  // Cart operations (respeitando estoque disponível)
  const handleAddToCart = (product: Product) => {
    const latest = products.find((p) => p.id === product.id) || product;
    if (latest.stockCount <= 0) {
      setToastMessage('Este produto está esgotado no momento.');
      setTimeout(() => setToastMessage(null), 2500);
      return;
    }

    const existing = cartItems.find((item) => item.id === latest.id);
    if (existing && existing.quantity >= latest.stockCount) {
      setToastMessage(`Limite de estoque atingido (${latest.stockCount} un. disponíveis).`);
      setTimeout(() => setToastMessage(null), 2500);
      return;
    }

    setCartItems((prev) => {
      const found = prev.find((item) => item.id === latest.id);
      if (found) {
        return prev.map((item) =>
          item.id === latest.id
            ? { ...item, stockCount: latest.stockCount, quantity: Math.min(latest.stockCount, item.quantity + 1) }
            : item
        );
      }
      return [...prev, { ...latest, quantity: 1 }];
    });

    setToastMessage('Item adicionado à cesta!');
    setTimeout(() => setToastMessage(null), 2500);
  };

  const handleUpdateQuantity = (id: string, delta: number) => {
    const latest = products.find((p) => p.id === id);
    const maxStock = latest ? latest.stockCount : 999;

    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const newQty = item.quantity + delta;
            if (newQty <= 0) return null;
            if (delta > 0 && newQty > maxStock) {
              setToastMessage(`Limite de estoque atingido (${maxStock} un.).`);
              setTimeout(() => setToastMessage(null), 2500);
              return { ...item, stockCount: maxStock, quantity: maxStock };
            }
            return { ...item, stockCount: maxStock, quantity: newQty };
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const handleRemoveItem = (id: string) => {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
  };

  // Baixa automática de estoque ao finalizar no WhatsApp
  const handleCheckoutConfirm = async (
    itemsToCheckout: CartItem[]
  ): Promise<{ ok: boolean; error?: string }> => {
    const payload = itemsToCheckout.map((i) => ({ id: i.id, quantity: i.quantity }));
    const result = await decrementProductsStockInSupabase(payload);

    if (!result.ok && result.insufficient && result.insufficient.length > 0) {
      const first = result.insufficient[0];
      await loadFromSupabase();
      // Ajusta quantidades no carrinho para o estoque real disponível
      setCartItems((prev) =>
        prev
          .map((item) => {
            const bad = result.insufficient?.find((x) => x.id === item.id);
            if (!bad) return item;
            if (bad.available <= 0) return null;
            return { ...item, stockCount: bad.available, quantity: Math.min(item.quantity, bad.available) };
          })
          .filter(Boolean) as CartItem[]
      );
      return {
        ok: false,
        error:
          first.available <= 0
            ? `"${first.name}" acabou de esgotar e foi removido da cesta.`
            : `"${first.name}" possui apenas ${first.available} un. em estoque. Ajustamos sua cesta.`
      };
    }

    // Atualiza estoque localmente imediatamente (e recarrega do Supabase se sincronizado)
    const nextProducts = products.map((p) => {
      const bought = itemsToCheckout.find((i) => i.id === p.id);
      if (!bought) return p;
      return { ...p, stockCount: Math.max(0, p.stockCount - bought.quantity) };
    });
    handleProductsChange(nextProducts);
    setCartItems([]);

    // Registra a compra no histórico do cliente logado (mantém apenas as últimas 2)
    if (userId) {
      const orderSubtotal = itemsToCheckout.reduce((acc, it) => acc + it.price * it.quantity, 0);
      const cityInfo = ES_CITIES.find((c) => c.city.toLowerCase() === selectedCity.toLowerCase()) || ES_CITIES[0];
      const orderTotal = orderSubtotal + (orderSubtotal >= 79 ? 0 : cityInfo.fee);
      recordCustomerOrder({
        userId,
        city: selectedCity,
        total: orderTotal,
        items: itemsToCheckout.map((it) => ({
          id: it.id,
          name: it.name,
          quantity: it.quantity,
          price: it.price,
          image: it.image
        }))
      }).catch(() => {});
    }

    if (result.ok) {
      loadFromSupabase();
    }

    return { ok: true };
  };

  // Filtered products for search or category selection
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        product.name.toLowerCase().includes(q) ||
        product.brand.toLowerCase().includes(q) ||
        (product.description && product.description.toLowerCase().includes(q)) ||
        (product.dosage && product.dosage.toLowerCase().includes(q));

      const matchesCategory =
        selectedCategory === 'todos' ||
        (selectedCategory === 'ofertas' ? Boolean(product.discountPercentage && product.discountPercentage >= 15) : product.category === selectedCategory);

      return matchesSearch && matchesCategory;
    });
  }, [products, searchQuery, selectedCategory]);

  // Carousels data
  const blackFridayDeals = useMemo(() => {
    return [...products].sort((a, b) => (b.discountPercentage || 0) - (a.discountPercentage || 0));
  }, [products]);

  const mostPurchased = useMemo(() => {
    const priorityOrder = ['1', '2', '5', '4', '7', '9', '6', '3', '10', '11', '12', '8'];
    const ordered = priorityOrder
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p));
    const extras = products.filter((p) => !priorityOrder.includes(p.id));
    return [...extras, ...ordered];
  }, [products]);

  const dermocareProducts = useMemo(() => {
    return products.filter((p) => p.category === 'dermocosmeticos' || p.category === 'cuidados');
  }, [products]);

  const suggestedProducts = useMemo(() => {
    const recOrder = ['6', '5', '3', '4', '1', '7', '10', '11', '9', '2', '12', '8'];
    const ordered = recOrder
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p));
    const extras = products.filter((p) => !recOrder.includes(p.id));
    return [...ordered, ...extras];
  }, [products]);

  if (isAdminOpen) {
    return (
      <AdminPanel
        products={products}
        onProductsChange={handleProductsChange}
        siteSections={siteSections}
        onSiteSectionsChange={handleSiteSectionsChange}
        onClose={handleCloseAdmin}
        isSupabaseSynced={isSupabaseSynced}
        onRefreshFromSupabase={loadFromSupabase}
      />
    );
  }

  const totalItemsCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  const brands = [
    'EMS',
    'Medley',
    'Eurofarma',
    'La Roche-Posay',
    'CeraVe',
    'Pampers',
    'Sanofi',
    'Redoxon'
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800 pb-20 md:pb-0 overflow-x-hidden w-full max-w-full relative">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 md:bottom-6 right-6 z-50 bg-slate-900 text-white font-bold text-xs px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2 border border-slate-700 animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Navbar with full Drogasil features */}
      <Navbar
        cartItems={cartItems}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenPrescription={() => setIsPrescriptionOpen(true)}
        onOpenLocation={() => setIsLocationOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenOrders={() => setIsOrdersOpen(true)}
        selectedCity={selectedCity}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        userEmail={userEmail}
      />

      {/* Story Category Bubbles (Exact Rosário Aesthetic) & Hero Banner */}
      {selectedCategory === 'todos' && !searchQuery && (
        <>
          <div className="max-w-7xl mx-auto px-2 sm:px-4">
            <StoryCategoryBubbles
              onSelectCategory={setSelectedCategory}
              customItems={siteSections.story_bubbles}
            />
          </div>
          <HeroSlider
            onOpenPrescription={() => setIsPrescriptionOpen(true)}
            onSelectCategory={setSelectedCategory}
            customSlides={siteSections.hero_slides}
          />
          <BenefitStrip
            onOpenLocation={() => setIsLocationOpen(true)}
            onOpenPrescription={() => setIsPrescriptionOpen(true)}
            onSelectCategory={setSelectedCategory}
          />
        </>
      )}

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-3 sm:px-4 py-2 sm:py-4 flex-1 w-full max-w-full space-y-4 sm:space-y-6 overflow-visible">
        {/* If user is browsing home (todos and no search) show Carousels with Drogasil Arrows */}
        {selectedCategory === 'todos' && !searchQuery ? (
          <>
            {/* CAROUSEL 1: Os mais escolhidos */}
            <div className="py-1">
              <ProductCarousel
                title="Os mais escolhidos"
                products={blackFridayDeals}
                onAddToCart={handleAddToCart}
                cartItems={cartItems}
                onViewAll={() => setSelectedCategory('ofertas')}
              />
            </div>

            {/* CAROUSEL 2: Mais Comprados da Farmácia */}
            <div className="py-1">
              <ProductCarousel
                title="Mais Comprados da Farmácia"
                products={mostPurchased}
                onAddToCart={handleAddToCart}
                cartItems={cartItems}
              />
            </div>

            {/* EDITORIAL CAROUSEL: Cuidados que você merece */}
            <div className="py-1">
              <CareBannerCarousel
                onSelectCategory={setSelectedCategory}
                customItems={siteSections.care_banners}
              />
            </div>

            {/* SERVICES CAROUSEL: Espaço Mais Saúde */}
            <div className="py-1">
              <HealthServicesCarousel
                customItems={siteSections.health_services}
                onScheduleService={(service) => {
                  const msg = encodeURIComponent(`Olá! Gostaria de agendar o atendimento de ${service} na Green Farmes.`);
                  window.open(`https://wa.me/5527995019111?text=${msg}`, '_blank');
                }}
              />
            </div>

            {/* CAROUSEL 3: Sugestões para você */}
            <div className="py-1">
              <ProductCarousel
                title="Sugestões para você"
                products={suggestedProducts}
                onAddToCart={handleAddToCart}
                cartItems={cartItems}
              />
            </div>

            {/* CAROUSEL 4: Dermocosméticos e Cuidados Pessoais */}
            <div className="py-1">
              <ProductCarousel
                title="Dermocosméticos e Cuidados Pessoais"
                products={dermocareProducts}
                onAddToCart={handleAddToCart}
                cartItems={cartItems}
                onViewAll={() => setSelectedCategory('dermocosmeticos')}
              />
            </div>

            {/* Official Brand Logos / Badges */}
            <div className="pt-2">
              <div className="flex items-center justify-between mb-3 px-1">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Marcas e Laboratórios Oficiais
                </span>
                <span className="text-xs text-slate-500 flex items-center gap-1 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Procedência Garantida
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2">
                {brands.map((b) => (
                  <div
                    key={b}
                    className="bg-white border border-slate-200 rounded-lg p-2.5 text-center hover:border-slate-300 transition-colors cursor-pointer"
                  >
                    <span className="text-xs font-bold text-slate-700">{b}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* BLACK VIVABEM CAMPAIGN CARDS (Promoção de Ofertas) */}
            <div className="pt-2">
              <BlackFridayCampaignCards onSelectCategory={setSelectedCategory} />
            </div>

            {/* ECOSYSTEM CARDS: Manipulação, Especialidades, Dose Certa */}
            <div className="pt-2">
              <EcosystemCards
                onOpenPrescription={() => setIsPrescriptionOpen(true)}
                onSelectCategory={setSelectedCategory}
                customItems={siteSections.ecosystem_cards}
              />
            </div>
          </>
        ) : (
          /* Filtered Search or Category View */
          <div>
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-200">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                  {searchQuery
                    ? `Resultados para "${searchQuery}"`
                    : `Departamento: ${selectedCategory.toUpperCase()}`}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {filteredProducts.length} produtos disponíveis para entrega em <strong>{selectedCity} - ES</strong>
                </p>
              </div>

              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('todos');
                }}
                className="text-xs font-bold text-[#006837] hover:text-[#004D29] bg-emerald-50 hover:bg-emerald-100 px-3 py-1 rounded"
              >
                Ver todos os departamentos
              </button>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 space-y-3 my-6">
                <h3 className="font-bold text-slate-800 text-base">Nenhum produto encontrado</h3>
                <p className="text-slate-500 text-xs max-w-sm mx-auto">
                  Não encontramos o item buscado no catálogo online. Você pode enviar sua receita diretamente para nosso WhatsApp!
                </p>
                <button
                  onClick={() => setIsPrescriptionOpen(true)}
                  className="mt-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs px-5 py-2.5 rounded-lg shadow-xs"
                >
                  Consultar Farmacêutico no WhatsApp
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2 sm:gap-3">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onAddToCart={handleAddToCart}
                    isInCart={cartItems.some((i) => i.id === product.id)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Modals and Drawers */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        selectedCity={selectedCity}
        onOpenPrescription={() => {
          setIsCartOpen(false);
          setIsPrescriptionOpen(true);
        }}
        onCheckoutConfirm={handleCheckoutConfirm}
      />

      <PrescriptionModal
        isOpen={isPrescriptionOpen}
        onClose={() => setIsPrescriptionOpen(false)}
      />

      <LocationModal
        isOpen={isLocationOpen}
        onClose={() => setIsLocationOpen(false)}
        selectedCity={selectedCity}
        onSelectCity={setSelectedCity}
        cities={ES_CITIES}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        userEmail={userEmail}
        userId={userId}
        onAuthSuccess={(email, id) => {
          setUserEmail(email);
          setUserId(id);
        }}
      />

      <OrdersModal
        isOpen={isOrdersOpen}
        onClose={() => setIsOrdersOpen(false)}
      />

      {/* Footer */}
      <Footer onOpenPrescription={() => setIsPrescriptionOpen(true)} />

      {/* Mobile Sticky Bottom Nav Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-4 py-2 z-40 flex items-center justify-around shadow-lg">
        <button
          onClick={() => {
            setSelectedCategory('todos');
            setSearchQuery('');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex flex-col items-center text-[#006837] font-bold text-[10px]"
        >
          <Home className="w-5 h-5" />
          <span>Início</span>
        </button>

        <button
          onClick={() => setSelectedCategory('ofertas')}
          className="flex flex-col items-center text-slate-600 hover:text-[#006837] font-bold text-[10px]"
        >
          <Grid className="w-5 h-5" />
          <span>Ofertas</span>
        </button>

        <button
          onClick={() => setIsPrescriptionOpen(true)}
          className="flex flex-col items-center text-emerald-700 font-bold text-[10px]"
        >
          <PhoneCall className="w-5 h-5" />
          <span>WhatsApp</span>
        </button>

        <button
          onClick={() => setIsCartOpen(true)}
          className="flex flex-col items-center text-slate-700 relative font-bold text-[10px]"
        >
          <ShoppingCart className="w-5 h-5" />
          {totalItemsCount > 0 && (
            <span className="absolute -top-1 -right-2 bg-[#006837] text-white rounded-full text-[9px] w-4 h-4 flex items-center justify-center font-bold">
              {totalItemsCount}
            </span>
          )}
          <span>Cesta</span>
        </button>
      </div>
    </div>
  );
};

export default App;


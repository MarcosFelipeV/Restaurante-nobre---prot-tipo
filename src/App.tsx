import { useEffect, useMemo, useState } from 'react';
import { collection, doc, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import {
  ArrowRight,
  BellRing,
  Check,
  Clock,
  ExternalLink,
  LogOut,
  Menu,
  Plus,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  User,
  Wifi,
  X,
} from 'lucide-react';
import { AdminPanelModal } from './components/AdminPanelModal';
import { AuthModal } from './components/AuthModal';
import { CartDrawer } from './components/CartDrawer';
import { DishDetailModal } from './components/DishDetailModal';
import { DishMedia } from './components/DishMedia';
import { LiveOrdersSection } from './components/LiveOrdersSection';
import { WaiterBellModal } from './components/WaiterBellModal';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_MENU_ITEMS,
  DEFAULT_SETTINGS,
  formatBRL,
  HERO_IMAGE_URL,
} from './data/seedData';
import { db, handleFirestoreError, OperationType, testFirestoreConnection } from './firebase';
import {
  createOrder,
  createWaiterCall,
  sortCategories,
  sortMenuItems,
  updateOrderStatus,
} from './services/menueService';
import type {
  AccountSession,
  CartEntry,
  MenuCategory,
  MenuItem,
  OrderRecord,
  OrderStatus,
  RestaurantSettings,
  WaiterCallRecord,
} from './types';

export default function App() {
  const [settings, setSettings] = useState<RestaurantSettings>(DEFAULT_SETTINGS);
  const [dbCategories, setDbCategories] = useState<MenuCategory[]>([]);
  const [dbMenuItems, setDbMenuItems] = useState<MenuItem[]>([]);
  const [isCatalogSeededInDb, setIsCatalogSeededInDb] = useState(false);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [waiterCalls, setWaiterCalls] = useState<WaiterCallRecord[]>([]);

  // Session held strictly in React memory
  const [session, setSession] = useState<AccountSession | null>(null);
  const [selectedTable, setSelectedTable] = useState('Mesa 04');

  // Interactive storefront state
  const [selectedCategory, setSelectedCategory] = useState<string>('todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyFeatured, setOnlyFeatured] = useState(false);
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  // Modals & Drawers
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authContextMsg, setAuthContextMsg] = useState('');
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('login');
  const [selectedDish, setSelectedDish] = useState<MenuItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Boot connection check & live Firestore listeners
  useEffect(() => {
    void testFirestoreConnection();

    const unsubSettings = onSnapshot(
      doc(db, 'settings', 'restaurant'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as RestaurantSettings;
          setSettings({ ...DEFAULT_SETTINGS, ...data });
          setIsCatalogSeededInDb(Boolean(data.seeded));
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'settings/restaurant')
    );

    const unsubCategories = onSnapshot(
      query(collection(db, 'menu_categories'), limit(40)),
      (snap) => {
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<MenuCategory, 'id'>),
        }));
        setDbCategories(sortCategories(rows));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'menu_categories')
    );

    const unsubItems = onSnapshot(
      query(collection(db, 'menu_items'), limit(120)),
      (snap) => {
        const rows = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<MenuItem, 'id'>),
          }))
          .filter((item) => !item.archived);
        setDbMenuItems(sortMenuItems(rows));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'menu_items')
    );

    const unsubOrders = onSnapshot(
      query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(200)),
      (snap) => {
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<OrderRecord, 'id'>),
        }));
        setOrders(rows);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
    );

    const unsubCalls = onSnapshot(
      query(collection(db, 'waiter_calls'), orderBy('createdAt', 'desc'), limit(30)),
      (snap) => {
        const rows = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<WaiterCallRecord, 'id'>),
          }))
          .filter((c) => c.status !== 'arquivado');
        setWaiterCalls(rows);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'waiter_calls')
    );

    return () => {
      unsubSettings();
      unsubCategories();
      unsubItems();
      unsubOrders();
      unsubCalls();
    };
  }, []);

  const categories = useMemo(
    () => (dbCategories.length > 0 ? dbCategories : DEFAULT_CATEGORIES),
    [dbCategories]
  );

  const menuItems = useMemo(
    () => (dbMenuItems.length > 0 ? dbMenuItems : DEFAULT_MENU_ITEMS),
    [dbMenuItems]
  );

  const activeCategories = useMemo(
    () => categories.filter((c) => c.active),
    [categories]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (selectedCategory !== 'todas' && item.categoryId !== selectedCategory) return false;
      if (onlyFeatured && !item.featured) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.pairingNote.toLowerCase().includes(q) ||
        item.dietaryTag.toLowerCase().includes(q)
      );
    });
  }, [menuItems, selectedCategory, onlyFeatured, searchQuery]);

  const cartItemCount = useMemo(
    () => cart.reduce((acc, entry) => acc + entry.quantity, 0),
    [cart]
  );

  const activeOrdersCount = useMemo(
    () =>
      orders.filter(
        (o) => o.status === 'recebido' || o.status === 'preparo' || o.status === 'pronto'
      ).length,
    [orders]
  );

  const pendingCallsCount = useMemo(
    () => waiterCalls.filter((c) => c.status === 'pendente').length,
    [waiterCalls]
  );

  const openAuth = (message = '', mode: 'login' | 'register' = 'login') => {
    setAuthContextMsg(message);
    setAuthInitialMode(mode);
    setAuthModalOpen(true);
  };

  const handleAddToCart = (item: MenuItem, quantity = 1, notes = '') => {
    if (!item.available) return;
    setCart((prev) => {
      const existingIndex = prev.findIndex(
        (entry) => entry.item.id === item.id && entry.notes === notes
      );
      if (existingIndex >= 0) {
        const next = [...prev];
        next[existingIndex] = {
          ...next[existingIndex],
          quantity: next[existingIndex].quantity + quantity,
        };
        return next;
      }
      return [...prev, { item, quantity, notes }];
    });
    setJustAddedId(item.id);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === item.id ? null : curr));
    }, 1100);
  };

  const handleUpdateCartQuantity = (index: number, delta: number) => {
    setCart((prev) => {
      const next = [...prev];
      const updated = next[index].quantity + delta;
      if (updated <= 0) {
        next.splice(index, 1);
      } else {
        next[index] = { ...next[index], quantity: updated };
      }
      return next;
    });
  };

  const handleRemoveCartEntry = (index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmitOrder = async (tableNumber: string, orderNotes: string): Promise<string | null> => {
    if (!session) {
      openAuth('Entre com seu primeiro e último nome e senha de 4 dígitos para confirmar seu pedido.');
      return null;
    }
    const orderNumber = await createOrder({
      session,
      tableNumber,
      items: cart.map((entry) => ({
        itemId: entry.item.id,
        name: entry.item.name,
        quantity: entry.quantity,
        unitPrice: entry.item.price,
        notes: entry.notes,
      })),
      notes: orderNotes,
      serviceChargePercent: settings.serviceChargePercent,
    });
    setCart([]);
    return orderNumber;
  };

  const handleTriggerWaiterCall = async (
    tableNumber: string,
    reason: string,
    details: string
  ) => {
    if (!session) {
      openAuth('Entre com seu primeiro e último nome e senha de 4 dígitos para acionar o garçom.');
      return;
    }
    await createWaiterCall({ session, tableNumber, reason, details });
  };

  const handleAdvanceOrderStatus = async (orderId: string, nextStatus: OrderStatus) => {
    if (!session || session.role !== 'admin') return;
    await updateOrderStatus(orderId, nextStatus, session.id);
  };

  const getCategoryName = (categoryId: string) =>
    categories.find((c) => c.id === categoryId)?.name || 'Especialidade';

  return (
    <div className="min-h-screen bg-[#0D0D0F] text-[#F5F1E8] flex flex-col">
      {/* Identificação Superior do Protótipo ProboHub (exata conforme especificação) */}
      <div className="bg-[#121216] border-b border-[#C9A461]/25 py-2.5 px-4 text-center">
        <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#F5F1E8]">
          ProboHub - Protótipo teste
        </p>
        <p className="text-xs text-[#C9A461] mt-0.5">
          Versão sob medida em{' '}
          <a
            href="https://probohubapp.com.br"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:text-[#F5F1E8] transition-colors"
          >
            https://probohubapp.com.br
          </a>
        </p>
      </div>

      {/* Top Bar Contract: 3 zonas distintas, 1 linha, sem sobrecarga */}
      <header className="sticky top-0 z-40 bg-[#0D0D0F]/92 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zona 1: Wordmark */}
          <a
            href="#inicio"
            className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F5F1E8] hover:text-[#C9A461] transition-colors whitespace-nowrap shrink-0"
          >
            {settings.brandName || 'Menuê'}
          </a>

          {/* Zona 2: Links de navegação concisos em linha única */}
          <nav className="hidden md:flex items-center gap-6 text-sm text-[#C7C1B8]">
            <a
              href="#cardapio"
              className="hover:text-[#F5F1E8] transition-colors whitespace-nowrap shrink-0"
            >
              Cardápio
            </a>
            <button
              type="button"
              onClick={() =>
                document.getElementById('pedidos-ao-vivo')?.scrollIntoView({ behavior: 'smooth' })
              }
              className="menue-interactive-btn px-3.5 py-1.5 rounded-lg bg-[#1A1A20] border border-[#C9A461]/40 text-sm font-medium text-[#F5F1E8] hover:bg-[#C9A461] hover:text-[#0D0D0F] hover:border-[#C9A461] active:bg-[#DFC086] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Pedidos{activeOrdersCount > 0 ? ` (${activeOrdersCount})` : ''}
            </button>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="hover:text-[#C9A461] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Comanda{cartItemCount > 0 ? ` (${cartItemCount})` : ''}
            </button>
            <a
              href="#probohub-exclusivo"
              className="hover:text-[#F5F1E8] transition-colors whitespace-nowrap shrink-0"
            >
              Sob Encomenda
            </a>
          </nav>

          {/* Zona 3: 1 ação primária (Gestão exclusiva do Administrador ou Entrar/Sessão) */}
          <div className="flex items-center gap-2 shrink-0">
            {session?.role === 'admin' ? (
              <button
                type="button"
                onClick={() => setAdminOpen(true)}
                className="menue-interactive-btn inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C9A461] text-[#0D0D0F] text-sm font-semibold hover:bg-[#DFC086] active:bg-[#B28C49] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Gestão
              </button>
            ) : session ? (
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="menue-interactive-btn inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1A1A20] border border-[#C9A461]/45 text-sm font-medium text-[#F5F1E8] hover:bg-[#C9A461] hover:text-[#0D0D0F] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                Comanda{cartItemCount > 0 ? ` · ${cartItemCount}` : ''}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openAuth('', 'login')}
                className="menue-interactive-btn inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C9A461] text-[#0D0D0F] text-sm font-semibold hover:bg-[#DFC086] active:bg-[#B28C49] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Entrar
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Abrir menu de navegação"
              className="md:hidden menue-interactive-btn w-10 h-10 rounded-lg border border-white/15 flex items-center justify-center text-[#F5F1E8] hover:border-[#C9A461] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Menu móvel responsivo */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/10 bg-[#121216] px-4 py-4 space-y-2">
            <a
              href="#cardapio"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-3 rounded-lg text-sm text-[#F5F1E8] hover:bg-white/5"
            >
              Cardápio Digital
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                document.getElementById('pedidos-ao-vivo')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="menue-interactive-btn w-full text-left py-2.5 px-3 rounded-lg bg-[#1A1A20] border border-[#C9A461]/40 text-sm font-medium text-[#F5F1E8] hover:bg-[#C9A461] hover:text-[#0D0D0F] cursor-pointer"
            >
              Pedidos{activeOrdersCount > 0 ? ` (${activeOrdersCount})` : ''}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setCartOpen(true);
              }}
              className="w-full text-left py-2.5 px-3 rounded-lg text-sm text-[#F5F1E8] hover:bg-white/5 cursor-pointer"
            >
              Abrir Comanda ({cartItemCount})
            </button>
            {session && (
              <button
                type="button"
                onClick={() => {
                  setSession(null);
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left py-2.5 px-3 rounded-lg text-sm text-[#FCA5A5] hover:bg-white/5 cursor-pointer"
              >
                Sair ({session.fullName})
              </button>
            )}
          </div>
        )}
      </header>

      <main id="inicio" className="flex-1">
        {/* Hero Editorial Split (Full 1440px Presence, items-stretch) */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 sm:pt-14 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between gap-8 py-2">
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#C9A461]">
                  <span>Experiência Digital de Salão</span>
                  <span aria-hidden="true" className="text-white/25">
                    ·
                  </span>
                  <span className="text-[#A8A29E]">{settings.openingHours}</span>
                </div>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.65rem] font-semibold text-[#F5F1E8] leading-[1.06] tracking-tight text-balance">
                  Gastronomia autoral servida no ritmo da sua mesa.
                </h1>

                <p className="text-base text-[#C7C1B8] leading-relaxed max-w-xl">
                  {settings.welcomeNote}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <a
                    href="#cardapio"
                    className="menue-interactive-btn inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#C9A461] text-[#0D0D0F] text-sm font-semibold hover:bg-[#DFC086] active:bg-[#B28C49]"
                  >
                    Explorar Cardápio
                    <ArrowRight className="w-4 h-4" />
                  </a>

                  <button
                    type="button"
                    onClick={() => setBellOpen(true)}
                    className="menue-interactive-btn inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#16161B] border border-white/15 text-sm font-medium text-[#F5F1E8] hover:bg-[#C9A461] hover:text-[#0D0D0F] hover:border-[#C9A461] active:bg-[#DFC086] cursor-pointer"
                  >
                    <BellRing className="w-4 h-4" />
                    Chamar Garçom
                  </button>
                </div>
              </div>

              {/* Barra discreta de sessão ativa e Wi-Fi da casa */}
              <div className="pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-[#A8A29E]">
                <div className="flex items-center gap-2">
                  <Wifi className="w-4 h-4 text-[#C9A461]" />
                  <span>
                    {settings.wifiName} · {settings.wifiNote}
                  </span>
                </div>

                {session ? (
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 text-[#F5F1E8]">
                      <User className="w-3.5 h-3.5 text-[#C9A461]" />
                      {session.fullName}
                      {session.role === 'admin' && ' · Administrador'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSession(null)}
                      className="menue-interactive-btn inline-flex items-center gap-1 text-[#A8A29E] hover:text-[#FCA5A5] cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sair
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => openAuth('', 'register')}
                    className="text-[#C9A461] hover:text-[#F5F1E8] underline underline-offset-4 transition-colors cursor-pointer"
                  >
                    Cadastrar como Cliente ou Administrador
                  </button>
                )}
              </div>
            </div>

            {/* Fotografia Hero 16:9 / Stretched */}
            <div className="lg:col-span-6 group relative rounded-2xl overflow-hidden border border-white/10 min-h-[280px] lg:min-h-[430px] bg-[#141418]">
              <img
                src={HERO_IMAGE_URL}
                alt="Salão de alta gastronomia Menuê preparado à luz de velas"
                referrerPolicy="no-referrer"
                className="menue-card-image w-full h-full object-cover lg:h-full"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D0D0F]/85 via-[#0D0D0F]/20 to-transparent"
              />
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-[#C9A461] tracking-[0.16em] uppercase">
                    Curadoria Sazonal
                  </p>
                  <p className="font-display text-2xl sm:text-3xl text-[#F5F1E8] mt-0.5">
                    {settings.tagline}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Faixa Horizontal de 4 indicadores reais do salão abaixo do Hero Split */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="menue-interactive-btn text-left p-5 rounded-xl bg-[#141418] border border-white/10 hover:border-[#C9A461]/60 hover:bg-[#19191F] cursor-pointer"
            >
              <p className="text-xs text-[#A8A29E]">Sua Comanda</p>
              <p className="mt-1.5 font-mono text-xl font-semibold text-[#F5F1E8] tabular-nums">
                {cartItemCount} {cartItemCount === 1 ? 'item' : 'itens'}
              </p>
              <p className="text-xs text-[#C9A461] mt-1">{selectedTable}</p>
            </button>

            <a
              href="#pedidos-ao-vivo"
              className="menue-interactive-btn block p-5 rounded-xl bg-[#141418] border border-white/10 hover:border-[#C9A461]/60 hover:bg-[#19191F]"
            >
              <p className="text-xs text-[#A8A29E]">Pedidos no Salão</p>
              <p className="mt-1.5 font-mono text-xl font-semibold text-[#F5F1E8] tabular-nums">
                {activeOrdersCount} ativos
              </p>
              <p className="text-xs text-[#A8A29E] mt-1">Visível para todos</p>
            </a>

            <button
              type="button"
              onClick={() => setBellOpen(true)}
              className="menue-interactive-btn text-left p-5 rounded-xl bg-[#141418] border border-white/10 hover:border-[#C9A461]/60 hover:bg-[#19191F] cursor-pointer"
            >
              <p className="text-xs text-[#A8A29E]">Sino do Garçom</p>
              <p className="mt-1.5 font-display text-xl font-semibold text-[#F5F1E8]">
                Atendimento à mesa
              </p>
              <p className="text-xs text-[#C9A461] mt-1">
                {pendingCallsCount > 0
                  ? `${pendingCallsCount} chamado(s) em atendimento`
                  : 'Toque para acionar'}
              </p>
            </button>

            <button
              type="button"
              onClick={() =>
                session?.role === 'admin'
                  ? setAdminOpen(true)
                  : openAuth(
                      'Cadastre-se como Administrador para liberar o botão exclusivo Gestão e gerenciar o Menuê.',
                      'register'
                    )
              }
              className="menue-interactive-btn text-left p-5 rounded-xl bg-[#141418] border border-white/10 hover:border-[#C9A461]/60 hover:bg-[#19191F] cursor-pointer"
            >
              <p className="text-xs text-[#A8A29E]">
                {session?.role === 'admin' ? 'Painel Gestão Liberado' : 'Acesso Exclusivo'}
              </p>
              <p className="mt-1.5 font-display text-xl font-semibold text-[#F5F1E8]">
                {session ? session.firstName : 'Nome + 4 dígitos'}
              </p>
              <p className="text-xs text-[#C9A461] mt-1">
                {session?.role === 'admin'
                  ? 'Abrir gestão e Manual PDF'
                  : session
                    ? 'Perfil Cliente ativo'
                    : 'Entrar ou cadastrar'}
              </p>
            </button>
          </div>
        </section>

        {/* Seção do Cardápio Digital */}
        <section id="cardapio" className="py-16 sm:py-22 border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
              <div>
                <p className="text-xs tracking-[0.22em] uppercase text-[#C9A461] mb-2">
                  Cardápio Digital
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#F5F1E8] text-balance">
                  Seleção do Chef & Adega
                </h2>
              </div>

              {/* Busca e filtro rápido */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
                <div className="relative flex-1 sm:w-72">
                  <Search className="w-4 h-4 text-[#A8A29E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar prato, ingrediente ou vinho..."
                    aria-label="Buscar no cardápio"
                    className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#141418] border border-white/10 text-sm text-[#F5F1E8] placeholder:text-[#6B6660] focus:outline-none focus:border-[#C9A461] transition-colors"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setOnlyFeatured((v) => !v)}
                  className={`menue-interactive-btn inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    onlyFeatured
                      ? 'bg-[#C9A461] text-[#0D0D0F] border-[#C9A461]'
                      : 'bg-[#141418] text-[#D6D0C4] border-white/10 hover:border-[#C9A461]/60 hover:text-[#F5F1E8]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Destaques do Chef
                </button>
              </div>
            </div>

            {/* Abas de Categorias Interativas */}
            <div
              className="flex items-center gap-2 overflow-x-auto pb-3 mb-8"
              role="tablist"
              aria-label="Categorias do cardápio"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === 'todas'}
                onClick={() => setSelectedCategory('todas')}
                className={`menue-interactive-btn px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === 'todas'
                    ? 'bg-[#C9A461] text-[#0D0D0F]'
                    : 'bg-[#141418] border border-white/10 text-[#C7C1B8] hover:border-[#C9A461]/50 hover:text-[#F5F1E8]'
                }`}
              >
                Todas as Categorias
              </button>
              {activeCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`menue-interactive-btn px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedCategory === cat.id
                      ? 'bg-[#C9A461] text-[#0D0D0F]'
                      : 'bg-[#141418] border border-white/10 text-[#C7C1B8] hover:border-[#C9A461]/50 hover:text-[#F5F1E8]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Grade de Produtos 3 colunas */}
            {filteredItems.length === 0 ? (
              <div className="bg-[#141418] border border-white/10 rounded-2xl p-12 text-center space-y-2">
                <p className="font-display text-2xl text-[#F5F1E8]">
                  Nenhum item encontrado com este filtro
                </p>
                <p className="text-sm text-[#A8A29E]">
                  Limpe a busca ou escolha outra categoria para ver todo o cardápio.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                {filteredItems.map((item) => {
                  const categoryName = getCategoryName(item.categoryId);
                  const added = justAddedId === item.id;

                  return (
                    <article
                      key={item.id}
                      className="group bg-[#141418] border border-white/10 rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:border-[#C9A461]/55 hover:shadow-[0_18px_40px_-15px_rgba(201,164,97,0.18)]"
                    >
                      <div>
                        <button
                          type="button"
                          onClick={() => setSelectedDish(item)}
                          className="block w-full text-left cursor-pointer focus-visible:outline-none"
                          aria-label={`Ver detalhes de ${item.name}`}
                        >
                          <DishMedia
                            src={item.imageUrl}
                            alt={item.name}
                            title={item.name}
                            subtitle={categoryName}
                            className="aspect-[4/3] w-full"
                          />
                        </button>

                        <div className="p-6 pb-4 space-y-3">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#A8A29E]">
                            <span className="text-[#C9A461]">{categoryName}</span>
                            {item.prepTime && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {item.prepTime}
                                </span>
                              </>
                            )}
                            {item.dietaryTag && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#D6D0C4]">{item.dietaryTag}</span>
                              </>
                            )}
                          </div>

                          <div className="flex items-start justify-between gap-3">
                            <button
                              type="button"
                              onClick={() => setSelectedDish(item)}
                              className="text-left font-display text-2xl font-semibold text-[#F5F1E8] group-hover:text-[#DFC086] transition-colors leading-snug cursor-pointer"
                            >
                              {item.name}
                            </button>
                          </div>

                          <p className="text-sm text-[#A8A29E] leading-relaxed line-clamp-3">
                            {item.description}
                          </p>
                        </div>
                      </div>

                      <div className="px-6 pb-6 pt-3 flex items-center justify-between gap-3 border-t border-white/5">
                        <div>
                          <span className="font-mono text-lg font-medium text-[#F5F1E8] tabular-nums">
                            {formatBRL(item.price)}
                          </span>
                          {!item.available && (
                            <p className="text-xs text-[#FCA5A5]">Esgotado hoje</p>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedDish(item)}
                            className="menue-interactive-btn px-3.5 py-2.5 rounded-xl bg-[#1D1D24] border border-white/10 text-xs font-medium text-[#D6D0C4] hover:border-[#C9A461] hover:text-[#F5F1E8] active:bg-[#272730] cursor-pointer whitespace-nowrap"
                          >
                            Detalhes
                          </button>

                          <button
                            type="button"
                            disabled={!item.available}
                            onClick={() => handleAddToCart(item, 1, '')}
                            className={`menue-interactive-btn inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-40 ${
                              added
                                ? 'bg-[#4ADE80] text-[#0D0D0F]'
                                : 'bg-[#212128] text-[#F5F1E8] border border-[#C9A461]/45 hover:bg-[#C9A461] hover:text-[#0D0D0F] hover:border-[#C9A461] active:bg-[#DFC086]'
                            }`}
                          >
                            {added ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                Adicionado
                              </>
                            ) : (
                              <>
                                <Plus className="w-3.5 h-3.5" />
                                Pedir
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Área Pública de Pedidos ao Vivo */}
        <LiveOrdersSection
          orders={orders}
          session={session}
          onAdvanceStatus={handleAdvanceOrderStatus}
        />

        {/* Área Comercial Final ProboHub (textos exatos conforme solicitado) */}
        <section
          id="probohub-exclusivo"
          className="py-20 sm:py-24 border-t border-[#C9A461]/25 bg-gradient-to-b from-[#111115] to-[#0B0B0D]"
        >
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
            <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#F5F1E8] leading-tight text-balance">
              ProboHub - Aplicativos específicos sob encomenda
            </h2>

            <p className="text-base sm:text-lg text-[#DFC086] leading-relaxed">
              Quer um aplicativo como este, personalizado com o nome da sua marca ou seu próprio nome? Encomende sua versão exclusiva com todas as funcionalidades sob medida para o seu negócio através do site{' '}
              <a
                href="https://probohubapp.com.br"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 text-[#F5F1E8] hover:text-[#C9A461] transition-colors"
              >
                https://probohubapp.com.br
              </a>
            </p>

            <p className="text-sm sm:text-base text-[#C7C1B8] leading-relaxed max-w-3xl mx-auto">
              Seja qual for o seu ramo (profissional liberal, negócio de bairro, clínica, escritório, empresa de pequeno e médio porte … ), desenvolvemos aplicativos específicos para sua necessidade, automatizando seu atendimento, eliminando a necessidade de aplicativos de terceiros (adeus atendimento por Whats App) e aumentando de forma exponencial seus lucros. Colocamos você na palma da mão do seu cliente
            </p>

            <div className="pt-4">
              <a
                href="https://probohubapp.com.br"
                target="_blank"
                rel="noopener noreferrer"
                className="menue-interactive-btn inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#C9A461] text-[#0D0D0F] text-sm font-semibold hover:bg-[#DFC086] active:bg-[#B28C49]"
              >
                Encomendar Minha Versão Exclusiva
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Rodapé Limpo */}
      <footer className="border-t border-white/10 py-8 px-4 sm:px-6 lg:px-8 bg-[#0A0A0C]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8C867E]">
          <p>
            © {new Date().getFullYear()} {settings.brandName || 'Menuê'} · Experiência Digital de Alta Gastronomia
          </p>
          <div className="flex items-center gap-5">
            <a href="#cardapio" className="hover:text-[#F5F1E8] transition-colors">
              Cardápio
            </a>
            <a href="#pedidos-ao-vivo" className="hover:text-[#F5F1E8] transition-colors">
              Pedidos
            </a>
            <button
              type="button"
              onClick={() => setBellOpen(true)}
              className="hover:text-[#C9A461] transition-colors cursor-pointer"
            >
              Sino do Garçom
            </button>
          </div>
        </div>
      </footer>

      {/* Modais e Gavetas */}
      <AuthModal
        isOpen={authModalOpen}
        initialMode={authInitialMode}
        contextMessage={authContextMsg}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(newSession) => setSession(newSession)}
      />

      <DishDetailModal
        item={selectedDish}
        categoryName={selectedDish ? getCategoryName(selectedDish.categoryId) : ''}
        onClose={() => setSelectedDish(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        isOpen={cartOpen}
        entries={cart}
        settings={settings}
        session={session}
        selectedTable={selectedTable}
        onSelectTable={setSelectedTable}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveEntry={handleRemoveCartEntry}
        onSubmitOrder={handleSubmitOrder}
        onRequireAuth={(msg) => openAuth(msg, 'login')}
        onClose={() => setCartOpen(false)}
      />

      <WaiterBellModal
        isOpen={bellOpen}
        settings={settings}
        session={session}
        selectedTable={selectedTable}
        recentCalls={waiterCalls}
        onSelectTable={setSelectedTable}
        onTriggerCall={handleTriggerWaiterCall}
        onRequireAuth={(msg) => openAuth(msg, 'login')}
        onClose={() => setBellOpen(false)}
      />

      {session?.role === 'admin' && (
        <AdminPanelModal
          isOpen={adminOpen}
          session={session}
          settings={settings}
          categories={categories}
          menuItems={menuItems}
          orders={orders}
          waiterCalls={waiterCalls}
          isCatalogSeededInDb={isCatalogSeededInDb}
          onClose={() => setAdminOpen(false)}
          onLogout={() => setSession(null)}
        />
      )}
    </div>
  );
}

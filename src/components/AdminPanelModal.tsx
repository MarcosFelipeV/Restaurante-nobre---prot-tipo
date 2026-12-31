import React, { useEffect, useState } from 'react';
import {
  BellRing,
  BookOpen,
  Check,
  ChefHat,
  Download,
  FileText,
  FolderPlus,
  LayoutDashboard,
  LogOut,
  Pencil,
  Plus,
  Settings,
  Sparkles,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { formatBRL, STUDIO_GALLERY } from '../data/seedData';
import { createManualPdfBlobUrl, downloadManualPdf } from '../services/manualPdf';
import {
  deleteCategory,
  deleteMenuItem,
  deleteOrder,
  deleteWaiterCall,
  resolveWaiterCall,
  saveRestaurantSettings,
  seedInitialCatalogIfNeeded,
  toggleMenuItemAvailability,
  updateOrderStatus,
  upsertCategory,
  upsertMenuItem,
} from '../services/menueService';
import type {
  AccountSession,
  MenuCategory,
  MenuItem,
  OrderRecord,
  OrderStatus,
  RestaurantSettings,
  WaiterCallRecord,
} from '../types';
import { RevenuePerformanceChart } from './RevenuePerformanceChart';

type AdminTab =
  | 'resumo'
  | 'cardapio'
  | 'categorias'
  | 'pedidos'
  | 'chamados'
  | 'configuracoes'
  | 'manual';

interface AdminPanelModalProps {
  isOpen: boolean;
  session: AccountSession;
  settings: RestaurantSettings;
  categories: MenuCategory[];
  menuItems: MenuItem[];
  orders: OrderRecord[];
  waiterCalls: WaiterCallRecord[];
  isCatalogSeededInDb: boolean;
  onClose: () => void;
  onLogout: () => void;
}

const EMPTY_ITEM_FORM = {
  id: '',
  categoryId: 'principais',
  name: '',
  description: '',
  price: '95',
  imageUrl: STUDIO_GALLERY[1].url as string,
  prepTime: '18 min',
  pairingNote: '',
  dietaryTag: '',
  featured: true,
  available: true,
  sortOrder: '10',
};

const EMPTY_CAT_FORM = {
  id: '',
  name: '',
  description: '',
  sortOrder: '5',
  active: true,
};

export function AdminPanelModal({
  isOpen,
  session,
  settings,
  categories,
  menuItems,
  orders,
  waiterCalls,
  isCatalogSeededInDb,
  onClose,
  onLogout,
}: AdminPanelModalProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('resumo');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Item editor state
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [itemForm, setItemForm] = useState(EMPTY_ITEM_FORM);

  // Category editor state
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catForm, setCatForm] = useState(EMPTY_CAT_FORM);

  // Settings form state
  const [settingsForm, setSettingsForm] = useState(settings);

  // Manual PDF preview state
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  useEffect(() => {
    return () => {
      if (pdfPreviewUrl) URL.revokeObjectURL(pdfPreviewUrl);
    };
  }, [pdfPreviewUrl]);

  if (!isOpen || session.role !== 'admin') return null;

  const notify = (msg: string) => {
    setError('');
    setFeedback(msg);
    window.setTimeout(() => setFeedback(''), 4000);
  };

  const ensureCatalogInDb = async () => {
    if (!isCatalogSeededInDb) {
      await seedInitialCatalogIfNeeded(session.id);
    }
  };

  const handleSeedCatalog = async () => {
    setBusy(true);
    setError('');
    try {
      const seeded = await seedInitialCatalogIfNeeded(session.id);
      notify(
        seeded
          ? 'Cardápio modelo salvo no banco de dados com sucesso.'
          : 'O cardápio já está sincronizado no banco de dados.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao inicializar cardápio.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemForm.name.trim() || !itemForm.description.trim()) {
      setError('Informe nome e descrição do prato.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await ensureCatalogInDb();
      const targetCategoryId =
        itemForm.categoryId || categories[0]?.id || 'principais';
      await upsertMenuItem(
        {
          id: editingItemId || undefined,
          categoryId: targetCategoryId,
          name: itemForm.name,
          description: itemForm.description,
          price: Number(itemForm.price.replace(',', '.')) || 0,
          imageUrl: itemForm.imageUrl,
          prepTime: itemForm.prepTime,
          pairingNote: itemForm.pairingNote,
          dietaryTag: itemForm.dietaryTag,
          featured: itemForm.featured,
          available: itemForm.available,
          sortOrder: Number(itemForm.sortOrder) || 10,
        },
        session.id,
        Boolean(editingItemId && isCatalogSeededInDb)
      );
      setEditingItemId(null);
      setItemForm({
        ...EMPTY_ITEM_FORM,
        categoryId: categories[0]?.id || 'principais',
      });
      notify('Produto salvo e sincronizado ao vivo no cardápio.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar produto.');
    } finally {
      setBusy(false);
    }
  };

  const handleStartEditItem = (item: MenuItem) => {
    setEditingItemId(item.id);
    setItemForm({
      id: item.id,
      categoryId: item.categoryId,
      name: item.name,
      description: item.description,
      price: String(item.price),
      imageUrl: item.imageUrl,
      prepTime: item.prepTime,
      pairingNote: item.pairingNote,
      dietaryTag: item.dietaryTag,
      featured: item.featured,
      available: item.available,
      sortOrder: String(item.sortOrder),
    });
  };

  const handleToggleItem = async (item: MenuItem) => {
    setBusy(true);
    setError('');
    try {
      await ensureCatalogInDb();
      await toggleMenuItemAvailability(item.id, !item.available, session.id);
      notify(`${item.name} marcado como ${!item.available ? 'Disponível' : 'Esgotado'}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao alterar disponibilidade.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteItem = async (item: MenuItem) => {
    setBusy(true);
    setError('');
    try {
      await ensureCatalogInDb();
      await deleteMenuItem(item.id, session.id);
      if (editingItemId === item.id) {
        setEditingItemId(null);
        setItemForm(EMPTY_ITEM_FORM);
      }
      notify(`Produto "${item.name}" removido do cardápio.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir produto.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catForm.name.trim()) {
      setError('Informe o nome da categoria.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await ensureCatalogInDb();
      await upsertCategory(
        {
          id: editingCatId || undefined,
          name: catForm.name,
          description: catForm.description,
          sortOrder: Number(catForm.sortOrder) || categories.length + 1,
          active: catForm.active,
        },
        session.id,
        Boolean(editingCatId && isCatalogSeededInDb)
      );
      setEditingCatId(null);
      setCatForm(EMPTY_CAT_FORM);
      notify('Categoria salva com sucesso.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar categoria.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCategory = async (cat: MenuCategory) => {
    setBusy(true);
    setError('');
    try {
      await ensureCatalogInDb();
      await deleteCategory(cat.id, session.id);
      notify(`Categoria "${cat.name}" desativada.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao remover categoria.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await ensureCatalogInDb();
      await saveRestaurantSettings(
        {
          brandName: settingsForm.brandName,
          tagline: settingsForm.tagline,
          serviceChargePercent: Number(settingsForm.serviceChargePercent) || 0,
          tableCount: Number(settingsForm.tableCount) || 20,
          openingHours: settingsForm.openingHours,
          wifiName: settingsForm.wifiName,
          wifiNote: settingsForm.wifiNote,
          welcomeNote: settingsForm.welcomeNote,
          seeded: true,
        },
        session.id
      );
      notify('Configurações da casa atualizadas em tempo real.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar configurações.');
    } finally {
      setBusy(false);
    }
  };

  const handleOrderStatus = async (orderId: string, status: OrderStatus) => {
    setBusy(true);
    setError('');
    try {
      await updateOrderStatus(orderId, status, session.id);
      notify('Status do pedido atualizado.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar pedido.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    setBusy(true);
    setError('');
    try {
      await deleteOrder(orderId, session.id);
      notify('Pedido cancelado e arquivado.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao cancelar pedido.');
    } finally {
      setBusy(false);
    }
  };

  const handleResolveCall = async (callId: string) => {
    setBusy(true);
    setError('');
    try {
      await resolveWaiterCall(callId, session.id);
      notify('Chamado marcado como atendido.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atender chamado.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveCall = async (callId: string) => {
    setBusy(true);
    setError('');
    try {
      await deleteWaiterCall(callId, session.id);
      notify('Chamado arquivado.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao arquivar chamado.');
    } finally {
      setBusy(false);
    }
  };

  const handleTogglePdfPreview = () => {
    if (pdfPreviewUrl) {
      URL.revokeObjectURL(pdfPreviewUrl);
      setPdfPreviewUrl(null);
      return;
    }
    const url = createManualPdfBlobUrl(settings);
    setPdfPreviewUrl(url);
  };

  const validOrders = orders.filter((o) => o.status !== 'cancelado');
  const activeOrdersCount = orders.filter(
    (o) => o.status === 'recebido' || o.status === 'preparo' || o.status === 'pronto'
  ).length;
  const totalRevenue = validOrders.reduce((acc, o) => acc + o.total, 0);
  const averageTicket = validOrders.length > 0 ? totalRevenue / validOrders.length : 0;
  const pendingCallsCount = waiterCalls.filter((c) => c.status === 'pendente').length;

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }>; count?: number }[] = [
    { id: 'resumo', label: 'Visão Geral', icon: LayoutDashboard },
    { id: 'pedidos', label: 'Pedidos', icon: ChefHat, count: activeOrdersCount },
    { id: 'chamados', label: 'Sino Garçom', icon: BellRing, count: pendingCallsCount },
    { id: 'cardapio', label: 'Cardápio', icon: Utensils, count: menuItems.length },
    { id: 'categorias', label: 'Categorias', icon: FolderPlus, count: categories.length },
    { id: 'configuracoes', label: 'Casa', icon: Settings },
    { id: 'manual', label: 'Manual PDF', icon: BookOpen },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-6 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Painel Administrativo Menuê"
    >
      <div className="w-full max-w-6xl h-[94vh] bg-[#111115] border border-white/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Top Admin Header */}
        <div className="px-5 sm:px-7 py-4 border-b border-white/10 flex items-center justify-between gap-4 bg-[#0D0D10]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-[#C9A461]">
              <span>Painel Administrativo · Gestão</span>
              <span aria-hidden="true" className="text-white/25">
                ·
              </span>
              <span className="text-[#A8A29E] truncate">{session.fullName}</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5F1E8] leading-tight">
              Gestão Completa {settings.brandName}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onLogout();
                onClose();
              }}
              className="menue-interactive-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/15 text-xs font-medium text-[#D6D0C4] hover:border-[#FCA5A5]/50 hover:text-[#FCA5A5] cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar painel administrativo"
              className="menue-interactive-btn w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-[#F5F1E8] hover:bg-[#C9A461] hover:text-[#0D0D0F] hover:border-[#C9A461] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Strip */}
        <div className="px-5 sm:px-7 py-3 border-b border-white/10 bg-[#141418] flex items-center gap-1.5 overflow-x-auto">
          {navItems.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`menue-interactive-btn inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#C9A461] text-[#0D0D0F]'
                    : 'text-[#A8A29E] hover:text-[#F5F1E8] hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && tab.count > 0 && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'text-[#0D0D0F]/80' : 'text-[#C9A461]'
                    }`}
                  >
                    ({tab.count})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Feedback banners */}
        {(feedback || error) && (
          <div className="px-5 sm:px-7 pt-3">
            {feedback && (
              <div className="text-xs text-[#E8F5E9] bg-[#14532D]/35 border border-[#4ADE80]/30 rounded-lg px-4 py-2.5">
                {feedback}
              </div>
            )}
            {error && (
              <div role="alert" className="text-xs text-[#FCA5A5] bg-[#7F1D1D]/30 border border-[#EF4444]/30 rounded-lg px-4 py-2.5">
                {error}
              </div>
            )}
          </div>
        )}

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
          {/* RESUMO */}
          {activeTab === 'resumo' && (
            <div className="space-y-6">
              {!isCatalogSeededInDb && (
                <div className="p-5 rounded-xl bg-[#C9A461]/10 border border-[#C9A461]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-[#F5F1E8]">
                      Publicar Cardápio Inicial no Banco de Dados
                    </h3>
                    <p className="text-xs text-[#D6D0C4] mt-1 leading-relaxed">
                      O Menuê está exibindo a curadoria demonstrativa. Salve os pratos iniciais no Firestore com um clique ou edite qualquer item para sincronizar automaticamente.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSeedCatalog}
                    className="menue-interactive-btn inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#C9A461] text-[#0D0D0F] text-xs font-semibold hover:bg-[#DFC086] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    Publicar no Banco
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-[#16161B] border border-white/10 rounded-xl p-5">
                  <p className="text-xs text-[#A8A29E]">Faturamento Registrado</p>
                  <p className="mt-2 font-mono text-2xl font-semibold text-[#C9A461] tabular-nums">
                    {formatBRL(totalRevenue)}
                  </p>
                  <p className="text-xs text-[#A8A29E] mt-1">
                    {validOrders.length} pedidos válidos
                  </p>
                </div>
                <div className="bg-[#16161B] border border-white/10 rounded-xl p-5">
                  <p className="text-xs text-[#A8A29E]">Ticket Médio</p>
                  <p className="mt-2 font-mono text-2xl font-semibold text-[#F5F1E8] tabular-nums">
                    {formatBRL(averageTicket)}
                  </p>
                  <p className="text-xs text-[#A8A29E] mt-1">Cálculo em tempo real</p>
                </div>
                <div className="bg-[#16161B] border border-white/10 rounded-xl p-5">
                  <p className="text-xs text-[#A8A29E]">Pedidos em Andamento</p>
                  <p className="mt-2 font-mono text-2xl font-semibold text-[#F5F1E8] tabular-nums">
                    {activeOrdersCount}
                  </p>
                  <p className="text-xs text-[#A8A29E] mt-1">Cozinha e salão</p>
                </div>
                <div className="bg-[#16161B] border border-white/10 rounded-xl p-5">
                  <p className="text-xs text-[#A8A29E]">Chamados do Garçom</p>
                  <p className="mt-2 font-mono text-2xl font-semibold text-[#C9A461] tabular-nums">
                    {pendingCallsCount}
                  </p>
                  <p className="text-xs text-[#A8A29E] mt-1">Aguardando atendimento</p>
                </div>
              </div>

              <RevenuePerformanceChart orders={orders} />

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-[#16161B] border border-white/10 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-2xl text-[#F5F1E8]">Chamados Recentes</h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('chamados')}
                      className="text-xs text-[#C9A461] hover:underline cursor-pointer"
                    >
                      Ver todos
                    </button>
                  </div>
                  {waiterCalls.filter((c) => c.status === 'pendente').length === 0 ? (
                    <p className="text-sm text-[#A8A29E]">Nenhum chamado pendente no salão.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {waiterCalls
                        .filter((c) => c.status === 'pendente')
                        .slice(0, 4)
                        .map((call) => (
                          <div
                            key={call.id}
                            className="flex items-center justify-between gap-3 p-3.5 rounded-lg bg-[#0D0D0F] border border-white/10"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[#F5F1E8]">
                                {call.tableNumber} · {call.reason}
                              </p>
                              <p className="text-xs text-[#A8A29E] truncate">
                                {call.customerName}
                                {call.details ? ` — ${call.details}` : ''}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleResolveCall(call.id)}
                              className="menue-interactive-btn px-3 py-1.5 rounded-lg bg-[#C9A461] text-[#0D0D0F] text-xs font-semibold hover:bg-[#DFC086] shrink-0 cursor-pointer"
                            >
                              Atender
                            </button>
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                <div className="bg-[#16161B] border border-white/10 rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <p className="text-xs tracking-[0.2em] uppercase text-[#C9A461]">Documentação</p>
                    <h3 className="font-display text-2xl text-[#F5F1E8]">
                      Manual Operacional em PDF
                    </h3>
                    <p className="text-sm text-[#A8A29E] leading-relaxed">
                      Baixe ou visualize diretamente o manual completo de uso do Menuê em PDF para treinar sua equipe de salão, cozinha e gerência.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => downloadManualPdf(settings)}
                      className="menue-interactive-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C9A461] text-[#0D0D0F] text-xs font-semibold hover:bg-[#DFC086] cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      Baixar Manual PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('manual')}
                      className="menue-interactive-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/15 text-xs font-medium text-[#F5F1E8] hover:border-[#C9A461] cursor-pointer"
                    >
                      <FileText className="w-4 h-4" />
                      Abrir Área do Manual
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PEDIDOS */}
          {activeTab === 'pedidos' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl text-[#F5F1E8]">Gestão de Pedidos ao Vivo</h3>
                <span className="text-xs text-[#A8A29E] font-mono tabular-nums">
                  {orders.length} registros
                </span>
              </div>

              {orders.length === 0 ? (
                <div className="p-10 text-center bg-[#16161B] border border-white/10 rounded-xl text-sm text-[#A8A29E]">
                  Ainda não há pedidos registrados no banco de dados.
                </div>
              ) : (
                <div className="space-y-3">
                  {orders.map((order) => (
                    <div
                      key={order.id}
                      className="p-5 rounded-xl bg-[#16161B] border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#A8A29E]">
                          <span className="font-mono text-[#C9A461] font-medium tabular-nums">
                            {order.orderNumber}
                          </span>
                          <span>·</span>
                          <span className="text-[#F5F1E8] font-medium">{order.tableNumber}</span>
                          <span>·</span>
                          <span>{order.customerName}</span>
                          <span>·</span>
                          <span className="font-mono text-[#F5F1E8] tabular-nums">
                            {formatBRL(order.total)}
                          </span>
                        </div>
                        <p className="text-sm text-[#D6D0C4]">
                          {order.items.map((l) => `${l.quantity}× ${l.name}`).join(' · ')}
                        </p>
                        {order.notes && (
                          <p className="text-xs text-[#A8A29E] italic">Obs.: {order.notes}</p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {(['recebido', 'preparo', 'pronto', 'entregue', 'cancelado'] as OrderStatus[]).map(
                          (st) => (
                            <button
                              key={st}
                              type="button"
                              disabled={busy}
                              onClick={() => handleOrderStatus(order.id, st)}
                              className={`menue-interactive-btn px-3 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                                order.status === st
                                  ? 'bg-[#C9A461] text-[#0D0D0F]'
                                  : 'bg-[#0D0D0F] border border-white/10 text-[#A8A29E] hover:text-[#F5F1E8] hover:border-[#C9A461]/50'
                              }`}
                            >
                              {st}
                            </button>
                          )
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDeleteOrder(order.id)}
                          aria-label={`Excluir pedido ${order.orderNumber}`}
                          className="menue-interactive-btn p-2 rounded-lg text-[#A8A29E] hover:text-[#FCA5A5] hover:bg-white/5 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CHAMADOS DE GARÇOM */}
          {activeTab === 'chamados' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl text-[#F5F1E8]">Chamados do Sino do Garçom</h3>
                <span className="text-xs text-[#A8A29E] font-mono tabular-nums">
                  {pendingCallsCount} pendentes
                </span>
              </div>

              {waiterCalls.length === 0 ? (
                <div className="p-10 text-center bg-[#16161B] border border-white/10 rounded-xl text-sm text-[#A8A29E]">
                  Nenhum acionamento do sino registrado até o momento.
                </div>
              ) : (
                <div className="space-y-3">
                  {waiterCalls.map((call) => (
                    <div
                      key={call.id}
                      className="p-4 sm:p-5 rounded-xl bg-[#16161B] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-[#C9A461] font-semibold">{call.tableNumber}</span>
                          <span className="text-white/25">·</span>
                          <span className="text-[#F5F1E8]">{call.customerName}</span>
                          <span className="text-white/25">·</span>
                          <span
                            className={
                              call.status === 'pendente'
                                ? 'text-[#F5C16C] font-medium'
                                : 'text-[#86EFAC]'
                            }
                          >
                            {call.status === 'pendente' ? 'Pendente' : 'Atendido'}
                          </span>
                        </div>
                        <p className="text-sm text-[#E6E0D6] font-medium">{call.reason}</p>
                        {call.details && (
                          <p className="text-xs text-[#A8A29E]">{call.details}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {call.status === 'pendente' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleResolveCall(call.id)}
                            className="menue-interactive-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C9A461] text-[#0D0D0F] text-xs font-semibold hover:bg-[#DFC086] cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Marcar Atendido
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleRemoveCall(call.id)}
                          aria-label="Excluir chamado"
                          className="menue-interactive-btn p-2 rounded-lg text-[#A8A29E] hover:text-[#FCA5A5] hover:bg-white/5 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CARDÁPIO (PRODUTOS) */}
          {activeTab === 'cardapio' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleSaveItem}
                className="lg:col-span-5 bg-[#16161B] border border-white/10 rounded-xl p-5 space-y-4 self-start"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-2xl text-[#F5F1E8]">
                    {editingItemId ? 'Editar Produto' : 'Novo Produto'}
                  </h3>
                  {editingItemId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItemId(null);
                        setItemForm(EMPTY_ITEM_FORM);
                      }}
                      className="text-xs text-[#C9A461] hover:underline cursor-pointer"
                    >
                      Cancelar edição
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-xs text-[#D6D0C4] mb-1">Nome do prato ou bebida</label>
                  <input
                    type="text"
                    maxLength={90}
                    required
                    value={itemForm.name}
                    onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                    placeholder="Ex.: Robalo Selvagem ao Molho Champagne"
                    className="w-full h-10 px-3 rounded-lg bg-[#0D0D0F] border border-white/15 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#C9A461]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#D6D0C4] mb-1">Categoria</label>
                    <select
                      value={itemForm.categoryId}
                      onChange={(e) => setItemForm({ ...itemForm, categoryId: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg bg-[#0D0D0F] border border-white/15 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#C9A461]"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id} className="bg-[#16161B]">
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#D6D0C4] mb-1">Preço (R$)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={itemForm.price}
                      onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg bg-[#0D0D0F] border border-white/15 text-sm font-mono text-[#F5F1E8] focus:outline-none focus:border-[#C9A461]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#D6D0C4] mb-1">Descrição gastronômica</label>
                  <textarea
                    rows={3}
                    maxLength={360}
                    required
                    value={itemForm.description}
                    onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                    className="w-full p-3 rounded-lg bg-[#0D0D0F] border border-white/15 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#C9A461] resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#D6D0C4] mb-1">Tempo de preparo</label>
                    <input
                      type="text"
                      maxLength={30}
                      value={itemForm.prepTime}
                      onChange={(e) => setItemForm({ ...itemForm, prepTime: e.target.value })}
                      placeholder="Ex.: 18 min"
                      className="w-full h-10 px-3 rounded-lg bg-[#0D0D0F] border border-white/15 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#C9A461]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#D6D0C4] mb-1">Selo textual (opcional)</label>
                    <input
                      type="text"
                      maxLength={40}
                      value={itemForm.dietaryTag}
                      onChange={(e) => setItemForm({ ...itemForm, dietaryTag: e.target.value })}
                      placeholder="Ex.: Sem Glúten"
                      className="w-full h-10 px-3 rounded-lg bg-[#0D0D0F] border border-white/15 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#C9A461]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#D6D0C4] mb-1">Nota de harmonização</label>
                  <input
                    type="text"
                    maxLength={140}
                    value={itemForm.pairingNote}
                    onChange={(e) => setItemForm({ ...itemForm, pairingNote: e.target.value })}
                    placeholder="Ex.: Sauvignon Blanc ou Espumante Brut"
                    className="w-full h-10 px-3 rounded-lg bg-[#0D0D0F] border border-white/15 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#C9A461]"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#D6D0C4] mb-1">Fotografia (galeria ou link HTTPS)</label>
                  <select
                    value={
                      STUDIO_GALLERY.some((g) => g.url === itemForm.imageUrl)
                        ? itemForm.imageUrl
                        : 'custom'
                    }
                    onChange={(e) => {
                      if (e.target.value !== 'custom') {
                        setItemForm({ ...itemForm, imageUrl: e.target.value });
                      }
                    }}
                    className="w-full h-10 px-3 rounded-lg bg-[#0D0D0F] border border-white/15 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#C9A461] mb-2"
                  >
                    {STUDIO_GALLERY.map((photo) => (
                      <option key={photo.url} value={photo.url} className="bg-[#16161B]">
                        Galeria: {photo.label}
                      </option>
                    ))}
                    <option value="" className="bg-[#16161B]">
                      Placa Editorial da Adega (sem foto)
                    </option>
                    <option value="custom" className="bg-[#16161B]">
                      Link externo personalizado (HTTPS)
                    </option>
                  </select>
                  <input
                    type="text"
                    maxLength={500}
                    value={itemForm.imageUrl}
                    onChange={(e) => setItemForm({ ...itemForm, imageUrl: e.target.value })}
                    placeholder="https://... ou selecione da galeria acima"
                    className="w-full h-10 px-3 rounded-lg bg-[#0D0D0F] border border-white/15 text-xs text-[#D6D0C4] focus:outline-none focus:border-[#C9A461]"
                  />
                </div>

                <div className="flex items-center gap-6 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs text-[#D6D0C4] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={itemForm.available}
                      onChange={(e) => setItemForm({ ...itemForm, available: e.target.checked })}
                      className="accent-[#C9A461]"
                    />
                    Disponível
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs text-[#D6D0C4] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={itemForm.featured}
                      onChange={(e) => setItemForm({ ...itemForm, featured: e.target.checked })}
                      className="accent-[#C9A461]"
                    />
                    Destaque do Chef
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="menue-interactive-btn w-full h-11 rounded-xl bg-[#C9A461] text-[#0D0D0F] text-sm font-semibold hover:bg-[#DFC086] inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {editingItemId ? 'Salvar Alterações' : 'Adicionar ao Cardápio'}
                </button>
              </form>

              <div className="lg:col-span-7 space-y-3">
                <h3 className="font-display text-2xl text-[#F5F1E8]">
                  Itens Cadastrados ({menuItems.length})
                </h3>
                {menuItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl bg-[#16161B] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-[#A8A29E]">
                        <span className="text-[#C9A461]">
                          {categories.find((c) => c.id === item.categoryId)?.name || item.categoryId}
                        </span>
                        <span>·</span>
                        <span className="font-mono text-[#F5F1E8] tabular-nums">
                          {formatBRL(item.price)}
                        </span>
                        <span>·</span>
                        <span className={item.available ? 'text-[#86EFAC]' : 'text-[#FCA5A5]'}>
                          {item.available ? 'Disponível' : 'Esgotado'}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[#F5F1E8] mt-1 truncate">
                        {item.name}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleToggleItem(item)}
                        className="menue-interactive-btn px-3 py-1.5 rounded-lg border border-white/15 text-xs text-[#D6D0C4] hover:border-[#C9A461] hover:text-[#F5F1E8] cursor-pointer"
                      >
                        {item.available ? 'Pausar' : 'Reativar'}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleStartEditItem(item)}
                        aria-label={`Editar ${item.name}`}
                        className="menue-interactive-btn p-2 rounded-lg bg-white/5 text-[#D6D0C4] hover:bg-[#C9A461] hover:text-[#0D0D0F] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDeleteItem(item)}
                        aria-label={`Excluir ${item.name}`}
                        className="menue-interactive-btn p-2 rounded-lg bg-white/5 text-[#A8A29E] hover:text-[#FCA5A5] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CATEGORIAS */}
          {activeTab === 'categorias' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleSaveCategory}
                className="lg:col-span-5 bg-[#16161B] border border-white/10 rounded-xl p-5 space-y-4 self-start"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-2xl text-[#F5F1E8]">
                    {editingCatId ? 'Editar Categoria' : 'Nova Categoria'}
                  </h3>
                  {editingCatId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCatId(null);
                        setCatForm(EMPTY_CAT_FORM);
                      }}
                      className="text-xs text-[#C9A461] hover:underline cursor-pointer"
                    >
                      Cancelar
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-xs text-[#D6D0C4] mb-1">Nome da categoria</label>
                  <input
                    type="text"
                    maxLength={60}
                    required
                    value={catForm.name}
                    onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                    placeholder="Ex.: Carta de Vinhos"
                    className="w-full h-10 px-3 rounded-lg bg-[#0D0D0F] border border-white/15 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#C9A461]"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#D6D0C4] mb-1">Descrição editorial</label>
                  <textarea
                    rows={2}
                    maxLength={180}
                    value={catForm.description}
                    onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                    className="w-full p-3 rounded-lg bg-[#0D0D0F] border border-white/15 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#C9A461] resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 items-center">
                  <div>
                    <label className="block text-xs text-[#D6D0C4] mb-1">Ordem de exibição</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={catForm.sortOrder}
                      onChange={(e) => setCatForm({ ...catForm, sortOrder: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg bg-[#0D0D0F] border border-white/15 text-sm font-mono text-[#F5F1E8] focus:outline-none focus:border-[#C9A461]"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs text-[#D6D0C4] pt-4 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={catForm.active}
                      onChange={(e) => setCatForm({ ...catForm, active: e.target.checked })}
                      className="accent-[#C9A461]"
                    />
                    Visível no cardápio
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="menue-interactive-btn w-full h-11 rounded-xl bg-[#C9A461] text-[#0D0D0F] text-sm font-semibold hover:bg-[#DFC086] cursor-pointer"
                >
                  {editingCatId ? 'Atualizar Categoria' : 'Criar Categoria'}
                </button>
              </form>

              <div className="lg:col-span-7 space-y-3">
                <h3 className="font-display text-2xl text-[#F5F1E8]">
                  Categorias Atuais ({categories.length})
                </h3>
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="p-4 rounded-xl bg-[#16161B] border border-white/10 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#F5F1E8]">
                        {cat.sortOrder}. {cat.name}
                      </p>
                      <p className="text-xs text-[#A8A29E] mt-0.5">{cat.description}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCatId(cat.id);
                          setCatForm({
                            id: cat.id,
                            name: cat.name,
                            description: cat.description,
                            sortOrder: String(cat.sortOrder),
                            active: cat.active,
                          });
                        }}
                        aria-label={`Editar categoria ${cat.name}`}
                        className="menue-interactive-btn p-2 rounded-lg bg-white/5 text-[#D6D0C4] hover:bg-[#C9A461] hover:text-[#0D0D0F] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDeleteCategory(cat)}
                        aria-label={`Excluir categoria ${cat.name}`}
                        className="menue-interactive-btn p-2 rounded-lg bg-white/5 text-[#A8A29E] hover:text-[#FCA5A5] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CONFIGURAÇÕES DA CASA */}
          {activeTab === 'configuracoes' && (
            <form
              onSubmit={handleSaveSettings}
              className="max-w-2xl bg-[#16161B] border border-white/10 rounded-xl p-6 space-y-4"
            >
              <h3 className="font-display text-2xl text-[#F5F1E8]">Configurações da Casa</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#D6D0C4] mb-1">Nome da marca no topo</label>
                  <input
                    type="text"
                    maxLength={60}
                    required
                    value={settingsForm.brandName}
                    onChange={(e) => setSettingsForm({ ...settingsForm, brandName: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg bg-[#0D0D0F] border border-white/15 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#C9A461]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#D6D0C4] mb-1">Horário de funcionamento</label>
                  <input
                    type="text"
                    maxLength={80}
                    value={settingsForm.openingHours}
                    onChange={(e) => setSettingsForm({ ...settingsForm, openingHours: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg bg-[#0D0D0F] border border-white/15 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#C9A461]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#D6D0C4] mb-1">Subtítulo editorial</label>
                <input
                  type="text"
                  maxLength={140}
                  value={settingsForm.tagline}
                  onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg bg-[#0D0D0F] border border-white/15 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#C9A461]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#D6D0C4] mb-1">Mensagem de boas-vindas</label>
                <textarea
                  rows={2}
                  maxLength={280}
                  value={settingsForm.welcomeNote}
                  onChange={(e) => setSettingsForm({ ...settingsForm, welcomeNote: e.target.value })}
                  className="w-full p-3 rounded-lg bg-[#0D0D0F] border border-white/15 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#C9A461] resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#D6D0C4] mb-1">Taxa de serviço (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="25"
                    value={settingsForm.serviceChargePercent}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        serviceChargePercent: Number(e.target.value),
                      })
                    }
                    className="w-full h-10 px-3 rounded-lg bg-[#0D0D0F] border border-white/15 text-sm font-mono text-[#F5F1E8] focus:outline-none focus:border-[#C9A461]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#D6D0C4] mb-1">Quantidade de mesas</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={settingsForm.tableCount}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        tableCount: Number(e.target.value),
                      })
                    }
                    className="w-full h-10 px-3 rounded-lg bg-[#0D0D0F] border border-white/15 text-sm font-mono text-[#F5F1E8] focus:outline-none focus:border-[#C9A461]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#D6D0C4] mb-1">Rede Wi-Fi do salão</label>
                  <input
                    type="text"
                    maxLength={60}
                    value={settingsForm.wifiName}
                    onChange={(e) => setSettingsForm({ ...settingsForm, wifiName: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg bg-[#0D0D0F] border border-white/15 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#C9A461]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#D6D0C4] mb-1">Informação do Wi-Fi</label>
                  <input
                    type="text"
                    maxLength={80}
                    value={settingsForm.wifiNote}
                    onChange={(e) => setSettingsForm({ ...settingsForm, wifiNote: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg bg-[#0D0D0F] border border-white/15 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#C9A461]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="menue-interactive-btn px-6 h-11 rounded-xl bg-[#C9A461] text-[#0D0D0F] text-sm font-semibold hover:bg-[#DFC086] cursor-pointer"
              >
                Salvar Configurações
              </button>
            </form>
          )}

          {/* MANUAL EXPLICATIVO EM PDF */}
          {activeTab === 'manual' && (
            <div className="space-y-6">
              <div className="bg-[#16161B] border border-white/10 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <p className="text-xs tracking-[0.2em] uppercase text-[#C9A461]">
                    Documentação Oficial em PDF
                  </p>
                  <h3 className="font-display text-3xl text-[#F5F1E8]">
                    Manual Completo de Uso do Menuê
                  </h3>
                  <p className="text-sm text-[#A8A29E] leading-relaxed">
                    Guia ilustrativo e detalhado em formato PDF pronto para download, impressão ou envio à equipe do restaurante, cobrindo o fluxo do cliente, pedidos, sino do garçom, gráfico de faturamento e todas as funções do botão Gestão.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => downloadManualPdf(settings)}
                    className="menue-interactive-btn inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#C9A461] text-[#0D0D0F] text-sm font-semibold hover:bg-[#DFC086] active:bg-[#B28C49] cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Baixar Manual (PDF)
                  </button>
                  <button
                    type="button"
                    onClick={handleTogglePdfPreview}
                    className="menue-interactive-btn inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/15 text-sm font-medium text-[#F5F1E8] hover:border-[#C9A461] cursor-pointer"
                  >
                    <FileText className="w-4 h-4" />
                    {pdfPreviewUrl ? 'Ocultar Leitor PDF' : 'Visualizar PDF Aqui'}
                  </button>
                </div>
              </div>

              {pdfPreviewUrl && (
                <div className="rounded-xl overflow-hidden border border-white/15 bg-[#0D0D0F] h-[520px]">
                  <iframe
                    src={pdfPreviewUrl}
                    title="Pré-visualização do Manual Administrativo Menuê em PDF"
                    className="w-full h-full"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  {
                    num: '01.',
                    title: 'Acesso por Nome e Senha de 4 Dígitos',
                    desc: 'Orientações sobre cadastro rápido de clientes e criação de contas de Administrador para liberar o botão Gestão.',
                  },
                  {
                    num: '02.',
                    title: 'Operação do Cardápio e Comanda',
                    desc: 'Como os clientes filtram categorias, leem notas de harmonização, adicionam observações e enviam pedidos à cozinha.',
                  },
                  {
                    num: '03.',
                    title: 'Área de Pedidos do Salão',
                    desc: 'Fluxo público em tempo real das etapas Recebido, Em Preparo, Pronto para Servir e Entregue na Mesa.',
                  },
                  {
                    num: '04.',
                    title: 'Sino Digital do Garçom',
                    desc: 'Acionamento discreto por mesa com motivos rápidos, sinal sonoro e fila de atendimento imediato.',
                  },
                  {
                    num: '05.',
                    title: 'Gestão Completa & Faturamento',
                    desc: 'Gráfico diário, semanal, mensal e anual, edição de preços, pausar itens esgotados, categorias e taxa de serviço.',
                  },
                  {
                    num: '06.',
                    title: 'Implantação por QR Code e ProboHub',
                    desc: 'Boas práticas para uso em iPhone, Android e computadores via link público sem lojas de aplicativos.',
                  },
                ].map((chapter) => (
                  <div
                    key={chapter.num}
                    className="bg-[#16161B] border border-white/10 rounded-xl p-5 space-y-2"
                  >
                    <p className="font-mono text-xs text-[#C9A461]">{chapter.num}</p>
                    <h4 className="font-display text-xl text-[#F5F1E8]">{chapter.title}</h4>
                    <p className="text-xs text-[#A8A29E] leading-relaxed">{chapter.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

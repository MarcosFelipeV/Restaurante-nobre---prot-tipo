import { useState } from 'react';
import { Check, ChefHat, Clock, UtensilsCrossed } from 'lucide-react';
import { formatBRL } from '../data/seedData';
import type { AccountSession, OrderRecord, OrderStatus } from '../types';

interface LiveOrdersSectionProps {
  orders: OrderRecord[];
  session: AccountSession | null;
  onAdvanceStatus: (orderId: string, nextStatus: OrderStatus) => Promise<void>;
}

const STATUS_META: Record<
  OrderStatus,
  { label: string; step: number; textClass: string; barClass: string }
> = {
  recebido: {
    label: 'Recebido pela cozinha',
    step: 1,
    textClass: 'text-[#DFC086]',
    barClass: 'bg-[#C9A461]',
  },
  preparo: {
    label: 'Em preparo',
    step: 2,
    textClass: 'text-[#F5C16C]',
    barClass: 'bg-[#E5A94D]',
  },
  pronto: {
    label: 'Pronto para servir',
    step: 3,
    textClass: 'text-[#86EFAC]',
    barClass: 'bg-[#4ADE80]',
  },
  entregue: {
    label: 'Entregue na mesa',
    step: 4,
    textClass: 'text-[#A8A29E]',
    barClass: 'bg-[#78716C]',
  },
  cancelado: {
    label: 'Cancelado',
    step: 0,
    textClass: 'text-[#FCA5A5]',
    barClass: 'bg-[#EF4444]',
  },
};

function formatOrderTime(order: OrderRecord): string {
  const date = order.createdAt?.toDate ? order.createdAt.toDate() : null;
  if (!date) return 'Agora';
  return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export function LiveOrdersSection({
  orders,
  session,
  onAdvanceStatus,
}: LiveOrdersSectionProps) {
  const [filter, setFilter] = useState<'todos' | 'andamento' | 'prontos' | 'entregues'>('todos');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filteredOrders = orders.filter((order) => {
    if (filter === 'andamento') return order.status === 'recebido' || order.status === 'preparo';
    if (filter === 'prontos') return order.status === 'pronto';
    if (filter === 'entregues') return order.status === 'entregue';
    return order.status !== 'cancelado';
  });

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setBusyId(orderId);
    try {
      await onAdvanceStatus(orderId, nextStatus);
    } finally {
      setBusyId(null);
    }
  };

  const nextActionFor = (status: OrderStatus): { label: string; next: OrderStatus } | null => {
    if (status === 'recebido') return { label: 'Iniciar Preparo', next: 'preparo' };
    if (status === 'preparo') return { label: 'Marcar Pronto', next: 'pronto' };
    if (status === 'pronto') return { label: 'Confirmar Entrega', next: 'entregue' };
    return null;
  };

  return (
    <section id="pedidos-ao-vivo" className="py-20 sm:py-24 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs tracking-[0.22em] uppercase text-[#C9A461] mb-2">
              Transparência em Tempo Real
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#F5F1E8] text-balance">
              Área de Pedidos do Salão
            </h2>
            <p className="text-sm sm:text-base text-[#A8A29E] mt-3 leading-relaxed">
              Todos os pedidos realizados pelos clientes são exibidos ao vivo para acompanhamento imediato da mesa e da brigada de salão.
            </p>
          </div>

          <div
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#141418] border border-white/10 self-start lg:self-auto overflow-x-auto max-w-full"
            role="tablist"
            aria-label="Filtrar pedidos por status"
          >
            {[
              { id: 'todos', label: 'Todos' },
              { id: 'andamento', label: 'Em preparo' },
              { id: 'prontos', label: 'Prontos' },
              { id: 'entregues', label: 'Entregues' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                onClick={() => setFilter(tab.id as typeof filter)}
                className={`menue-interactive-btn px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab.id
                    ? 'bg-[#C9A461] text-[#0D0D0F]'
                    : 'text-[#A8A29E] hover:text-[#F5F1E8]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="bg-[#141418] border border-white/10 rounded-2xl p-10 sm:p-14 text-center space-y-3">
            <UtensilsCrossed className="w-9 h-9 text-[#C9A461]/55 mx-auto" />
            <h3 className="font-display text-2xl text-[#F5F1E8]">Nenhum pedido nesta visualização</h3>
            <p className="text-sm text-[#A8A29E] max-w-md mx-auto">
              Assim que um cliente enviar um pedido pelo cardápio, o cartão aparecerá instantaneamente aqui com acompanhamento etapa por etapa.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredOrders.map((order) => {
              const meta = STATUS_META[order.status] || STATUS_META.recebido;
              const adminNext = session?.role === 'admin' ? nextActionFor(order.status) : null;
              const isOwnOrder = session?.id === order.accountId;

              return (
                <article
                  key={order.id}
                  className="bg-[#141418] border border-white/10 rounded-2xl p-6 flex flex-col justify-between gap-5 hover:border-[#C9A461]/40 transition-colors"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 text-xs text-[#A8A29E]">
                          <span className="font-mono text-[#C9A461] font-medium tabular-nums">
                            {order.orderNumber}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatOrderTime(order)}</span>
                          {isOwnOrder && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#F5F1E8] font-medium">Seu pedido</span>
                            </>
                          )}
                        </div>
                        <h3 className="font-display text-2xl font-semibold text-[#F5F1E8] mt-1">
                          {order.tableNumber}
                        </h3>
                        <p className="text-xs text-[#A8A29E] mt-0.5">Cliente: {order.customerName}</p>
                      </div>

                      <span className="font-mono text-sm font-medium text-[#F5F1E8] tabular-nums shrink-0">
                        {formatBRL(order.total)}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className={`font-medium inline-flex items-center gap-1.5 ${meta.textClass}`}>
                          {order.status === 'preparo' ? (
                            <ChefHat className="w-3.5 h-3.5" />
                          ) : order.status === 'entregue' || order.status === 'pronto' ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                          {meta.label}
                        </span>
                        <span className="font-mono text-[#A8A29E] tabular-nums">
                          {meta.step}/4
                        </span>
                      </div>

                      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
                        {[1, 2, 3, 4].map((stage) => (
                          <div
                            key={stage}
                            className={`h-1.5 rounded-full transition-colors ${
                              stage <= meta.step ? meta.barClass : 'bg-white/10'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <ul className="space-y-2 pt-3 border-t border-white/10 text-sm">
                      {order.items.map((line, i) => (
                        <li key={`${line.itemId}-${i}`} className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <span className="text-[#C9A461] font-mono text-xs mr-2 tabular-nums">
                              {line.quantity}×
                            </span>
                            <span className="text-[#E6E0D6]">{line.name}</span>
                            {line.notes && (
                              <p className="text-xs text-[#A8A29E] mt-0.5 pl-6">{line.notes}</p>
                            )}
                          </div>
                          <span className="font-mono text-xs text-[#A8A29E] tabular-nums shrink-0">
                            {formatBRL(line.unitPrice * line.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {order.notes && (
                      <p className="text-xs text-[#A8A29E] pt-2 border-t border-white/5 italic">
                        Obs.: {order.notes}
                      </p>
                    )}
                  </div>

                  {adminNext && (
                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() => handleStatusChange(order.id, adminNext.next)}
                      className="menue-interactive-btn w-full py-2.5 px-4 rounded-xl bg-[#1F1F26] border border-[#C9A461]/40 text-xs font-semibold text-[#F5F1E8] hover:bg-[#C9A461] hover:text-[#0D0D0F] disabled:opacity-50 cursor-pointer"
                    >
                      {busyId === order.id ? 'Atualizando...' : adminNext.label}
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

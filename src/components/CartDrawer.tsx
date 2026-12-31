import { useState } from 'react';
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { formatBRL } from '../data/seedData';
import type { AccountSession, CartEntry, RestaurantSettings } from '../types';

interface CartDrawerProps {
  isOpen: boolean;
  entries: CartEntry[];
  settings: RestaurantSettings;
  session: AccountSession | null;
  selectedTable: string;
  onSelectTable: (table: string) => void;
  onUpdateQuantity: (index: number, delta: number) => void;
  onRemoveEntry: (index: number) => void;
  onSubmitOrder: (tableNumber: string, orderNotes: string) => Promise<string | null>;
  onRequireAuth: (message: string) => void;
  onClose: () => void;
}

export function CartDrawer({
  isOpen,
  entries,
  settings,
  session,
  selectedTable,
  onSelectTable,
  onUpdateQuantity,
  onRemoveEntry,
  onSubmitOrder,
  onRequireAuth,
  onClose,
}: CartDrawerProps) {
  const [orderNotes, setOrderNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedCode, setConfirmedCode] = useState<string | null>(null);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const subtotal = entries.reduce((sum, entry) => sum + entry.item.price * entry.quantity, 0);
  const serviceFee = Number(((subtotal * settings.serviceChargePercent) / 100).toFixed(2));
  const total = subtotal + serviceFee;

  const tableOptions = [
    ...Array.from({ length: Math.max(1, settings.tableCount) }, (_, idx) =>
      `Mesa ${String(idx + 1).padStart(2, '0')}`
    ),
    'Balcão Gourmet',
    'Sala Privativa',
  ];

  const handleCheckout = async () => {
    setError('');
    if (!session) {
      onRequireAuth('Faça login com seu primeiro e último nome e senha de 4 dígitos para enviar seu pedido.');
      return;
    }
    if (entries.length === 0) return;

    setSubmitting(true);
    try {
      const code = await onSubmitOrder(selectedTable, orderNotes.trim());
      if (code) {
        setConfirmedCode(code);
        setOrderNotes('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível enviar o pedido.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Sua Comanda">
      <div className="w-full max-w-md bg-[#131317] border-l border-white/10 h-full flex flex-col shadow-2xl">
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#F5F1E8]">Sua Comanda</h2>
            <p className="text-xs text-[#A8A29E] mt-0.5">
              {session ? `Atendimento para ${session.fullName}` : 'Selecione seus pratos e confirme a mesa'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmedCode(null);
              onClose();
            }}
            aria-label="Fechar comanda"
            className="menue-interactive-btn w-10 h-10 rounded-lg flex items-center justify-center text-[#A8A29E] hover:bg-white/10 hover:text-[#F5F1E8] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {confirmedCode ? (
            <div className="py-10 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-[#C9A461]/15 text-[#C9A461] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <p className="text-xs tracking-[0.2em] uppercase text-[#C9A461]">Pedido confirmado</p>
                <h3 className="font-display text-3xl font-semibold text-[#F5F1E8] font-mono tabular-nums">
                  {confirmedCode}
                </h3>
                <p className="text-sm text-[#A8A29E] max-w-xs mx-auto leading-relaxed">
                  Seu pedido foi enviado à cozinha para {selectedTable} e já aparece no painel de Pedidos ao Vivo.
                </p>
              </div>
              <div className="pt-2 flex flex-col gap-2.5">
                <a
                  href="#pedidos-ao-vivo"
                  onClick={() => {
                    setConfirmedCode(null);
                    onClose();
                  }}
                  className="menue-interactive-btn w-full py-3 px-4 rounded-xl bg-[#C9A461] text-[#0D0D0F] text-sm font-semibold hover:bg-[#DFC086] text-center"
                >
                  Acompanhar em Pedidos ao Vivo
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedCode(null);
                    onClose();
                  }}
                  className="menue-interactive-btn w-full py-2.5 px-4 rounded-xl border border-white/15 text-sm text-[#D6D0C4] hover:border-[#C9A461] hover:text-[#F5F1E8] cursor-pointer"
                >
                  Continuar explorando o cardápio
                </button>
              </div>
            </div>
          ) : entries.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingBag className="w-10 h-10 text-[#C9A461]/45 mx-auto" />
              <p className="font-display text-2xl text-[#F5F1E8]">Sua comanda está vazia</p>
              <p className="text-sm text-[#A8A29E] max-w-xs mx-auto">
                Escolha pratos, sobremesas ou coquetéis no cardápio para enviar seu pedido diretamente à cozinha.
              </p>
            </div>
          ) : (
            <>
              <div>
                <label htmlFor="comanda-table" className="block text-xs font-medium text-[#D6D0C4] mb-1.5">
                  Mesa ou local de entrega
                </label>
                <select
                  id="comanda-table"
                  value={selectedTable}
                  onChange={(e) => onSelectTable(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg bg-[#0D0D0F] border border-white/15 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#C9A461]"
                >
                  {tableOptions.map((table) => (
                    <option key={table} value={table} className="bg-[#131317]">
                      {table}
                    </option>
                  ))}
                </select>
              </div>

              <div className="divide-y divide-white/10">
                {entries.map((entry, index) => (
                  <div key={`${entry.item.id}-${index}`} className="py-4 first:pt-0 flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#F5F1E8]">{entry.item.name}</p>
                      <p className="text-xs font-mono text-[#C9A461] mt-0.5 tabular-nums">
                        {formatBRL(entry.item.price)} un.
                      </p>
                      {entry.notes && (
                        <p className="text-xs text-[#A8A29E] mt-1.5 italic">Obs.: {entry.notes}</p>
                      )}
                      <div className="mt-3 inline-flex items-center gap-1 bg-[#0D0D0F] border border-white/10 rounded-lg p-0.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(index, -1)}
                          aria-label={`Diminuir ${entry.item.name}`}
                          className="menue-interactive-btn w-8 h-8 rounded flex items-center justify-center text-[#D6D0C4] hover:bg-[#C9A461] hover:text-[#0D0D0F] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-7 text-center font-mono text-xs tabular-nums">
                          {entry.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(index, 1)}
                          aria-label={`Aumentar ${entry.item.name}`}
                          className="menue-interactive-btn w-8 h-8 rounded flex items-center justify-center text-[#D6D0C4] hover:bg-[#C9A461] hover:text-[#0D0D0F] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <span className="font-mono text-sm font-medium text-[#F5F1E8] tabular-nums">
                        {formatBRL(entry.item.price * entry.quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveEntry(index)}
                        aria-label={`Remover ${entry.item.name}`}
                        className="menue-interactive-btn p-2 rounded-lg text-[#A8A29E] hover:text-[#FCA5A5] hover:bg-white/5 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <label htmlFor="comanda-notes" className="block text-xs font-medium text-[#D6D0C4] mb-1.5">
                  Observações gerais do pedido (opcional)
                </label>
                <textarea
                  id="comanda-notes"
                  rows={2}
                  maxLength={240}
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Ex.: servir entradas e bebidas juntas, comemoração de aniversário..."
                  className="w-full rounded-lg bg-[#0D0D0F] border border-white/15 px-3.5 py-2.5 text-sm text-[#F5F1E8] placeholder:text-[#6B6660] focus:outline-none focus:border-[#C9A461] resize-none"
                />
              </div>
            </>
          )}
        </div>

        {!confirmedCode && entries.length > 0 && (
          <div className="px-6 py-5 border-t border-white/10 bg-[#0F0F13] space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#A8A29E]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatBRL(subtotal)}</span>
              </div>
              {settings.serviceChargePercent > 0 && (
                <div className="flex justify-between text-[#A8A29E]">
                  <span>Serviço de salão ({settings.serviceChargePercent}%)</span>
                  <span className="font-mono tabular-nums">{formatBRL(serviceFee)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-semibold text-[#F5F1E8] pt-2 border-t border-white/10">
                <span>Total estimado</span>
                <span className="font-mono text-[#C9A461] tabular-nums">{formatBRL(total)}</span>
              </div>
            </div>

            {error && (
              <p role="alert" className="text-xs text-[#FCA5A5]">
                {error}
              </p>
            )}

            <button
              type="button"
              disabled={submitting}
              onClick={handleCheckout}
              className="menue-interactive-btn w-full h-12 rounded-xl bg-[#C9A461] text-[#0D0D0F] text-sm font-semibold hover:bg-[#DFC086] active:bg-[#B28C49] disabled:opacity-50 cursor-pointer"
            >
              {submitting
                ? 'Enviando pedido à cozinha...'
                : session
                  ? 'Enviar Pedido para a Cozinha'
                  : 'Entrar e Enviar Pedido'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

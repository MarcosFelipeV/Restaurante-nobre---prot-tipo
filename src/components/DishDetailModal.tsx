import { useState } from 'react';
import { Clock, Minus, Plus, Wine, X } from 'lucide-react';
import { formatBRL } from '../data/seedData';
import type { MenuItem } from '../types';
import { DishMedia } from './DishMedia';

interface DishDetailModalProps {
  item: MenuItem | null;
  categoryName: string;
  onClose: () => void;
  onAddToCart: (item: MenuItem, quantity: number, notes: string) => void;
}

export function DishDetailModal({
  item,
  categoryName,
  onClose,
  onAddToCart,
}: DishDetailModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');

  if (!item) return null;

  const handleAdd = () => {
    onAddToCart(item, quantity, notes.trim());
    setQuantity(1);
    setNotes('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dish-detail-title"
    >
      <div className="relative w-full max-w-3xl bg-[#141418] border border-white/10 rounded-2xl overflow-hidden shadow-2xl my-auto grid grid-cols-1 md:grid-cols-2">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar detalhes do prato"
          className="menue-interactive-btn absolute top-4 right-4 z-10 w-10 h-10 rounded-lg bg-[#0D0D0F]/80 border border-white/15 flex items-center justify-center text-[#F5F1E8] hover:bg-[#C9A461] hover:text-[#0D0D0F] hover:border-[#C9A461] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="group h-full min-h-[260px] md:min-h-[420px]">
          <DishMedia
            src={item.imageUrl}
            alt={item.name}
            title={item.name}
            subtitle={categoryName}
            className="w-full h-full"
          />
        </div>

        <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#C9A461]">
              <span>{categoryName}</span>
              {item.prepTime && (
                <>
                  <span aria-hidden="true" className="text-white/25">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#A8A29E]">
                    <Clock className="w-3.5 h-3.5" />
                    {item.prepTime}
                  </span>
                </>
              )}
              {item.dietaryTag && (
                <>
                  <span aria-hidden="true" className="text-white/25">
                    ·
                  </span>
                  <span className="text-[#D6D0C4]">{item.dietaryTag}</span>
                </>
              )}
            </div>

            <div>
              <h2
                id="dish-detail-title"
                className="font-display text-3xl font-semibold text-[#F5F1E8] leading-tight text-balance"
              >
                {item.name}
              </h2>
              <p className="mt-2 font-mono text-xl font-medium text-[#C9A461] tabular-nums">
                {formatBRL(item.price)}
              </p>
            </div>

            <p className="text-sm text-[#C7C1B8] leading-relaxed">{item.description}</p>

            {item.pairingNote && (
              <div className="pt-3 border-t border-white/10 flex items-start gap-2.5 text-xs text-[#A8A29E]">
                <Wine className="w-4 h-4 text-[#C9A461] shrink-0 mt-0.5" />
                <div>
                  <span className="text-[#D6D0C4] font-medium">Harmonização sugerida: </span>
                  <span>{item.pairingNote}</span>
                </div>
              </div>
            )}

            <div className="pt-1">
              <label htmlFor="dish-notes" className="block text-xs font-medium text-[#D6D0C4] mb-1.5">
                Observações para a cozinha (opcional)
              </label>
              <textarea
                id="dish-notes"
                rows={2}
                maxLength={120}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex.: ponto da carne mal passado, sem cebola, molho à parte..."
                className="w-full rounded-lg bg-[#0D0D0F] border border-white/15 px-3.5 py-2.5 text-sm text-[#F5F1E8] placeholder:text-[#6B6660] focus:outline-none focus:border-[#C9A461] resize-none"
              />
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-white/10">
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs text-[#A8A29E]">Quantidade</span>
              <div className="inline-flex items-center gap-1 bg-[#0D0D0F] border border-white/15 rounded-lg p-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Diminuir quantidade"
                  className="menue-interactive-btn w-9 h-9 rounded-md flex items-center justify-center text-[#F5F1E8] hover:bg-[#C9A461] hover:text-[#0D0D0F] cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center font-mono text-sm font-medium tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  aria-label="Aumentar quantidade"
                  className="menue-interactive-btn w-9 h-9 rounded-md flex items-center justify-center text-[#F5F1E8] hover:bg-[#C9A461] hover:text-[#0D0D0F] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={!item.available}
              onClick={handleAdd}
              className="menue-interactive-btn w-full h-12 rounded-xl bg-[#C9A461] text-[#0D0D0F] text-sm font-semibold hover:bg-[#DFC086] active:bg-[#B28C49] disabled:opacity-40 cursor-pointer"
            >
              {item.available
                ? `Adicionar à Comanda · ${formatBRL(item.price * quantity)}`
                : 'Indisponível no momento'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

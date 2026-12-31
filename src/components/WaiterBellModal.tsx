import { useState } from 'react';
import { BellRing, CheckCircle2, X } from 'lucide-react';
import { playWaiterBellChime, WAITER_REASONS } from '../data/seedData';
import type { AccountSession, RestaurantSettings, WaiterCallRecord } from '../types';

interface WaiterBellModalProps {
  isOpen: boolean;
  settings: RestaurantSettings;
  session: AccountSession | null;
  selectedTable: string;
  recentCalls: WaiterCallRecord[];
  onSelectTable: (table: string) => void;
  onTriggerCall: (tableNumber: string, reason: string, details: string) => Promise<void>;
  onRequireAuth: (message: string) => void;
  onClose: () => void;
}

export function WaiterBellModal({
  isOpen,
  settings,
  session,
  selectedTable,
  recentCalls,
  onSelectTable,
  onTriggerCall,
  onRequireAuth,
  onClose,
}: WaiterBellModalProps) {
  const [reason, setReason] = useState<string>(WAITER_REASONS[0]);
  const [details, setDetails] = useState('');
  const [sending, setSending] = useState(false);
  const [sentMessage, setSentMessage] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const tableOptions = [
    ...Array.from({ length: Math.max(1, settings.tableCount) }, (_, idx) =>
      `Mesa ${String(idx + 1).padStart(2, '0')}`
    ),
    'Balcão Gourmet',
    'Sala Privativa',
  ];

  const myActiveCalls = session
    ? recentCalls.filter((c) => c.accountId === session.id && c.status === 'pendente')
    : [];

  const handleRing = async () => {
    setError('');
    if (!session) {
      onRequireAuth('Identifique-se com seu primeiro e último nome e senha de 4 dígitos para acionar o sino do garçom.');
      return;
    }

    setSending(true);
    try {
      await onTriggerCall(selectedTable, reason, details.trim());
      playWaiterBellChime();
      setSentMessage(`Chamado enviado para ${selectedTable}. Nossa equipe já está a caminho.`);
      setDetails('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível acionar o garçom.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="waiter-bell-title"
    >
      <div className="relative w-full max-w-lg bg-[#141418] border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl my-auto">
        <button
          type="button"
          onClick={() => {
            setSentMessage('');
            onClose();
          }}
          aria-label="Fechar sino do garçom"
          className="menue-interactive-btn absolute top-5 right-5 w-10 h-10 rounded-lg flex items-center justify-center text-[#A8A29E] hover:bg-white/10 hover:text-[#F5F1E8] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-start gap-4 mb-6 pr-8">
          <div className="w-12 h-12 rounded-xl bg-[#C9A461]/15 border border-[#C9A461]/30 flex items-center justify-center text-[#C9A461] shrink-0">
            <BellRing className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-[#C9A461]">Serviço de Salão</p>
            <h2 id="waiter-bell-title" className="font-display text-3xl font-semibold text-[#F5F1E8]">
              Sino do Garçom
            </h2>
            <p className="text-sm text-[#A8A29E] mt-1">
              Acione nossa brigada discretamente sem precisar levantar a mão.
            </p>
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <label htmlFor="bell-table" className="block text-xs font-medium text-[#D6D0C4] mb-1.5">
              Qual é a sua mesa?
            </label>
            <select
              id="bell-table"
              value={selectedTable}
              onChange={(e) => onSelectTable(e.target.value)}
              className="w-full h-11 px-3.5 rounded-lg bg-[#0D0D0F] border border-white/15 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#C9A461]"
            >
              {tableOptions.map((table) => (
                <option key={table} value={table} className="bg-[#141418]">
                  {table}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#D6D0C4] mb-2">
              Como podemos ajudar agora?
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {WAITER_REASONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => {
                    setReason(option);
                    setSentMessage('');
                  }}
                  className={`menue-interactive-btn text-left px-3.5 py-2.5 rounded-lg border text-sm cursor-pointer ${
                    reason === option
                      ? 'bg-[#C9A461] text-[#0D0D0F] border-[#C9A461] font-semibold'
                      : 'bg-[#0D0D0F] text-[#D6D0C4] border-white/10 hover:border-[#C9A461]/60 hover:text-[#F5F1E8]'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="bell-details" className="block text-xs font-medium text-[#D6D0C4] mb-1.5">
              Recado breve para o garçom (opcional)
            </label>
            <input
              id="bell-details"
              type="text"
              maxLength={200}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Ex.: trazer maquininha de cartão, 2 taças adicionais..."
              className="w-full h-11 px-3.5 rounded-lg bg-[#0D0D0F] border border-white/15 text-sm text-[#F5F1E8] placeholder:text-[#6B6660] focus:outline-none focus:border-[#C9A461]"
            />
          </div>

          {sentMessage && (
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#C9A461]/12 border border-[#C9A461]/35 text-sm text-[#F5F1E8]">
              <CheckCircle2 className="w-5 h-5 text-[#C9A461] shrink-0 mt-0.5" />
              <span>{sentMessage}</span>
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs text-[#FCA5A5]">
              {error}
            </p>
          )}

          <button
            type="button"
            disabled={sending}
            onClick={handleRing}
            className="menue-interactive-btn w-full h-12 rounded-xl bg-[#C9A461] text-[#0D0D0F] text-sm font-semibold hover:bg-[#DFC086] active:bg-[#B28C49] disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <BellRing className="w-4 h-4" />
            {sending
              ? 'Acionando equipe...'
              : session
                ? `Tocar Sino para ${selectedTable}`
                : 'Entrar e Acionar Garçom'}
          </button>

          {myActiveCalls.length > 0 && (
            <div className="pt-4 border-t border-white/10 space-y-2">
              <p className="text-xs text-[#A8A29E]">Seus chamados em andamento</p>
              {myActiveCalls.map((call) => (
                <div
                  key={call.id}
                  className="flex items-center justify-between text-xs py-2 px-3 rounded-lg bg-[#0D0D0F] border border-white/10"
                >
                  <span className="text-[#F5F1E8]">
                    {call.tableNumber} · {call.reason}
                  </span>
                  <span className="text-[#C9A461] font-medium">A caminho</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

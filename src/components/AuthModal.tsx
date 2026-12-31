import React, { useEffect, useState } from 'react';
import { Delete, ShieldCheck, User, X } from 'lucide-react';
import { loginAccount, registerAccount } from '../services/menueService';
import type { AccountSession, UserRole } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'login' | 'register';
  contextMessage?: string;
  onClose: () => void;
  onAuthenticated: (session: AccountSession) => void;
}

export function AuthModal({
  isOpen,
  initialMode = 'login',
  contextMessage,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [pin, setPin] = useState('');
  const [role, setRole] = useState<UserRole>('cliente');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const handleDigit = (digit: string) => {
    setError('');
    if (pin.length < 4) {
      setPin((prev) => prev + digit);
    }
  };

  const handleBackspace = () => {
    setError('');
    setPin((prev) => prev.slice(0, -1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!firstName.trim() || !lastName.trim()) {
      setError('Preencha seu primeiro e último nome.');
      return;
    }
    if (!/^\d{4}$/.test(pin)) {
      setError('Informe exatamente 4 dígitos numéricos para a senha.');
      return;
    }

    setLoading(true);
    try {
      const session =
        mode === 'login'
          ? await loginAccount({ firstName, lastName, pin })
          : await registerAccount({ firstName, lastName, pin, role });
      onAuthenticated(session);
      setPin('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível validar seu acesso.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative w-full max-w-md bg-[#141418] border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl my-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar janela de acesso"
          className="menue-interactive-btn absolute top-5 right-5 w-10 h-10 rounded-lg flex items-center justify-center text-[#A8A29E] hover:text-[#F5F1E8] hover:bg-white/10 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-6 pr-8">
          <p className="text-xs tracking-[0.2em] uppercase text-[#C9A461] mb-1.5">
            Acesso Exclusivo Menuê
          </p>
          <h2 id="auth-modal-title" className="font-display text-3xl font-semibold text-[#F5F1E8]">
            {mode === 'login' ? 'Entrar na sua mesa' : 'Criar acesso rápido'}
          </h2>
          <p className="text-sm text-[#A8A29E] mt-1.5 leading-relaxed">
            {contextMessage ||
              'Identifique-se apenas com seu primeiro nome, último nome e uma senha livre de 4 dígitos.'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0D0D0F] border border-white/10 mb-6">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`menue-interactive-btn py-2.5 px-3 text-sm font-medium rounded-lg whitespace-nowrap cursor-pointer ${
              mode === 'login'
                ? 'bg-[#C9A461] text-[#0D0D0F] shadow-sm'
                : 'text-[#A8A29E] hover:text-[#F5F1E8]'
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`menue-interactive-btn py-2.5 px-3 text-sm font-medium rounded-lg whitespace-nowrap cursor-pointer ${
              mode === 'register'
                ? 'bg-[#C9A461] text-[#0D0D0F] shadow-sm'
                : 'text-[#A8A29E] hover:text-[#F5F1E8]'
            }`}
          >
            Cadastrar
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="menue-first-name" className="block text-xs font-medium text-[#D6D0C4] mb-1.5">
                Primeiro Nome
              </label>
              <input
                id="menue-first-name"
                type="text"
                maxLength={40}
                autoComplete="given-name"
                value={firstName}
                onChange={(e) => {
                  setFirstName(e.target.value);
                  setError('');
                }}
                placeholder="Ex.: Mariana"
                className="w-full h-11 px-3.5 rounded-lg bg-[#0D0D0F] border border-white/15 text-sm text-[#F5F1E8] placeholder:text-[#6B6660] focus:outline-none focus:border-[#C9A461] transition-colors"
                required
              />
            </div>
            <div>
              <label htmlFor="menue-last-name" className="block text-xs font-medium text-[#D6D0C4] mb-1.5">
                Último Nome
              </label>
              <input
                id="menue-last-name"
                type="text"
                maxLength={40}
                autoComplete="family-name"
                value={lastName}
                onChange={(e) => {
                  setLastName(e.target.value);
                  setError('');
                }}
                placeholder="Ex.: Alencar"
                className="w-full h-11 px-3.5 rounded-lg bg-[#0D0D0F] border border-white/15 text-sm text-[#F5F1E8] placeholder:text-[#6B6660] focus:outline-none focus:border-[#C9A461] transition-colors"
                required
              />
            </div>
          </div>

          {mode === 'register' && (
            <div>
              <span className="block text-xs font-medium text-[#D6D0C4] mb-1.5">
                Perfil de acesso
              </span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('cliente')}
                  className={`menue-interactive-btn flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border text-sm font-medium cursor-pointer ${
                    role === 'cliente'
                      ? 'bg-[#C9A461]/15 border-[#C9A461] text-[#F5F1E8]'
                      : 'bg-[#0D0D0F] border-white/10 text-[#A8A29E] hover:border-white/25 hover:text-[#F5F1E8]'
                  }`}
                >
                  <User className="w-4 h-4 text-[#C9A461]" />
                  Cliente
                </button>
                <button
                  type="button"
                  onClick={() => setRole('admin')}
                  className={`menue-interactive-btn flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border text-sm font-medium cursor-pointer ${
                    role === 'admin'
                      ? 'bg-[#C9A461]/15 border-[#C9A461] text-[#F5F1E8]'
                      : 'bg-[#0D0D0F] border-white/10 text-[#A8A29E] hover:border-white/25 hover:text-[#F5F1E8]'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 text-[#C9A461]" />
                  Administrador
                </button>
              </div>
              {role === 'admin' && (
                <p className="text-xs text-[#C9A461] mt-2 leading-relaxed">
                  O perfil Administrador libera o botão Gestão no topo para gerenciar cardápio, pedidos, chamados, faturamento e o manual em PDF.
                </p>
              )}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="menue-pin" className="text-xs font-medium text-[#D6D0C4]">
                Senha livre de 4 dígitos
              </label>
              <span className="text-xs text-[#A8A29E] font-mono tabular-nums">{pin.length}/4</span>
            </div>

            <input
              id="menue-pin"
              type="password"
              inputMode="numeric"
              pattern="\d{4}"
              maxLength={4}
              value={pin}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                setPin(digits);
                setError('');
              }}
              placeholder="••••"
              className="w-full h-12 px-4 rounded-lg bg-[#0D0D0F] border border-white/15 text-center font-mono text-2xl tracking-[0.75em] text-[#F5F1E8] placeholder:text-[#4B4742] focus:outline-none focus:border-[#C9A461] transition-colors"
              required
            />

            <div className="grid grid-cols-5 gap-2 mt-3" aria-label="Teclado numérico de 4 dígitos">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleDigit(digit)}
                  className="menue-interactive-btn h-10 rounded-lg bg-[#1C1C22] border border-white/10 text-sm font-mono font-medium text-[#F5F1E8] hover:bg-[#C9A461] hover:text-[#0D0D0F] hover:border-[#C9A461] active:bg-[#DFC086] cursor-pointer"
                >
                  {digit}
                </button>
              ))}
            </div>
            <div className="flex justify-end mt-2">
              <button
                type="button"
                onClick={handleBackspace}
                className="menue-interactive-btn inline-flex items-center gap-1.5 text-xs text-[#A8A29E] hover:text-[#F5F1E8] py-1 px-2 rounded cursor-pointer"
              >
                <Delete className="w-3.5 h-3.5" />
                Apagar dígito
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="text-xs text-[#FCA5A5] bg-[#7F1D1D]/25 border border-[#EF4444]/30 rounded-lg px-3.5 py-2.5"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="menue-interactive-btn w-full h-12 rounded-xl bg-[#C9A461] text-[#0D0D0F] text-sm font-semibold hover:bg-[#DFC086] active:bg-[#B08A47] disabled:opacity-50 cursor-pointer"
          >
            {loading
              ? 'Validando acesso...'
              : mode === 'login'
                ? 'Entrar no Menuê'
                : role === 'admin'
                  ? 'Cadastrar como Administrador'
                  : 'Concluir Cadastro'}
          </button>
        </form>
      </div>
    </div>
  );
}

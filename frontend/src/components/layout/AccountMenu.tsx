import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';

import type { ApiUser } from '../../types';
import { roleLabels } from '../../shared/account';

export function AccountMenu({
  user,
  onLogout,
  onOpen,
  compact = false,
}: {
  user: ApiUser;
  onLogout: () => Promise<void>;
  onOpen?: () => void;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const pending = useRef(false);
  const id = useId();
  const firstName = user.nome.trim().split(/\s+/)[0] || user.nome;
  const canOpenPanel = user.papel === 'ADMIN' || user.papel === 'SUPER_ADMIN';

  useEffect(() => {
    if (!open) return;
    function pointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    function keyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener('pointerdown', pointerDown);
    document.addEventListener('keydown', keyDown);
    return () => {
      document.removeEventListener('pointerdown', pointerDown);
      document.removeEventListener('keydown', keyDown);
    };
  }, [open]);

  async function signOut() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError(null);
    try {
      await onLogout();
      setOpen(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível sair. Tente novamente.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <div ref={root} className="relative shrink-0">
      <button
        ref={trigger}
        type="button"
        aria-label={`Conta de ${user.nome}`}
        aria-expanded={open}
        aria-controls={id}
        title={`${user.nome} · ${roleLabels[user.papel]}`}
        onClick={() => {
          if (!open) onOpen?.();
          setOpen((value) => !value);
        }}
        className={`flex items-center rounded-lg border border-slate-300 text-slate-800 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple ${compact ? 'h-10 w-10 justify-center' : 'gap-2 px-3 py-1.5'}`}
      >
        {compact ? (
          <span className="font-semibold text-brand-purple" aria-hidden="true">
            {firstName.slice(0, 1).toLocaleUpperCase('pt-BR')}
          </span>
        ) : (
          <>
            <span className="min-w-0 text-left">
              <span className="block max-w-28 truncate text-sm font-semibold">{firstName}</span>
              <span className="block text-[11px] text-slate-500">{roleLabels[user.papel]}</span>
            </span>
            <span aria-hidden="true" className="text-xs text-slate-500">
              ▾
            </span>
          </>
        )}
      </button>
      {open && (
        <section
          id={id}
          aria-label="Minha conta"
          className="absolute right-0 top-full z-40 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-4 text-slate-900 shadow-lg"
        >
          <p className="break-words text-sm font-semibold">{user.nome}</p>
          <p className="mt-1 break-all text-xs text-slate-500">{user.email}</p>
          <p className="mt-2 text-xs font-medium text-brand-purple">{roleLabels[user.papel]}</p>
          <div className="mt-3 space-y-1 border-t border-slate-100 pt-3">
            {canOpenPanel && (
              <Link
                to="/admin"
                onClick={() => setOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm font-semibold text-brand-purple hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-brand-purple"
              >
                Painel administrativo
              </Link>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => void signOut()}
              className="w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-brand-purple"
            >
              {busy ? 'Saindo...' : 'Sair'}
            </button>
          </div>
          {error && (
            <p role="alert" className="mt-3 text-xs text-rose-700">
              {error}
            </p>
          )}
        </section>
      )}
    </div>
  );
}

import { useRef, useState, type SubmitEvent } from 'react';
import { Link } from 'react-router';
import { register } from '../services/auth';
import { Button } from '../components/ui/Button';

export function RegisterPage() {
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    const data = new FormData(event.currentTarget);
    const senha = String(data.get('senha') ?? '');
    if (senha !== String(data.get('confirmacao'))) {
      setError('As senhas precisam ser iguais.');
      return;
    }
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      await register({
        nome: String(data.get('nome')).trim(),
        email: String(data.get('email')).trim().toLowerCase(),
        senha,
      });
      setDone(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível enviar a solicitação.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <section className="bg-slate-50 px-4 py-12">
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold">Solicitar acesso à SMCELT</h1>
        <p className="mt-2 text-slate-600">
          Cadastro exclusivo para integrantes da equipe. O super administrador precisa aprovar sua
          conta antes do primeiro login.
        </p>
        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-4 text-rose-900">
            {error}
          </p>
        )}
        {done ? (
          <p role="status" className="mt-6 rounded-lg bg-emerald-50 p-4 text-emerald-900">
            Solicitação enviada. Aguarde a aprovação do super administrador para entrar.
          </p>
        ) : (
          <form onSubmit={(event) => void submit(event)} className="mt-6">
            <fieldset disabled={busy} className="space-y-4">
              <label className="block text-sm font-medium">
                Nome
                <input
                  name="nome"
                  required
                  minLength={2}
                  maxLength={120}
                  autoComplete="name"
                  className="mt-1 block w-full rounded-lg border border-slate-300 p-2"
                />
              </label>
              <label className="block text-sm font-medium">
                E-mail
                <input
                  name="email"
                  type="email"
                  required
                  maxLength={160}
                  autoComplete="email"
                  className="mt-1 block w-full rounded-lg border border-slate-300 p-2"
                />
              </label>
              <label className="block text-sm font-medium">
                Senha
                <input
                  name="senha"
                  type="password"
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  className="mt-1 block w-full rounded-lg border border-slate-300 p-2"
                />
              </label>
              <label className="block text-sm font-medium">
                Confirmar senha
                <input
                  name="confirmacao"
                  type="password"
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  className="mt-1 block w-full rounded-lg border border-slate-300 p-2"
                />
              </label>
              <Button type="submit" disabled={busy}>
                {busy ? 'Enviando...' : 'Solicitar acesso'}
              </Button>
            </fieldset>
          </form>
        )}
        <Link to="/login" className="mt-6 inline-block text-brand-purple underline">
          Voltar ao login
        </Link>
      </div>
    </section>
  );
}

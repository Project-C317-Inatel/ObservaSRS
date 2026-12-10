import { useEffect, useState } from 'react';
import { consultarResumoColetas } from '../../services/coleta';
import type { CollectionSummary as Summary } from '../../types/management';
import { Button } from '../../components/ui/Button';

export function CollectionSummary() {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        setSummary(null);
        setError(null);
      }
    });
    if (!/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(month))
      return () => {
        cancelled = true;
      };
    void consultarResumoColetas(month)
      .then((data) => {
        if (!cancelled) setSummary(data);
      })
      .catch((cause) => {
        if (!cancelled)
          setError(cause instanceof Error ? cause.message : 'Não foi possível carregar o resumo.');
      });
    return () => {
      cancelled = true;
    };
  }, [month, retry]);
  return (
    <section
      aria-labelledby="coletas-resumo-title"
      className="mt-8 rounded-2xl border border-slate-200 bg-white p-5"
    >
      <h2 id="coletas-resumo-title" className="text-lg font-semibold">
        Coletas de hospedagem
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Somente coletas aprovadas e publicadas de estabelecimentos ativos entram nestes totais.
        Leitos ocupados não representam a quantidade de visitantes.
      </p>
      <label className="mt-4 block text-sm font-medium">
        Mês das coletas
        <input
          type="month"
          required
          value={month}
          onChange={(event) => setMonth(event.target.value)}
          className="mt-1 block rounded-lg border border-slate-300 px-3 py-2"
        />
      </label>
      {error ? (
        <div role="alert" className="mt-4 text-rose-800">
          {error}{' '}
          <Button variant="secondary" onClick={() => setRetry((v) => v + 1)}>
            Tentar novamente
          </Button>
        </div>
      ) : summary ? (
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-slate-600">Estabelecimentos com coleta publicada</dt>
            <dd className="text-2xl font-bold">
              {summary.estabelecimentos.toLocaleString('pt-BR')}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-slate-600">Leitos ocupados informados</dt>
            <dd className="text-2xl font-bold">{summary.leitosOcupados.toLocaleString('pt-BR')}</dd>
          </div>
        </dl>
      ) : (
        <p role="status" className="mt-4 text-slate-600">
          {month ? 'Carregando resumo...' : 'Selecione um mês.'}
        </p>
      )}
    </section>
  );
}

import { useCallback, useEffect, useState } from 'react';

import { Button } from '../../components/ui/Button';
import { DataTable, type DataTableColumn } from '../../components/ui/DataTable';
import { StateMessage } from '../../components/ui/StateMessage';
import { listarColetasAdmin } from '../../services/coleta';
import type { ColetaAdminItem, Paginacao, RequestStatus } from '../../types';
import { formatarPeriodo } from './formatters';

type ColetaFilter = 'TODOS' | RequestStatus;

const filters: ColetaFilter[] = ['PENDENTE', 'APROVADO', 'REJEITADO', 'TODOS'];

const filterLabels: Record<ColetaFilter, string> = {
  TODOS: 'Todas',
  PENDENTE: 'Pendente',
  APROVADO: 'Aprovada',
  REJEITADO: 'Rejeitada',
};

/** Quantas coletas aparecem por página (o backend aceita até 100). */
export const COLETAS_POR_PAGINA = 20;

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Não foi possível carregar as coletas.';
}

const columns: DataTableColumn<ColetaAdminItem>[] = [
  {
    id: 'estabelecimento',
    header: 'Estabelecimento',
    render: (coleta) => (
      <>
        <span className="block font-medium">{coleta.nomeEstabelecimento}</span>
        <span className="block text-xs text-slate-500">{coleta.cnpjCadastur}</span>
      </>
    ),
  },
  {
    id: 'periodo',
    header: 'Período',
    render: (coleta) => formatarPeriodo(coleta.periodoReferencia),
  },
  { id: 'leitos', header: 'Leitos ocupados', render: (coleta) => coleta.leitosOcupados },
  { id: 'origem', header: 'Origem dos visitantes', render: (coleta) => coleta.origemVisitantes },
  { id: 'status', header: 'Status', render: (coleta) => filterLabels[coleta.status] },
  { id: 'publicada', header: 'Publicada', render: (coleta) => (coleta.publicado ? 'Sim' : 'Não') },
];

/** Tela de coletas enviadas pelos hotéis, para a SMCELT conferir. */
export function ColetasPage() {
  const [filter, setFilter] = useState<ColetaFilter>('PENDENTE');
  const [pagina, setPagina] = useState(1);
  const [coletas, setColetas] = useState<ColetaAdminItem[]>([]);
  const [paginacao, setPaginacao] = useState<Paginacao | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadColetas = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await listarColetasAdmin(filter === 'TODOS' ? undefined : filter, {
        pagina,
        limite: COLETAS_POR_PAGINA,
      });
      setColetas(response.coletas);
      setPaginacao(response.paginacao);
    } catch (requestError: unknown) {
      setColetas([]);
      setPaginacao(null);
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [filter, pagina]);

  useEffect(() => {
    queueMicrotask(() => void loadColetas());
  }, [loadColetas]);

  function changeFilter(value: ColetaFilter) {
    setFilter(value);
    // Com outro filtro, a lista muda: começar de novo na primeira página.
    setPagina(1);
  }

  const totalPaginas = paginacao?.totalPaginas ?? 0;

  return (
    <section aria-labelledby="coletas-titulo">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="coletas-titulo" className="text-xl font-semibold">
            Coletas
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Dados de ocupação enviados pelos meios de hospedagem.
          </p>
        </div>
        <label className="text-sm font-medium text-slate-700">
          Status
          <select
            className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 sm:w-48"
            value={filter}
            onChange={(event) => changeFilter(event.target.value as ColetaFilter)}
          >
            {filters.map((currentFilter) => (
              <option key={currentFilter} value={currentFilter}>
                {filterLabels[currentFilter]}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error ? (
        <div className="mb-4">
          <StateMessage variant="error" message={error} onRetry={() => void loadColetas()} />
        </div>
      ) : null}

      <DataTable
        caption="Coletas enviadas pelos meios de hospedagem"
        columns={columns}
        rows={coletas}
        getRowKey={(coleta) => coleta.id}
        loading={loading}
        loadingMessage="Carregando coletas..."
        emptyMessage="Nenhuma coleta encontrada."
      />

      {totalPaginas > 1 ? (
        <nav
          aria-label="Paginação das coletas"
          className="mt-4 flex items-center justify-between gap-4 text-sm"
        >
          <Button
            variant="secondary"
            className="px-3 py-2"
            disabled={loading || pagina <= 1}
            onClick={() => setPagina((atual) => atual - 1)}
          >
            Anterior
          </Button>
          <p className="text-slate-600" aria-live="polite">
            Página {pagina} de {totalPaginas}
          </p>
          <Button
            variant="secondary"
            className="px-3 py-2"
            disabled={loading || pagina >= totalPaginas}
            onClick={() => setPagina((atual) => atual + 1)}
          >
            Próxima
          </Button>
        </nav>
      ) : null}
    </section>
  );
}
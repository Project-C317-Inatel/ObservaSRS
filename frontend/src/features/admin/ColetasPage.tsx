import { useCallback, useEffect, useState } from 'react';

import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { DataTable, type DataTableColumn } from '../../components/ui/DataTable';
import { StateMessage } from '../../components/ui/StateMessage';
import { ApiRequestError } from '../../services/api';
import {
  alterarPublicacaoColeta,
  aprovarColeta,
  listarColetasAdmin,
  rejeitarColeta,
} from '../../services/coleta';
import type { ColetaAdminItem, Paginacao, RequestStatus } from '../../types';
import { formatarCnpjCadastur, formatarPeriodo } from './formatters';

type ColetaFilter = 'TODOS' | RequestStatus;
type ColetaAcao = 'aprovar' | 'rejeitar' | 'publicar' | 'despublicar';

/** Ação esperando a confirmação da pessoa na caixa de diálogo. */
interface AcaoPendente {
  coleta: ColetaAdminItem;
  acao: ColetaAcao;
}

const filters: ColetaFilter[] = ['PENDENTE', 'APROVADO', 'REJEITADO', 'TODOS'];

const filterLabels: Record<ColetaFilter, string> = {
  TODOS: 'Todas',
  PENDENTE: 'Pendente',
  APROVADO: 'Aprovada',
  REJEITADO: 'Rejeitada',
};

/** Textos da caixa de confirmação e da mensagem de sucesso de cada ação. */
const textosAcao: Record<
  ColetaAcao,
  { titulo: string; botao: string; pergunta: string; sucesso: string }
> = {
  aprovar: {
    titulo: 'Aprovar coleta',
    botao: 'Aprovar',
    pergunta: 'Deseja aprovar a coleta de',
    sucesso: 'aprovada. Para aparecer nos indicadores, ela ainda precisa ser publicada.',
  },
  rejeitar: {
    titulo: 'Rejeitar coleta',
    botao: 'Rejeitar',
    pergunta: 'Deseja rejeitar a coleta de',
    sucesso: 'rejeitada.',
  },
  publicar: {
    titulo: 'Publicar coleta',
    botao: 'Publicar',
    pergunta: 'Deseja publicar nos indicadores públicos a coleta de',
    sucesso: 'publicada.',
  },
  despublicar: {
    titulo: 'Despublicar coleta',
    botao: 'Despublicar',
    pergunta: 'Deseja tirar dos indicadores públicos a coleta de',
    sucesso: 'despublicada.',
  },
};

/** Quantas coletas aparecem por página (o backend aceita até 100). */
export const COLETAS_POR_PAGINA = 20;

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Não foi possível carregar as coletas.';
}

function descreverColeta(coleta: ColetaAdminItem) {
  return `${coleta.nomeEstabelecimento} (${formatarPeriodo(coleta.periodoReferencia)})`;
}

function executarAcao({ coleta, acao }: AcaoPendente) {
  if (acao === 'aprovar') return aprovarColeta(coleta.id);
  if (acao === 'rejeitar') return rejeitarColeta(coleta.id);
  return alterarPublicacaoColeta(coleta.id, acao === 'publicar');
}

/** Tela de coletas enviadas pelos hotéis, para a SMCELT conferir, aprovar e publicar. */
export function ColetasPage() {
  const [filter, setFilter] = useState<ColetaFilter>('PENDENTE');
  const [pagina, setPagina] = useState(1);
  const [coletas, setColetas] = useState<ColetaAdminItem[]>([]);
  const [paginacao, setPaginacao] = useState<Paginacao | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendente, setPendente] = useState<AcaoPendente | null>(null);
  const [busy, setBusy] = useState(false);
  const [sucesso, setSucesso] = useState<string | null>(null);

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
    setSucesso(null);
  }

  function pedirConfirmacao(coleta: ColetaAdminItem, acao: ColetaAcao) {
    setSucesso(null);
    setPendente({ coleta, acao });
  }

  async function confirmarAcao() {
    if (!pendente) return;

    setBusy(true);
    setError(null);
    try {
      await executarAcao(pendente);
      setSucesso(
        `Coleta de ${descreverColeta(pendente.coleta)} ${textosAcao[pendente.acao].sucesso}`,
      );
      await loadColetas();
    } catch (requestError: unknown) {
      // 409: outra pessoa mudou a coleta antes. Recarrega para mostrar como ela está agora.
      // Recarrega ANTES de mostrar o erro, porque o loadColetas limpa o erro ao começar.
      if (requestError instanceof ApiRequestError && requestError.status === 409) {
        await loadColetas();
      }
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
      setPendente(null);
    }
  }

  const columns: DataTableColumn<ColetaAdminItem>[] = [
    {
      id: 'estabelecimento',
      header: 'Estabelecimento',
      render: (coleta) => (
        <>
          <span className="block font-medium">{coleta.nomeEstabelecimento}</span>
          <span className="block text-xs text-slate-500">
            {formatarCnpjCadastur(coleta.cnpjCadastur)}
          </span>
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
    {
      id: 'publicada',
      header: 'Publicada',
      render: (coleta) => (coleta.publicado ? 'Sim' : 'Não'),
    },
    {
      id: 'acoes',
      header: 'Ações',
      render: (coleta) => <AcoesColeta coleta={coleta} onAcao={pedirConfirmacao} />,
    },
  ];

  const totalPaginas = paginacao?.totalPaginas ?? 0;
  const textos = pendente ? textosAcao[pendente.acao] : null;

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

      {sucesso ? (
        <p
          className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-900"
          role="status"
        >
          {sucesso}
        </p>
      ) : null}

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

      <ConfirmDialog
        open={pendente !== null}
        title={textos?.titulo ?? ''}
        message={
          pendente && textos ? `${textos.pergunta} ${descreverColeta(pendente.coleta)}?` : ''
        }
        confirmLabel={textos?.botao}
        busy={busy}
        onConfirm={() => void confirmarAcao()}
        onCancel={() => setPendente(null)}
      />
    </section>
  );
}

/**
 * Botões de cada linha. Seguem as regras do backend:
 * pendente pode ser aprovada ou rejeitada; só a aprovada pode ser publicada.
 */
function AcoesColeta({
  coleta,
  onAcao,
}: {
  coleta: ColetaAdminItem;
  onAcao: (coleta: ColetaAdminItem, acao: ColetaAcao) => void;
}) {
  if (coleta.status === 'PENDENTE') {
    return (
      <div className="flex flex-wrap gap-2">
        <Button className="px-3 py-2 text-xs" onClick={() => onAcao(coleta, 'aprovar')}>
          Aprovar
        </Button>
        <Button
          className="px-3 py-2 text-xs"
          variant="secondary"
          onClick={() => onAcao(coleta, 'rejeitar')}
        >
          Rejeitar
        </Button>
      </div>
    );
  }

  if (coleta.status === 'APROVADO') {
    return coleta.publicado ? (
      <Button
        className="px-3 py-2 text-xs"
        variant="secondary"
        onClick={() => onAcao(coleta, 'despublicar')}
      >
        Despublicar
      </Button>
    ) : (
      <Button className="px-3 py-2 text-xs" onClick={() => onAcao(coleta, 'publicar')}>
        Publicar
      </Button>
    );
  }

  return <span className="text-xs text-slate-500">Sem ações</span>;
}

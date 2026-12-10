import { useCallback, useEffect, useState } from 'react';

import { ApiRequestError } from '../../services/api';
import {
  approveAccessRequest,
  listAccessRequests,
  rejectAccessRequest,
  alterarAcessoConta,
} from '../../services/admin';
import type { AccessRequest, RequestStatus } from '../../types';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { DataTable, type DataTableColumn } from '../../components/ui/DataTable';
import { StateMessage } from '../../components/ui/StateMessage';

type AdminFilter = 'TODOS' | RequestStatus;
type Evaluation = 'approve' | 'reject' | 'deactivate' | 'reactivate';

/** Ação esperando a confirmação da pessoa na caixa de diálogo. */
interface PendingAction {
  request: AccessRequest;
  action: Evaluation;
}

const filters: AdminFilter[] = ['TODOS', 'PENDENTE', 'APROVADO', 'REJEITADO'];

function formatDate(value: string | null) {
  if (!value) return 'Não informado';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(
    new Date(value),
  );
}

function filterLabel(filter: AdminFilter) {
  return {
    TODOS: 'Todos',
    PENDENTE: 'Pendente',
    APROVADO: 'Aprovado',
    REJEITADO: 'Rejeitado',
  }[filter];
}

function statusLabel(status: RequestStatus) {
  return filterLabel(status);
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Não foi possível carregar as solicitações.';
}

/** Tela de aprovação de contas (só SUPER_ADMIN). Aparece dentro do AdminLayout. */
export function AccessRequestsPage() {
  const [filter, setFilter] = useState<AdminFilter>('PENDENTE');
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [selected, setSelected] = useState<AccessRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [busy, setBusy] = useState(false);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await listAccessRequests(filter === 'TODOS' ? undefined : filter);
      setRequests(response.solicitacoes);
    } catch (requestError: unknown) {
      setRequests([]);
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    queueMicrotask(() => void loadRequests());
  }, [loadRequests]);

  async function confirmEvaluation() {
    if (!pending) return;

    setBusy(true);
    setError(null);
    try {
      if (pending.action === 'approve') await approveAccessRequest(pending.request.id);
      else if (pending.action === 'reject') await rejectAccessRequest(pending.request.id);
      else await alterarAcessoConta(pending.request.id, pending.action === 'reactivate');
      await loadRequests();
    } catch (requestError: unknown) {
      // 409: a solicitação já foi avaliada por outra pessoa. Recarrega ANTES de mostrar o
      // erro, porque o loadRequests limpa o erro ao começar.
      if (requestError instanceof ApiRequestError && requestError.status === 409) {
        await loadRequests();
      }
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
      setPending(null);
    }
  }

  const columns: DataTableColumn<AccessRequest>[] = [
    { id: 'nome', header: 'Nome', render: (request) => request.nome, className: 'font-medium' },
    { id: 'email', header: 'E-mail', render: (request) => request.email },
    { id: 'status', header: 'Status', render: (request) => statusLabel(request.status) },
    { id: 'ativo', header: 'Acesso', render: (request) => (request.ativo ? 'Ativo' : 'Inativo') },
    { id: 'criadoEm', header: 'Criada em', render: (request) => formatDate(request.criadoEm) },
    {
      id: 'acoes',
      header: 'Ações',
      render: (request) => (
        <div className="flex flex-wrap gap-2">
          <Button
            className="px-3 py-2 text-xs"
            variant="ghost"
            onClick={() => setSelected(request)}
          >
            Visualizar
          </Button>
          {request.status === 'PENDENTE' ? (
            <>
              <Button
                className="px-3 py-2 text-xs"
                onClick={() => setPending({ request, action: 'approve' })}
              >
                Aprovar
              </Button>
              <Button
                className="px-3 py-2 text-xs"
                variant="secondary"
                onClick={() => setPending({ request, action: 'reject' })}
              >
                Rejeitar
              </Button>
            </>
          ) : null}
          {request.status === 'APROVADO' && request.papel !== 'SUPER_ADMIN' ? (
            <Button
              variant="secondary"
              disabled={busy}
              className="px-3 py-2 text-xs"
              onClick={() =>
                setPending({ request, action: request.ativo ? 'deactivate' : 'reactivate' })
              }
            >
              {request.ativo ? 'Desativar conta' : 'Reativar conta'}
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  const actionLabel = {
    approve: 'Aprovar solicitação',
    reject: 'Rejeitar solicitação',
    deactivate: 'Desativar conta',
    reactivate: 'Reativar conta',
  }[pending?.action ?? 'approve'];
  const actionVerb = {
    approve: 'aprovar',
    reject: 'rejeitar',
    deactivate: 'desativar',
    reactivate: 'reativar',
  }[pending?.action ?? 'approve'];

  return (
    <>
      <section>
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold">Solicitações de acesso</h2>
            <p className="mt-1 text-sm text-slate-600">
              Avalie solicitações e desative ou reative contas aprovadas da equipe SMCELT.
            </p>
          </div>
          <label className="text-sm font-medium text-slate-700">
            Status
            <select
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 sm:w-48"
              value={filter}
              onChange={(event) => setFilter(event.target.value as AdminFilter)}
            >
              {filters.map((currentFilter) => (
                <option key={currentFilter} value={currentFilter}>
                  {filterLabel(currentFilter)}
                </option>
              ))}
            </select>
          </label>
        </div>

        {error ? (
          <div className="mb-4">
            <StateMessage variant="error" message={error} onRetry={() => void loadRequests()} />
          </div>
        ) : null}

        <DataTable
          caption="Solicitações de acesso ao painel"
          columns={columns}
          rows={requests}
          getRowKey={(request) => request.id}
          loading={loading}
          loadingMessage="Carregando solicitações..."
          emptyMessage="Nenhuma solicitação encontrada."
        />
      </section>

      {selected ? <RequestDetails request={selected} onClose={() => setSelected(null)} /> : null}

      <ConfirmDialog
        open={pending !== null}
        title={actionLabel}
        message={`Deseja ${actionVerb} ${pending?.action === 'approve' || pending?.action === 'reject' ? 'a solicitação' : 'a conta'} de ${pending?.request.nome ?? ''}?`}
        confirmLabel={actionVerb.charAt(0).toUpperCase() + actionVerb.slice(1)}
        busy={busy}
        onConfirm={() => void confirmEvaluation()}
        onCancel={() => setPending(null)}
      />
    </>
  );
}

function RequestDetails({ request, onClose }: { request: AccessRequest; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-10 flex items-center justify-center bg-slate-900/50 p-4"
      role="presentation"
    >
      <section
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="request-details-title"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="request-details-title" className="text-xl font-semibold">
              Detalhes da solicitação
            </h2>
            <p className="mt-1 text-sm text-slate-600">{request.nome}</p>
          </div>
          <Button
            variant="ghost"
            className="px-3 py-2"
            aria-label="Fechar detalhes"
            onClick={onClose}
          >
            Fechar
          </Button>
        </div>
        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <Detail label="Nome" value={request.nome} />
          <Detail label="E-mail" value={request.email} />
          <Detail label="Papel" value={request.papel} />
          <Detail label="Status" value={statusLabel(request.status)} />
          <Detail label="Ativo" value={request.ativo ? 'Sim' : 'Não'} />
          <Detail label="Criada em" value={formatDate(request.criadoEm)} />
          <Detail label="Atualizada em" value={formatDate(request.atualizadoEm)} />
          <Detail label="Avaliada em" value={formatDate(request.avaliadoEm)} />
          <Detail label="Avaliador" value={request.avaliadoPorId ?? 'Não informado'} />
        </dl>
      </section>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 wrap-break-word text-sm text-slate-900">{value}</dd>
    </div>
  );
}

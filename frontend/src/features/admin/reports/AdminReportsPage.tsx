import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';

import { Button } from '../../../components/ui/Button';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { DataTable, type DataTableColumn } from '../../../components/ui/DataTable';
import { StateMessage } from '../../../components/ui/StateMessage';
import {
  alterarPublicacaoRelatorio,
  criarRelatorio,
  editarRelatorio,
  listarRelatoriosAdmin,
  resolverUrlDownload,
  uploadRelatorio,
} from '../../../services/relatorios';
import type { AdminReport, CreateReportRequest } from '../../../types';
import { ReportMetadataForm, ReportPdfForm } from './ReportForms';
import { reportTypeNames } from './content';

function message(error: unknown) {
  return error instanceof Error ? error.message : 'Não foi possível concluir a operação.';
}

export function AdminReportsPage() {
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<'save' | 'upload' | 'publish' | null>(null);
  const [confirming, setConfirming] = useState(false);
  const selected = reports.find((report) => report.id === selectedId) ?? null;
  const disabled = busy !== null || loading || confirming;

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await listarRelatoriosAdmin();
      setReports(response.relatorios);
    } catch (requestError: unknown) {
      setLoadError(message(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);

  function update(report: AdminReport) {
    setReports((current) =>
      current.some((item) => item.id === report.id)
        ? current.map((item) => (item.id === report.id ? report : item))
        : [report, ...current],
    );
    setSelectedId(report.id);
  }

  function select(id: string | null) {
    setSelectedId(id);
    setError(null);
    setNotice(null);
  }

  async function save(data: CreateReportRequest) {
    if (disabled) return;
    setBusy('save');
    setError(null);
    setNotice(null);
    try {
      const response = selected
        ? await editarRelatorio(selected.id, { ...data, descricao: data.descricao || null })
        : await criarRelatorio(data);
      update(response.relatorio);
      setNotice(
        selected ? 'Dados do relatório atualizados.' : 'Rascunho criado. Agora envie o PDF.',
      );
    } catch (requestError: unknown) {
      setError(message(requestError));
    } finally {
      setBusy(null);
    }
  }

  async function upload(file: File) {
    if (!selected || disabled) return false;
    setBusy('upload');
    setError(null);
    setNotice(null);
    try {
      const response = await uploadRelatorio(selected.id, file);
      update(response.relatorio);
      setNotice('PDF anexado. Confira o arquivo e publique quando estiver pronto.');
      return true;
    } catch (requestError: unknown) {
      setError(
        `${message(requestError)} O rascunho continua salvo. Confira os dados antes de tentar novamente.`,
      );
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function publish() {
    if (!selected || busy) return;
    setBusy('publish');
    setError(null);
    setNotice(null);
    try {
      const response = await alterarPublicacaoRelatorio(selected.id, !selected.publicado);
      update(response.relatorio);
      setNotice(
        selected.publicado
          ? 'Relatório despublicado. O cadastro e o PDF foram preservados.'
          : 'Relatório publicado. O PDF já está disponível nos relatórios públicos.',
      );
    } catch (requestError: unknown) {
      setError(message(requestError));
    } finally {
      setBusy(null);
      setConfirming(false);
    }
  }

  const columns: DataTableColumn<AdminReport>[] = [
    { id: 'titulo', header: 'Título', render: (report) => report.titulo, className: 'font-medium' },
    { id: 'tipo', header: 'Tipo', render: (report) => reportTypeNames[report.tipo] },
    { id: 'periodo', header: 'Período', render: (report) => report.periodoReferencia },
    {
      id: 'status',
      header: 'Status',
      render: (report) => (report.publicado ? 'Publicado' : 'Rascunho'),
    },
    { id: 'arquivo', header: 'PDF', render: (report) => report.arquivoNome ?? 'Não anexado' },
    {
      id: 'acoes',
      header: 'Ações',
      render: (report) => (
        <Button
          variant="ghost"
          className="px-3 py-2 text-sm"
          disabled={disabled}
          aria-label={`Gerenciar ${report.titulo}`}
          onClick={() => select(report.id)}
        >
          Gerenciar
        </Button>
      ),
    },
  ];
  const downloadUrl = resolverUrlDownload(selected?.arquivoUrl ?? null);

  return (
    <section aria-labelledby="admin-reports-title" className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="admin-reports-title" className="text-xl font-semibold">
            Relatórios
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Cadastre, anexe o PDF e publique para os visitantes.
          </p>
          <Link
            to="/relatorios"
            className="mt-2 inline-block font-medium text-brand-purple underline"
          >
            Ver relatórios públicos
          </Link>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" disabled={disabled} onClick={() => void load()}>
            Atualizar lista
          </Button>
          <Button disabled={disabled} onClick={() => select(null)}>
            Novo relatório
          </Button>
        </div>
      </div>
      {loadError && (
        <StateMessage variant="error" message={loadError} onRetry={() => void load()} />
      )}
      <DataTable
        caption="Relatórios cadastrados"
        columns={columns}
        rows={reports}
        getRowKey={(report) => report.id}
        loading={loading}
        loadingMessage="Carregando relatórios..."
        emptyMessage="Nenhum relatório cadastrado. Crie o primeiro rascunho abaixo."
      />
      <section
        aria-labelledby="report-editor-title"
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
      >
        <h3 id="report-editor-title" className="mb-4 text-lg font-semibold">
          {selected ? `Gerenciar relatório: ${selected.titulo}` : 'Novo relatório'}
        </h3>
        {error && (
          <div className="mb-4">
            <StateMessage variant="error" message={error} />
          </div>
        )}
        {notice && (
          <p role="status" className="mb-4 rounded-lg bg-emerald-50 p-4 text-emerald-900">
            {notice}
          </p>
        )}
        <ReportMetadataForm
          key={selected?.id ?? 'new'}
          report={selected}
          disabled={disabled}
          saving={busy === 'save'}
          onSave={save}
        />
        {selected ? (
          <div className="mt-6 space-y-6 border-t border-slate-200 pt-6">
            <ReportPdfForm
              key={selected.id}
              report={selected}
              disabled={disabled}
              uploading={busy === 'upload'}
              onUpload={upload}
            />
            {downloadUrl && (
              <a
                href={downloadUrl}
                download
                className="inline-block font-medium text-brand-purple underline"
              >
                Baixar PDF para conferir
              </a>
            )}
            <div className="space-y-3 border-t border-slate-200 pt-6">
              <h4 className="font-semibold">3. Publicação</h4>
              <p className="text-sm text-slate-600">
                {selected.publicado
                  ? 'Este relatório está disponível para os visitantes.'
                  : 'O rascunho fica visível apenas para a equipe. Envie o PDF antes de publicar.'}
              </p>
              <Button
                disabled={disabled || (!selected.publicado && !selected.arquivoUrl)}
                onClick={() => setConfirming(true)}
              >
                {selected.publicado ? 'Despublicar relatório' : 'Publicar relatório'}
              </Button>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-600">
            Depois de criar o rascunho, você poderá anexar o PDF.
          </p>
        )}
      </section>
      <ConfirmDialog
        open={confirming}
        busy={busy === 'publish'}
        title={selected?.publicado ? 'Despublicar relatório' : 'Publicar relatório'}
        message={
          selected?.publicado
            ? 'O relatório sairá da lista pública. O cadastro e o arquivo serão preservados; cópias já baixadas não serão removidas.'
            : 'O relatório e seu PDF ficarão disponíveis para qualquer visitante do site.'
        }
        confirmLabel={selected?.publicado ? 'Despublicar' : 'Publicar'}
        onConfirm={() => void publish()}
        onCancel={() => setConfirming(false)}
      />
    </section>
  );
}

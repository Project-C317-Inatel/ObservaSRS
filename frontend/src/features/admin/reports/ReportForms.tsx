import { useId, useRef, useState, type SubmitEvent } from 'react';

import { Button } from '../../../components/ui/Button';
import type { AdminReport, CreateReportRequest, ReportType } from '../../../types';
import { reportTypeNames } from './content';

const inputClass =
  'mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus-visible:outline-brand-purple';

export function ReportMetadataForm({
  report,
  disabled,
  saving,
  onSave,
}: {
  report: AdminReport | null;
  disabled: boolean;
  saving: boolean;
  onSave: (data: CreateReportRequest) => Promise<void>;
}) {
  const id = useId();
  const [title, setTitle] = useState(report?.titulo ?? '');
  const [description, setDescription] = useState(report?.descricao ?? '');
  const [type, setType] = useState<ReportType>(report?.tipo ?? 'ANUAL');
  const [period, setPeriod] = useState(report?.periodoReferencia ?? '');
  const [error, setError] = useState<string | null>(null);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled) return;
    if (title.trim().length < 2 || !period.trim()) {
      setError('Informe um título com ao menos 2 caracteres e o período de referência.');
      return;
    }
    setError(null);
    await onSave({
      titulo: title.trim(),
      descricao: description.trim(),
      tipo: type,
      periodoReferencia: period.trim(),
    });
  }

  return (
    <form onSubmit={(event) => void submit(event)} aria-label="Dados do relatório">
      <fieldset disabled={disabled} className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-4 font-semibold">1. Dados do relatório</legend>
        <label htmlFor={`${id}-title`} className="text-sm font-medium sm:col-span-2">
          Título
          <input
            id={`${id}-title`}
            className={inputClass}
            required
            minLength={2}
            maxLength={180}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <label htmlFor={`${id}-type`} className="text-sm font-medium">
          Tipo
          <select
            id={`${id}-type`}
            className={inputClass}
            value={type}
            onChange={(event) => setType(event.target.value as ReportType)}
          >
            {Object.entries(reportTypeNames).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor={`${id}-period`} className="text-sm font-medium">
          Período de referência
          <input
            id={`${id}-period`}
            className={inputClass}
            required
            maxLength={30}
            placeholder="Ex.: 2026 ou 2026-T3"
            value={period}
            onChange={(event) => setPeriod(event.target.value)}
          />
        </label>
        <label htmlFor={`${id}-description`} className="text-sm font-medium sm:col-span-2">
          Descrição (opcional)
          <textarea
            id={`${id}-description`}
            className={inputClass}
            rows={3}
            maxLength={2000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-rose-700 sm:col-span-2">
            {error}
          </p>
        )}
        {report?.publicado && (
          <p className="text-sm text-slate-600 sm:col-span-2">
            As alterações destes dados aparecerão no relatório público ao salvar.
          </p>
        )}
        <div className="sm:col-span-2">
          <Button type="submit" disabled={disabled}>
            {saving ? 'Salvando...' : report ? 'Salvar alterações' : 'Criar rascunho'}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}

export function ReportPdfForm({
  report,
  disabled,
  uploading,
  onUpload,
}: {
  report: AdminReport;
  disabled: boolean;
  uploading: boolean;
  onUpload: (file: File) => Promise<boolean>;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || report.publicado) return;
    const file = input.current?.files?.[0];
    if (!file) {
      setError('Selecione o arquivo PDF.');
      return;
    }
    if (!/\.pdf$/i.test(file.name) || (file.type && file.type !== 'application/pdf')) {
      setError('Selecione um arquivo no formato PDF.');
      return;
    }
    if (file.size === 0 || file.size > 10 * 1024 * 1024) {
      setError('O PDF deve ter conteúdo e no máximo 10 MB.');
      return;
    }
    setError(null);
    if (await onUpload(file)) {
      if (input.current) input.current.value = '';
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} aria-label="Arquivo do relatório">
      <fieldset disabled={disabled || report.publicado} className="space-y-3">
        <legend className="mb-3 font-semibold">2. Arquivo PDF</legend>
        <p className="text-sm text-slate-600">
          {report.arquivoNome ? `Arquivo atual: ${report.arquivoNome}` : 'Nenhum PDF anexado.'}
        </p>
        <label htmlFor={id} className="block text-sm font-medium">
          {report.arquivoNome ? 'Substituir PDF' : 'Selecionar PDF'}
          <input
            ref={input}
            id={id}
            type="file"
            accept=".pdf,application/pdf"
            aria-describedby={`${id}-hint`}
            className={`${inputClass} text-sm`}
            onChange={() => setError(null)}
          />
        </label>
        <p id={`${id}-hint`} className="text-sm text-slate-600">
          PDF válido, sem senha, com até 10 MB.
          {report.publicado ? ' Despublique o relatório antes de substituir o arquivo.' : ''}
        </p>
        {error && (
          <p role="alert" className="text-sm text-rose-700">
            {error}
          </p>
        )}
        <Button type="submit" variant="secondary" disabled={disabled || report.publicado}>
          {uploading ? 'Enviando PDF...' : 'Enviar PDF'}
        </Button>
      </fieldset>
    </form>
  );
}

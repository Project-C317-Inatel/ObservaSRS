import { useCallback, useEffect, useRef, useState, type ReactNode, type SubmitEvent } from 'react';
import { Button } from '../../../components/ui/Button';
import { DataTable, type DataTableColumn } from '../../../components/ui/DataTable';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { StateMessage } from '../../../components/ui/StateMessage';

export interface EditorField<T> {
  name: string;
  label: string;
  type?: 'text' | 'textarea' | 'select' | 'checkbox' | 'date' | 'number' | 'url';
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  step?: string;
  value: (item: T | null) => string | boolean;
  options?: { value: string; label: string }[];
}
export interface EntityAction<T> {
  label: string;
  message: string;
  disabled?: boolean;
  run: () => Promise<T>;
}

/** Filtro de lista (um <select>) mostrado ao lado da busca. "" quer dizer "Todos". */
export interface EntityFilter<T> {
  name: string;
  label: string;
  options: { value: string; label: string }[];
  matches: (item: T, value: string) => boolean;
}

interface PendingAction {
  label: string;
  message: string;
  confirmLabel?: string;
  run: () => Promise<void>;
}

export function EntityManager<T extends { id: string }>({
  title,
  description,
  load,
  save,
  fields,
  columns,
  actions,
  details,
  allowCreate = true,
  canEdit = () => true,
  publicLink,
  remove,
  removalMessage,
  filters = [],
}: {
  title: string;
  description: string;
  load: () => Promise<T[]>;
  save: (data: FormData, item: T | null) => Promise<T>;
  fields: EditorField<T>[];
  columns: DataTableColumn<T>[];
  actions?: (item: T) => EntityAction<T>[];
  details?: (item: T) => ReactNode;
  allowCreate?: boolean;
  canEdit?: (item: T) => boolean;
  publicLink?: ReactNode;
  remove?: (item: T) => Promise<void>;
  removalMessage?: (item: T) => string;
  filters?: EntityFilter<T>[];
}) {
  const [items, setItems] = useState<T[]>([]);
  const [selected, setSelected] = useState<T | null>(null);
  const [version, setVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const editor = useRef<HTMLElement>(null);
  const loadVersion = useRef(0);
  const invalidateRequests = useCallback(() => {
    loadVersion.current++;
  }, []);
  const refresh = useCallback(async () => {
    const request = ++loadVersion.current;
    setLoading(true);
    setLoadFailed(false);
    setError(null);
    try {
      const loaded = await load();
      if (request !== loadVersion.current) return;
      setItems(loaded);
      setSelected((current) =>
        current ? (loaded.find((item) => item.id === current.id) ?? null) : null,
      );
      setVersion((value) => value + 1);
    } catch (cause) {
      if (request !== loadVersion.current) return;
      setError(cause instanceof Error ? cause.message : 'Não foi possível carregar os dados.');
      setLoadFailed(true);
    } finally {
      if (request === loadVersion.current) setLoading(false);
    }
  }, [load]);
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void refresh();
    });
    return () => {
      active = false;
      invalidateRequests();
    };
  }, [refresh, invalidateRequests]);

  function select(item: T | null) {
    setSelected(item);
    setVersion((v) => v + 1);
    setError(null);
    setNotice(null);
    requestAnimationFrame(() =>
      editor.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }),
    );
  }
  async function execute(operation: () => Promise<T>, success: string) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await operation();
      setItems((current) =>
        current.some((item) => item.id === updated.id)
          ? current.map((item) => (item.id === updated.id ? updated : item))
          : [updated, ...current],
      );
      setSelected(updated);
      setVersion((v) => v + 1);
      setNotice(success);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível concluir a operação.');
    } finally {
      lock.current = false;
      setBusy(false);
      setPending(null);
    }
  }
  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (selected && !canEdit(selected)) return;
    const data = new FormData(event.currentTarget);
    void execute(() => save(data, selected), 'Dados salvos com sucesso.');
  }
  async function deleteItem(item: T) {
    if (!remove || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await remove(item);
      setItems((current) => current.filter((entry) => entry.id !== item.id));
      if (selected?.id === item.id) {
        setSelected(null);
        setVersion((value) => value + 1);
      }
      setNotice('Cadastro excluído com sucesso.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível excluir o cadastro.');
    } finally {
      lock.current = false;
      setBusy(false);
      setPending(null);
    }
  }
  const disabled = busy || loading || pending !== null;
  const tableColumns: DataTableColumn<T>[] = [
    ...columns,
    {
      id: 'actions',
      header: 'Ações',
      render: (item) => (
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" disabled={disabled} onClick={() => select(item)}>
            Gerenciar
          </Button>
          {actions?.(item).map((action) => (
            <Button
              key={action.label}
              variant="secondary"
              disabled={disabled || action.disabled}
              onClick={() =>
                setPending({
                  ...action,
                  run: () => execute(action.run, 'Operação concluída com sucesso.'),
                })
              }
            >
              {action.label}
            </Button>
          ))}
          {remove && (
            <Button
              variant="secondary"
              disabled={disabled}
              onClick={() =>
                setPending({
                  label: 'Excluir cadastro',
                  confirmLabel: 'Excluir',
                  message:
                    removalMessage?.(item) ??
                    'Excluir definitivamente este cadastro? Esta ação não pode ser desfeita.',
                  run: () => deleteItem(item),
                })
              }
            >
              Excluir
            </Button>
          )}
        </div>
      ),
    },
  ];
  const needle = search.trim().toLocaleLowerCase('pt-BR');
  const visible = items.filter(
    (item) =>
      (!needle || JSON.stringify(item).toLocaleLowerCase('pt-BR').includes(needle)) &&
      filters.every((filter) => {
        const value = filterValues[filter.name] ?? '';
        return value === '' || filter.matches(item, value);
      }),
  );
  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">{title}</h2>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">{description}</p>
          {publicLink}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" disabled={disabled} onClick={() => void refresh()}>
            Atualizar lista
          </Button>
          {allowCreate && (
            <Button disabled={disabled} onClick={() => select(null)}>
              Novo cadastro
            </Button>
          )}
        </div>
      </div>
      {error && (
        <StateMessage
          variant="error"
          message={error}
          onRetry={loadFailed ? () => void refresh() : undefined}
        />
      )}
      {notice && (
        <p role="status" className="rounded-lg bg-emerald-50 p-4 text-emerald-900">
          {notice}
        </p>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="block text-sm font-medium sm:w-full sm:max-w-md">
          Buscar nos cadastros
          <input
            className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        {filters.map((filter) => (
          <label key={filter.name} className="block text-sm font-medium">
            {filter.label}
            <select
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 sm:w-48"
              value={filterValues[filter.name] ?? ''}
              onChange={(event) =>
                setFilterValues((current) => ({ ...current, [filter.name]: event.target.value }))
              }
            >
              <option value="">Todos</option>
              {filter.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {!loadFailed && (
        <DataTable
          caption={title}
          columns={tableColumns}
          rows={visible}
          getRowKey={(item) => item.id}
          loading={loading}
          emptyMessage="Nenhum cadastro encontrado."
          maxVisibleRows={3}
        />
      )}
      <section
        ref={editor}
        aria-label={
          selected
            ? canEdit(selected)
              ? 'Editar cadastro'
              : 'Consultar cadastro'
            : 'Novo cadastro'
        }
        className="scroll-mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        {selected || allowCreate ? (
          <>
            <h3 className="mb-4 text-lg font-semibold">
              {selected
                ? canEdit(selected)
                  ? 'Editar cadastro'
                  : 'Consultar cadastro'
                : 'Novo cadastro'}
            </h3>
            {selected && details?.(selected)}
            <form key={`${selected?.id ?? 'new'}-${version}`} onSubmit={submit}>
              <fieldset
                disabled={disabled || loadFailed || (selected !== null && !canEdit(selected))}
                className="grid gap-4 sm:grid-cols-2"
              >
                {fields.map((field) => (
                  <label
                    key={field.name}
                    className={`text-sm font-medium ${field.type === 'textarea' ? 'sm:col-span-2' : ''}`}
                  >
                    {field.label}
                    {field.type === 'checkbox' ? (
                      <input
                        type="checkbox"
                        name={field.name}
                        className="ml-3 accent-brand-purple"
                        defaultChecked={Boolean(field.value(selected))}
                      />
                    ) : field.type === 'select' ? (
                      <select
                        name={field.name}
                        required={field.required}
                        defaultValue={String(field.value(selected))}
                        className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                      >
                        <option value="">Selecione</option>
                        {field.options?.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    ) : field.type === 'textarea' ? (
                      <textarea
                        name={field.name}
                        defaultValue={String(field.value(selected))}
                        maxLength={field.maxLength}
                        rows={3}
                        className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2"
                      />
                    ) : (
                      <input
                        name={field.name}
                        type={field.type ?? 'text'}
                        required={field.required}
                        minLength={field.minLength}
                        maxLength={field.maxLength}
                        min={field.min}
                        max={field.max}
                        step={field.step}
                        defaultValue={String(field.value(selected))}
                        className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2"
                      />
                    )}
                  </label>
                ))}
                <div className="sm:col-span-2">
                  <Button
                    type="submit"
                    disabled={disabled || loadFailed || (selected !== null && !canEdit(selected))}
                  >
                    {busy ? 'Salvando...' : 'Salvar cadastro'}
                  </Button>
                </div>
              </fieldset>
            </form>
          </>
        ) : (
          <p className="text-slate-600">
            Selecione Gerenciar na lista para consultar e editar os dados.
          </p>
        )}
      </section>
      <ConfirmDialog
        open={pending !== null}
        title={pending?.label ?? ''}
        message={pending?.message ?? ''}
        busy={busy}
        confirmLabel={pending?.confirmLabel ?? 'Confirmar'}
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (pending) void pending.run();
        }}
      />
    </section>
  );
}

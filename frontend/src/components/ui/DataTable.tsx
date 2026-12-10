import { useLayoutEffect, useRef, type ReactNode } from 'react';

import { StateMessage } from './StateMessage';

export interface DataTableColumn<T> {
  /** Identifica a coluna (usado como key do React). */
  id: string;
  header: string;
  /** Recebe a linha e devolve o que aparece na célula. */
  render: (row: T) => ReactNode;
  className?: string;
}

export interface DataTableProps<T> {
  /** Descrição da tabela para o leitor de tela (fica escondida na tela). */
  caption: string;
  columns: readonly DataTableColumn<T>[];
  rows: readonly T[];
  getRowKey: (row: T) => string;
  loading?: boolean;
  loadingMessage?: string;
  emptyMessage?: string;
  maxVisibleRows?: number;
}

/**
 * Tabela genérica do painel. O <T> é o tipo de cada linha (AccessRequest,
 * Coleta, Relatório...): o TypeScript confere se as colunas combinam com ele.
 */
export function DataTable<T>({
  caption,
  columns,
  rows,
  getRowKey,
  loading = false,
  loadingMessage = 'Carregando...',
  emptyMessage = 'Nenhum registro encontrado.',
  maxVisibleRows,
}: DataTableProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const capped = maxVisibleRows !== undefined && maxVisibleRows > 0 && rows.length > maxVisibleRows;

  useLayoutEffect(() => {
    const container = containerRef.current;
    const table = tableRef.current;
    if (!container) return;
    if (!capped || !table || maxVisibleRows === undefined) {
      container.style.maxHeight = '';
      return;
    }
    const firstRows = Array.from(table.tBodies[0]?.rows ?? []).slice(0, maxVisibleRows);
    function measure() {
      if (!container || !table) return;
      const lastRow = firstRows.at(-1);
      if (!lastRow) return;
      const height = lastRow.getBoundingClientRect().bottom - table.getBoundingClientRect().top;
      // Inclui bordas e eventual barra horizontal; nomes longos podem ocupar mais de uma linha.
      const extra = container.offsetHeight - container.clientHeight;
      if (height > 0) container.style.maxHeight = `${Math.ceil(height + extra)}px`;
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(table);
    firstRows.forEach((row) => observer.observe(row));
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [capped, maxVisibleRows, rows, columns, loading]);

  return (
    <div
      ref={containerRef}
      className={`overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm ${capped ? 'overflow-y-auto [scrollbar-gutter:stable] focus-visible:outline-2 focus-visible:outline-brand-purple' : ''}`}
      role={capped ? 'region' : undefined}
      aria-label={capped ? `${caption}: lista com rolagem` : undefined}
      tabIndex={capped ? 0 : undefined}
    >
      {loading ? (
        <StateMessage variant="loading" message={loadingMessage} />
      ) : rows.length === 0 ? (
        <StateMessage variant="empty" message={emptyMessage} />
      ) : (
        <table ref={tableRef} className="w-full min-w-180 text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className={`bg-slate-100 text-slate-700 ${capped ? 'sticky top-0 z-10' : ''}`}>
            <tr>
              {columns.map((column) => (
                <th key={column.id} scope="col" className="px-4 py-3 font-semibold">
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {rows.map((row) => (
              <tr key={getRowKey(row)}>
                {columns.map((column) => (
                  <td key={column.id} className={`px-4 py-3 ${column.className ?? ''}`}>
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

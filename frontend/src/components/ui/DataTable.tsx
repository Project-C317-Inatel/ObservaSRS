import type { ReactNode } from 'react';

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
}: DataTableProps<T>) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      {loading ? (
        <StateMessage variant="loading" message={loadingMessage} />
      ) : rows.length === 0 ? (
        <StateMessage variant="empty" message={emptyMessage} />
      ) : (
        <table className="w-full min-w-[720px] text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="bg-slate-100 text-slate-700">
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
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DataTable, type DataTableColumn, type DataTableProps } from './DataTable';

interface Hotel {
  id: string;
  nome: string;
  leitos: number;
}

const hoteis: Hotel[] = [
  { id: 'h1', nome: 'Hotel Central', leitos: 40 },
  { id: 'h2', nome: 'Pousada da Serra', leitos: 12 },
];

const columns: DataTableColumn<Hotel>[] = [
  { id: 'nome', header: 'Nome', render: (hotel) => hotel.nome },
  { id: 'leitos', header: 'Leitos', render: (hotel) => `${hotel.leitos} leitos` },
];

function renderTable(props: Partial<DataTableProps<Hotel>> = {}) {
  render(
    <DataTable
      caption="Hotéis cadastrados"
      columns={columns}
      rows={hoteis}
      getRowKey={(hotel) => hotel.id}
      {...props}
    />,
  );
}

describe('DataTable', () => {
  it('mostra os cabeçalhos e uma linha por item', () => {
    renderTable();

    const table = screen.getByRole('table', { name: 'Hotéis cadastrados' });
    expect(within(table).getByRole('columnheader', { name: 'Nome' })).toBeInTheDocument();
    expect(within(table).getByRole('columnheader', { name: 'Leitos' })).toBeInTheDocument();
    // 1 linha do cabeçalho + 2 hotéis
    expect(within(table).getAllByRole('row')).toHaveLength(3);
  });

  it('usa a função render de cada coluna para montar a célula', () => {
    renderTable();

    const linha = screen.getByRole('row', { name: /Pousada da Serra/ });
    expect(within(linha).getByText('12 leitos')).toBeInTheDocument();
  });

  it('mostra a mensagem de carregando no lugar da tabela', () => {
    renderTable({ loading: true, loadingMessage: 'Carregando hotéis...' });

    expect(screen.getByRole('status')).toHaveTextContent('Carregando hotéis...');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('mostra a mensagem de vazio quando não há linhas', () => {
    renderTable({ rows: [], emptyMessage: 'Nenhum hotel encontrado.' });

    expect(screen.getByRole('status')).toHaveTextContent('Nenhum hotel encontrado.');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});

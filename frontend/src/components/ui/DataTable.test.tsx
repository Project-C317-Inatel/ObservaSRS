import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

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
  return render(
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
  afterEach(() => vi.restoreAllMocks());

  it('limita a altura às três primeiras linhas reais e recalcula quando elas mudam de altura', () => {
    const heights = [70, 70, 70, 70];
    vi.spyOn(HTMLTableElement.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 20, 800, 320),
    );
    vi.spyOn(HTMLTableRowElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLTableRowElement,
    ) {
      const index = this.sectionRowIndex;
      const top = 60 + heights.slice(0, index).reduce((total, height) => total + height, 0);
      return new DOMRect(0, top, 800, heights[index] ?? 70);
    });
    const rows = Array.from({ length: 4 }, (_, index) => ({
      id: String(index),
      nome: `Hotel ${index}`,
      leitos: 10,
    }));
    renderTable({ rows, maxVisibleRows: 3 });
    const region = screen.getByRole('region', { name: 'Hotéis cadastrados: lista com rolagem' });
    expect(region).toHaveStyle({ maxHeight: '250px' });
    expect(within(region).getAllByRole('row')).toHaveLength(5);
    heights[1] = 110;
    window.dispatchEvent(new Event('resize'));
    expect(region).toHaveStyle({ maxHeight: '290px' });
  });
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

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { listarTodasColetas } from '../../services/coleta';
import type { ColetaAdminItem } from '../../types';
import { AdminCollectionsPage } from './AdminCollectionsPage';

vi.mock('../../services/coleta', () => ({
  listarTodasColetas: vi.fn(),
  editarColeta: vi.fn(),
  aprovarColeta: vi.fn(),
  rejeitarColeta: vi.fn(),
  alterarPublicacaoColeta: vi.fn(),
}));

function criarColeta(dados: Partial<ColetaAdminItem>): ColetaAdminItem {
  return {
    id: 'coleta-1',
    nomeEstabelecimento: 'Hotel Central',
    cnpjCadastur: '11222333000181',
    periodoReferencia: '2026-11',
    leitosOcupados: 35,
    origemVisitantes: 'São Paulo',
    status: 'PENDENTE',
    estabelecimentoId: 'estab-1',
    publicado: false,
    enviadoEm: '2026-12-01T12:00:00.000Z',
    atualizadoEm: '2026-12-01T12:00:00.000Z',
    validadoEm: null,
    validadoPorId: null,
    publicadoEm: null,
    estabelecimento: {
      id: 'estab-1',
      nome: 'Hotel Central',
      cnpjCadastur: '11222333000181',
      tipo: 'HOTEL',
      ativo: true,
    },
    validadoPor: null,
    ...dados,
  };
}

const coletas = [
  criarColeta({ id: 'c1', nomeEstabelecimento: 'Hotel Central', status: 'PENDENTE' }),
  criarColeta({
    id: 'c2',
    nomeEstabelecimento: 'Pousada da Serra',
    status: 'APROVADO',
    publicado: true,
  }),
  criarColeta({ id: 'c3', nomeEstabelecimento: 'Hotel Sapucaí', status: 'APROVADO' }),
  criarColeta({ id: 'c4', nomeEstabelecimento: 'Pousada do Vale', status: 'REJEITADO' }),
];

function renderPage() {
  render(
    <MemoryRouter>
      <AdminCollectionsPage />
    </MemoryRouter>,
  );
  return userEvent.setup();
}

function nomesNaTabela() {
  return ['Hotel Central', 'Pousada da Serra', 'Hotel Sapucaí', 'Pousada do Vale'].filter(
    (nome) => screen.queryByRole('row', { name: new RegExp(nome) }) !== null,
  );
}

describe('AdminCollectionsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listarTodasColetas).mockResolvedValue(coletas);
  });

  it('mostra o mês como MM/AAAA e a avaliação por extenso', async () => {
    renderPage();

    const linha = await screen.findByRole('row', { name: /Hotel Central/ });
    expect(linha).toHaveTextContent('11/2026');
    expect(linha).toHaveTextContent('Pendente');
    expect(screen.getByRole('row', { name: /Pousada do Vale/ })).toHaveTextContent('Rejeitada');
  });

  it('filtra pela avaliação', async () => {
    const user = renderPage();
    await screen.findByRole('row', { name: /Hotel Central/ });

    await user.selectOptions(screen.getByLabelText('Avaliação'), 'APROVADO');

    expect(nomesNaTabela()).toEqual(['Pousada da Serra', 'Hotel Sapucaí']);
  });

  it('filtra pela publicação', async () => {
    const user = renderPage();
    await screen.findByRole('row', { name: /Hotel Central/ });

    await user.selectOptions(screen.getByLabelText('Publicação'), 'sim');
    expect(nomesNaTabela()).toEqual(['Pousada da Serra']);

    await user.selectOptions(screen.getByLabelText('Publicação'), 'nao');
    expect(nomesNaTabela()).toEqual(['Hotel Central', 'Hotel Sapucaí', 'Pousada do Vale']);
  });

  it('combina os dois filtros e volta a mostrar tudo com "Todos"', async () => {
    const user = renderPage();
    await screen.findByRole('row', { name: /Hotel Central/ });

    await user.selectOptions(screen.getByLabelText('Avaliação'), 'APROVADO');
    await user.selectOptions(screen.getByLabelText('Publicação'), 'nao');
    expect(nomesNaTabela()).toEqual(['Hotel Sapucaí']);

    await user.selectOptions(screen.getByLabelText('Avaliação'), '');
    await user.selectOptions(screen.getByLabelText('Publicação'), '');
    expect(nomesNaTabela()).toHaveLength(4);
  });

  it('mostra o CNPJ formatado ao gerenciar uma coleta', async () => {
    const user = renderPage();
    const linha = await screen.findByRole('row', { name: /Hotel Central/ });

    await user.click(within(linha).getByRole('button', { name: 'Gerenciar' }));

    expect(screen.getByText(/11\.222\.333\/0001-81/)).toBeInTheDocument();
  });
});

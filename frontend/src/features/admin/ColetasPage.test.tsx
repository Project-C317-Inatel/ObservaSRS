import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { listarColetasAdmin } from '../../services/coleta';
import type { ColetaAdminItem, ListColetasResponse } from '../../types';
import { COLETAS_POR_PAGINA, ColetasPage } from './ColetasPage';

vi.mock('../../services/coleta', () => ({
  listarColetasAdmin: vi.fn(),
}));

const coleta: ColetaAdminItem = {
  id: 'coleta-1',
  nomeEstabelecimento: 'Hotel Central',
  cnpjCadastur: '12.345.678/0001-90',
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
    cnpjCadastur: '12.345.678/0001-90',
    tipo: 'HOTEL',
    ativo: true,
  },
  validadoPor: null,
};

function resposta(totalPaginas = 1, coletas = [coleta]): ListColetasResponse {
  return {
    coletas,
    paginacao: { pagina: 1, limite: COLETAS_POR_PAGINA, total: coletas.length, totalPaginas },
  };
}

describe('ColetasPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listarColetasAdmin).mockResolvedValue(resposta());
  });

  it('carrega as coletas pendentes da primeira página', async () => {
    render(<ColetasPage />);

    expect(await screen.findByText('Hotel Central')).toBeInTheDocument();
    expect(listarColetasAdmin).toHaveBeenCalledWith('PENDENTE', {
      pagina: 1,
      limite: COLETAS_POR_PAGINA,
    });
    expect(screen.getByText('12.345.678/0001-90')).toBeInTheDocument();
    expect(screen.getByText('11/2026')).toBeInTheDocument();
    expect(screen.getByText('35')).toBeInTheDocument();
  });

  it('filtra pelo status e lista todas sem enviar status', async () => {
    const user = userEvent.setup();
    render(<ColetasPage />);

    await screen.findByText('Hotel Central');
    await user.selectOptions(screen.getByLabelText('Status'), 'APROVADO');
    await waitFor(() =>
      expect(listarColetasAdmin).toHaveBeenLastCalledWith('APROVADO', expect.anything()),
    );

    await user.selectOptions(screen.getByLabelText('Status'), 'TODOS');
    await waitFor(() =>
      expect(listarColetasAdmin).toHaveBeenLastCalledWith(undefined, expect.anything()),
    );
  });

  it('mostra a mensagem de vazio quando não há coletas', async () => {
    vi.mocked(listarColetasAdmin).mockResolvedValue(resposta(0, []));
    render(<ColetasPage />);

    expect(await screen.findByText('Nenhuma coleta encontrada.')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Paginação das coletas' })).toBeNull();
  });

  it('navega entre as páginas e volta para a primeira ao trocar o filtro', async () => {
    const user = userEvent.setup();
    vi.mocked(listarColetasAdmin).mockResolvedValue(resposta(3));
    render(<ColetasPage />);

    await screen.findByText('Página 1 de 3');
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Próxima' }));
    expect(await screen.findByText('Página 2 de 3')).toBeInTheDocument();
    expect(listarColetasAdmin).toHaveBeenLastCalledWith('PENDENTE', {
      pagina: 2,
      limite: COLETAS_POR_PAGINA,
    });

    await user.selectOptions(screen.getByLabelText('Status'), 'REJEITADO');
    await waitFor(() =>
      expect(listarColetasAdmin).toHaveBeenLastCalledWith('REJEITADO', {
        pagina: 1,
        limite: COLETAS_POR_PAGINA,
      }),
    );
  });

  it('mostra o erro e permite tentar de novo', async () => {
    const user = userEvent.setup();
    vi.mocked(listarColetasAdmin).mockRejectedValueOnce(new Error('Servidor indisponível.'));
    render(<ColetasPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Servidor indisponível.');
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByText('Hotel Central')).toBeInTheDocument();
  });
});
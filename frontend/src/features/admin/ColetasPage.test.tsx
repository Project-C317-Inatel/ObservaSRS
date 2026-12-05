import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiRequestError } from '../../services/api';
import {
  alterarPublicacaoColeta,
  aprovarColeta,
  listarColetasAdmin,
  rejeitarColeta,
} from '../../services/coleta';
import type { ColetaAdminItem, ListColetasResponse } from '../../types';
import { COLETAS_POR_PAGINA, ColetasPage } from './ColetasPage';

vi.mock('../../services/coleta', () => ({
  alterarPublicacaoColeta: vi.fn(),
  aprovarColeta: vi.fn(),
  listarColetasAdmin: vi.fn(),
  rejeitarColeta: vi.fn(),
}));

const coleta: ColetaAdminItem = {
  id: 'coleta-1',
  nomeEstabelecimento: 'Hotel Central',
  cnpjCadastur: '12345678000190',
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
    cnpjCadastur: '12345678000190',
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
    vi.mocked(aprovarColeta).mockResolvedValue({ message: 'ok', coleta });
    vi.mocked(rejeitarColeta).mockResolvedValue({ message: 'ok', coleta });
    vi.mocked(alterarPublicacaoColeta).mockResolvedValue({ message: 'ok', coleta });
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

  it('aprova uma coleta pendente depois de confirmar', async () => {
    const user = userEvent.setup();
    render(<ColetasPage />);

    await screen.findByText('Hotel Central');
    await user.click(screen.getByRole('button', { name: 'Aprovar' }));

    const dialog = screen.getByRole('alertdialog', { name: 'Aprovar coleta' });
    expect(dialog).toHaveAccessibleDescription(
      'Deseja aprovar a coleta de Hotel Central (11/2026)?',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Aprovar' }));

    await waitFor(() => expect(aprovarColeta).toHaveBeenCalledWith('coleta-1'));
    expect(await screen.findByText(/Coleta de Hotel Central \(11\/2026\) aprovada/)).toBeVisible();
    // Depois da ação, a lista é carregada de novo.
    expect(listarColetasAdmin).toHaveBeenCalledTimes(2);
  });

  it('rejeita uma coleta pendente depois de confirmar', async () => {
    const user = userEvent.setup();
    render(<ColetasPage />);

    await screen.findByText('Hotel Central');
    await user.click(screen.getByRole('button', { name: 'Rejeitar' }));
    const dialog = screen.getByRole('alertdialog', { name: 'Rejeitar coleta' });
    await user.click(within(dialog).getByRole('button', { name: 'Rejeitar' }));

    await waitFor(() => expect(rejeitarColeta).toHaveBeenCalledWith('coleta-1'));
  });

  it('não faz nada quando a confirmação é cancelada', async () => {
    const user = userEvent.setup();
    render(<ColetasPage />);

    await screen.findByText('Hotel Central');
    await user.click(screen.getByRole('button', { name: 'Aprovar' }));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(aprovarColeta).not.toHaveBeenCalled();
  });

  it('publica uma coleta aprovada e despublica uma já publicada', async () => {
    const user = userEvent.setup();
    const aprovada = { ...coleta, id: 'coleta-2', status: 'APROVADO' as const };
    const publicada = {
      ...coleta,
      id: 'coleta-3',
      nomeEstabelecimento: 'Pousada da Serra',
      status: 'APROVADO' as const,
      publicado: true,
    };
    vi.mocked(listarColetasAdmin).mockResolvedValue(resposta(1, [aprovada, publicada]));
    render(<ColetasPage />);

    await screen.findByText('Pousada da Serra');
    await user.click(screen.getByRole('button', { name: 'Publicar' }));
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Publicar' }),
    );
    await waitFor(() => expect(alterarPublicacaoColeta).toHaveBeenCalledWith('coleta-2', true));

    await user.click(await screen.findByRole('button', { name: 'Despublicar' }));
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Despublicar' }),
    );
    await waitFor(() => expect(alterarPublicacaoColeta).toHaveBeenCalledWith('coleta-3', false));
  });

  it('não mostra ações para uma coleta rejeitada', async () => {
    vi.mocked(listarColetasAdmin).mockResolvedValue(
      resposta(1, [{ ...coleta, status: 'REJEITADO' }]),
    );
    render(<ColetasPage />);

    expect(await screen.findByText('Sem ações')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Aprovar' })).not.toBeInTheDocument();
  });

  it('mostra o erro e recarrega a lista quando a coleta mudou (409)', async () => {
    const user = userEvent.setup();
    vi.mocked(aprovarColeta).mockRejectedValue(
      new ApiRequestError(409, {
        error: 'collection_changed',
        message: 'A coleta mudou durante a operacao. Consulte novamente.',
      }),
    );
    render(<ColetasPage />);

    await screen.findByText('Hotel Central');
    await user.click(screen.getByRole('button', { name: 'Aprovar' }));
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Aprovar' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('A coleta mudou durante a operacao');
    await waitFor(() => expect(listarColetasAdmin).toHaveBeenCalledTimes(2));
  });
});

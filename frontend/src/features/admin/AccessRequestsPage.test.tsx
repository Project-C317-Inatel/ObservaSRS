import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  approveAccessRequest,
  listAccessRequests,
  rejectAccessRequest,
} from '../../services/admin';
import type { AccessRequest } from '../../types';
import { ApiRequestError } from '../../services/api';
import { AccessRequestsPage } from './AccessRequestsPage';

const request: AccessRequest = {
  id: 'request-1',
  nome: 'João Silva',
  email: 'joao@example.com',
  papel: 'ADMIN',
  status: 'PENDENTE',
  ativo: false,
  avaliadoEm: null,
  avaliadoPorId: null,
  criadoEm: '2026-10-14T12:00:00.000Z',
  atualizadoEm: '2026-10-14T12:00:00.000Z',
};

vi.mock('../../services/admin', () => ({
  approveAccessRequest: vi.fn(),
  listAccessRequests: vi.fn(),
  rejectAccessRequest: vi.fn(),
}));

describe('AccessRequestsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listAccessRequests).mockResolvedValue({ solicitacoes: [request] });
    vi.mocked(approveAccessRequest).mockResolvedValue({
      message: 'Solicitação aprovada.',
      solicitacao: request,
    });
    vi.mocked(rejectAccessRequest).mockResolvedValue({
      message: 'Solicitação rejeitada.',
      solicitacao: request,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('carrega solicitações pendentes e permite visualizar os detalhes', async () => {
    const user = userEvent.setup();
    render(<AccessRequestsPage />);

    expect(await screen.findByText('João Silva')).toBeInTheDocument();
    expect(listAccessRequests).toHaveBeenCalledWith('PENDENTE');
    expect(screen.getAllByText('Pendente')).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: 'Visualizar' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('joao@example.com');
    expect(screen.getByRole('button', { name: 'Fechar detalhes' })).toBeInTheDocument();
  });

  it('filtra solicitações pelo status selecionado', async () => {
    const user = userEvent.setup();
    render(<AccessRequestsPage />);

    await screen.findByText('João Silva');
    await user.selectOptions(screen.getByLabelText('Status'), 'APROVADO');

    await waitFor(() => expect(listAccessRequests).toHaveBeenLastCalledWith('APROVADO'));
  });

  it('lista todas as solicitações sem enviar um status para a API', async () => {
    const user = userEvent.setup();
    render(<AccessRequestsPage />);

    await screen.findByText('João Silva');
    await user.selectOptions(screen.getByLabelText('Status'), 'TODOS');

    await waitFor(() => expect(listAccessRequests).toHaveBeenLastCalledWith(undefined));
  });

  it('confirma na caixa de diálogo e aprova uma solicitação pendente', async () => {
    const user = userEvent.setup();
    render(<AccessRequestsPage />);

    await screen.findByText('João Silva');
    await user.click(screen.getByRole('button', { name: 'Aprovar' }));

    const dialog = screen.getByRole('alertdialog', { name: 'Aprovar solicitação' });
    expect(dialog).toHaveAccessibleDescription('Deseja aprovar a solicitação de João Silva?');
    await user.click(within(dialog).getByRole('button', { name: 'Aprovar' }));

    await waitFor(() => expect(approveAccessRequest).toHaveBeenCalledWith('request-1'));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
  });

  it('confirma na caixa de diálogo e rejeita uma solicitação pendente', async () => {
    const user = userEvent.setup();
    render(<AccessRequestsPage />);

    await screen.findByText('João Silva');
    await user.click(screen.getByRole('button', { name: 'Rejeitar' }));

    const dialog = screen.getByRole('alertdialog', { name: 'Rejeitar solicitação' });
    expect(dialog).toHaveAccessibleDescription('Deseja rejeitar a solicitação de João Silva?');
    await user.click(within(dialog).getByRole('button', { name: 'Rejeitar' }));

    await waitFor(() => expect(rejectAccessRequest).toHaveBeenCalledWith('request-1'));
  });

  it('não executa a ação quando a confirmação é cancelada', async () => {
    const user = userEvent.setup();
    render(<AccessRequestsPage />);

    await screen.findByText('João Silva');
    await user.click(screen.getByRole('button', { name: 'Aprovar' }));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(approveAccessRequest).not.toHaveBeenCalled();
    expect(rejectAccessRequest).not.toHaveBeenCalled();
  });

  it('mostra o erro e permite tentar carregar de novo', async () => {
    const user = userEvent.setup();
    vi.mocked(listAccessRequests).mockRejectedValueOnce(new Error('Servidor indisponível.'));
    render(<AccessRequestsPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Servidor indisponível.');
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByText('João Silva')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('mostra o erro e recarrega a lista quando a solicitação já foi avaliada (409)', async () => {
    const user = userEvent.setup();
    vi.mocked(approveAccessRequest).mockRejectedValue(
      new ApiRequestError(409, {
        error: 'request_already_evaluated',
        message: 'Esta solicitação já foi avaliada.',
      }),
    );
    render(<AccessRequestsPage />);

    await screen.findByText('João Silva');
    await user.click(screen.getByRole('button', { name: 'Aprovar' }));
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Aprovar' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('Esta solicitação já foi avaliada.');
    expect(listAccessRequests).toHaveBeenCalledTimes(2);
  });
});

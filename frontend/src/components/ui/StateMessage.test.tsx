import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { StateMessage } from './StateMessage';

describe('StateMessage', () => {
  it('mostra o carregando como status', () => {
    render(<StateMessage variant="loading" message="Carregando coletas..." />);

    expect(screen.getByRole('status')).toHaveTextContent('Carregando coletas...');
  });

  it('mostra a lista vazia como status, sem botão', () => {
    render(<StateMessage variant="empty" message="Nenhuma coleta encontrada." />);

    expect(screen.getByRole('status')).toHaveTextContent('Nenhuma coleta encontrada.');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('mostra o erro como alerta e chama onRetry ao clicar em Tentar novamente', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<StateMessage variant="error" message="Falha ao carregar." onRetry={onRetry} />);

    expect(screen.getByRole('alert')).toHaveTextContent('Falha ao carregar.');
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('não mostra o botão no erro quando não recebe onRetry', () => {
    render(<StateMessage variant="error" message="Falha ao carregar." />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

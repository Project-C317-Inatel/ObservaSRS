import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import type { ApiUser } from '../../types';
import { AccountMenu } from './AccountMenu';

const user: ApiUser = {
  id: '1',
  nome: 'Maria Silva',
  email: 'maria@teste.local',
  papel: 'SUPER_ADMIN',
  status: 'APROVADO',
};
function show(
  onLogout = vi.fn().mockResolvedValue(undefined),
  papel: ApiUser['papel'] = 'SUPER_ADMIN',
) {
  return render(
    <MemoryRouter>
      <AccountMenu user={{ ...user, papel }} onLogout={onLogout} />
    </MemoryRouter>,
  );
}
function open() {
  fireEvent.click(screen.getByRole('button', { name: 'Conta de Maria Silva' }));
}

describe('Menu de conta', () => {
  it('mostra nome, e-mail, perfil e o painel sem encerrar a sessão', () => {
    const logout = vi.fn();
    show(logout);
    open();
    const account = screen.getByRole('region', { name: 'Minha conta' });
    expect(account).toHaveTextContent('Maria Silva');
    expect(account).toHaveTextContent('maria@teste.local');
    expect(account).toHaveTextContent('Super administrador');
    fireEvent.click(within(account).getByRole('link', { name: 'Painel administrativo' }));
    expect(logout).not.toHaveBeenCalled();
    expect(screen.queryByRole('region', { name: 'Minha conta' })).not.toBeInTheDocument();
  });
  it('não oferece o painel a perfis sem essa permissão', () => {
    show(undefined, 'EDITOR');
    open();
    const account = screen.getByRole('region', { name: 'Minha conta' });
    expect(account).toHaveTextContent('Editor');
    expect(
      within(account).queryByRole('link', { name: 'Painel administrativo' }),
    ).not.toBeInTheDocument();
    expect(within(account).getByRole('button', { name: 'Sair' })).toBeInTheDocument();
  });
  it('fecha com Escape e ao clicar fora, devolvendo o foco ao botão no Escape', () => {
    show();
    open();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('region', { name: 'Minha conta' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Conta de Maria Silva' })).toHaveFocus();
    open();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('region', { name: 'Minha conta' })).not.toBeInTheDocument();
  });
  it('mantém a conta e permite tentar novamente quando o logout falha', async () => {
    const logout = vi
      .fn()
      .mockRejectedValueOnce(new Error('Sem conexão.'))
      .mockResolvedValue(undefined);
    const events = userEvent.setup();
    show(logout);
    open();
    await events.click(screen.getByRole('button', { name: 'Sair' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Sem conexão.');
    await events.click(screen.getByRole('button', { name: 'Sair' }));
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Minha conta' })).not.toBeInTheDocument(),
    );
    expect(logout).toHaveBeenCalledTimes(2);
  });
});

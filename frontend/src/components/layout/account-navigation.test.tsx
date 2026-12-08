import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiRequestError } from '../../services/api';
import { getCurrentUser, login, logout } from '../../services/auth';
import type { ApiUser } from '../../types';
import { PublicLayout } from './PublicLayout';
import { AdminLayout } from './AdminLayout';
import { ProtectedRoute } from '../routing/ProtectedRoute';
import { LoginPage } from '../../pages/LoginPage';

vi.mock('../../services/auth', () => ({
  getCurrentUser: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
}));
const user: ApiUser = {
  id: '1',
  nome: 'Maria Silva',
  email: 'maria@teste.local',
  papel: 'SUPER_ADMIN',
  status: 'APROVADO',
};
function app(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<p>Site público de teste</p>} />
          <Route path="login" element={<LoginPage />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'SUPER_ADMIN']} />}>
          <Route path="admin" element={<AdminLayout />}>
            <Route index element={<p>Área administrativa de teste</p>} />
          </Route>
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}
describe('Navegação com sessão existente', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(getCurrentUser).mockResolvedValue({ usuario: user });
  });
  it('alterna entre site e painel sem novo login e só sai quando solicitado', async () => {
    const events = userEvent.setup();
    vi.mocked(logout).mockImplementation(async () => {
      vi.mocked(getCurrentUser).mockRejectedValue(
        new ApiRequestError(401, { error: 'invalid_session', message: 'Sessão encerrada.' }),
      );
    });
    app();
    const navigation = screen.getByRole('navigation', { name: 'Navegação principal' });
    await events.click(
      await within(navigation).findByRole('button', { name: 'Conta de Maria Silva' }),
    );
    await events.click(screen.getByRole('link', { name: 'Painel administrativo' }));
    expect(await screen.findByText('Área administrativa de teste')).toBeInTheDocument();
    expect(screen.getByText(/Super administrador · maria@teste.local/)).toBeInTheDocument();
    await events.click(screen.getByRole('link', { name: 'Voltar ao site' }));
    expect(screen.getByText('Site público de teste')).toBeInTheDocument();
    const publicNavigation = screen.getByRole('navigation', { name: 'Navegação principal' });
    await events.click(
      await within(publicNavigation).findByRole('button', { name: 'Conta de Maria Silva' }),
    );
    expect(login).not.toHaveBeenCalled();
    expect(logout).not.toHaveBeenCalled();
    await events.click(screen.getByRole('button', { name: 'Sair' }));
    expect(
      await within(publicNavigation).findByRole('link', { name: 'Login SMCELT' }),
    ).toBeInTheDocument();
    expect(logout).toHaveBeenCalledOnce();
  });
  it('reconhece a sessão ao abrir diretamente o login e segue para o painel', async () => {
    app('/login');
    expect(await screen.findByText('Área administrativa de teste')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });
});

import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { COLETA_NAV, LOGIN_NAV, PUBLIC_NAV } from '../../routes';
import { Header } from './Header';
import { useAdminSession } from '../../hooks/useAdminSession';
import type { ApiUser } from '../../types';

vi.mock('../../hooks/useAdminSession', () => ({ useAdminSession: vi.fn() }));

const TODOS_OS_LINKS = [...PUBLIC_NAV, COLETA_NAV, LOGIN_NAV];

function renderHeader(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Header />
    </MemoryRouter>,
  );
}

function navPrincipal() {
  return screen.getByRole('navigation', { name: 'Navegação principal' });
}

describe('Header', () => {
  beforeEach(() => {
    vi.mocked(useAdminSession).mockReturnValue({
      status: 'unauthenticated',
      user: null,
      error: null,
      checkSession: vi.fn(),
      logout: vi.fn(),
    });
  });
  it('mostra todos os links de navegação com o caminho certo', () => {
    renderHeader();

    for (const item of TODOS_OS_LINKS) {
      expect(within(navPrincipal()).getByRole('link', { name: item.label })).toHaveAttribute(
        'href',
        item.path,
      );
    }
  });

  it('marca como ativo só o link da rota atual', () => {
    renderHeader('/inventario');

    expect(within(navPrincipal()).getByRole('link', { name: 'Inventário PIT' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(navPrincipal()).getByRole('link', { name: 'Indicadores' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('abre o menu mobile e fecha ao clicar em um link', () => {
    renderHeader();

    const botao = screen.getByRole('button', { name: 'Menu' });
    expect(botao).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(botao);
    const navMobile = screen.getByRole('navigation', { name: 'Navegação principal (mobile)' });
    expect(within(navMobile).getAllByRole('link')).toHaveLength(TODOS_OS_LINKS.length);

    fireEvent.click(within(navMobile).getByRole('link', { name: 'Coleta' }));
    expect(
      screen.queryByRole('navigation', { name: 'Navegação principal (mobile)' }),
    ).not.toBeInTheDocument();
  });
  it('mostra a conta e o acesso ao painel sem pedir login novamente', () => {
    const user: ApiUser = {
      id: '1',
      nome: 'Maria Silva',
      email: 'maria@teste.local',
      papel: 'SUPER_ADMIN',
      status: 'APROVADO',
    };
    const logout = vi.fn();
    vi.mocked(useAdminSession).mockReturnValue({
      status: 'authenticated',
      user,
      error: null,
      checkSession: vi.fn(),
      logout,
    });
    renderHeader();
    expect(
      within(navPrincipal()).queryByRole('link', { name: 'Login SMCELT' }),
    ).not.toBeInTheDocument();
    fireEvent.click(within(navPrincipal()).getByRole('button', { name: 'Conta de Maria Silva' }));
    const account = screen.getByRole('region', { name: 'Minha conta' });
    expect(account).toHaveTextContent('maria@teste.local');
    expect(within(account).getByRole('link', { name: 'Painel administrativo' })).toHaveAttribute(
      'href',
      '/admin',
    );
    expect(logout).not.toHaveBeenCalled();
  });
  it('oferece o painel no menu mobile para uma conta autenticada', () => {
    const user: ApiUser = {
      id: '1',
      nome: 'João Silva',
      email: 'joao@teste.local',
      papel: 'ADMIN',
      status: 'APROVADO',
    };
    vi.mocked(useAdminSession).mockReturnValue({
      status: 'authenticated',
      user,
      error: null,
      checkSession: vi.fn(),
      logout: vi.fn(),
    });
    renderHeader();
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    const mobile = screen.getByRole('navigation', { name: 'Navegação principal (mobile)' });
    expect(within(mobile).getByRole('link', { name: 'Painel administrativo' })).toHaveAttribute(
      'href',
      '/admin',
    );
    expect(within(mobile).queryByRole('link', { name: 'Login SMCELT' })).not.toBeInTheDocument();
  });
});

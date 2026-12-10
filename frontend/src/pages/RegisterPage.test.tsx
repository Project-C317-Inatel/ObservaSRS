import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { register } from '../services/auth';
import { RegisterPage } from './RegisterPage';
vi.mock('../services/auth', () => ({ register: vi.fn() }));
async function fill(confirm = 'SenhaTeste123') {
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <RegisterPage />
    </MemoryRouter>,
  );
  await user.type(screen.getByLabelText('Nome'), 'Pessoa da equipe');
  await user.type(screen.getByLabelText('E-mail'), 'EQUIPE@TESTE.LOCAL');
  await user.type(screen.getByLabelText('Senha', { exact: true }), 'SenhaTeste123');
  await user.type(screen.getByLabelText('Confirmar senha'), confirm);
  await user.click(screen.getByRole('button', { name: 'Solicitar acesso' }));
}
describe('Solicitação de acesso da equipe', () => {
  beforeEach(() => vi.resetAllMocks());
  it('normaliza o e-mail e aguarda aprovação sem autenticar automaticamente', async () => {
    vi.mocked(register).mockResolvedValue({
      message: 'Enviada.',
      solicitacao: {
        id: 'a',
        nome: 'Pessoa da equipe',
        email: 'equipe@teste.local',
        papel: 'ADMIN',
        status: 'PENDENTE',
      },
    });
    await fill();
    expect(await screen.findByRole('status')).toHaveTextContent('Aguarde a aprovação');
    expect(register).toHaveBeenCalledWith({
      nome: 'Pessoa da equipe',
      email: 'equipe@teste.local',
      senha: 'SenhaTeste123',
    });
  });
  it('não envia senhas divergentes e mostra erros da API', async () => {
    await fill('OutraSenha123');
    expect(screen.getByRole('alert')).toHaveTextContent('As senhas precisam ser iguais.');
    expect(register).not.toHaveBeenCalled();
    await userEvent.clear(screen.getByLabelText('Confirmar senha'));
    await userEvent.type(screen.getByLabelText('Confirmar senha'), 'SenhaTeste123');
    vi.mocked(register).mockRejectedValue(new Error('E-mail já cadastrado.'));
    await userEvent.click(screen.getByRole('button', { name: 'Solicitar acesso' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail já cadastrado.');
  });
});

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiRequestError } from '../../services/api';
import { enviarMensagemChat } from '../../services/chat';
import { isMockMode, shouldUseFallback } from '../../services/fallback';
import { ChatWidget } from './ChatWidget';
import { ASSISTANT_NAME, simulatedReply } from './content';

vi.mock('../../services/chat', () => ({ enviarMensagemChat: vi.fn() }));
vi.mock('../../services/fallback', () => ({
  isMockMode: vi.fn(),
  shouldUseFallback: vi.fn(),
}));

async function abrirChat() {
  const user = userEvent.setup();
  render(<ChatWidget />);
  await user.click(screen.getByRole('button', { name: 'Abrir chat com o assistente' }));
  return user;
}

function mensagens() {
  return screen.getByRole('log', { name: 'Mensagens' });
}

describe('ChatWidget', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(isMockMode).mockReturnValue(false);
    vi.mocked(shouldUseFallback).mockReturnValue(false);
    vi.mocked(enviarMensagemChat).mockResolvedValue({ resposta: 'A cidade tem 1.200 leitos.' });
  });

  it('abre a janela com a saudação e o cursor no campo de texto', async () => {
    await abrirChat();

    expect(screen.getByRole('dialog', { name: ASSISTANT_NAME })).toBeVisible();
    expect(within(mensagens()).getByText(/Sou o assistente do ObservaSRS/)).toBeVisible();
    expect(screen.getByLabelText('Sua mensagem')).toHaveFocus();
  });

  it('envia a pergunta e mostra a resposta da IA', async () => {
    const user = await abrirChat();

    await user.type(screen.getByLabelText('Sua mensagem'), 'Quantos leitos?');
    await user.click(screen.getByRole('button', { name: 'Enviar' }));

    expect(await within(mensagens()).findByText('A cidade tem 1.200 leitos.')).toBeVisible();
    expect(within(mensagens()).getByText('Quantos leitos?')).toBeVisible();
    expect(enviarMensagemChat).toHaveBeenCalledWith({ mensagem: 'Quantos leitos?', historico: [] });
    expect(screen.getByLabelText('Sua mensagem')).toHaveValue('');
  });

  it('envia o histórico da conversa junto com a nova pergunta', async () => {
    const user = await abrirChat();
    const campo = screen.getByLabelText('Sua mensagem');

    await user.type(campo, 'Oi{Enter}');
    await within(mensagens()).findByText('A cidade tem 1.200 leitos.');
    await user.type(campo, 'E hotéis?{Enter}');

    await waitFor(() =>
      expect(enviarMensagemChat).toHaveBeenLastCalledWith({
        mensagem: 'E hotéis?',
        historico: [
          { papel: 'usuario', texto: 'Oi' },
          { papel: 'assistente', texto: 'A cidade tem 1.200 leitos.' },
        ],
      }),
    );
  });

  it('envia uma sugestão ao clicar nela', async () => {
    const user = await abrirChat();

    await user.click(screen.getByRole('button', { name: 'O que é o Cadastur?' }));

    expect(enviarMensagemChat).toHaveBeenCalledWith({
      mensagem: 'O que é o Cadastur?',
      historico: [],
    });
    expect(screen.queryByRole('list', { name: 'Sugestões de perguntas' })).not.toBeInTheDocument();
  });

  it('não envia mensagem vazia', async () => {
    const user = await abrirChat();

    await user.type(screen.getByLabelText('Sua mensagem'), '   ');

    expect(screen.getByRole('button', { name: 'Enviar' })).toBeDisabled();
    expect(enviarMensagemChat).not.toHaveBeenCalled();
  });

  it('mostra o erro da API como aviso', async () => {
    vi.mocked(enviarMensagemChat).mockRejectedValue(new ApiRequestError(500, undefined));
    const user = await abrirChat();

    await user.type(screen.getByLabelText('Sua mensagem'), 'Oi{Enter}');

    expect(await screen.findByRole('alert')).toHaveTextContent('O servidor apresentou um erro');
  });

  it('simula a resposta em desenvolvimento quando a rota /chat ainda não existe', async () => {
    vi.mocked(shouldUseFallback).mockReturnValue(true);
    vi.mocked(enviarMensagemChat).mockRejectedValue(new ApiRequestError(404, undefined));
    const user = await abrirChat();

    await user.type(screen.getByLabelText('Sua mensagem'), 'Oi{Enter}');

    expect(await within(mensagens()).findByText(simulatedReply('Oi'))).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('usa a resposta simulada sem chamar a API no modo de mocks', async () => {
    vi.mocked(isMockMode).mockReturnValue(true);
    const user = await abrirChat();

    await user.type(screen.getByLabelText('Sua mensagem'), 'Oi{Enter}');

    expect(await within(mensagens()).findByText(simulatedReply('Oi'))).toBeVisible();
    expect(enviarMensagemChat).not.toHaveBeenCalled();
  });

  it('fecha com o X e com a tecla Esc', async () => {
    const user = await abrirChat();

    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Fechar chat' }),
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Abrir chat com o assistente' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

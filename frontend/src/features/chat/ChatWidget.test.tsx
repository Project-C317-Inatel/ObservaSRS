import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiRequestError, NetworkError } from '../../services/api';
import { enviarMensagemChat } from '../../services/chat';
import { isMockMode } from '../../services/fallback';
import { ChatWidget } from './ChatWidget';
import { ASSISTANT_NAME, simulatedReply } from './content';

vi.mock('../../services/chat', () => ({ enviarMensagemChat: vi.fn() }));
vi.mock('../../services/fallback', () => ({
  isMockMode: vi.fn(),
}));

async function abrirChat() {
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <ChatWidget />
      <Routes>
        <Route path="/" element={null} />
        <Route path="/coleta" element={<h1>Formulário de coleta</h1>} />
      </Routes>
    </MemoryRouter>,
  );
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
    vi.mocked(enviarMensagemChat).mockResolvedValue({ resposta: 'Abra Indicadores no menu.' });
  });

  it('abre a janela com a saudação e o cursor no campo de texto', async () => {
    await abrirChat();

    expect(screen.getByRole('dialog', { name: ASSISTANT_NAME })).toBeVisible();
    expect(within(mensagens()).getByText(/É sua primeira visita\?/)).toBeVisible();
    expect(screen.getByLabelText('Sua mensagem')).toHaveFocus();
  });

  it('envia a pergunta e mostra a resposta da IA', async () => {
    const user = await abrirChat();

    await user.type(screen.getByLabelText('Sua mensagem'), 'Onde vejo os indicadores?');
    await user.click(screen.getByRole('button', { name: 'Enviar' }));

    await within(mensagens()).findByRole('link', { name: 'Indicadores' });
    expect(mensagens()).toHaveTextContent('Abra Indicadores no menu.');
    expect(within(mensagens()).getByText('Onde vejo os indicadores?')).toBeVisible();
    expect(enviarMensagemChat).toHaveBeenCalledWith({
      mensagem: 'Onde vejo os indicadores?',
      historico: [],
    });
    expect(screen.getByLabelText('Sua mensagem')).toHaveValue('');
  });

  it('envia o histórico da conversa junto com a nova pergunta', async () => {
    const user = await abrirChat();
    const campo = screen.getByLabelText('Sua mensagem');

    await user.type(campo, 'Oi{Enter}');
    await within(mensagens()).findByRole('link', { name: 'Indicadores' });
    await user.type(campo, 'E os relatórios?{Enter}');

    await waitFor(() =>
      expect(enviarMensagemChat).toHaveBeenLastCalledWith({
        mensagem: 'E os relatórios?',
        historico: [
          { papel: 'usuario', texto: 'Oi' },
          { papel: 'assistente', texto: 'Abra Indicadores no menu.' },
        ],
      }),
    );
  });

  it('envia uma sugestão ao clicar nela', async () => {
    const user = await abrirChat();

    await user.click(screen.getByRole('button', { name: 'Sou novo aqui. Por onde começo?' }));

    expect(enviarMensagemChat).toHaveBeenCalledWith({
      mensagem: 'Sou novo aqui. Por onde começo?',
      historico: [],
    });
    expect(screen.queryByRole('list', { name: 'Sugestões de perguntas' })).not.toBeInTheDocument();
  });

  it('oferece a pergunta sobre cadastro da empresa e exibe orientação sobre o processo', async () => {
    vi.mocked(enviarMensagemChat).mockResolvedValue({
      resposta: 'Você quer cadastrar a empresa no Cadastur ou enviar dados ao ObservaSRS?',
    });
    const user = await abrirChat();

    await user.click(screen.getByRole('button', { name: 'Onde posso cadastrar minha empresa?' }));

    expect(enviarMensagemChat).toHaveBeenCalledWith({
      mensagem: 'Onde posso cadastrar minha empresa?',
      historico: [],
    });
    await within(mensagens()).findByRole('link', { name: 'Cadastur' });
    expect(mensagens()).toHaveTextContent(
      'Você quer cadastrar a empresa no Cadastur ou enviar dados ao ObservaSRS?',
    );
  });

  it('abre a página pelo link da resposta e mantém a conversa no chat', async () => {
    vi.mocked(enviarMensagemChat).mockResolvedValue({
      resposta: 'Abra “Coleta” para enviar os dados.',
    });
    const user = await abrirChat();

    await user.type(screen.getByLabelText('Sua mensagem'), 'Onde envio os dados?{Enter}');
    const link = await within(mensagens()).findByRole('link', { name: 'Coleta' });
    expect(link).toHaveAttribute('href', '/coleta');
    await user.click(link);

    expect(screen.getByRole('heading', { name: 'Formulário de coleta' })).toBeVisible();
    expect(mensagens()).toHaveTextContent('Abra “Coleta” para enviar os dados.');
    expect(enviarMensagemChat).toHaveBeenCalledTimes(1);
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

  it('mostra erro quando a rota /chat não existe, sem simular uma resposta', async () => {
    vi.mocked(enviarMensagemChat).mockRejectedValue(new ApiRequestError(404, undefined));
    const user = await abrirChat();

    await user.type(screen.getByLabelText('Sua mensagem'), 'Oi{Enter}');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'O recurso solicitado não foi encontrado.',
    );
    expect(within(mensagens()).queryByText(simulatedReply('Oi'))).not.toBeInTheDocument();
  });

  it('mostra erro de conexão ou CORS em vez de simular uma resposta', async () => {
    vi.mocked(enviarMensagemChat).mockRejectedValue(new NetworkError());
    const user = await abrirChat();

    await user.type(screen.getByLabelText('Sua mensagem'), 'Oi{Enter}');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível conectar ao servidor.',
    );
    expect(within(mensagens()).queryByText(simulatedReply('Oi'))).not.toBeInTheDocument();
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

import type { RequestHandler } from 'express';

import { AppError } from '../../shared/errors/app-error.js';
import { reservarVagaChat } from './chat.concorrencia.js';
import { mensagemChatSchema } from './chat.schemas.js';
import { responderMensagem } from './chat.service.js';

export const enviarMensagem: RequestHandler = async (request, response) => {
  const dados = mensagemChatSchema.parse(request.body);
  const liberar = reservarVagaChat(request.ip ?? request.socket.remoteAddress ?? 'sem-ip');
  if (!liberar) {
    response.setHeader('Retry-After', '1');
    throw new AppError(
      429,
      'too_many_concurrent_chat_requests',
      'Há mensagens em processamento. Aguarde alguns segundos e tente novamente.',
    );
  }

  try {
    const resposta = await responderMensagem(dados);
    if (!response.destroyed) response.status(200).json(resposta);
  } finally {
    // Mantém a vaga até a tarefa terminar, mesmo se o cliente fechar a conexão.
    liberar();
  }
};

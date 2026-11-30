import { useCallback, useRef, useState } from 'react';

import { ApiRequestError, NetworkError } from '../../services/api';
import { enviarMensagemChat } from '../../services/chat';
import { isMockMode, shouldUseFallback } from '../../services/fallback';
import type { ChatAuthor } from '../../types';
import { HISTORY_LIMIT, simulatedReply } from './content';

export interface ChatMessage {
  id: number;
  autor: ChatAuthor;
  texto: string;
  /** true quando a mensagem é um aviso de erro, e não uma resposta da IA. */
  erro?: boolean;
}

/** A rota ainda não existe (404) ou o backend está desligado: em desenvolvimento, simula a resposta. */
function backendSemChat(error: unknown) {
  return (
    error instanceof NetworkError || (error instanceof ApiRequestError && error.status === 404)
  );
}

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const nextId = useRef(1);

  const add = useCallback((autor: ChatAuthor, texto: string, erro = false) => {
    const message: ChatMessage = { id: nextId.current++, autor, texto, erro };
    setMessages((current) => [...current, message]);
  }, []);

  const send = useCallback(
    async (texto: string) => {
      const mensagem = texto.trim();
      if (!mensagem || sending) return;

      // O histórico vai sem os avisos de erro, que não fazem parte da conversa.
      const historico = messages
        .filter((message) => !message.erro)
        .slice(-HISTORY_LIMIT)
        .map(({ autor, texto: conteudo }) => ({ papel: autor, texto: conteudo }));

      add('usuario', mensagem);
      setSending(true);

      try {
        if (isMockMode()) {
          add('assistente', simulatedReply(mensagem));
          return;
        }
        const { resposta } = await enviarMensagemChat({ mensagem, historico });
        add('assistente', resposta);
      } catch (error: unknown) {
        if (shouldUseFallback() && backendSemChat(error)) {
          add('assistente', simulatedReply(mensagem));
        } else {
          add(
            'assistente',
            error instanceof Error ? error.message : 'Não foi possível responder agora.',
            true,
          );
        }
      } finally {
        setSending(false);
      }
    },
    [add, messages, sending],
  );

  return { messages, sending, send };
}

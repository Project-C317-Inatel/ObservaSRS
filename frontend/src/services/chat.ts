import { api } from './api';
import type { ChatRequest, ChatResponse } from '../types';

/** Envia a pergunta para a IA do backend e devolve a resposta. */
export function enviarMensagemChat(dados: ChatRequest): Promise<ChatResponse> {
  return api.post<ChatResponse>('/chat', dados);
}

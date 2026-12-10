import { respostaDaIntencao, respostaSocialPronta } from './chat.conteudo.js';
import { classificarMensagem } from './chat.gemini.js';
import type { MensagemChat } from './chat.schemas.js';

export async function responderMensagem(dados: MensagemChat) {
  const respostaPronta = respostaSocialPronta(dados.mensagem);
  if (respostaPronta) return { resposta: respostaPronta };
  const intencao = await classificarMensagem(dados);
  return { resposta: respostaDaIntencao(intencao) };
}

export const ASSISTANT_NAME = 'Capivarinha';

export const CHAT_GREETING =
  'Oi! Sou o assistente do ObservaSRS. Posso ajudar com dúvidas sobre os dados de turismo de Santa Rita do Sapucaí.';

export const CHAT_SUGGESTIONS: readonly string[] = [
  'Quantos leitos a cidade tem?',
  'Como envio os dados do meu hotel?',
  'O que é o Cadastur?',
];

/** Resposta usada quando o backend ainda não tem a rota /chat (modo de desenvolvimento ou mocks). */
export function simulatedReply(pergunta: string) {
  return `Recebi sua pergunta: "${pergunta}". Esta é uma resposta simulada, porque a IA ainda não está conectada.`;
}
/** Quantas mensagens anteriores vão junto para a IA manter o contexto. */
export const HISTORY_LIMIT = 10;

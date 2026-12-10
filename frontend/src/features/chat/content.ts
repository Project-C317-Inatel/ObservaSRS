export const ASSISTANT_NAME = 'Capivarinha';

export const CHAT_GREETING =
  'Oi! Sou a Capivarinha, assistente do ObservaSRS. É sua primeira visita? Posso ajudar você a descobrir por onde começar, conhecer o site, consultar dados e entender o envio de informações. O que você gostaria de fazer?';

export const CHAT_SUGGESTIONS: readonly string[] = [
  'Sou novo aqui. Por onde começo?',
  'Onde posso cadastrar minha empresa?',
  'Onde vejo os indicadores?',
  'Como envio os dados do meu hotel?',
];

/** Resposta usada somente quando o modo de mocks foi habilitado explicitamente. */
export function simulatedReply(pergunta: string) {
  return `Recebi sua pergunta: "${pergunta}". Esta é uma resposta simulada do modo de demonstração.`;
}
/** Quantas mensagens anteriores vão junto para a IA manter o contexto. */
export const HISTORY_LIMIT = 10;

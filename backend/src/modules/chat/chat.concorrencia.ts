import { ipKeyGenerator } from 'express-rate-limit';

import { env } from '../../config/env.js';

let totalAtivo = 0;
const ipsAtivos = new Set<string>();

export function reservarVagaChat(ip: string): (() => void) | null {
  const chave = ipKeyGenerator(ip);
  if (ipsAtivos.has(chave) || totalAtivo >= env.CHAT_MAX_CONCURRENT_REQUESTS) return null;

  totalAtivo++;
  ipsAtivos.add(chave);
  let liberada = false;

  return () => {
    if (liberada) return;
    liberada = true;
    totalAtivo--;
    ipsAtivos.delete(chave);
  };
}

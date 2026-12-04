/** Funções de formatação usadas nas telas do painel. */

/** "2026-11" vira "11/2026". Se o texto vier em outro formato, devolve como está. */
export function formatarPeriodo(periodo: string) {
  const [ano, mes] = periodo.split('-');
  return mes && ano ? `${mes}/${ano}` : periodo;
}
/** Funções de formatação usadas nas telas do painel. */

/** "2026-11" vira "11/2026". Se o texto vier em outro formato, devolve como está. */
export function formatarPeriodo(periodo: string) {
  const [ano, mes] = periodo.split('-');
  return mes && ano ? `${mes}/${ano}` : periodo;
}

/**
 * Coloca a máscara no CNPJ (14 caracteres): "11222333000181" vira "11.222.333/0001-81".
 * Funciona também com o CNPJ alfanumérico. Outros formatos (Cadastur) ficam como vieram.
 */
export function formatarCnpjCadastur(valor: string) {
  if (!/^[A-Z0-9]{12}\d{2}$/i.test(valor)) return valor;
  return `${valor.slice(0, 2)}.${valor.slice(2, 5)}.${valor.slice(5, 8)}/${valor.slice(8, 12)}-${valor.slice(12)}`;
}

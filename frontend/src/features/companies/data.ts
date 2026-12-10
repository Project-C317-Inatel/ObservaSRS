export interface CompaniesBySector {
  setor: string;
  quantidade: number;
}

/**
 * Dados fictícios de empresas do Cadastur por setor (somam 236, o total do card da Home).
 * Usados somente quando fornecidos explicitamente em demonstrações e testes.
 */
export const COMPANIES_BY_SECTOR: readonly CompaniesBySector[] = [
  { setor: 'Alimentação', quantidade: 72 },
  { setor: 'Hospedagem', quantidade: 58 },
  { setor: 'Guias de turismo', quantidade: 32 },
  { setor: 'Transporte', quantidade: 31 },
  { setor: 'Agências', quantidade: 24 },
  { setor: 'Eventos', quantidade: 19 },
];

export function totalCompanies(data: readonly CompaniesBySector[]): number {
  return data.reduce((soma, item) => soma + item.quantidade, 0);
}
import type { RegistroIndicador } from '../../types';
import { codigoVisual } from '../../shared/metricas';

export function companySeries(
  records: readonly RegistroIndicador[],
  sourceId: string,
): { data: CompaniesBySector[]; period: string | null } {
  const candidates = records.filter(
    (item) => codigoVisual(item.indicador.nome) === 'empresas' && item.fonteId === sourceId,
  );
  const period =
    candidates
      .map((item) => item.periodo)
      .sort()
      .at(-1) ?? null;
  const sectors = new Set<string>();
  const data = candidates
    .filter((item) => item.periodo === period)
    .map((item) => {
      const quantidade = Number(item.valor);
      if (
        !item.valor.trim() ||
        !Number.isSafeInteger(quantidade) ||
        quantidade < 0 ||
        sectors.has(item.indicador.setorId)
      )
        throw new Error(
          'Há valores inconsistentes ou repetidos para empresas no mesmo setor e período. Consulte os registros por indicador.',
        );
      sectors.add(item.indicador.setorId);
      return { setor: item.indicador.setor.nome, quantidade };
    });
  return { data, period };
}

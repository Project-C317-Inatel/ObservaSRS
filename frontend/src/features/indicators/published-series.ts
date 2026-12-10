import type { RegistroIndicador } from '../../types';
import type { SecondaryCard, VisitorFlowPoint } from '../../types/indicators';
import { codigoVisual } from '../../shared/metricas';
import { SECONDARY_METRIC_DEFINITIONS } from './data';

export function latestSecondaryCards(
  records: readonly RegistroIndicador[],
  sectorId: string,
  sourceId: string,
  year: string,
  month: string,
): SecondaryCard[] {
  const codes: Record<string, string> = {
    overnightStays: 'pernoites',
    occupancyRate: 'taxa_ocupacao',
    averageStay: 'estada_media',
  };
  return SECONDARY_METRIC_DEFINITIONS.map((definition) => {
    const candidates = records
      .filter(
        (item) =>
          item.indicador.setorId === sectorId &&
          item.fonteId === sourceId &&
          codigoVisual(item.indicador.nome) === codes[definition.id] &&
          (!year || item.periodo.startsWith(`${year}-`)) &&
          (!month || item.periodo.startsWith(`${month}-`)),
      )
      .sort((a, b) => b.periodo.localeCompare(a.periodo));
    const recent = candidates[0];
    if (recent && candidates.filter((item) => item.periodo === recent.periodo).length > 1)
      throw new Error(
        'Há mais de um valor para o mesmo indicador complementar, fonte e data. Confira os cadastros.',
      );
    const value = recent ? Number(recent.valor) : null;
    if (recent && (!recent.valor.trim() || !Number.isFinite(value)))
      throw new Error('Valor inválido em um indicador complementar.');
    return {
      id: definition.id,
      label: definition.label,
      unit: recent?.indicador.unidade ?? definition.unit,
      value,
      ...(recent ? { referencePeriod: recent.periodo } : {}),
    };
  });
}

/** Uma série mantém indicador e fonte fixos; fontes distintas não são somadas. */
export function publishedSeries(
  records: readonly RegistroIndicador[],
  indicatorId: string,
  sourceId: string,
  year: string,
  month: string,
): VisitorFlowPoint[] {
  if (!indicatorId || !sourceId) return [];
  const dates = new Set<string>();
  return records
    .filter(
      (item) =>
        item.indicadorId === indicatorId &&
        item.fonteId === sourceId &&
        (!year || item.periodo.startsWith(`${year}-`)) &&
        (!month || item.periodo.startsWith(`${month}-`)),
    )
    .sort((a, b) => a.periodo.localeCompare(b.periodo))
    .map((item) => {
      const value = Number(item.valor);
      if (!item.valor.trim() || !Number.isFinite(value) || dates.has(item.periodo))
        throw new Error(
          'Os dados desta série estão inconsistentes. Confira os registros publicados.',
        );
      dates.add(item.periodo);
      return { label: item.periodo, value };
    });
}

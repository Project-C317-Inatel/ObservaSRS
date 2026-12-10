import { describe, expect, it } from 'vitest';
import { registroPublico } from '../../test/fixtures';
import { publishedSeries, latestSecondaryCards } from './published-series';
import { companySeries } from '../companies/data';

describe('Séries públicas sem mistura de fontes ou períodos', () => {
  it('mantém os cartões complementares com último valor e data, sem transformar ausência em zero', () => {
    const records = [
      registroPublico('Pernoites', '10', { periodo: '2026-11-01' }),
      registroPublico('Pernoites', '15', { periodo: '2026-12-01' }),
      registroPublico('Taxa de ocupação', '0'),
      registroPublico('Pernoites', '999', { fonteId: 'outra' }),
    ];
    const cards = latestSecondaryCards(records, 'setor-1', 'fonte-1', '2026', '');
    expect(cards[0]).toMatchObject({ value: 15, referencePeriod: '2026-12-01' });
    expect(cards[1]?.value).toBe(0);
    expect(cards[2]?.value).toBeNull();
  });
  it('ordena os valores da fonte escolhida e preserva decimais', () => {
    const data = [
      registroPublico('Receita', '2.75', { periodo: '2026-02-01' }),
      registroPublico('Receita', '1.50', { periodo: '2026-01-01' }),
      registroPublico('Receita', '999', { fonteId: 'outra' }),
    ];
    expect(publishedSeries(data, 'indicador-Receita', 'fonte-1', '2026', '')).toEqual([
      { label: '2026-01-01', value: 1.5 },
      { label: '2026-02-01', value: 2.75 },
    ]);
    expect(publishedSeries(data, 'indicador-Receita', 'fonte-1', '', '2026-02')).toEqual([
      { label: '2026-02-01', value: 2.75 },
    ]);
  });
  it('recusa valores inválidos e datas repetidas da mesma série', () => {
    expect(() =>
      publishedSeries(
        [registroPublico('Visitantes', 'NaN')],
        'indicador-Visitantes',
        'fonte-1',
        '',
        '',
      ),
    ).toThrow(/inconsistentes/);
    expect(() =>
      publishedSeries(
        [registroPublico(), registroPublico()],
        'indicador-Visitantes',
        'fonte-1',
        '',
        '',
      ),
    ).toThrow(/inconsistentes/);
  });
  it('empresas por setor usa a mesma fonte e a mesma data em todas as barras', () => {
    const recent = registroPublico('Empresas cadastradas', '12', { periodo: '2026-12-01' });
    const old = registroPublico('Empresas cadastradas', '80', { periodo: '2026-11-01' });
    const other = registroPublico('Empresas cadastradas', '999', { fonteId: 'outra' });
    expect(companySeries([old, other, recent], 'fonte-1')).toEqual({
      period: '2026-12-01',
      data: [{ setor: 'Hotelaria', quantidade: 12 }],
    });
    expect(() => companySeries([recent, recent], 'fonte-1')).toThrow(/repetidos/);
  });
});

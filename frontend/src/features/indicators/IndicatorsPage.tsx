import { useEffect, useState } from 'react';
import { listarRegistrosPublicados } from '../../services/indicadores';
import { Button } from '../../components/ui/Button';
import { VisitorFlowChart } from './VisitorFlowChart';
import { publishedSeries, latestSecondaryCards } from './published-series';
import { SecondaryMetricCards } from './SecondaryMetricCards';
import { CollectionSummary } from './CollectionSummary';
import { formatPeriod } from './format';
import type { RegistroIndicador } from '../../types';
import type { ChartType } from '../../types/indicators';
import type { SecondaryCard } from '../../types/indicators';

const selectClass = 'mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2';

export function IndicatorsPage() {
  const [records, setRecords] = useState<RegistroIndicador[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [sector, setSector] = useState('');
  const [metric, setMetric] = useState('');
  const [source, setSource] = useState('');
  const [year, setYear] = useState('');
  const [month, setMonth] = useState('');
  const [chart, setChart] = useState<ChartType>('bar');
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        setLoading(true);
        setError(null);
      }
    });
    void listarRegistrosPublicados()
      .then((response) => {
        if (!cancelled) setRecords(response.registros);
      })
      .catch((cause) => {
        if (!cancelled) {
          setError(
            cause instanceof Error ? cause.message : 'Não foi possível carregar os indicadores.',
          );
          setRecords([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [retry]);
  const sectors = [
    ...new Map(records.map((item) => [item.indicador.setorId, item.indicador.setor])).values(),
  ];
  const available = records.filter((item) => !sector || item.indicador.setorId === sector);
  const metrics = [
    ...new Map(available.map((item) => [item.indicadorId, item.indicador])).values(),
  ];
  const chosen = metrics.find((item) => item.id === metric) ?? metrics[0];
  const metricRecords = available.filter((item) => item.indicadorId === chosen?.id);
  const sources = [...new Map(metricRecords.map((item) => [item.fonteId, item.fonte])).values()];
  const selectedSource = sources.some((item) => item.id === source)
    ? source
    : sources.length === 1
      ? sources[0]!.id
      : '';
  const years = [...new Set(metricRecords.map((item) => item.periodo.slice(0, 4)))].sort();
  let series: ReturnType<typeof publishedSeries> = [];
  let seriesError: string | null = null;
  let secondaryCards: SecondaryCard[] = [];
  let secondaryError: string | null = null;
  if (chosen && selectedSource) {
    try {
      secondaryCards = latestSecondaryCards(records, chosen.setorId, selectedSource, year, month);
    } catch (cause) {
      secondaryError =
        cause instanceof Error
          ? cause.message
          : 'Não foi possível consultar os indicadores complementares.';
    }
  }
  try {
    series = publishedSeries(metricRecords, chosen?.id ?? '', selectedSource, year, month);
  } catch (cause) {
    seriesError = cause instanceof Error ? cause.message : 'Dados inconsistentes.';
  }
  function clear() {
    setSector('');
    setMetric('');
    setSource('');
    setYear('');
    setMonth('');
  }
  return (
    <section
      aria-labelledby="indicadores-titulo"
      className="bg-slate-50 px-4 py-10 sm:px-6 sm:py-14"
    >
      <div className="mx-auto max-w-7xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-purple">
          Painel público
        </p>
        <h1 id="indicadores-titulo" className="mt-1 text-2xl font-bold sm:text-3xl">
          Indicadores de turismo
        </h1>
        <p className="mt-2 text-slate-600">
          Consulte os valores publicados por indicador, fonte e período. Cada série utiliza uma
          única fonte de dados.
        </p>
        {loading ? (
          <p role="status" className="mt-6">
            Carregando indicadores...
          </p>
        ) : error ? (
          <div role="alert" className="mt-6 rounded-xl bg-rose-50 p-5 text-rose-900">
            {error}
            <Button variant="secondary" className="ml-3" onClick={() => setRetry((v) => v + 1)}>
              Tentar novamente
            </Button>
          </div>
        ) : records.length === 0 ? (
          <div role="status" className="mt-6 rounded-2xl border border-dashed border-slate-300 p-6">
            <p className="font-semibold">Nenhum dado publicado</p>
            <p className="mt-1 text-slate-600">
              Os gráficos aparecerão quando a equipe publicar registros de indicadores e setores
              ativos.
            </p>
          </div>
        ) : (
          <>
            <div className="mt-6 grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-3">
              <label className="text-sm font-medium">
                Setor
                <select
                  className={selectClass}
                  value={sector}
                  onChange={(event) => {
                    setSector(event.target.value);
                    setMetric('');
                    setSource('');
                    setYear('');
                    setMonth('');
                  }}
                >
                  <option value="">Todos os setores</option>
                  {sectors.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nome}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium">
                Indicador
                <select
                  className={selectClass}
                  value={chosen?.id ?? ''}
                  onChange={(event) => {
                    setMetric(event.target.value);
                    setSource('');
                    setYear('');
                    setMonth('');
                  }}
                >
                  {metrics.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nome} · {item.setor.nome}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium">
                Fonte de dados
                <select
                  className={selectClass}
                  value={selectedSource}
                  onChange={(event) => setSource(event.target.value)}
                >
                  <option value="">Selecione uma fonte</option>
                  {sources.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nome}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium">
                Ano
                <select
                  className={selectClass}
                  value={year}
                  onChange={(event) => {
                    setYear(event.target.value);
                    setMonth('');
                  }}
                >
                  <option value="">Todos os anos</option>
                  {years.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium">
                Mês (opcional)
                <input
                  type="month"
                  className={selectClass}
                  value={month}
                  onChange={(event) => {
                    setMonth(event.target.value);
                    setYear('');
                  }}
                />
              </label>
              <div className="flex items-end">
                <Button variant="secondary" onClick={clear}>
                  Limpar filtros
                </Button>
              </div>
            </div>
            <section
              className="mt-6 rounded-2xl border border-slate-200 bg-white p-5"
              aria-label="Série do indicador"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold">{chosen?.nome}</h2>
                  <p className="text-sm text-slate-600">
                    Unidade: {chosen?.unidade} · {chosen?.setor.nome}
                  </p>
                </div>
                <div role="group" aria-label="Tipo de gráfico" className="flex gap-2">
                  {(['bar', 'line'] as const).map((value) => (
                    <Button
                      key={value}
                      variant={chart === value ? 'primary' : 'ghost'}
                      aria-pressed={chart === value}
                      onClick={() => setChart(value)}
                    >
                      {value === 'bar' ? 'Barras' : 'Linha'}
                    </Button>
                  ))}
                </div>
              </div>
              {seriesError ? (
                <p role="alert" className="mt-4 text-rose-800">
                  {seriesError}
                </p>
              ) : !selectedSource ? (
                <p role="status" className="mt-4 text-slate-600">
                  Selecione uma fonte para visualizar os valores sem misturar levantamentos
                  diferentes.
                </p>
              ) : series.length === 0 ? (
                <p role="status" className="mt-4 text-slate-600">
                  Nenhum dado encontrado para os filtros selecionados.
                </p>
              ) : (
                <>
                  <VisitorFlowChart
                    data={series}
                    chartType={chart}
                    metricLabel={`${chosen?.nome} (${chosen?.unidade})`}
                  />
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <caption className="sr-only">Valores publicados</caption>
                      <thead>
                        <tr>
                          <th className="p-2">Data de referência</th>
                          <th className="p-2">Valor ({chosen?.unidade})</th>
                        </tr>
                      </thead>
                      <tbody>
                        {series.map((point) => (
                          <tr key={point.label} className="border-t border-slate-100">
                            <td className="p-2">{formatPeriod(point.label)}</td>
                            <td className="p-2">
                              {point.value.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>
            {chosen && selectedSource && (
              <div className="mt-6">
                <p className="mb-3 text-sm text-slate-600">
                  Último valor publicado de cada indicador complementar, para o setor e a fonte
                  selecionados, respeitando os filtros de data. Ausência de registro é indicada por
                  um traço.
                </p>
                {secondaryError ? (
                  <p role="alert" className="text-rose-800">
                    {secondaryError}
                  </p>
                ) : (
                  <SecondaryMetricCards cards={secondaryCards} />
                )}
              </div>
            )}
          </>
        )}
        <CollectionSummary />
      </div>
    </section>
  );
}

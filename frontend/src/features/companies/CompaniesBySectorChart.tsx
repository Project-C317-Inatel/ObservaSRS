import {
  Bar,
  BarChart,
  CartesianGrid,
  Rectangle,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
} from 'recharts';

import { totalCompanies, type CompaniesBySector } from './data';

export interface CompaniesBySectorChartProps {
  data?: readonly CompaniesBySector[];
}

const numberFormat = new Intl.NumberFormat('pt-BR');

/** Paleta de dados do tema (index.css). O SVG do Recharts precisa do valor direto. */
const CORES = [
  '#6c5ce0', // brand-purple
  '#27b7fd', // data-sky
  '#5fe6e0', // data-cyan
  '#b986ed', // data-lilac
  '#f3b8f7', // data-lilac-light
  '#fada77', // data-yellow
];
const COR_GRADE = '#e2e8f0'; // slate-200
const COR_TEXTO = '#475569'; // slate-600

export function CompaniesBySectorChart({ data: explicitData }: CompaniesBySectorChartProps) {
  const [records, setRecords] = useState<RegistroIndicador[]>([]);
  const [loading, setLoading] = useState(explicitData === undefined);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState('');
  useEffect(() => {
    if (explicitData !== undefined) return;
    let cancelled = false;
    void listarRegistrosPublicados()
      .then((response) => {
        if (!cancelled) setRecords(response.registros);
      })
      .catch((cause) => {
        if (!cancelled)
          setError(cause instanceof Error ? cause.message : 'Não foi possível carregar os dados.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [explicitData]);
  const candidates = records.filter((item) => codigoVisual(item.indicador.nome) === 'empresas');
  const sources = [...new Map(candidates.map((item) => [item.fonteId, item.fonte])).values()];
  const selectedSource = sources.some((item) => item.id === source)
    ? source
    : sources.length === 1
      ? sources[0]!.id
      : '';
  let data = explicitData ?? [];
  let period: string | null = null;
  let seriesError: string | null = null;
  if (explicitData === undefined && selectedSource) {
    try {
      const derived = companySeries(records, selectedSource);
      data = derived.data;
      period = derived.period;
    } catch (cause) {
      seriesError = cause instanceof Error ? cause.message : 'Dados inconsistentes.';
    }
  }
  const resumo = data
    .map((item) => `${item.setor}: ${numberFormat.format(item.quantidade)}`)
    .join('; ');

  return (
    <section
      aria-labelledby="empresas-setor-titulo"
      className="bg-slate-50 px-4 pb-10 sm:px-6 sm:pb-14"
    >
      <div className="mx-auto w-full max-w-7xl rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 id="empresas-setor-titulo" className="text-lg font-semibold text-slate-900">
          Empresas por setor
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {data.length > 0
            ? `${numberFormat.format(totalCompanies(data))} empresas registradas nos dados publicados.`
            : 'Valores de empresas publicados pela equipe, separados por setor.'}
          {period ? ` Referência: ${formatPeriod(period)}.` : ''}
        </p>
        {sources.length > 1 && (
          <label className="mt-4 block text-sm font-medium">
            Fonte do gráfico de empresas
            <select
              className="mt-1 block rounded-lg border border-slate-300 bg-white p-2"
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
        )}

        {loading && explicitData === undefined ? (
          <p role="status" className="mt-6 text-slate-600">
            Carregando empresas por setor...
          </p>
        ) : error || seriesError ? (
          <p role="alert" className="mt-6 text-rose-800">
            {error ?? seriesError}
          </p>
        ) : sources.length > 1 && !selectedSource ? (
          <p role="status" className="mt-6 text-slate-600">
            Selecione uma fonte para consultar os setores no mesmo período de referência.
          </p>
        ) : data.length === 0 ? (
          <p className="mt-6 text-center text-slate-600">
            Nenhum dado publicado de empresas por setor.
          </p>
        ) : (
          <div
            className="mt-6 h-80 w-full"
            role="img"
            aria-label={`Gráfico de empresas por setor. ${resumo}`}
          >
            <ResponsiveContainer
              width="100%"
              height="100%"
              initialDimension={{ width: 720, height: 320 }}
            >
              <BarChart
                data={[...data]}
                layout="vertical"
                margin={{ top: 8, right: 16, left: 8, bottom: 8 }}
              >
                <CartesianGrid stroke={COR_GRADE} strokeDasharray="4 4" horizontal={false} />
                <XAxis type="number" tick={{ fill: COR_TEXTO, fontSize: 12 }} />
                <YAxis
                  type="category"
                  dataKey="setor"
                  tick={{ fill: COR_TEXTO, fontSize: 12 }}
                  width={110}
                />
                <Tooltip formatter={(valor) => numberFormat.format(Number(valor))} />
                <Bar
                  dataKey="quantidade"
                  name="Empresas"
                  radius={[0, 6, 6, 0]}
                  maxBarSize={32}
                  shape={(props: BarShapeProps) => (
                    <Rectangle {...props} fill={CORES[props.index % CORES.length]} />
                  )}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </section>
  );
}
import { useEffect, useState } from 'react';
import { listarRegistrosPublicados } from '../../services/indicadores';
import { codigoVisual } from '../../shared/metricas';
import type { RegistroIndicador } from '../../types';
import { companySeries } from './data';
import { formatPeriod } from '../indicators/format';

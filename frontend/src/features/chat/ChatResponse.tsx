import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { COLETA_NAV, PUBLIC_NAV } from '../../routes';

interface ChatLink {
  label: string;
  path: string;
  external?: boolean;
}

// Só os destinos conhecidos do site são transformados em links.
const destinos: readonly ChatLink[] = [
  ...PUBLIC_NAV,
  COLETA_NAV,
  { label: 'página inicial', path: '/' },
  { label: 'inventário turístico', path: '/inventario' },
  { label: 'inventário', path: '/inventario' },
  { label: 'PIT', path: '/inventario' },
  { label: 'Cadastur', path: '/cadastur' },
  { label: 'FNRH Digital', path: '/cadastur' },
  { label: 'FNRH', path: '/cadastur' },
  { label: 'Acessar Cadastur', path: 'https://cadastur.turismo.gov.br', external: true },
  { label: 'Acessar FNRH Digital', path: 'https://fnrh.turismo.gov.br', external: true },
];

const porNome = new Map(destinos.map((destino) => [destino.label.toLowerCase(), destino]));
const nomes = destinos
  .map(({ label }) => label)
  .sort((a, b) => b.length - a.length)
  .map((nome) => nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const palavrasChave = new RegExp(
  `(?<![\\p{L}\\p{N}_/])(${nomes.join('|')})(?![\\p{L}\\p{N}_])`,
  'giu',
);

const linkClass =
  'font-semibold text-brand-purple underline decoration-brand-purple/40 underline-offset-2 hover:text-brand-magenta focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple';

export function ChatResponse({ text }: { text: string }) {
  const partes: ReactNode[] = [];
  let inicio = 0;

  for (const ocorrencia of text.matchAll(palavrasChave)) {
    const nome = ocorrencia[0];
    const destino = porNome.get(nome.toLowerCase());
    if (!destino) continue;
    // CNPJ/Cadastur é o nome de um campo, não uma indicação de página.
    if (
      nome.toLowerCase() === 'cadastur' &&
      /CNPJ\s*\/\s*$/i.test(text.slice(0, ocorrencia.index))
    ) {
      continue;
    }

    partes.push(text.slice(inicio, ocorrencia.index));
    partes.push(
      destino.external ? (
        <a
          key={ocorrencia.index}
          href={destino.path}
          className={linkClass}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${nome} (abre em nova aba)`}
        >
          {nome}
        </a>
      ) : (
        <Link key={ocorrencia.index} to={destino.path} className={linkClass}>
          {nome}
        </Link>
      ),
    );
    inicio = ocorrencia.index + nome.length;
  }

  partes.push(text.slice(inicio));
  return <>{partes}</>;
}

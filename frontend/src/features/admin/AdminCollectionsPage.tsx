import { Link } from 'react-router';
import { EntityManager } from './shared/EntityManager';
import { text } from './shared/form-values';
import {
  listarTodasColetas,
  editarColeta,
  aprovarColeta,
  rejeitarColeta,
  alterarPublicacaoColeta,
} from '../../services/coleta';
import type { ColetaAdminItem, RequestStatus } from '../../types';
import { formatarCnpjCadastur, formatarPeriodo } from './formatters';

const statusLabels: Record<RequestStatus, string> = {
  PENDENTE: 'Pendente',
  APROVADO: 'Aprovada',
  REJEITADO: 'Rejeitada',
};

export function AdminCollectionsPage() {
  return (
    <EntityManager<ColetaAdminItem>
      title="Coletas dos estabelecimentos"
      allowCreate={false}
      canEdit={(item) => item.status === 'PENDENTE'}
      description="Confira os envios, corrija os pendentes e aprove ou rejeite. Aprovar não publica automaticamente. Coletas já avaliadas ficam disponíveis para consulta; somente as aprovadas de estabelecimentos ativos podem ser publicadas."
      load={listarTodasColetas}
      filters={[
        {
          name: 'status',
          label: 'Avaliação',
          options: Object.entries(statusLabels).map(([value, label]) => ({ value, label })),
          matches: (item, value) => item.status === value,
        },
        {
          name: 'publicacao',
          label: 'Publicação',
          options: [
            { value: 'sim', label: 'Publicadas' },
            { value: 'nao', label: 'Não publicadas' },
          ],
          matches: (item, value) => item.publicado === (value === 'sim'),
        },
      ]}
      save={async (data, item) => {
        if (!item) throw new Error('Selecione uma coleta.');
        return (
          await editarColeta(item.id, {
            leitosOcupados: Number(text(data, 'leitosOcupados')),
            origemVisitantes: text(data, 'origemVisitantes'),
          })
        ).coleta;
      }}
      fields={[
        {
          name: 'leitosOcupados',
          label: 'Leitos ocupados',
          type: 'number',
          min: 0,
          max: 2147483647,
          step: '1',
          required: true,
          value: (item) => String(item?.leitosOcupados ?? ''),
        },
        {
          name: 'origemVisitantes',
          label: 'Origem dos visitantes',
          maxLength: 120,
          value: (item) => item?.origemVisitantes ?? '',
        },
      ]}
      columns={[
        { id: 'nome', header: 'Estabelecimento', render: (item) => item.nomeEstabelecimento },
        { id: 'periodo', header: 'Mês', render: (item) => formatarPeriodo(item.periodoReferencia) },
        { id: 'leitos', header: 'Leitos ocupados', render: (item) => item.leitosOcupados },
        { id: 'status', header: 'Avaliação', render: (item) => statusLabels[item.status] },
        {
          id: 'publicacao',
          header: 'Publicação',
          render: (item) => (item.publicado ? 'Publicado' : 'Não publicado'),
        },
      ]}
      details={(item) => (
        <dl className="mb-4 grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="font-semibold">Estabelecimento</dt>
            <dd>
              {item.nomeEstabelecimento} · {formatarCnpjCadastur(item.cnpjCadastur)}
            </dd>
          </div>
          <div>
            <dt className="font-semibold">Mês de referência</dt>
            <dd>{formatarPeriodo(item.periodoReferencia)}</dd>
          </div>
          <div>
            <dt className="font-semibold">Avaliação</dt>
            <dd>
              {statusLabels[item.status]} ·{' '}
              {item.estabelecimento.ativo ? 'Estabelecimento ativo' : 'Estabelecimento inativo'}
            </dd>
          </div>
          <div>
            <dt className="font-semibold">Avaliador</dt>
            <dd>{item.validadoPor?.nome ?? 'Ainda não avaliado'}</dd>
          </div>
        </dl>
      )}
      actions={(item) => [
        ...(item.status === 'PENDENTE'
          ? [
              {
                label: 'Aprovar',
                message: 'Aprovar esta coleta? A publicação será feita separadamente.',
                run: async () => (await aprovarColeta(item.id)).coleta,
              },
              {
                label: 'Rejeitar',
                message: 'Rejeitar esta coleta?',
                run: async () => (await rejeitarColeta(item.id)).coleta,
              },
            ]
          : []),
        {
          label: item.publicado ? 'Despublicar' : 'Publicar',
          message: item.publicado
            ? 'Retirar esta coleta dos totais públicos?'
            : 'Incluir esta coleta nos totais públicos?',
          disabled: !item.publicado && (item.status !== 'APROVADO' || !item.estabelecimento.ativo),
          run: async () => (await alterarPublicacaoColeta(item.id, !item.publicado)).coleta,
        },
      ]}
      publicLink={
        <Link to="/indicadores" className="mt-2 inline-block text-brand-purple underline">
          Ver resumo público das coletas
        </Link>
      }
    />
  );
}

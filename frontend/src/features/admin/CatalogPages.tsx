import { useCallback, useState } from 'react';
import { Link } from 'react-router';
import {
  listarSetoresAdmin,
  listarIndicadoresAdmin,
  listarFontesAdmin,
  salvarSetor,
  salvarIndicador,
  salvarFonte,
  listarEstabelecimentos,
  salvarEstabelecimento,
  excluirSetor,
  excluirIndicador,
  excluirFonte,
} from '../../services/cadastros';
import {
  listarRegistrosAdmin,
  criarRegistroIndicador,
  atualizarRegistroIndicador,
  alterarPublicacaoRegistro,
  excluirRegistroIndicador,
} from '../../services/registros';
import { EntityManager, type EditorField } from './shared/EntityManager';
import { text, checked } from './shared/form-values';
import type {
  AdminIndicator,
  AdminSector,
  DataSource,
  Establishment,
} from '../../types/management';
import type { RegistroAdminItem } from '../../types';

const publicLink = (
  <Link to="/indicadores" className="mt-2 inline-block text-brand-purple underline">
    Ver indicadores públicos
  </Link>
);

export function AdminSectorsPage() {
  return (
    <EntityManager<AdminSector>
      title="Setores"
      description="Organize os indicadores por área. Desativar um setor oculta seus indicadores e registros da consulta pública."
      load={listarSetoresAdmin}
      remove={(item) => excluirSetor(item.id)}
      removalMessage={(item) =>
        `Excluir definitivamente o setor “${item.nome}”? A exclusão só é permitida sem indicadores vinculados. Esta ação não pode ser desfeita.`
      }
      save={(data, item) =>
        salvarSetor(
          {
            nome: text(data, 'nome'),
            descricao: text(data, 'descricao') || null,
            ativo: checked(data, 'ativo'),
          },
          item,
        )
      }
      fields={[
        {
          name: 'nome',
          label: 'Nome',
          required: true,
          minLength: 2,
          maxLength: 100,
          value: (item) => item?.nome ?? '',
        },
        {
          name: 'descricao',
          label: 'Descrição',
          type: 'textarea',
          maxLength: 2000,
          value: (item) => item?.descricao ?? '',
        },
        {
          name: 'ativo',
          label: 'Setor ativo',
          type: 'checkbox',
          value: (item) => item?.ativo ?? true,
        },
      ]}
      columns={[
        { id: 'nome', header: 'Nome', render: (item) => item.nome },
        { id: 'ativo', header: 'Situação', render: (item) => (item.ativo ? 'Ativo' : 'Inativo') },
      ]}
      publicLink={publicLink}
    />
  );
}

export function AdminIndicatorsPage() {
  const [sectors, setSectors] = useState<AdminSector[]>([]);
  const load = useCallback(async () => {
    const [items, parents] = await Promise.all([listarIndicadoresAdmin(), listarSetoresAdmin()]);
    setSectors(parents);
    return items;
  }, []);
  return (
    <EntityManager<AdminIndicator>
      title="Indicadores"
      description="Defina o nome, a unidade e o setor do indicador. Os valores são cadastrados em Registros de indicadores."
      load={load}
      remove={(item) => excluirIndicador(item.id)}
      removalMessage={(item) =>
        `Excluir definitivamente o indicador “${item.nome}”? A exclusão só é permitida sem registros vinculados. Esta ação não pode ser desfeita.`
      }
      save={(data, item) =>
        salvarIndicador(
          {
            nome: text(data, 'nome'),
            unidade: text(data, 'unidade'),
            setorId: text(data, 'setorId'),
            descricao: text(data, 'descricao') || null,
            ativo: checked(data, 'ativo'),
          },
          item,
        )
      }
      fields={[
        {
          name: 'nome',
          label: 'Nome',
          required: true,
          minLength: 2,
          maxLength: 140,
          value: (item) => item?.nome ?? '',
        },
        {
          name: 'unidade',
          label: 'Unidade (ex.: pessoas, %, reais)',
          required: true,
          maxLength: 40,
          value: (item) => item?.unidade ?? '',
        },
        {
          name: 'setorId',
          label: 'Setor',
          type: 'select',
          required: true,
          value: (item) => item?.setorId ?? '',
          options: sectors.map((item) => ({
            value: item.id,
            label: `${item.nome}${item.ativo ? '' : ' (inativo)'}`,
          })),
        },
        {
          name: 'descricao',
          label: 'Descrição',
          type: 'textarea',
          maxLength: 2000,
          value: (item) => item?.descricao ?? '',
        },
        {
          name: 'ativo',
          label: 'Indicador ativo',
          type: 'checkbox',
          value: (item) => item?.ativo ?? true,
        },
      ]}
      columns={[
        { id: 'nome', header: 'Nome', render: (item) => item.nome },
        { id: 'setor', header: 'Setor', render: (item) => item.setor.nome },
        { id: 'unidade', header: 'Unidade', render: (item) => item.unidade },
        { id: 'ativo', header: 'Situação', render: (item) => (item.ativo ? 'Ativo' : 'Inativo') },
      ]}
      publicLink={publicLink}
    />
  );
}

export function AdminSourcesPage() {
  return (
    <EntityManager<DataSource>
      title="Fontes de dados"
      description="Identifique de onde vêm os valores publicados, como pesquisas, levantamentos ou órgãos oficiais."
      load={listarFontesAdmin}
      remove={(item) => excluirFonte(item.id)}
      removalMessage={(item) =>
        `Excluir definitivamente a fonte “${item.nome}”? A exclusão só é permitida sem registros vinculados. Esta ação não pode ser desfeita.`
      }
      save={(data, item) =>
        salvarFonte(
          {
            nome: text(data, 'nome'),
            tipo: text(data, 'tipo'),
            descricao: text(data, 'descricao') || null,
            referencia: text(data, 'referencia') || null,
          },
          item,
        )
      }
      fields={[
        {
          name: 'nome',
          label: 'Nome',
          required: true,
          minLength: 2,
          maxLength: 150,
          value: (item) => item?.nome ?? '',
        },
        {
          name: 'tipo',
          label: 'Tipo da fonte',
          required: true,
          maxLength: 50,
          value: (item) => item?.tipo ?? '',
        },
        {
          name: 'referencia',
          label: 'Referência',
          type: 'textarea',
          maxLength: 2000,
          value: (item) => item?.referencia ?? '',
        },
        {
          name: 'descricao',
          label: 'Descrição',
          type: 'textarea',
          maxLength: 2000,
          value: (item) => item?.descricao ?? '',
        },
      ]}
      columns={[
        { id: 'nome', header: 'Nome', render: (item) => item.nome },
        { id: 'tipo', header: 'Tipo', render: (item) => item.tipo },
      ]}
    />
  );
}

export function AdminEstablishmentsPage() {
  return (
    <EntityManager<Establishment>
      title="Estabelecimentos"
      description="Cadastre e atualize os estabelecimentos. Desativar um local bloqueia novos envios e retira suas coletas dos totais públicos."
      load={listarEstabelecimentos}
      save={(data, item) =>
        salvarEstabelecimento(
          {
            nome: text(data, 'nome'),
            cnpjCadastur: text(data, 'cnpjCadastur'),
            tipo: text(data, 'tipo'),
            ativo: checked(data, 'ativo'),
          },
          item,
        )
      }
      fields={[
        {
          name: 'nome',
          label: 'Nome',
          required: true,
          minLength: 3,
          maxLength: 150,
          value: (item) => item?.nome ?? '',
        },
        {
          name: 'cnpjCadastur',
          label: 'CNPJ/Cadastur',
          required: true,
          maxLength: 60,
          value: (item) => item?.cnpjCadastur ?? '',
        },
        {
          name: 'tipo',
          label: 'Tipo de estabelecimento',
          required: true,
          minLength: 2,
          maxLength: 80,
          value: (item) => item?.tipo ?? '',
        },
        {
          name: 'ativo',
          label: 'Estabelecimento ativo',
          type: 'checkbox',
          value: (item) => item?.ativo ?? true,
        },
      ]}
      columns={[
        { id: 'nome', header: 'Nome', render: (item) => item.nome },
        { id: 'id', header: 'CNPJ/Cadastur', render: (item) => item.cnpjCadastur },
        { id: 'tipo', header: 'Tipo', render: (item) => item.tipo },
        { id: 'ativo', header: 'Situação', render: (item) => (item.ativo ? 'Ativo' : 'Inativo') },
      ]}
    />
  );
}

export function AdminRecordsPage() {
  const [indicators, setIndicators] = useState<AdminIndicator[]>([]);
  const [sources, setSources] = useState<DataSource[]>([]);
  const load = useCallback(async () => {
    const [response, indicatorList, sourceList] = await Promise.all([
      listarRegistrosAdmin(),
      listarIndicadoresAdmin(),
      listarFontesAdmin(),
    ]);
    setIndicators(indicatorList);
    setSources(sourceList);
    return response.registros;
  }, []);
  const fields: EditorField<RegistroAdminItem>[] = [
    {
      name: 'indicadorId',
      label: 'Indicador',
      type: 'select',
      required: true,
      value: (item) => item?.indicadorId ?? '',
      options: indicators.map((item) => ({
        value: item.id,
        label: `${item.nome} · ${item.setor.nome}${item.ativo && item.setor.ativo ? '' : ' (inativo)'}`,
      })),
    },
    {
      name: 'fonteId',
      label: 'Fonte de dados',
      type: 'select',
      required: true,
      value: (item) => item?.fonteId ?? '',
      options: sources.map((item) => ({ value: item.id, label: item.nome })),
    },
    {
      name: 'periodo',
      label: 'Data de referência',
      type: 'date',
      required: true,
      value: (item) => item?.periodo.slice(0, 10) ?? '',
    },
    {
      name: 'valor',
      label: 'Valor',
      type: 'number',
      step: '0.01',
      min: -999999999999.99,
      max: 999999999999.99,
      required: true,
      value: (item) => item?.valor ?? '',
    },
    {
      name: 'observacao',
      label: 'Observação interna',
      type: 'textarea',
      maxLength: 2000,
      value: (item) => item?.observacao ?? '',
    },
  ];
  return (
    <EntityManager<RegistroAdminItem>
      title="Registros de indicadores"
      description="Cadastre os valores como rascunho e publique após conferir. Os gráficos públicos usam somente registros publicados de indicadores e setores ativos."
      load={load}
      remove={(item) => excluirRegistroIndicador(item.id)}
      removalMessage={(item) =>
        `Excluir definitivamente o registro de ${item.periodo}, com valor ${Number(item.valor).toLocaleString('pt-BR')}? ${item.publicado ? 'Ele também será retirado dos gráficos e destaques públicos. ' : ''}Esta ação não pode ser desfeita.`
      }
      save={async (data, item) => {
        const payload = {
          indicadorId: text(data, 'indicadorId'),
          fonteId: text(data, 'fonteId'),
          periodo: text(data, 'periodo'),
          valor: text(data, 'valor'),
          observacao: text(data, 'observacao'),
        };
        return (
          item
            ? await atualizarRegistroIndicador(item.id, {
                ...payload,
                observacao: payload.observacao || null,
              })
            : await criarRegistroIndicador({ ...payload, publicado: false })
        ).registro;
      }}
      fields={fields}
      columns={[
        {
          id: 'indicador',
          header: 'Indicador',
          render: (item) =>
            indicators.find((i) => i.id === item.indicadorId)?.nome ?? item.indicadorId,
        },
        {
          id: 'fonte',
          header: 'Fonte',
          render: (item) => sources.find((i) => i.id === item.fonteId)?.nome ?? item.fonteId,
        },
        { id: 'periodo', header: 'Data', render: (item) => item.periodo },
        {
          id: 'valor',
          header: 'Valor',
          render: (item) => Number(item.valor).toLocaleString('pt-BR'),
        },
        {
          id: 'publicado',
          header: 'Situação',
          render: (item) => (item.publicado ? 'Publicado' : 'Rascunho'),
        },
      ]}
      actions={(item) => [
        {
          label: item.publicado ? 'Despublicar' : 'Publicar',
          message: item.publicado
            ? 'Retirar este valor dos gráficos públicos? O cadastro será preservado.'
            : 'Disponibilizar este valor nos indicadores públicos?',
          run: async () => (await alterarPublicacaoRegistro(item.id, !item.publicado)).registro,
        },
      ]}
      publicLink={publicLink}
    />
  );
}

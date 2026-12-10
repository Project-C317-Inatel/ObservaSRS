import { Link } from 'react-router';
import { EntityManager } from './shared/EntityManager';
import { text, checked } from './shared/form-values';
import {
  listarItensPitAdmin,
  criarItemPit,
  atualizarItemPit,
  alterarAtivacaoItemPit,
  revisarItemPit,
} from '../../services/pit';
import type { AdminPitItem } from '../../types';

export function AdminPitPage() {
  return (
    <EntityManager<AdminPitItem>
      title="Inventário PIT"
      description="Cadastre os pontos de interesse turístico, revise as informações e controle sua visibilidade. Somente itens ativos aparecem no inventário público."
      load={listarItensPitAdmin}
      save={async (data, item) => {
        const payload = {
          nome: text(data, 'nome'),
          categoria: text(data, 'categoria'),
          localizacao: text(data, 'localizacao'),
          descricao: text(data, 'descricao'),
          imagemUrl: text(data, 'imagemUrl') || null,
          ativo: checked(data, 'ativo'),
          ...(text(data, 'revisaoPrevistaEm') &&
          text(data, 'revisaoPrevistaEm') !== item?.revisaoPrevistaEm.slice(0, 10)
            ? { revisaoPrevistaEm: text(data, 'revisaoPrevistaEm') }
            : {}),
        };
        return (
          item
            ? await atualizarItemPit(item.id, { ...payload, descricao: payload.descricao || null })
            : await criarItemPit(payload)
        ).item;
      }}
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
          name: 'categoria',
          label: 'Categoria',
          required: true,
          minLength: 2,
          maxLength: 80,
          value: (item) => item?.categoria ?? '',
        },
        {
          name: 'localizacao',
          label: 'Localização',
          required: true,
          minLength: 2,
          maxLength: 150,
          value: (item) => item?.localizacao ?? '',
        },
        {
          name: 'imagemUrl',
          label: 'Endereço da imagem (opcional)',
          type: 'url',
          maxLength: 2000,
          value: (item) => item?.imagemUrl ?? '',
        },
        {
          name: 'descricao',
          label: 'Descrição',
          type: 'textarea',
          maxLength: 4000,
          value: (item) => item?.descricao ?? '',
        },
        {
          name: 'revisaoPrevistaEm',
          label: 'Próxima revisão (opcional)',
          type: 'date',
          value: (item) => item?.revisaoPrevistaEm.slice(0, 10) ?? '',
        },
        {
          name: 'ativo',
          label: 'Visível no inventário público',
          type: 'checkbox',
          value: (item) => item?.ativo ?? false,
        },
      ]}
      columns={[
        { id: 'nome', header: 'Nome', render: (item) => item.nome },
        { id: 'categoria', header: 'Categoria', render: (item) => item.categoria },
        {
          id: 'ativo',
          header: 'Visibilidade',
          render: (item) => (item.ativo ? 'Visível' : 'Oculto'),
        },
        {
          id: 'revisao',
          header: 'Revisão',
          render: (item) => (item.revisaoPendente ? 'Pendente' : 'Em dia'),
        },
      ]}
      actions={(item) => [
        {
          label: item.ativo ? 'Ocultar' : 'Exibir',
          message: item.ativo
            ? 'Ocultar este item do inventário público?'
            : 'Exibir este item no inventário público?',
          run: async () => (await alterarAtivacaoItemPit(item.id, !item.ativo)).item,
        },
        {
          label: 'Registrar revisão',
          message: 'Confirmar que as informações deste item foram revisadas?',
          run: async () => (await revisarItemPit(item.id)).item,
        },
      ]}
      publicLink={
        <Link to="/inventario" className="mt-2 inline-block text-brand-purple underline">
          Ver inventário público
        </Link>
      }
    />
  );
}

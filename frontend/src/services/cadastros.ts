import { api } from './api';
import type {
  AdminSector,
  AdminIndicator,
  DataSource,
  SectorInput,
  IndicatorInput,
  SourceInput,
  Establishment,
  EstablishmentInput,
} from '../types/management';
import { listarTodasPaginas } from './paginacao';

export async function listarSetoresAdmin() {
  return (await api.get<{ setores: AdminSector[] }>('/admin/setores')).setores;
}
export async function listarIndicadoresAdmin() {
  return (await api.get<{ indicadores: AdminIndicator[] }>('/admin/indicadores')).indicadores;
}
export async function listarFontesAdmin() {
  return (await api.get<{ fontes: DataSource[] }>('/admin/fontes-dados')).fontes;
}

export function excluirSetor(id: string): Promise<void> {
  return api.delete<void>(`/admin/setores/${id}`);
}
export function excluirIndicador(id: string): Promise<void> {
  return api.delete<void>(`/admin/indicadores/${id}`);
}
export function excluirFonte(id: string): Promise<void> {
  return api.delete<void>(`/admin/fontes-dados/${id}`);
}
function changes<T extends object>(data: T, item: object): Partial<T> {
  return Object.fromEntries(
    Object.entries(data).filter(([key, value]) => value !== (item as Record<string, unknown>)[key]),
  ) as Partial<T>;
}
export async function salvarSetor(data: SectorInput, item: AdminSector | null = null) {
  const body = item ? changes(data, item) : { ...data, descricao: data.descricao ?? undefined };
  if (item && !Object.keys(body).length) return item;
  return (
    item
      ? await api.patch<{ setor: AdminSector }>(`/admin/setores/${item.id}`, body)
      : await api.post<{ setor: AdminSector }>('/admin/setores', body)
  ).setor;
}
export async function salvarIndicador(data: IndicatorInput, item: AdminIndicator | null = null) {
  const body = item ? changes(data, item) : { ...data, descricao: data.descricao ?? undefined };
  if (item && !Object.keys(body).length) return item;
  return (
    item
      ? await api.patch<{ indicador: AdminIndicator }>(`/admin/indicadores/${item.id}`, body)
      : await api.post<{ indicador: AdminIndicator }>('/admin/indicadores', body)
  ).indicador;
}
export async function salvarFonte(data: SourceInput, item: DataSource | null = null) {
  const body = item
    ? changes(data, item)
    : { ...data, descricao: data.descricao ?? undefined, referencia: data.referencia ?? undefined };
  if (item && !Object.keys(body).length) return item;
  return (
    item
      ? await api.patch<{ fonte: DataSource }>(`/admin/fontes-dados/${item.id}`, body)
      : await api.post<{ fonte: DataSource }>('/admin/fontes-dados', body)
  ).fonte;
}
export async function listarEstabelecimentos() {
  return (
    await listarTodasPaginas<'estabelecimentos', Establishment>(
      '/admin/estabelecimentos',
      'estabelecimentos',
    )
  ).estabelecimentos;
}
export async function salvarEstabelecimento(
  data: EstablishmentInput,
  item: Establishment | null = null,
) {
  const body = item ? changes(data, item) : data;
  if (item && !Object.keys(body).length) return item;
  return (
    item
      ? await api.patch<{ estabelecimento: Establishment }>(
          `/admin/estabelecimentos/${item.id}`,
          body,
        )
      : await api.post<{ estabelecimento: Establishment }>('/admin/estabelecimentos', body)
  ).estabelecimento;
}

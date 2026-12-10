import type { Setor, Indicador } from './api';

export interface AdminSector extends Setor {
  ativo: boolean;
}
export interface AdminIndicator extends Omit<Indicador, 'setor'> {
  ativo: boolean;
  setor: AdminSector;
}
export interface DataSource {
  id: string;
  nome: string;
  tipo: string;
  descricao: string | null;
  referencia: string | null;
}
export interface Establishment {
  id: string;
  nome: string;
  cnpjCadastur: string;
  tipo: string;
  ativo: boolean;
}
export interface CollectionSummary {
  periodoReferencia: string;
  estabelecimentos: number;
  leitosOcupados: number;
}
export interface SectorInput {
  nome: string;
  descricao?: string | null;
  ativo: boolean;
}
export interface IndicatorInput extends SectorInput {
  setorId: string;
  unidade: string;
}
export interface SourceInput {
  nome: string;
  tipo: string;
  descricao?: string | null;
  referencia?: string | null;
}
export type EstablishmentInput = Omit<Establishment, 'id'>;

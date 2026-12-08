import { api } from './api';
import type {
  AccessRequest,
  EvaluationResponse,
  ListAccessRequestsResponse,
  RequestStatus,
} from '../types';

export async function listAccessRequests(
  status?: RequestStatus,
): Promise<ListAccessRequestsResponse> {
  if (!status) {
    const pages = await Promise.all(
      (['PENDENTE', 'APROVADO', 'REJEITADO'] as const).map((value) => listAccessRequests(value)),
    );
    return {
      solicitacoes: pages
        .flatMap((page) => page.solicitacoes)
        .sort((a, b) => a.criadoEm.localeCompare(b.criadoEm)),
    };
  }
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  return api.get<ListAccessRequestsResponse>(`/admin/solicitacoes${query}`);
}

export async function alterarAcessoConta(id: string, ativo: boolean): Promise<AccessRequest> {
  return (
    await api.patch<{ conta: AccessRequest }>(
      `/admin/contas/${id}/${ativo ? 'reativar' : 'desativar'}`,
      {},
    )
  ).conta;
}

export function approveAccessRequest(id: string): Promise<EvaluationResponse> {
  return api.patch<EvaluationResponse>(`/admin/solicitacoes/${id}/aprovar`);
}

export function rejectAccessRequest(id: string): Promise<EvaluationResponse> {
  return api.patch<EvaluationResponse>(`/admin/solicitacoes/${id}/rejeitar`);
}

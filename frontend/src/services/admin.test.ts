import { beforeEach, describe, expect, it, vi } from 'vitest';

import { api } from './api';
import { listAccessRequests } from './admin';

vi.mock('./api', () => ({
  api: {
    get: vi.fn(),
  },
}));

describe('admin service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('reúne os três status porque a API usa PENDENTE quando o status é omitido', async () => {
    vi.mocked(api.get).mockResolvedValue({ solicitacoes: [] });

    await listAccessRequests();

    expect(api.get).toHaveBeenCalledWith('/admin/solicitacoes?status=PENDENTE');
    expect(api.get).toHaveBeenCalledWith('/admin/solicitacoes?status=APROVADO');
    expect(api.get).toHaveBeenCalledWith('/admin/solicitacoes?status=REJEITADO');
  });

  it('envia o status selecionado como query string', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ solicitacoes: [] });

    await listAccessRequests('APROVADO');

    expect(api.get).toHaveBeenCalledWith('/admin/solicitacoes?status=APROVADO');
  });
});

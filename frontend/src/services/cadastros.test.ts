import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from './api';
import { salvarIndicador, salvarFonte, salvarSetor } from './cadastros';
import type { AdminIndicator, AdminSector } from '../types/management';
vi.mock('./api', () => ({ api: { post: vi.fn(), patch: vi.fn(), get: vi.fn() } }));
describe('Cadastros administrativos', () => {
  beforeEach(() => vi.resetAllMocks());
  it('edita apenas a descrição, sem tentar reativar um indicador de setor inativo', async () => {
    const setor: AdminSector = { id: 's', nome: 'Cultura', descricao: null, ativo: false };
    const item: AdminIndicator = {
      id: 'i',
      nome: 'Visitantes',
      unidade: 'pessoas',
      setorId: 's',
      setor: setor,
      ativo: true,
      descricao: null,
    };
    vi.mocked(api.patch).mockResolvedValue({ indicador: { ...item, descricao: 'Texto revisado' } });
    await salvarIndicador(
      {
        nome: item.nome,
        unidade: item.unidade,
        setorId: item.setorId,
        ativo: item.ativo,
        descricao: 'Texto revisado',
      },
      item,
    );
    expect(api.patch).toHaveBeenCalledWith('/admin/indicadores/i', { descricao: 'Texto revisado' });
  });
  it('não envia null no cadastro de uma fonte, mas permite limpar os campos na edição', async () => {
    const item = {
      id: 'f',
      nome: 'Pesquisa',
      tipo: 'Levantamento',
      descricao: 'Antiga',
      referencia: 'Anterior',
    };
    vi.mocked(api.post).mockResolvedValue({ fonte: item });
    vi.mocked(api.patch).mockResolvedValue({
      fonte: { ...item, descricao: null, referencia: null },
    });
    await salvarFonte({
      nome: 'Pesquisa',
      tipo: 'Levantamento',
      descricao: null,
      referencia: null,
    });
    expect(api.post).toHaveBeenCalledWith('/admin/fontes-dados', {
      nome: 'Pesquisa',
      tipo: 'Levantamento',
      descricao: undefined,
      referencia: undefined,
    });
    await salvarFonte(
      { nome: 'Pesquisa', tipo: 'Levantamento', descricao: null, referencia: null },
      item,
    );
    expect(api.patch).toHaveBeenCalledWith('/admin/fontes-dados/f', {
      descricao: null,
      referencia: null,
    });
  });
  it('preserva o cadastro quando não há alterações, sem enviar um PATCH vazio', async () => {
    const item = { id: 's', nome: 'Cultura', descricao: null, ativo: true };
    expect(await salvarSetor({ nome: 'Cultura', descricao: null, ativo: true }, item)).toEqual(
      item,
    );
    expect(api.patch).not.toHaveBeenCalled();
  });
});

import type { Express } from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const database = vi.hoisted(() => ({
  usuarioAdmin: { findUnique: vi.fn() },
  setor: { delete: vi.fn() },
  indicador: { delete: vi.fn() },
  fonteDado: { delete: vi.fn() },
  registroIndicador: { delete: vi.fn() },
}));
vi.mock('../src/shared/database/prisma.js', () => ({ prisma: database }));

const id = '11111111-1111-4111-8111-111111111111';
const casos = [
  {
    rota: '/admin/setores',
    modelo: 'setor',
    naoEncontrado: 'sector_not_found',
    vinculado: 'sector_in_use',
  },
  {
    rota: '/admin/indicadores',
    modelo: 'indicador',
    naoEncontrado: 'indicator_not_found',
    vinculado: 'indicator_in_use',
  },
  {
    rota: '/admin/fontes-dados',
    modelo: 'fonteDado',
    naoEncontrado: 'data_source_not_found',
    vinculado: 'data_source_in_use',
  },
  {
    rota: '/admin/registros-indicadores',
    modelo: 'registroIndicador',
    naoEncontrado: 'indicator_record_not_found',
    vinculado: null,
  },
] as const;
let app: Express;
let erroPrisma: (code: string) => Error;

function sessao(papel: 'ADMIN' | 'SUPER_ADMIN' | 'EDITOR') {
  database.usuarioAdmin.findUnique.mockResolvedValue({
    id,
    nome: 'Conta de teste',
    email: 'teste@teste.local',
    papel,
    status: 'APROVADO',
    ativo: true,
    versaoSessao: 0,
  });
  const token = jwt.sign({ sub: id, papel, versaoSessao: 0 }, process.env.JWT_SECRET!, {
    expiresIn: 60,
  });
  return `${process.env.AUTH_COOKIE_NAME}=${token}`;
}

beforeEach(async () => {
  vi.resetAllMocks();
  vi.resetModules();
  const { Prisma } = await import('../src/generated/prisma/client.js');
  erroPrisma = (code) =>
    new Prisma.PrismaClientKnownRequestError('Erro simulado de persistência', {
      code,
      clientVersion: 'teste',
    });
  ({ app } = await import('../src/app.js'));
});

describe('Exclusão de cadastros administrativos', () => {
  for (const caso of casos) {
    it(`protege ${caso.rota} contra acesso anônimo e EDITOR`, async () => {
      await request(app).delete(`${caso.rota}/${id}`).expect(401);
      await request(app).delete(`${caso.rota}/${id}`).set('Cookie', sessao('EDITOR')).expect(403);
      expect(database[caso.modelo].delete).not.toHaveBeenCalled();
    });

    it.each(['ADMIN', 'SUPER_ADMIN'] as const)(
      `${caso.rota} permite exclusão por %s e retorna 204`,
      async (papel) => {
        database[caso.modelo].delete.mockResolvedValue({ id });
        const resposta = await request(app)
          .delete(`${caso.rota}/${id}`)
          .set('Cookie', sessao(papel));
        expect(resposta.status).toBe(204);
        expect(resposta.text).toBe('');
        expect(database[caso.modelo].delete).toHaveBeenCalledWith({ where: { id } });
        for (const outro of casos.filter((item) => item.modelo !== caso.modelo)) {
          expect(database[outro.modelo].delete).not.toHaveBeenCalled();
        }
      },
    );

    it(`${caso.rota} retorna 404 para cadastro inexistente`, async () => {
      database[caso.modelo].delete.mockRejectedValue(erroPrisma('P2025'));
      const resposta = await request(app)
        .delete(`${caso.rota}/${id}`)
        .set('Cookie', sessao('ADMIN'));
      expect(resposta.status).toBe(404);
      expect(resposta.body.error).toBe(caso.naoEncontrado);
    });

    it(`${caso.rota} valida o ID antes de excluir`, async () => {
      await request(app).delete(`${caso.rota}/invalido`).set('Cookie', sessao('ADMIN')).expect(400);
      expect(database[caso.modelo].delete).not.toHaveBeenCalled();
    });

    if (caso.vinculado) {
      it(`${caso.rota} retorna 409 para vínculos protegidos pelo banco`, async () => {
        database[caso.modelo].delete.mockRejectedValue(erroPrisma('P2003'));
        const resposta = await request(app)
          .delete(`${caso.rota}/${id}`)
          .set('Cookie', sessao('ADMIN'));
        expect(resposta.status).toBe(409);
        expect(resposta.body.error).toBe(caso.vinculado);
        expect(resposta.body.message).not.toContain('Erro simulado');
      });
    }
  }
});

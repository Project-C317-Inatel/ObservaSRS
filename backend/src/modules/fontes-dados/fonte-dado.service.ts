import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../shared/database/prisma.js';
import { AppError } from '../../shared/errors/app-error.js';
import type {
  CadastroFonteDadoInput,
  EdicaoFonteDadoInput,
  ListarFontesDadosInput,
} from './fonte-dado.schemas.js';

export function cadastrarFonteDado(dados: CadastroFonteDadoInput) {
  return prisma.fonteDado.create({ data: dados });
}

export async function editarFonteDado(id: string, dados: EdicaoFonteDadoInput) {
  try {
    return await prisma.fonteDado.update({ where: { id }, data: dados });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      throw new AppError(404, 'data_source_not_found', 'Fonte de dados nao encontrada.');
    }

    throw error;
  }
}

export function listarFontesDados({ tipo }: ListarFontesDadosInput) {
  return prisma.fonteDado.findMany({
    where: { tipo },
    orderBy: { nome: 'asc' },
  });
}

export async function buscarFonteDado(id: string) {
  const fonte = await prisma.fonteDado.findUnique({ where: { id } });

  if (!fonte) {
    throw new AppError(404, 'data_source_not_found', 'Fonte de dados nao encontrada.');
  }

  return fonte;
}

export async function excluirFonteDado(id: string): Promise<void> {
  try {
    await prisma.fonteDado.delete({ where: { id } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') {
        throw new AppError(404, 'data_source_not_found', 'Fonte de dados nao encontrada.');
      }
      if (error.code === 'P2003') {
        throw new AppError(
          409,
          'data_source_in_use',
          'Esta fonte possui registros vinculados. Exclua ou transfira os registros antes de excluir a fonte.',
        );
      }
    }
    throw error;
  }
}

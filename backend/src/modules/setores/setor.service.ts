import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../shared/database/prisma.js';
import { AppError } from '../../shared/errors/app-error.js';
import type { CadastroSetorInput, EdicaoSetorInput, ListarSetoresInput } from './setor.schemas.js';

export async function cadastrarSetor(dados: CadastroSetorInput) {
  try {
    return await prisma.setor.create({ data: dados });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AppError(
        409,
        'sector_name_already_registered',
        'Ja existe um setor com este nome.',
      );
    }

    throw error;
  }
}

export async function editarSetor(id: string, dados: EdicaoSetorInput) {
  try {
    return await prisma.setor.update({ where: { id }, data: dados });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        throw new AppError(
          409,
          'sector_name_already_registered',
          'Ja existe um setor com este nome.',
        );
      }

      if (error.code === 'P2025') {
        throw new AppError(404, 'sector_not_found', 'Setor nao encontrado.');
      }
    }

    throw error;
  }
}

export function listarSetores({ ativo }: ListarSetoresInput) {
  return prisma.setor.findMany({
    where: { ativo },
    orderBy: { nome: 'asc' },
  });
}

export async function buscarSetor(id: string) {
  const setor = await prisma.setor.findUnique({ where: { id } });

  if (!setor) {
    throw new AppError(404, 'sector_not_found', 'Setor nao encontrado.');
  }

  return setor;
}

export async function excluirSetor(id: string): Promise<void> {
  try {
    await prisma.setor.delete({ where: { id } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') {
        throw new AppError(404, 'sector_not_found', 'Setor nao encontrado.');
      }
      if (error.code === 'P2003') {
        throw new AppError(
          409,
          'sector_in_use',
          'Este setor possui indicadores vinculados. Remova ou transfira os indicadores antes de excluir, ou desative o setor para preservar o historico.',
        );
      }
    }
    throw error;
  }
}

import 'dotenv/config';

import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { PrismaPg } from '@prisma/adapter-pg';
import { PDFDocument } from 'pdf-lib';
import { hash } from 'bcryptjs';
import { z } from 'zod';

import { PrismaClient } from '../src/generated/prisma/client.js';

const seedEnvSchema = z.object({
  E2E_DATABASE_URL: z.string().min(1),
  E2E_SUPER_ADMIN_SEED_SENHA: z.string().min(8),
  E2E_ADMIN_SEED_SENHA: z.string().min(8),
});

const seedEnv = seedEnvSchema.parse({
  E2E_DATABASE_URL: process.env.E2E_DATABASE_URL,
  E2E_SUPER_ADMIN_SEED_SENHA: process.env.E2E_SUPER_ADMIN_SEED_SENHA ?? 'senha-e2e-super-admin',
  E2E_ADMIN_SEED_SENHA: process.env.E2E_ADMIN_SEED_SENHA ?? 'senha-e2e-admin',
});

const ids = {
  superAdmin: '00000000-0000-4000-8000-000000000001',
  admin: '00000000-0000-4000-8000-000000000002',
  pending: '00000000-0000-4000-8000-000000000003',
  rejected: '00000000-0000-4000-8000-000000000004',
  activeSector: '00000000-0000-4000-8000-000000000011',
  inactiveSector: '00000000-0000-4000-8000-000000000012',
  activeIndicator: '00000000-0000-4000-8000-000000000021',
  inactiveIndicator: '00000000-0000-4000-8000-000000000022',
  source: '00000000-0000-4000-8000-000000000031',
  publishedRecord: '00000000-0000-4000-8000-000000000041',
  draftRecord: '00000000-0000-4000-8000-000000000042',
  activePit: '00000000-0000-4000-8000-000000000051',
  inactivePit: '00000000-0000-4000-8000-000000000052',
  establishment: '00000000-0000-4000-8000-000000000061',
  publishedReport: '00000000-0000-4000-8000-000000000071',
  draftReport: '00000000-0000-4000-8000-000000000072',
} as const;

const pdfKey = '00000000-0000-4000-8000-000000000081.pdf';

const adapter = new PrismaPg({ connectionString: seedEnv.E2E_DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function criarPdfE2e(): Promise<number> {
  const documento = await PDFDocument.create();
  documento.addPage([300, 200]);
  const arquivo = Buffer.from(await documento.save());
  const pasta = resolve(
    process.cwd(),
    process.env.RELATORIOS_STORAGE_DIR ?? 'storage/e2e-relatorios',
  );

  await mkdir(pasta, { recursive: true });
  await writeFile(resolve(pasta, pdfKey), arquivo);
  return arquivo.length;
}

async function main(): Promise<void> {
  const agora = new Date('2026-01-15T12:00:00.000Z');
  const senhaSuperAdmin = await hash(seedEnv.E2E_SUPER_ADMIN_SEED_SENHA, 12);
  const senhaAdmin = await hash(seedEnv.E2E_ADMIN_SEED_SENHA, 12);
  const arquivoTamanho = await criarPdfE2e();

  await prisma.usuarioAdmin.upsert({
    where: { id: ids.superAdmin },
    update: {
      nome: 'E2E Super Administrador',
      email: 'e2e-super-admin@observasrs.local',
      senhaHash: senhaSuperAdmin,
      papel: 'SUPER_ADMIN',
      status: 'APROVADO',
      ativo: true,
      avaliadoEm: agora,
      avaliadoPorId: null,
    },
    create: {
      id: ids.superAdmin,
      nome: 'E2E Super Administrador',
      email: 'e2e-super-admin@observasrs.local',
      senhaHash: senhaSuperAdmin,
      papel: 'SUPER_ADMIN',
      status: 'APROVADO',
      ativo: true,
      avaliadoEm: agora,
    },
  });

  await prisma.usuarioAdmin.upsert({
    where: { id: ids.admin },
    update: {
      nome: 'E2E Administrador',
      email: 'e2e-admin@observasrs.local',
      senhaHash: senhaAdmin,
      papel: 'ADMIN',
      status: 'APROVADO',
      ativo: true,
      avaliadoEm: agora,
      avaliadoPorId: ids.superAdmin,
    },
    create: {
      id: ids.admin,
      nome: 'E2E Administrador',
      email: 'e2e-admin@observasrs.local',
      senhaHash: senhaAdmin,
      papel: 'ADMIN',
      status: 'APROVADO',
      ativo: true,
      avaliadoEm: agora,
      avaliadoPorId: ids.superAdmin,
    },
  });

  await prisma.usuarioAdmin.upsert({
    where: { id: ids.pending },
    update: {
      nome: 'E2E Conta Pendente',
      email: 'e2e-pendente@observasrs.local',
      senhaHash: senhaAdmin,
      papel: 'ADMIN',
      status: 'PENDENTE',
      ativo: false,
      avaliadoEm: null,
      avaliadoPorId: null,
    },
    create: {
      id: ids.pending,
      nome: 'E2E Conta Pendente',
      email: 'e2e-pendente@observasrs.local',
      senhaHash: senhaAdmin,
      papel: 'ADMIN',
      status: 'PENDENTE',
      ativo: false,
    },
  });

  await prisma.usuarioAdmin.upsert({
    where: { id: ids.rejected },
    update: {
      nome: 'E2E Conta Rejeitada',
      email: 'e2e-rejeitada@observasrs.local',
      senhaHash: senhaAdmin,
      papel: 'ADMIN',
      status: 'REJEITADO',
      ativo: false,
      avaliadoEm: agora,
      avaliadoPorId: ids.superAdmin,
    },
    create: {
      id: ids.rejected,
      nome: 'E2E Conta Rejeitada',
      email: 'e2e-rejeitada@observasrs.local',
      senhaHash: senhaAdmin,
      papel: 'ADMIN',
      status: 'REJEITADO',
      ativo: false,
      avaliadoEm: agora,
      avaliadoPorId: ids.superAdmin,
    },
  });

  await prisma.setor.upsert({
    where: { id: ids.activeSector },
    update: { nome: 'E2E Turismo', descricao: 'Setor ativo para testes E2E', ativo: true },
    create: {
      id: ids.activeSector,
      nome: 'E2E Turismo',
      descricao: 'Setor ativo para testes E2E',
      ativo: true,
    },
  });

  await prisma.setor.upsert({
    where: { id: ids.inactiveSector },
    update: { nome: 'E2E Setor Inativo', descricao: 'Setor inativo para testes E2E', ativo: false },
    create: {
      id: ids.inactiveSector,
      nome: 'E2E Setor Inativo',
      descricao: 'Setor inativo para testes E2E',
      ativo: false,
    },
  });

  await prisma.indicador.upsert({
    where: { id: ids.activeIndicator },
    update: {
      nome: 'E2E Ocupacao Hoteleira',
      unidade: '%',
      descricao: 'Indicador ativo para testes E2E',
      setorId: ids.activeSector,
      ativo: true,
    },
    create: {
      id: ids.activeIndicator,
      nome: 'E2E Ocupacao Hoteleira',
      unidade: '%',
      descricao: 'Indicador ativo para testes E2E',
      setorId: ids.activeSector,
      ativo: true,
    },
  });

  await prisma.indicador.upsert({
    where: { id: ids.inactiveIndicator },
    update: {
      nome: 'E2E Indicador Inativo',
      unidade: 'unidade',
      descricao: 'Indicador inativo para testes E2E',
      setorId: ids.inactiveSector,
      ativo: false,
    },
    create: {
      id: ids.inactiveIndicator,
      nome: 'E2E Indicador Inativo',
      unidade: 'unidade',
      descricao: 'Indicador inativo para testes E2E',
      setorId: ids.inactiveSector,
      ativo: false,
    },
  });

  await prisma.fonteDado.upsert({
    where: { id: ids.source },
    update: {
      nome: 'E2E Fonte Oficial',
      descricao: 'Fonte de dados para testes E2E',
      tipo: 'OFICIAL',
      referencia: 'https://observasrs.local/e2e',
    },
    create: {
      id: ids.source,
      nome: 'E2E Fonte Oficial',
      descricao: 'Fonte de dados para testes E2E',
      tipo: 'OFICIAL',
      referencia: 'https://observasrs.local/e2e',
    },
  });

  await prisma.registroIndicador.upsert({
    where: { id: ids.publishedRecord },
    update: {
      indicadorId: ids.activeIndicator,
      fonteId: ids.source,
      periodo: new Date('2025-12-01T00:00:00.000Z'),
      valor: 72.5,
      publicado: true,
      observacao: 'Registro publicado para testes E2E',
    },
    create: {
      id: ids.publishedRecord,
      indicadorId: ids.activeIndicator,
      fonteId: ids.source,
      periodo: new Date('2025-12-01T00:00:00.000Z'),
      valor: 72.5,
      publicado: true,
      observacao: 'Registro publicado para testes E2E',
    },
  });

  await prisma.registroIndicador.upsert({
    where: { id: ids.draftRecord },
    update: {
      indicadorId: ids.activeIndicator,
      fonteId: ids.source,
      periodo: new Date('2025-11-01T00:00:00.000Z'),
      valor: 68.25,
      publicado: false,
      observacao: 'Registro não publicado para testes E2E',
    },
    create: {
      id: ids.draftRecord,
      indicadorId: ids.activeIndicator,
      fonteId: ids.source,
      periodo: new Date('2025-11-01T00:00:00.000Z'),
      valor: 68.25,
      publicado: false,
      observacao: 'Registro não publicado para testes E2E',
    },
  });

  await prisma.itemPit.upsert({
    where: { id: ids.activePit },
    update: {
      nome: 'E2E Museu Municipal',
      categoria: 'Cultura',
      descricao: 'Item PIT ativo para testes E2E',
      imagemUrl: null,
      localizacao: 'Centro',
      ativo: true,
      revisadoEm: agora,
      revisaoPrevistaEm: new Date('2027-01-15T00:00:00.000Z'),
    },
    create: {
      id: ids.activePit,
      nome: 'E2E Museu Municipal',
      categoria: 'Cultura',
      descricao: 'Item PIT ativo para testes E2E',
      localizacao: 'Centro',
      ativo: true,
      revisadoEm: agora,
      revisaoPrevistaEm: new Date('2027-01-15T00:00:00.000Z'),
    },
  });

  await prisma.itemPit.upsert({
    where: { id: ids.inactivePit },
    update: {
      nome: 'E2E Item PIT Inativo',
      categoria: 'Lazer',
      descricao: 'Item PIT inativo para testes E2E',
      imagemUrl: null,
      localizacao: 'Bairro',
      ativo: false,
      revisadoEm: agora,
      revisaoPrevistaEm: new Date('2027-01-15T00:00:00.000Z'),
    },
    create: {
      id: ids.inactivePit,
      nome: 'E2E Item PIT Inativo',
      categoria: 'Lazer',
      descricao: 'Item PIT inativo para testes E2E',
      localizacao: 'Bairro',
      ativo: false,
      revisadoEm: agora,
      revisaoPrevistaEm: new Date('2027-01-15T00:00:00.000Z'),
    },
  });

  await prisma.estabelecimento.upsert({
    where: { id: ids.establishment },
    update: {
      nome: 'E2E Hotel Central',
      cnpjCadastur: 'E2E-000000000001',
      tipo: 'Hotel',
      ativo: true,
    },
    create: {
      id: ids.establishment,
      nome: 'E2E Hotel Central',
      cnpjCadastur: 'E2E-000000000001',
      tipo: 'Hotel',
      ativo: true,
    },
  });

  await prisma.relatorio.upsert({
    where: { id: ids.publishedReport },
    update: {
      titulo: 'E2E Relatorio Publicado',
      descricao: 'Relatorio publicado para testes E2E',
      tipo: 'TRIMESTRAL',
      periodoReferencia: '2025-T4',
      arquivoChave: pdfKey,
      arquivoNome: 'e2e-relatorio-publicado.pdf',
      arquivoTamanho,
      criadoPorId: ids.admin,
      publicado: true,
      publicadoEm: agora,
    },
    create: {
      id: ids.publishedReport,
      titulo: 'E2E Relatorio Publicado',
      descricao: 'Relatorio publicado para testes E2E',
      tipo: 'TRIMESTRAL',
      periodoReferencia: '2025-T4',
      arquivoChave: pdfKey,
      arquivoNome: 'e2e-relatorio-publicado.pdf',
      arquivoTamanho,
      criadoPorId: ids.admin,
      publicado: true,
      publicadoEm: agora,
    },
  });

  await prisma.relatorio.upsert({
    where: { id: ids.draftReport },
    update: {
      titulo: 'E2E Relatorio Rascunho',
      descricao: 'Relatorio rascunho para testes E2E',
      tipo: 'ANUAL',
      periodoReferencia: '2025',
      arquivoChave: null,
      arquivoNome: null,
      arquivoTamanho: null,
      criadoPorId: ids.admin,
      publicado: false,
      publicadoEm: null,
    },
    create: {
      id: ids.draftReport,
      titulo: 'E2E Relatorio Rascunho',
      descricao: 'Relatorio rascunho para testes E2E',
      tipo: 'ANUAL',
      periodoReferencia: '2025',
      criadoPorId: ids.admin,
      publicado: false,
    },
  });

  console.log('Banco E2E preparado com dados determinísticos.');
}

main()
  .catch((error: unknown) => {
    console.error('Nao foi possivel preparar o banco E2E.', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

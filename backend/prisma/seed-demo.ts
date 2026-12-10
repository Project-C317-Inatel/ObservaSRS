/**
 * Dados de DEMONSTRAÇÃO do ObservaSRS (números fictícios), para apresentar o site
 * com a home, os gráficos, os relatórios e o PIT preenchidos.
 *
 *   npm run db:demo            cria ou atualiza os dados de demonstração
 *   npm run db:demo:remover    apaga só os dados de demonstração
 *
 * Todos os registros usam ids fixos que começam com "dddddddd-", então rodar de novo
 * não duplica nada, e a remoção não toca em dados cadastrados pela equipe.
 * As fontes de dados levam "(demonstração)" no nome, para ninguém confundir com dados oficiais.
 * Os itens do PIT são a exceção: usam informações reais e públicas da cidade.
 */
import 'dotenv/config';

import { mkdir, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { PrismaPg } from '@prisma/adapter-pg';
import { PDFDocument, StandardFonts } from 'pdf-lib';

import { PrismaClient } from '../src/generated/prisma/client.js';

if (process.env.NODE_ENV === 'production') {
  throw new Error('Os dados de demonstração não podem ser usados em produção.');
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('Defina DATABASE_URL no backend/.env antes de rodar os dados de demonstração.');
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
const pastaPdfs = resolve(
  process.cwd(),
  process.env.RELATORIOS_STORAGE_DIR ?? 'storage/relatorios',
);

/** Gera um id fixo de demonstração: demoId(1) → dddddddd-0000-4000-8000-000000000001 */
function demoId(numero: number) {
  return `dddddddd-0000-4000-8000-${numero.toString(16).padStart(12, '0')}`;
}

/** "2026-11" → 1º dia do mês, no formato que o banco guarda. */
function mes(periodo: string) {
  return new Date(`${periodo}-01T00:00:00.000Z`);
}

const MESES = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];

const setores = {
  hospedagem: { id: demoId(1), nome: 'Hospedagem', descricao: 'Hotéis, pousadas e similares.' },
  turismo: { id: demoId(2), nome: 'Turismo', descricao: 'Visão geral do setor turístico.' },
  alimentacao: { id: demoId(3), nome: 'Alimentação', descricao: 'Bares e restaurantes.' },
  guias: { id: demoId(4), nome: 'Guias de turismo', descricao: 'Guias cadastrados.' },
  transporte: { id: demoId(5), nome: 'Transporte', descricao: 'Transporte turístico.' },
  agencias: { id: demoId(6), nome: 'Agências', descricao: 'Agências de turismo.' },
  eventos: { id: demoId(7), nome: 'Eventos', descricao: 'Organizadores de eventos.' },
};

const fontes = {
  observatorio: {
    id: demoId(11),
    nome: 'Observatório SMCELT (demonstração)',
    descricao: 'Valores fictícios para demonstrar o site.',
    tipo: 'DEMONSTRACAO',
  },
  cadastur: {
    id: demoId(12),
    nome: 'Cadastur por setor (demonstração)',
    descricao: 'Quantidade fictícia de empresas por setor.',
    tipo: 'DEMONSTRACAO',
  },
};

/**
 * Indicadores. Os nomes dos 4 primeiros são os que a home procura para os cards
 * (ver frontend/src/shared/metricas.ts); os demais alimentam a página Indicadores.
 */
const indicadores = {
  hospedagens: {
    id: demoId(21),
    nome: 'Meios de hospedagem',
    unidade: 'estabelecimentos',
    setor: setores.hospedagem,
  },
  leitos: { id: demoId(22), nome: 'Leitos ocupados', unidade: 'leitos', setor: setores.hospedagem },
  empresas: {
    id: demoId(23),
    nome: 'Empresas cadastradas',
    unidade: 'empresas',
    setor: setores.turismo,
  },
  empregos: {
    id: demoId(24),
    nome: 'Empregos gerados',
    unidade: 'empregos',
    setor: setores.turismo,
  },
  visitantes: {
    id: demoId(25),
    nome: 'Fluxo de visitantes',
    unidade: 'visitantes',
    setor: setores.hospedagem,
  },
  ocupacao: { id: demoId(26), nome: 'Taxa de ocupação', unidade: '%', setor: setores.hospedagem },
  pernoites: { id: demoId(27), nome: 'Pernoites', unidade: 'pernoites', setor: setores.hospedagem },
  estada: { id: demoId(28), nome: 'Estada média', unidade: 'dias', setor: setores.hospedagem },
};

/** Gráfico "Empresas por setor": um indicador "Empresas cadastradas" em cada setor. */
const empresasPorSetor = [
  { id: demoId(31), setor: setores.alimentacao, quantidade: 72 },
  { id: demoId(32), setor: setores.hospedagem, quantidade: 58 },
  { id: demoId(33), setor: setores.guias, quantidade: 32 },
  { id: demoId(34), setor: setores.transporte, quantidade: 31 },
  { id: demoId(35), setor: setores.agencias, quantidade: 24 },
  { id: demoId(36), setor: setores.eventos, quantidade: 19 },
];

/**
 * Séries mensais (junho a novembro de 2026), todas na fonte do Observatório.
 * O último valor de cada uma aparece nos cards da home.
 */
const series: { indicador: { id: string }; valores: number[] }[] = [
  { indicador: indicadores.hospedagens, valores: [38, 39, 40, 40, 41, 42] },
  { indicador: indicadores.leitos, valores: [2310, 2480, 2730, 2590, 2650, 2710] },
  { indicador: indicadores.empresas, valores: [221, 225, 228, 230, 233, 236] },
  { indicador: indicadores.empregos, valores: [1390, 1405, 1420, 1438, 1455, 1472] },
  { indicador: indicadores.visitantes, valores: [8200, 9100, 10400, 9800, 9600, 10100] },
  { indicador: indicadores.ocupacao, valores: [58.5, 63.2, 71.4, 66.8, 67.9, 70.3] },
  { indicador: indicadores.pernoites, valores: [15400, 17200, 19800, 18300, 18100, 19200] },
  { indicador: indicadores.estada, valores: [1.8, 1.9, 2.1, 1.9, 1.9, 2.0] },
];

const relatorios = [
  {
    id: demoId(51),
    titulo: 'Boletim de ocupação hoteleira - 3º trimestre de 2026 (demonstração)',
    descricao: 'Exemplo de relatório trimestral com dados fictícios.',
    tipo: 'TRIMESTRAL' as const,
    periodoReferencia: '2026-T3',
  },
  {
    id: demoId(52),
    titulo: 'Panorama do turismo em Santa Rita do Sapucaí - 2025 (demonstração)',
    descricao: 'Exemplo de relatório anual com dados fictícios.',
    tipo: 'ANUAL' as const,
    periodoReferencia: '2025',
  },
];

/**
 * Itens do PIT. Diferente dos números, estes textos são REAIS: vêm do site de turismo da
 * Prefeitura (visitesrs.com.br) e de notícias. As fotos são do álbum oficial da Prefeitura
 * no Flickr. Itens sem `imagemUrl` podem receber foto pelo painel; o script não apaga a
 * foto colocada pelo painel ao rodar de novo.
 */
const itensPit: {
  id: string;
  nome: string;
  categoria: string;
  descricao: string;
  localizacao: string;
  imagemUrl?: string;
}[] = [
  {
    id: demoId(61),
    nome: 'Morro do Cruzeiro',
    imagemUrl: 'https://live.staticflickr.com/65535/55606620752_663a67346a_h.jpg',
    categoria: 'Atração Natural',
    descricao:
      'Morro no meio da cidade, muito procurado para ver o pôr do sol. Aberto 24 horas, sem estrutura no local.',
    localizacao: 'Vila das Fontes',
  },
  {
    id: demoId(62),
    nome: 'Museu Histórico Delfim Moreira',
    imagemUrl: 'https://live.staticflickr.com/65535/55607646886_8919ba1f4a_h.jpg',
    categoria: 'Museu / Cultura',
    descricao:
      'Museu sobre a história de Santa Rita do Sapucaí. Segunda a sexta, das 8h30 às 16h30; sábado com agendamento (35 3473-1071).',
    localizacao: 'Praça Doutor Delfim Moreira, 42 - Centro',
  },
  {
    id: demoId(63),
    nome: 'Santuário de Santa Rita de Cássia',
    categoria: 'Museu / Cultura',
    descricao:
      'Principal templo da cidade, onde fica a imagem de Santa Rita trazida de Portugal na fundação de Santa Rita do Sapucaí.',
    localizacao: 'Praça Santa Rita - Centro',
  },
  {
    id: demoId(64),
    nome: 'Instituições do Vale da Eletrônica',
    imagemUrl: 'https://live.staticflickr.com/65535/55607648756_dbfdac0444_z.jpg',
    categoria: 'Museu / Cultura',
    descricao:
      'ETE FMC, Inatel e FAI, as escolas que deram origem ao Vale da Eletrônica. Visitas com agendamento em cada instituição.',
    localizacao: 'Centro e Jardim Santo Antônio',
  },
  {
    id: demoId(65),
    nome: 'Festival Sabores do Vale',
    categoria: 'Gastronomia',
    descricao:
      'Festival de gastronomia mineira com música ao vivo e produtores locais, com apoio do Sebrae Minas. Acontece em julho, com entrada gratuita.',
    localizacao: 'ETE FMC - Av. Sinhá Moreira, 350 - Centro',
  },
  {
    id: demoId(66),
    nome: 'Mercado Municipal Benedito Pereira dos Reis',
    imagemUrl: 'https://live.staticflickr.com/65535/55607775558_e00eb3d3c7_h.jpg',
    categoria: 'Gastronomia',
    descricao:
      'Conhecido pelo pastel e pela linguiça artesanal. Segunda a sábado, das 7h às 18h; domingo, das 7h às 12h.',
    localizacao: 'Alameda José Cleto Duarte - Centro',
  },
  {
    id: demoId(67),
    nome: 'Feira Livre Municipal',
    imagemUrl: 'https://live.staticflickr.com/65535/55608052600_39eed4035f_c.jpg',
    categoria: 'Gastronomia',
    descricao: 'Feira de produtores locais aos domingos, das 8h às 12h.',
    localizacao: 'Alameda José Cleto Duarte - Centro',
  },
  {
    id: demoId(68),
    nome: 'Campão',
    imagemUrl: 'https://live.staticflickr.com/65535/55607650196_a473f19a78_h.jpg',
    categoria: 'Parque Urbano',
    descricao:
      'Grande área aberta onde as pessoas caminham, correm, andam de bicicleta e de patins e jogam vôlei. Recebe shows e a festa de Santa Rita.',
    localizacao: 'Santa Rita do Sapucaí',
  },
  {
    id: demoId(69),
    nome: 'HackTown',
    categoria: 'Evento / Comércio',
    descricao:
      'Festival de inovação, tecnologia e criatividade que ocupa ruas, praças, escolas e bares da cidade, com mais de mil atrações. Acontece em setembro.',
    localizacao: 'Vários pontos da cidade',
  },
  {
    id: demoId(70),
    nome: 'Festa de Santa Rita',
    categoria: 'Evento / Comércio',
    descricao:
      'Festa da padroeira, em maio, com novenas, bênção das rosas, procissão luminosa e shows.',
    localizacao: 'Santuário de Santa Rita e Campão',
  },
  {
    id: demoId(71),
    nome: 'Feirão Folclórico',
    categoria: 'Evento / Comércio',
    descricao:
      'Evento do Dia do Folclore (22 de agosto), com lendas, danças, músicas, comidas típicas e show de calouros.',
    localizacao: 'Centro Municipal de Eventos - Jardim das Palmeiras',
  },
  {
    id: demoId(72),
    nome: 'Carnaval',
    categoria: 'Evento / Comércio',
    descricao:
      'Carnaval de Santa Rita do Sapucaí, um dos atrativos da cidade no circuito turístico regional.',
    localizacao: 'Santa Rita do Sapucaí',
  },
  {
    id: demoId(73),
    nome: 'Teatro Inatel',
    categoria: 'Arte / Cultura',
    descricao:
      'Teatro do Inatel, que recebe espetáculos, apresentações e eventos como o Noite Feliz.',
    localizacao: 'Inatel - Av. João de Camargo, 510 - Centro',
  },
];

/**
 * Estabelecimentos e coletas aprovadas e publicadas. Ficam no MÊS ATUAL, porque o resumo
 * público das coletas abre no mês atual (rode o script de novo se o mês virar).
 */
const coletas = [
  {
    estabelecimentoId: demoId(71),
    coletaId: demoId(81),
    nome: 'Hotel Demonstração Centro',
    cnpj: 'DEMO-0000000001',
    leitos: 48,
  },
  {
    estabelecimentoId: demoId(72),
    coletaId: demoId(82),
    nome: 'Pousada Demonstração da Serra',
    cnpj: 'DEMO-0000000002',
    leitos: 17,
  },
  {
    estabelecimentoId: demoId(73),
    coletaId: demoId(83),
    nome: 'Hotel Demonstração Vale',
    cnpj: 'DEMO-0000000003',
    leitos: 35,
  },
];

async function criarPdf(titulo: string) {
  const documento = await PDFDocument.create();
  const pagina = documento.addPage([595, 842]);
  const fonte = await documento.embedFont(StandardFonts.Helvetica);
  pagina.drawText('ObservaSRS - Observatorio do Turismo', { x: 50, y: 780, size: 16, font: fonte });
  pagina.drawText(titulo.normalize('NFD').replace(/[̀-ͯ]/g, ''), {
    x: 50,
    y: 750,
    size: 10,
    font: fonte,
  });
  pagina.drawText('Documento de DEMONSTRACAO com dados ficticios.', {
    x: 50,
    y: 720,
    size: 12,
    font: fonte,
  });
  return Buffer.from(await documento.save());
}

async function buscarResponsavel() {
  const email = process.env.SUPER_ADMIN_SEED_EMAIL;
  const usuario =
    (email ? await prisma.usuarioAdmin.findUnique({ where: { email } }) : null) ??
    (await prisma.usuarioAdmin.findFirst({ where: { papel: 'SUPER_ADMIN' } }));
  if (!usuario) {
    throw new Error('Nenhum super administrador encontrado. Rode "npm run db:seed" antes.');
  }
  return usuario;
}

async function criar() {
  const responsavel = await buscarResponsavel();
  const agora = new Date();

  for (const setor of Object.values(setores)) {
    await prisma.setor.upsert({
      where: { id: setor.id },
      update: { nome: setor.nome, descricao: setor.descricao, ativo: true },
      create: { ...setor, ativo: true },
    });
  }

  for (const fonte of Object.values(fontes)) {
    await prisma.fonteDado.upsert({ where: { id: fonte.id }, update: fonte, create: fonte });
  }

  const todosIndicadores = [
    ...Object.values(indicadores).map(({ id, nome, unidade, setor }) => ({
      id,
      nome,
      unidade,
      setorId: setor.id,
    })),
    ...empresasPorSetor.map(({ id, setor }) => ({
      id,
      nome: 'Empresas cadastradas',
      unidade: 'empresas',
      setorId: setor.id,
    })),
  ];
  for (const indicador of todosIndicadores) {
    const dados = { ...indicador, descricao: 'Indicador de demonstração.', ativo: true };
    await prisma.indicador.upsert({ where: { id: indicador.id }, update: dados, create: dados });
  }

  const registros = [
    ...series.flatMap(({ indicador, valores }, serie) =>
      valores.map((valor, posicao) => ({
        id: demoId(1000 + serie * 100 + posicao),
        indicadorId: indicador.id,
        fonteId: fontes.observatorio.id,
        periodo: mes(MESES[posicao]!),
        valor,
      })),
    ),
    // Empresas por setor ficam no mês anterior e em outra fonte, para não disputar com o
    // card "Empresas cadastradas" da home (que mostra o total do mês mais recente).
    ...empresasPorSetor.map(({ id, quantidade }, posicao) => ({
      id: demoId(2000 + posicao),
      indicadorId: id,
      fonteId: fontes.cadastur.id,
      periodo: mes(MESES.at(-2)!),
      valor: quantidade,
    })),
  ];
  // Apaga os registros de demonstração antigos antes de recriar, para nunca sobrar
  // um valor de uma versão anterior do script (a home não aceita dois valores no mesmo mês).
  await prisma.registroIndicador.deleteMany({ where: { id: { startsWith: 'dddddddd-' } } });
  for (const registro of registros) {
    const dados = { ...registro, publicado: true, observacao: 'Valor fictício de demonstração.' };
    await prisma.registroIndicador.upsert({
      where: { id: registro.id },
      update: dados,
      create: dados,
    });
  }

  await mkdir(pastaPdfs, { recursive: true });
  for (const relatorio of relatorios) {
    const pdf = await criarPdf(relatorio.titulo);
    const arquivoChave = `${relatorio.id}.pdf`;
    await writeFile(resolve(pastaPdfs, arquivoChave), pdf);
    const dados = {
      ...relatorio,
      arquivoChave,
      arquivoNome: `${relatorio.periodoReferencia}-demonstracao.pdf`,
      arquivoTamanho: pdf.length,
      criadoPorId: responsavel.id,
      publicado: true,
      publicadoEm: agora,
    };
    await prisma.relatorio.upsert({ where: { id: relatorio.id }, update: dados, create: dados });
  }

  const mesAtual = mes(agora.toISOString().slice(0, 7));
  const revisaoPrevistaEm = new Date(agora);
  revisaoPrevistaEm.setFullYear(revisaoPrevistaEm.getFullYear() + 1);
  for (const item of itensPit) {
    const dados = { ...item, ativo: true, revisadoEm: agora, revisaoPrevistaEm };
    await prisma.itemPit.upsert({ where: { id: item.id }, update: dados, create: dados });
  }

  for (const coleta of coletas) {
    await prisma.estabelecimento.upsert({
      where: { id: coleta.estabelecimentoId },
      update: { nome: coleta.nome, cnpjCadastur: coleta.cnpj, tipo: 'Hotel', ativo: true },
      create: {
        id: coleta.estabelecimentoId,
        nome: coleta.nome,
        cnpjCadastur: coleta.cnpj,
        tipo: 'Hotel',
        ativo: true,
      },
    });
    const dados = {
      estabelecimentoId: coleta.estabelecimentoId,
      nomeEstabelecimento: coleta.nome,
      cnpjCadastur: coleta.cnpj,
      periodo: mesAtual,
      leitosOcupados: coleta.leitos,
      origemVisitantes: 'Demonstração',
      status: 'APROVADO' as const,
      publicado: true,
      validadoEm: agora,
      validadoPorId: responsavel.id,
      publicadoEm: agora,
    };
    await prisma.submissaoColeta.upsert({
      where: { id: coleta.coletaId },
      update: dados,
      create: { id: coleta.coletaId, ...dados },
    });
  }

  console.log(
    `Dados de demonstração prontos: ${todosIndicadores.length} indicadores, ${registros.length} registros, ` +
      `${relatorios.length} relatórios, ${itensPit.length} itens do PIT e ${coletas.length} coletas.`,
  );
}

async function remover() {
  const filtro = { startsWith: 'dddddddd-' };
  await prisma.submissaoColeta.deleteMany({ where: { id: filtro } });
  await prisma.estabelecimento.deleteMany({ where: { id: filtro } });
  await prisma.itemPit.deleteMany({ where: { id: filtro } });
  const relatoriosDemo = await prisma.relatorio.findMany({ where: { id: filtro } });
  await prisma.relatorio.deleteMany({ where: { id: filtro } });
  for (const relatorio of relatoriosDemo) {
    if (relatorio.arquivoChave)
      await rm(resolve(pastaPdfs, relatorio.arquivoChave), { force: true });
  }
  await prisma.registroIndicador.deleteMany({ where: { id: filtro } });
  await prisma.indicador.deleteMany({ where: { id: filtro } });
  await prisma.fonteDado.deleteMany({ where: { id: filtro } });
  await prisma.setor.deleteMany({ where: { id: filtro } });
  console.log('Dados de demonstração removidos.');
}

(process.argv.includes('--remover') ? remover() : criar())
  .catch((error: unknown) => {
    console.error('Não foi possível preparar os dados de demonstração.', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  alterarPublicacaoRelatorio,
  criarRelatorio,
  editarRelatorio,
  listarRelatorios,
  listarRelatoriosAdmin,
  uploadRelatorio,
} from '../../../services/relatorios';
import type { AdminReport } from '../../../types';
import { ReportsSection } from '../../reports/ReportsSection';
import { AdminReportsPage } from './AdminReportsPage';

vi.mock('../../../services/relatorios', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../services/relatorios')>()),
  alterarPublicacaoRelatorio: vi.fn(),
  criarRelatorio: vi.fn(),
  editarRelatorio: vi.fn(),
  listarRelatorios: vi.fn(),
  listarRelatoriosAdmin: vi.fn(),
  uploadRelatorio: vi.fn(),
}));

const draft: AdminReport = {
  id: 'report-1',
  titulo: 'Relatório anual',
  descricao: 'Resumo do turismo.',
  tipo: 'ANUAL',
  periodoReferencia: '2026',
  arquivoNome: null,
  arquivoTamanho: null,
  arquivoUrl: null,
  criadoPorId: 'admin-1',
  criadoPor: { id: 'admin-1', nome: 'Equipe SMCELT' },
  publicado: false,
  publicadoEm: null,
  criadoEm: '2026-12-07T12:00:00Z',
  atualizadoEm: '2026-12-07T12:00:00Z',
};
const withPdf: AdminReport = {
  ...draft,
  arquivoNome: 'turismo.pdf',
  arquivoTamanho: 1024,
  arquivoUrl: '/admin/relatorios/report-1/arquivo',
};

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/admin/relatorios']}>
      <Routes>
        <Route path="/admin/relatorios" element={<AdminReportsPage />} />
        <Route path="/relatorios" element={<ReportsSection />} />
      </Routes>
    </MemoryRouter>,
  );
}

async function manage() {
  await userEvent.click(await screen.findByRole('button', { name: 'Gerenciar Relatório anual' }));
}

describe('Gestão de relatórios pelo frontend', () => {
  afterEach(() => vi.unstubAllEnvs());
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv('VITE_USE_MOCKS', 'false');
    vi.stubEnv('VITE_API_URL', 'http://localhost:3333');
    vi.mocked(listarRelatoriosAdmin).mockResolvedValue({ relatorios: [] });
    vi.mocked(criarRelatorio).mockResolvedValue({ message: 'Criado.', relatorio: draft });
    vi.mocked(uploadRelatorio).mockResolvedValue({ message: 'Enviado.', relatorio: withPdf });
  });

  it('cria um rascunho e exige o PDF antes da publicação', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText(/Nenhum relatório cadastrado/);
    await user.type(screen.getByLabelText('Título'), '  Relatório anual  ');
    await user.type(screen.getByLabelText('Período de referência'), '2026');
    await user.click(screen.getByRole('button', { name: 'Criar rascunho' }));

    expect(await screen.findByText('Rascunho criado. Agora envie o PDF.')).toBeInTheDocument();
    expect(criarRelatorio).toHaveBeenCalledWith({
      titulo: 'Relatório anual',
      descricao: '',
      tipo: 'ANUAL',
      periodoReferencia: '2026',
    });
    expect(screen.getByRole('button', { name: 'Publicar relatório' })).toBeDisabled();
    expect(alterarPublicacaoRelatorio).not.toHaveBeenCalled();
  });

  it('preserva o rascunho após falha de upload, permite tentar novamente e publica para download', async () => {
    const user = userEvent.setup();
    vi.mocked(listarRelatoriosAdmin).mockResolvedValue({ relatorios: [draft] });
    vi.mocked(uploadRelatorio).mockRejectedValueOnce(new Error('PDF inválido.'));
    const published = { ...withPdf, publicado: true, publicadoEm: '2026-12-07T12:00:00Z' };
    vi.mocked(alterarPublicacaoRelatorio).mockResolvedValue({
      message: 'Publicado.',
      relatorio: published,
    });
    vi.mocked(listarRelatorios).mockResolvedValue({
      relatorios: [
        {
          ...published,
          arquivoUrl: '/relatorios/report-1/arquivo',
        },
      ],
    });
    renderPage();
    await manage();
    const file = new File(['%PDF-1.7'], 'turismo.pdf', { type: 'application/pdf' });
    await user.upload(screen.getByLabelText('Selecionar PDF'), file);
    await user.click(screen.getByRole('button', { name: 'Enviar PDF' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('O rascunho continua salvo');
    expect(screen.getByRole('button', { name: 'Publicar relatório' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Enviar PDF' }));
    expect(await screen.findByText(/PDF anexado. Confira/)).toBeInTheDocument();
    expect(uploadRelatorio).toHaveBeenLastCalledWith('report-1', file);
    expect(criarRelatorio).not.toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'Baixar PDF para conferir' })).toHaveAttribute(
      'href',
      'http://localhost:3333/admin/relatorios/report-1/arquivo',
    );
    await user.click(screen.getByRole('button', { name: 'Publicar relatório' }));
    expect(alterarPublicacaoRelatorio).not.toHaveBeenCalled();
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Publicar' }),
    );
    expect(await screen.findByText(/Relatório publicado. O PDF/)).toBeInTheDocument();
    expect(alterarPublicacaoRelatorio).toHaveBeenCalledWith('report-1', true);
    expect(screen.getByRole('button', { name: 'Enviar PDF' })).toBeDisabled();
    await user.click(screen.getByRole('link', { name: 'Ver relatórios públicos' }));
    expect(await screen.findByRole('link', { name: /Baixar PDF/ })).toHaveAttribute(
      'href',
      'http://localhost:3333/relatorios/report-1/arquivo',
    );
  });

  it('despublica preservando o arquivo e libera sua substituição', async () => {
    const user = userEvent.setup();
    vi.mocked(listarRelatoriosAdmin).mockResolvedValue({
      relatorios: [{ ...withPdf, publicado: true }],
    });
    vi.mocked(alterarPublicacaoRelatorio).mockResolvedValue({
      message: 'Despublicado.',
      relatorio: withPdf,
    });
    renderPage();
    await manage();
    expect(screen.getByLabelText('Substituir PDF')).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Despublicar relatório' }));
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Despublicar' }),
    );
    expect(
      await screen.findByText(/Relatório despublicado. O cadastro e o PDF/),
    ).toBeInTheDocument();
    expect(alterarPublicacaoRelatorio).toHaveBeenCalledWith('report-1', false);
    expect(screen.getByLabelText('Substituir PDF')).toBeEnabled();
    expect(screen.getByRole('link', { name: 'Baixar PDF para conferir' })).toBeInTheDocument();
  });

  it('edita os metadados sem criar outro relatório e permite limpar a descrição', async () => {
    const user = userEvent.setup();
    vi.mocked(listarRelatoriosAdmin).mockResolvedValue({ relatorios: [draft] });
    vi.mocked(editarRelatorio).mockResolvedValue({
      message: 'Editado.',
      relatorio: { ...draft, descricao: null },
    });
    renderPage();
    await manage();
    await user.clear(screen.getByLabelText('Descrição (opcional)'));
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(await screen.findByText('Dados do relatório atualizados.')).toBeInTheDocument();
    expect(editarRelatorio).toHaveBeenCalledWith('report-1', {
      titulo: draft.titulo,
      tipo: 'ANUAL',
      periodoReferencia: '2026',
      descricao: null,
    });
    expect(criarRelatorio).not.toHaveBeenCalled();
  });

  it('recusa arquivos acima de 10 MB antes de enviar', async () => {
    const user = userEvent.setup();
    vi.mocked(listarRelatoriosAdmin).mockResolvedValue({ relatorios: [draft] });
    renderPage();
    await manage();
    const file = new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'grande.pdf', {
      type: 'application/pdf',
    });
    await user.upload(screen.getByLabelText('Selecionar PDF'), file);
    await user.click(screen.getByRole('button', { name: 'Enviar PDF' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('no máximo 10 MB');
    expect(uploadRelatorio).not.toHaveBeenCalled();
  });

  it('permite recuperar a listagem e mostra a falha de publicação sem marcar como publicado', async () => {
    const user = userEvent.setup();
    vi.mocked(listarRelatoriosAdmin)
      .mockRejectedValueOnce(new Error('Sem conexão.'))
      .mockResolvedValue({ relatorios: [withPdf] });
    vi.mocked(alterarPublicacaoRelatorio).mockRejectedValue(new Error('Arquivo indisponível.'));
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Sem conexão.');
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    await manage();
    await user.click(screen.getByRole('button', { name: 'Publicar relatório' }));
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }),
    );
    expect(alterarPublicacaoRelatorio).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Publicar relatório' }));
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Publicar' }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent('Arquivo indisponível.');
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Publicar relatório' })).toBeEnabled();
    expect(screen.getByText('Rascunho')).toBeInTheDocument();
  });
});

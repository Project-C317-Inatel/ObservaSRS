import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listarRegistrosPublicados } from '../../services/indicadores';
import { consultarResumoColetas } from '../../services/coleta';
import { registroPublico } from '../../test/fixtures';
import { IndicatorsPage } from './IndicatorsPage';

vi.mock('../../services/indicadores', () => ({ listarRegistrosPublicados: vi.fn() }));
vi.mock('../../services/coleta', () => ({ consultarResumoColetas: vi.fn() }));
describe('Indicadores publicados', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(consultarResumoColetas).mockImplementation(async (periodoReferencia) => ({
      periodoReferencia,
      estabelecimentos: 0,
      leitosOcupados: 0,
    }));
    vi.mocked(listarRegistrosPublicados).mockResolvedValue({
      registros: [
        registroPublico('Visitantes', '1510', { periodo: '2026-01-01' }),
        registroPublico('Visitantes', '1640', { id: 'segundo', periodo: '2026-02-01' }),
        registroPublico('Receita média', '150.75'),
      ],
    });
  });
  it('filtra o ano e mês, alterna o gráfico e permite conferir os valores na tabela', async () => {
    const user = userEvent.setup();
    render(<IndicatorsPage />);
    await screen.findByRole('option', { name: '2026' });
    await user.selectOptions(screen.getByLabelText('Ano'), '2026');
    expect(
      within(screen.getByRole('table', { name: 'Valores publicados' })).getByRole('cell', {
        name: '1.510',
      }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Linha' }));
    expect(screen.getByRole('button', { name: 'Linha' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.change(screen.getByLabelText('Mês (opcional)'), { target: { value: '2026-02' } });
    expect(
      within(screen.getByRole('table')).queryByRole('cell', { name: '1.510' }),
    ).not.toBeInTheDocument();
    expect(
      within(screen.getByRole('table')).getByRole('cell', { name: '1.640' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(screen.getByLabelText('Ano')).toHaveValue('');
    expect(
      within(screen.getByRole('table')).getByRole('cell', { name: '1.510' }),
    ).toBeInTheDocument();
  });
  it('exibe qualquer indicador cadastrado sem depender de um nome fixo', async () => {
    const user = userEvent.setup();
    render(<IndicatorsPage />);
    await screen.findByRole('option', { name: 'Receita média · Hotelaria' });
    await user.selectOptions(screen.getByLabelText('Indicador'), 'indicador-Receita média');
    expect(
      within(screen.getByRole('table')).getByRole('cell', { name: '150,75' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Gráfico de Receita média/ })).toBeInTheDocument();
  });
  it('exige escolher uma fonte quando os levantamentos são concorrentes', async () => {
    const user = userEvent.setup();
    const other = registroPublico('Visitantes', '99', {
      id: 'outra',
      fonteId: 'fonte-2',
      fonte: {
        id: 'fonte-2',
        nome: 'Outra pesquisa',
        tipo: 'Pesquisa',
        descricao: null,
        referencia: null,
      },
    });
    vi.mocked(listarRegistrosPublicados).mockResolvedValue({
      registros: [registroPublico('Visitantes', '10'), other],
    });
    render(<IndicatorsPage />);
    expect(await screen.findByText(/Selecione uma fonte para visualizar/)).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Fonte de dados'), 'fonte-2');
    expect(within(screen.getByRole('table')).getByRole('cell', { name: '99' })).toBeInTheDocument();
    expect(
      within(screen.getByRole('table')).queryByRole('cell', { name: '10' }),
    ).not.toBeInTheDocument();
  });
  it('não inventa valores quando a API está vazia ou indisponível', async () => {
    vi.mocked(listarRegistrosPublicados).mockResolvedValue({ registros: [] });
    const view = render(<IndicatorsPage />);
    expect(await screen.findByText('Nenhum dado publicado')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    view.unmount();
    vi.mocked(listarRegistrosPublicados).mockRejectedValue(new Error('API indisponível.'));
    render(<IndicatorsPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('API indisponível.');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});

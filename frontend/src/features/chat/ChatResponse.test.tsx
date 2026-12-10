import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';

import { ChatResponse } from './ChatResponse';

function renderResposta(text: string) {
  return render(
    <MemoryRouter>
      <ChatResponse text={text} />
    </MemoryRouter>,
  );
}

describe('Links nas respostas do chat', () => {
  it('destaca os nomes das páginas e aponta cada um para seu destino', () => {
    renderResposta(
      'Abra Coleta, Indicadores, Relatórios, Inventário PIT, Cadastur/FNRH, Conheça a cidade, Login SMCELT, painel administrativo ou Solicitações de acesso.',
    );
    for (const [nome, caminho] of [
      ['Coleta', '/coleta'],
      ['Indicadores', '/indicadores'],
      ['Relatórios', '/relatorios'],
      ['Inventário PIT', '/inventario'],
      ['Cadastur/FNRH', '/cadastur'],
      ['Conheça a cidade', '/cidade'],
    ] as const) {
      const link = screen.getByRole('link', { name: nome });
      expect(link).toHaveAttribute('href', caminho);
      expect(link).toHaveClass('text-brand-purple', 'underline');
    }
    expect(screen.getAllByRole('link')).toHaveLength(6);
    for (const nome of ['Login SMCELT', 'painel administrativo', 'Solicitações de acesso']) {
      expect(screen.queryByRole('link', { name: nome })).not.toBeInTheDocument();
    }
  });

  it('preserva a escrita e não cria links dentro de outras palavras ou identificadores', () => {
    const { container } = renderResposta('coleta, COLETA. Coletar dados pelo CNPJ/Cadastur.');
    expect(container).toHaveTextContent('coleta, COLETA. Coletar dados pelo CNPJ/Cadastur.');
    expect(screen.getAllByRole('link')).toHaveLength(2);
    expect(screen.queryByRole('link', { name: 'Cadastur' })).not.toBeInTheDocument();
  });

  it('identifica os nomes completos antes de nomes menores', () => {
    renderResposta('Cadastur/FNRH, FNRH Digital, Cadastur, PIT e página inicial.');
    expect(screen.getAllByRole('link')).toHaveLength(5);
    expect(screen.getByRole('link', { name: 'FNRH Digital' })).toHaveAttribute('href', '/cadastur');
    expect(screen.getByRole('link', { name: 'página inicial' })).toHaveAttribute('href', '/');
  });

  it('abre somente os portais externos conhecidos em outra aba', () => {
    renderResposta('Clique em Acessar Cadastur ou Acessar FNRH Digital.');
    const cadastur = screen.getByRole('link', { name: 'Acessar Cadastur (abre em nova aba)' });
    const fnrh = screen.getByRole('link', { name: 'Acessar FNRH Digital (abre em nova aba)' });
    expect(cadastur).toHaveAttribute('href', 'https://cadastur.turismo.gov.br');
    expect(fnrh).toHaveAttribute('href', 'https://fnrh.turismo.gov.br');
    for (const link of [cadastur, fnrh]) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
  });

  it('trata HTML, Markdown e endereços desconhecidos como texto', () => {
    const texto =
      '<script>alert(1)</script> [clique](javascript:alert(1)) https://exemplo.invalid/coleta';
    const { container } = renderResposta(texto);
    expect(container).toHaveTextContent(texto);
    expect(container.querySelector('script')).toBeNull();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});

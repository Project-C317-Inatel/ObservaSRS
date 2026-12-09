import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { FileInput } from './FileInput';

function criarArquivo(nome: string, tipo: string, tamanhoEmBytes = 1024) {
  const arquivo = new File(['conteúdo'], nome, { type: tipo });
  // Muda só o tamanho informado, sem precisar criar um arquivo grande de verdade.
  Object.defineProperty(arquivo, 'size', { value: tamanhoEmBytes });
  return arquivo;
}

describe('FileInput', () => {
  it('mostra o rótulo e a dica com formato e tamanho', () => {
    render(<FileInput label="PDF do relatório" onChange={vi.fn()} />);

    expect(screen.getByLabelText('PDF do relatório')).toHaveAccessibleDescription(
      'Formato .PDF, até 10 MB.',
    );
  });

  it('entrega o arquivo válido e mostra o nome escolhido', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<FileInput label="PDF do relatório" onChange={onChange} />);

    const pdf = criarArquivo('relatorio-2026.pdf', 'application/pdf');
    await user.upload(screen.getByLabelText('PDF do relatório'), pdf);

    expect(onChange).toHaveBeenCalledWith(pdf);
    expect(screen.getByText('Selecionado: relatorio-2026.pdf')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('recusa um arquivo com outra extensão', async () => {
    // applyAccept: false deixa o teste escolher um arquivo que o navegador filtraria.
    const user = userEvent.setup({ applyAccept: false });
    const onChange = vi.fn();
    render(<FileInput label="PDF do relatório" onChange={onChange} />);

    const input = screen.getByLabelText('PDF do relatório');
    await user.upload(input, criarArquivo('foto.png', 'image/png'));

    expect(onChange).toHaveBeenCalledWith(null);
    expect(screen.getByRole('alert')).toHaveTextContent('Escolha um arquivo no formato .PDF.');
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });

  it('recusa um arquivo maior que o limite', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<FileInput label="PDF do relatório" onChange={onChange} maxSizeMb={2} />);

    const grande = criarArquivo('grande.pdf', 'application/pdf', 3 * 1024 * 1024);
    await user.upload(screen.getByLabelText('PDF do relatório'), grande);

    expect(onChange).toHaveBeenCalledWith(null);
    expect(screen.getByRole('alert')).toHaveTextContent('O arquivo deve ter no máximo 2 MB.');
  });
});

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { EntityManager } from './EntityManager';

const items = [1, 2, 3, 4].map((n) => ({ id: String(n), nome: `Setor ${n}` }));

function setup(
  remove = vi.fn<(item: (typeof items)[number]) => Promise<void>>().mockResolvedValue(undefined),
) {
  const load = vi.fn().mockResolvedValue(items);
  render(
    <EntityManager
      title="Setores"
      description="Cadastros de teste"
      load={load}
      save={vi.fn()}
      remove={remove}
      removalMessage={(item) => `Excluir definitivamente ${item.nome}?`}
      fields={[{ name: 'nome', label: 'Nome', value: (item) => item?.nome ?? '' }]}
      columns={[{ id: 'nome', header: 'Nome', render: (item) => item.nome }]}
    />,
  );
  return { remove, user: userEvent.setup() };
}

describe('Exclusão pelo painel', () => {
  it('mantém todos os itens acessíveis por rolagem e permite encontrar o quarto pela busca', async () => {
    const { user } = setup();
    await screen.findByRole('row', { name: /Setor 4/ });
    expect(screen.getByRole('region', { name: 'Setores: lista com rolagem' })).toHaveAttribute(
      'tabindex',
      '0',
    );
    await user.type(screen.getByLabelText('Buscar nos cadastros'), 'Setor 4');
    expect(screen.queryByRole('row', { name: /Setor 1/ })).not.toBeInTheDocument();
    expect(screen.getByRole('row', { name: /Setor 4/ })).toBeInTheDocument();
  });

  it('só chama a exclusão após confirmação e permite cancelar', async () => {
    const { user, remove } = setup();
    const row = await screen.findByRole('row', { name: /Setor 1/ });
    await user.click(within(row).getByRole('button', { name: 'Excluir' }));
    const dialog = screen.getByRole('alertdialog', { name: 'Excluir cadastro' });
    expect(dialog).toHaveAccessibleDescription('Excluir definitivamente Setor 1?');
    expect(remove).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    expect(remove).not.toHaveBeenCalled();
    expect(row).toBeInTheDocument();
  });

  it('remove apenas a linha confirmada e limpa o formulário do item excluído', async () => {
    const { user, remove } = setup();
    const row = await screen.findByRole('row', { name: /Setor 2/ });
    await user.click(within(row).getByRole('button', { name: 'Gerenciar' }));
    expect(screen.getByLabelText('Nome')).toHaveValue('Setor 2');
    await user.click(within(row).getByRole('button', { name: 'Excluir' }));
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Excluir' }),
    );
    await waitFor(() => expect(row).not.toBeInTheDocument());
    expect(remove).toHaveBeenCalledExactlyOnceWith(items[1]);
    expect(screen.getByRole('row', { name: /Setor 1/ })).toBeInTheDocument();
    expect(screen.getByLabelText('Nome')).toHaveValue('');
    expect(screen.getByRole('status')).toHaveTextContent('Cadastro excluído com sucesso.');
  });

  it('preserva o cadastro quando a API bloqueia um vínculo e exibe o motivo', async () => {
    const remove = vi
      .fn<(item: (typeof items)[number]) => Promise<void>>()
      .mockRejectedValue(new Error('Este setor possui indicadores vinculados.'));
    const { user } = setup(remove);
    const row = await screen.findByRole('row', { name: /Setor 3/ });
    await user.click(within(row).getByRole('button', { name: 'Excluir' }));
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Excluir' }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Este setor possui indicadores vinculados.',
    );
    expect(row).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });
});

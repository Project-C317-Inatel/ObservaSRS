import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ConfirmDialog } from './ConfirmDialog';

function renderDialog(props: Partial<Parameters<typeof ConfirmDialog>[0]> = {}) {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  render(
    <ConfirmDialog
      open
      title="Aprovar coleta"
      message="Deseja aprovar a coleta do Hotel Central?"
      confirmLabel="Aprovar"
      onConfirm={onConfirm}
      onCancel={onCancel}
      {...props}
    />,
  );
  return { onConfirm, onCancel };
}

describe('ConfirmDialog', () => {
  it('não mostra nada quando está fechado', () => {
    renderDialog({ open: false });

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('mostra o título e a mensagem, com o foco em Cancelar', () => {
    renderDialog();

    const dialog = screen.getByRole('alertdialog', { name: 'Aprovar coleta' });
    expect(dialog).toHaveAccessibleDescription('Deseja aprovar a coleta do Hotel Central?');
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus();
  });

  it('chama onConfirm ao clicar no botão de confirmar', async () => {
    const user = userEvent.setup();
    const { onConfirm, onCancel } = renderDialog();

    await user.click(screen.getByRole('button', { name: 'Aprovar' }));

    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('chama onCancel ao clicar em Cancelar ou apertar Esc', async () => {
    const user = userEvent.setup();
    const { onCancel } = renderDialog();

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    await user.keyboard('{Escape}');

    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it('desativa os botões e ignora o Esc enquanto está ocupado', async () => {
    const user = userEvent.setup();
    const { onCancel } = renderDialog({ busy: true });

    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Aguarde...' })).toBeDisabled();
    await user.keyboard('{Escape}');
    expect(onCancel).not.toHaveBeenCalled();
  });
});

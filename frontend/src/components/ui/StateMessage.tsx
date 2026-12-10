import { Button } from './Button';

export type StateMessageVariant = 'loading' | 'empty' | 'error';

export interface StateMessageProps {
  variant: StateMessageVariant;
  message: string;
  /** Usado só no erro: quando existe, aparece o botão "Tentar novamente". */
  onRetry?: () => void;
}

const styles: Record<StateMessageVariant, string> = {
  loading: 'text-slate-600',
  empty: 'text-slate-600',
  error: 'rounded-lg border border-rose-200 bg-rose-50 text-rose-900',
};

/**
 * Mensagem de estado das telas do painel: carregando, lista vazia ou erro.
 * O erro usa role="alert" (o leitor de tela anuncia na hora); os outros usam
 * role="status" (anuncia sem interromper).
 */
export function StateMessage({ variant, message, onRetry }: StateMessageProps) {
  const isError = variant === 'error';

  return (
    <div className={`p-8 text-center ${styles[variant]}`} role={isError ? 'alert' : 'status'}>
      <p>{message}</p>
      {isError && onRetry ? (
        <Button className="mt-3 px-3 py-2 text-sm" onClick={onRetry}>
          Tentar novamente
        </Button>
      ) : null}
    </div>
  );
}

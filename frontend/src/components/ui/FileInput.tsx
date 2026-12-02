import { useId, useState, type ChangeEvent } from 'react';

export interface FileInputProps {
  label: string;
  /** Recebe o arquivo válido, ou null quando a escolha é inválida. */
  onChange: (file: File | null) => void;
  /** Extensões aceitas, no formato do atributo accept (ex.: ".pdf"). */
  accept?: string;
  /** Tamanho máximo em MB. O padrão (10 MB) é o mesmo limite do backend. */
  maxSizeMb?: number;
  disabled?: boolean;
}

const BYTES_POR_MB = 1024 * 1024;

function extensoesAceitas(accept: string) {
  return accept
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item.startsWith('.'));
}

/**
 * Campo de envio de arquivo do painel. Confere a extensão e o tamanho antes do
 * envio, para a pessoa ver o erro na hora (o backend confere de novo).
 */
export function FileInput({
  label,
  onChange,
  accept = '.pdf',
  maxSizeMb = 10,
  disabled = false,
}: FileInputProps) {
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const extensoes = extensoesAceitas(accept);
  const dica = `Formato ${extensoes.join(', ').toUpperCase()}, até ${maxSizeMb} MB.`;

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;

    if (!file) {
      setFileName(null);
      setError(null);
      onChange(null);
      return;
    }

    const nome = file.name.toLowerCase();
    let mensagem: string | null = null;
    if (!extensoes.some((extensao) => nome.endsWith(extensao))) {
      mensagem = `Escolha um arquivo no formato ${extensoes.join(', ').toUpperCase()}.`;
    } else if (file.size > maxSizeMb * BYTES_POR_MB) {
      mensagem = `O arquivo deve ter no máximo ${maxSizeMb} MB.`;
    }

    if (mensagem) {
      setFileName(null);
      setError(mensagem);
      onChange(null);
      // Limpa o campo para a pessoa conseguir escolher outro arquivo (ou o mesmo, corrigido).
      event.target.value = '';
      return;
    }

    setFileName(file.name);
    setError(null);
    onChange(file);
  }

  return (
    <div>
      <label htmlFor={inputId} className="text-sm font-medium text-slate-700">
        {label}
      </label>
      <input
        id={inputId}
        type="file"
        accept={accept}
        disabled={disabled}
        aria-describedby={error ? `${hintId} ${errorId}` : hintId}
        aria-invalid={error ? true : undefined}
        onChange={handleChange}
        className="mt-1 block w-full text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-purple/10 file:px-4 file:py-2 file:font-semibold file:text-brand-purple hover:file:bg-brand-purple/20 disabled:opacity-60"
      />
      <p id={hintId} className="mt-1 text-xs text-slate-500">
        {fileName ? `Selecionado: ${fileName}` : dica}
      </p>
      {error ? (
        <p id={errorId} className="mt-1 text-sm text-rose-700" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

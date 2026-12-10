import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';

import mascote from '../../assets/mascote/capivara.webp';
import mascoteIcone from '../../assets/mascote/capivara-icone.webp';
import { ChatResponse } from './ChatResponse';
import { ASSISTANT_NAME, CHAT_GREETING, CHAT_SUGGESTIONS } from './content';
import { useChat } from './useChat';

/** Botão flutuante com o mascote que abre a janelinha de conversa com a IA. */
export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const { messages, sending, send } = useChat();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  // Ao abrir, o cursor já vai para o campo de texto.
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  // Rola até a última mensagem sempre que chega uma nova.
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' });
  }, [messages, sending]);

  function submit(texto: string) {
    if (!texto.trim() || sending) return;
    setDraft('');
    void send(texto);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    submit(draft);
  }

  // Enter envia; Shift+Enter quebra a linha.
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submit(draft);
    }
  }

  return (
    <div className="fixed right-4 bottom-4 z-40 flex flex-col items-end gap-3 font-body sm:right-6 sm:bottom-6">
      {open ? (
        <section
          role="dialog"
          aria-labelledby="chat-titulo"
          onKeyDown={(event) => {
            if (event.key === 'Escape') setOpen(false);
          }}
          className="flex h-[min(32rem,calc(100svh-7rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          <header className="flex items-center gap-3 bg-brand-gradient px-4 py-3 text-white">
            <img src={mascote} alt="" className="h-10 w-10 rounded-full border-2 border-white/70" />
            <div className="flex-1">
              <h2 id="chat-titulo" className="text-sm font-bold">
                {ASSISTANT_NAME}
              </h2>
              <p className="text-xs text-white/80">
                Ajuda com as páginas e os processos do ObservaSRS
              </p>
            </div>
            <button
              type="button"
              aria-label="Fechar chat"
              onClick={() => setOpen(false)}
              className="rounded-lg px-2 py-1 text-xl leading-none hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
            >
              ×
            </button>
          </header>

          <div
            className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4"
            aria-live="polite"
            aria-label="Mensagens"
            role="log"
          >
            <Bubble autor="assistente">{CHAT_GREETING}</Bubble>

            {messages.length === 0 ? (
              <ul className="flex flex-wrap gap-2" aria-label="Sugestões de perguntas">
                {CHAT_SUGGESTIONS.map((sugestao) => (
                  <li key={sugestao}>
                    <button
                      type="button"
                      onClick={() => submit(sugestao)}
                      className="rounded-full border border-brand-purple/40 bg-white px-3 py-1.5 text-xs font-medium text-brand-purple hover:bg-brand-purple/10 focus-visible:outline-2 focus-visible:outline-brand-purple"
                    >
                      {sugestao}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}

            {messages.map((message) => (
              <Bubble key={message.id} autor={message.autor} erro={message.erro}>
                {message.texto}
              </Bubble>
            ))}

            {sending ? (
              <p className="text-xs text-slate-500" role="status">
                Digitando…
              </p>
            ) : null}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-end gap-2 border-t border-slate-200 p-3"
          >
            <label htmlFor="chat-mensagem" className="sr-only">
              Sua mensagem
            </label>
            <textarea
              id="chat-mensagem"
              ref={inputRef}
              rows={1}
              value={draft}
              maxLength={500}
              placeholder="Escreva sua pergunta…"
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
              className="max-h-28 flex-1 resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-purple focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              className="rounded-lg bg-brand-gradient px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple"
            >
              Enviar
            </button>
          </form>
        </section>
      ) : null}

      <button
        type="button"
        aria-label={open ? 'Fechar chat' : 'Abrir chat com o assistente'}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="h-16 w-16 overflow-hidden rounded-full border-4 border-white shadow-xl transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple"
      >
        <img src={mascoteIcone} alt="" className="h-full w-full object-cover" />
      </button>
    </div>
  );
}

function Bubble({
  autor,
  erro = false,
  children,
}: {
  autor: 'usuario' | 'assistente';
  erro?: boolean;
  children: string;
}) {
  const doUsuario = autor === 'usuario';
  const cor = erro
    ? 'border border-rose-200 bg-rose-50 text-rose-900'
    : doUsuario
      ? 'bg-brand-gradient text-white'
      : 'border border-slate-200 bg-white text-slate-800';

  return (
    <div className={`flex ${doUsuario ? 'justify-end' : 'justify-start'}`}>
      <p
        className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm whitespace-pre-line ${cor}`}
        role={erro ? 'alert' : undefined}
      >
        <span className="sr-only">{doUsuario ? 'Você: ' : `${ASSISTANT_NAME}: `}</span>
        {!doUsuario && !erro ? <ChatResponse text={children} /> : children}
      </p>
    </div>
  );
}

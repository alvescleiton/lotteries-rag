"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChatMessage,
  ENGINE_LABELS,
  type Engine,
  type Message,
} from "./chat-message";
import { LogoMark } from "./logo";
import { SiteHeader } from "./site-header";

const SUGGESTIONS = [
  { topic: "Sorteios", question: "Em quais dias a Mega-Sena é sorteada?" },
  {
    topic: "Teimosinha",
    question: "Por quantos concursos posso repetir um jogo da Lotofácil?",
  },
  { topic: "Prêmios", question: "Até quando posso resgatar um prêmio?" },
];

const GENERIC_ERROR =
  "Não foi possível obter a resposta. Tente de novo em instantes.";

const FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400";

/**
 * Contrato com a rota:
 * POST /api/chat  { messages: { role, content }[], engine: "manual" | "langchain" }
 *   2xx  → { answer: string, sources?: Source[], debug?: Debug }
 *   erro → { error: string } (texto mostrado ao usuário)
 */
async function requestAnswer(
  messages: Message[],
  engine: Engine,
  signal: AbortSignal,
): Promise<Message> {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    // Fontes e debug ficam só na tela; o histórico leva apenas o texto.
    body: JSON.stringify({
      messages: messages.map(({ role, content }) => ({ role, content })),
      engine,
    }),
    signal,
  });

  const data:
    | (Pick<Message, "sources" | "debug"> & {
        answer?: unknown;
        error?: unknown;
      })
    | null = await response.json().catch(() => null);

  if (response.ok && typeof data?.answer === "string") {
    const { answer, sources, debug } = data;
    return { role: "assistant", content: answer, sources, debug, engine };
  }
  if (typeof data?.error === "string") throw new Error(data.error);
  if (response.status === 404) {
    throw new Error("A rota POST /api/chat ainda não existe.");
  }
  throw new Error(GENERIC_ERROR);
}

export function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [engine, setEngine] = useState<Engine>("manual");

  const requestRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, isLoading, error]);

  useEffect(() => () => requestRef.current?.abort(), []);

  async function send(history: Message[]) {
    const controller = new AbortController();
    requestRef.current = controller;
    setMessages(history);
    setError(null);
    setIsLoading(true);

    try {
      const answer = await requestAnswer(history, engine, controller.signal);
      if (controller.signal.aborted) return;
      setMessages([...history, answer]);
    } catch (cause) {
      if (controller.signal.aborted) return;
      // fetch lança TypeError quando não consegue falar com o servidor.
      const isNetworkError = cause instanceof TypeError;
      setError(
        cause instanceof Error && !isNetworkError
          ? cause.message
          : GENERIC_ERROR,
      );
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        setIsLoading(false);
      }
    }
  }

  function ask(text: string) {
    const question = text.trim();
    if (!question || isLoading) return;
    setInput("");
    inputRef.current?.focus();
    void send([...messages, { role: "user", content: question }]);
  }

  function startOver() {
    requestRef.current?.abort();
    requestRef.current = null;
    setMessages([]);
    setInput("");
    setError(null);
    setIsLoading(false);
    inputRef.current?.focus();
  }

  const isEmpty = messages.length === 0;

  return (
    <div className="flex h-dvh flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100">
      <SiteHeader current="chat" />

      <main className="relative min-h-0 flex-1 overflow-y-auto">
        {isEmpty ? (
          <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-center px-4 py-10 sm:px-6">
            <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">
              Qual é a sua dúvida?
            </h1>
            <p className="mt-3 text-lg text-zinc-600 dark:text-zinc-300">
              Pergunte sobre as loterias ou comece por uma destas.
            </p>
            <ul
              aria-label="Sugestões de pergunta"
              className="mt-8 grid gap-3 sm:grid-cols-3"
            >
              {SUGGESTIONS.map(({ topic, question }) => (
                <li key={topic}>
                  <button
                    type="button"
                    onClick={() => ask(question)}
                    className={`h-full w-full rounded-2xl border border-zinc-200 bg-white p-4 text-left transition-colors hover:border-emerald-600 hover:bg-emerald-50 dark:border-zinc-700 dark:bg-zinc-800 dark:hover:border-emerald-400 dark:hover:bg-zinc-700 ${FOCUS_RING}`}
                  >
                    <span className="block font-semibold text-emerald-800 dark:text-emerald-300">
                      {topic}
                    </span>
                    <span className="mt-1 block text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                      {question}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6">
            <h1 className="sr-only">Conversa</h1>
            <div
              role="log"
              aria-label="Mensagens"
              aria-busy={isLoading}
              className="flex flex-col gap-6"
            >
              {messages.map((message, index) => (
                <ChatMessage
                  key={index}
                  {...message}
                  question={messages[index - 1]?.content}
                />
              ))}
            </div>

            {isLoading && (
              <div role="status" className="flex items-center gap-3">
                <LogoMark className="size-8 motion-safe:animate-pulse" />
                <span className="text-zinc-600 dark:text-zinc-300">
                  Buscando a resposta…
                </span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-2xl border border-red-200 bg-red-50 px-4 py-2 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100"
              >
                <p className="py-1">{error}</p>
                <button
                  type="button"
                  onClick={() => void send(messages)}
                  className={`min-h-11 rounded-full px-3 font-semibold underline underline-offset-4 ${FOCUS_RING}`}
                >
                  Tentar de novo
                </button>
              </div>
            )}
            <div ref={endRef} />
          </div>
        )}
      </main>

      <footer className="shrink-0 border-t border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-800">
        <div className="mx-auto max-w-3xl px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              ask(input);
            }}
            className="flex items-end gap-2 rounded-3xl border border-zinc-300 bg-zinc-50 p-1.5 transition-colors focus-within:border-emerald-600 dark:border-zinc-600 dark:bg-zinc-900 dark:focus-within:border-emerald-400"
          >
            <label htmlFor="question" className="sr-only">
              Sua pergunta
            </label>
            <textarea
              id="question"
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                const isPlainEnter = event.key === "Enter" && !event.shiftKey;
                if (isPlainEnter && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  ask(input);
                }
              }}
              placeholder="Escreva sua pergunta"
              className="field-sizing-content max-h-40 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-3 py-2.5 outline-none placeholder:text-zinc-500 dark:placeholder:text-zinc-400"
            />
            <button
              type="submit"
              aria-label="Perguntar"
              disabled={isLoading || !input.trim()}
              className={`grid size-11 shrink-0 place-items-center rounded-full bg-emerald-700 text-white transition-colors enabled:hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-500 dark:disabled:bg-zinc-700 dark:disabled:text-zinc-400 ${FOCUS_RING}`}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-5 fill-none stroke-current"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 19V5M6 11l6-6 6 6" />
              </svg>
            </button>
          </form>
          <div className="mt-1 flex min-h-11 flex-wrap items-center justify-between gap-x-4 px-3">
            <label className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-300">
              Agente
              <select
                value={engine}
                disabled={isLoading}
                onChange={(event) => setEngine(event.target.value as Engine)}
                className={`min-h-11 rounded-full border border-zinc-300 bg-white px-3 dark:border-zinc-600 dark:bg-zinc-800 ${FOCUS_RING}`}
              >
                <option value="manual">{ENGINE_LABELS.manual}</option>
                <option value="langchain">{ENGINE_LABELS.langchain}</option>
              </select>
            </label>
            {!isEmpty && (
              <button
                type="button"
                onClick={startOver}
                className={`min-h-11 shrink-0 rounded-full px-3 text-sm font-medium text-emerald-800 hover:underline dark:text-emerald-300 ${FOCUS_RING}`}
              >
                Nova conversa
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}

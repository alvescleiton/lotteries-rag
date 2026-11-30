import { LogoMark } from "./logo";

export type Source = {
  documentName: string;
  page: number;
  citedText: string;
};

export type Debug = {
  retrieved: {
    documentName: string;
    page: number;
    content: string;
    similarity: number;
  }[];
  rawAnswer: string;
  model: string | null;
  stopReason: string | null;
  inputTokens: number;
  outputTokens: number;
};

export type Message = {
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  debug?: Debug;
};

const SUMMARY =
  "min-h-11 cursor-pointer content-center rounded-lg font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400";

const CARD =
  "rounded-2xl border border-zinc-200 bg-white p-3 dark:border-zinc-700 dark:bg-zinc-800";

const EXCERPT =
  "mt-1 max-h-48 overflow-y-auto leading-relaxed wrap-anywhere whitespace-pre-wrap text-zinc-600 dark:text-zinc-300";

function Sources({ sources }: { sources: Source[] }) {
  return (
    <details className="mt-2 text-sm">
      <summary className={`${SUMMARY} text-emerald-800 dark:text-emerald-300`}>
        Fontes ({sources.length})
      </summary>
      <ol className="mt-2 flex flex-col gap-2">
        {sources.map(({ documentName, page, citedText }, index) => (
          <li key={index} className={CARD}>
            <p className="font-semibold wrap-anywhere">
              {documentName}, página {page}
            </p>
            <blockquote className={EXCERPT}>{citedText}</blockquote>
          </li>
        ))}
      </ol>
    </details>
  );
}

function DebugPanel({ debug }: { debug: Debug }) {
  const { retrieved, rawAnswer, model, stopReason } = debug;

  return (
    <details className="mt-1 text-sm">
      <summary className={`${SUMMARY} text-zinc-600 dark:text-zinc-300`}>
        Debug
      </summary>
      <div className="mt-2 flex flex-col gap-3">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 tabular-nums">
          <dt>Modelo</dt>
          <dd>{model ?? "não foi chamado"}</dd>
          <dt>Parada</dt>
          <dd>{stopReason ?? "nenhuma"}</dd>
          <dt>Tokens de entrada</dt>
          <dd>{debug.inputTokens}</dd>
          <dt>Tokens de saída</dt>
          <dd>{debug.outputTokens}</dd>
        </dl>

        <div className={CARD}>
          <p className="font-semibold">Resposta bruta do modelo</p>
          <p className={EXCERPT}>{rawAnswer || "(vazia)"}</p>
        </div>

        <p className="font-semibold">Trechos recuperados ({retrieved.length})</p>
        <ol className="flex flex-col gap-2">
          {retrieved.map(
            ({ documentName, page, content, similarity }, index) => (
              <li key={index} className={CARD}>
                <p className="font-semibold wrap-anywhere tabular-nums">
                  {similarity.toFixed(3)} · {documentName}, página {page}
                </p>
                <p className={EXCERPT}>{content}</p>
              </li>
            ),
          )}
        </ol>
      </div>
    </details>
  );
}

export function ChatMessage({ role, content, sources, debug }: Message) {
  if (role === "user") {
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] rounded-3xl rounded-br-md bg-emerald-700 px-4 py-2.5 leading-relaxed wrap-anywhere whitespace-pre-wrap text-white">
          <span className="sr-only">Você: </span>
          {content}
        </p>
      </div>
    );
  }

  return (
    <div className="flex gap-3">
      <LogoMark className="size-8" />
      <div className="max-w-[65ch] min-w-0 flex-1 pt-0.5">
        <p className="leading-relaxed wrap-anywhere whitespace-pre-wrap">
          <span className="sr-only">Resposta: </span>
          {content}
        </p>
        {sources && sources.length > 0 && <Sources sources={sources} />}
        {debug && <DebugPanel debug={debug} />}
      </div>
    </div>
  );
}

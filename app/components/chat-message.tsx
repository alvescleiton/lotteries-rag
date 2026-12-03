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
  model: string;
  stopReason: string | null;
  inputTokens: number;
  outputTokens: number;
  searches: { query: string; resultCount: number }[];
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
  "mt-1 leading-relaxed wrap-anywhere whitespace-pre-wrap text-zinc-600 dark:text-zinc-300";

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

function Step({
  title,
  tool,
  children,
}: {
  title: string;
  tool: string;
  children: React.ReactNode;
}) {
  return (
    <li className={CARD}>
      <p className="font-semibold">{title}</p>
      <p className="text-xs text-zinc-600 dark:text-zinc-300">{tool}</p>
      <div className="mt-2 flex flex-col gap-1 leading-relaxed wrap-anywhere">
        {children}
      </div>
    </li>
  );
}

const CODE =
  "rounded-lg bg-zinc-100 px-2 py-1 font-mono text-xs dark:bg-zinc-900";

function Walkthrough({
  question,
  answer,
  sources,
  debug,
}: {
  question: string;
  answer: string;
  sources: Source[];
  debug: Debug;
}) {
  const { searches } = debug;
  const refused = debug.stopReason === "refusal";

  return (
    <details className="mt-1 text-sm">
      <summary className={`${SUMMARY} text-zinc-600 dark:text-zinc-300`}>
        Passo a passo do agente ({searches.length}{" "}
        {searches.length === 1 ? "busca" : "buscas"})
      </summary>
      <ol className="mt-2 flex flex-col gap-2">
        <Step title="A pergunta foi digitada" tool="Next.js">
          <p className={CODE}>{question}</p>
        </Step>

        {searches.length === 0 ? (
          <Step title="O modelo decidiu não buscar" tool="Claude">
            <p>Nenhum documento foi consultado.</p>
          </Step>
        ) : (
          searches.map(({ query, resultCount }, index) => (
            <Step
              key={index}
              title={`O modelo pediu a busca ${index + 1}`}
              tool="search_documents · executada pelo nosso código"
            >
              <p className={CODE}>{query}</p>
              <p>Trechos devolvidos ao modelo: {resultCount}</p>
            </Step>
          ))
        )}

        <Step title="O modelo respondeu" tool={debug.model}>
          <p className={`${CODE} whitespace-pre-wrap`}>
            {debug.rawAnswer || "(vazia)"}
          </p>
          <p>
            Total: {debug.inputTokens} tokens de entrada e {debug.outputTokens}{" "}
            de saída.
          </p>
        </Step>

        <Step title="O sistema conferiu a fonte" tool="Regra no código">
          <p>
            {refused
              ? "O modelo recusou a pergunta."
              : sources.length > 0
                ? `Há fonte (${sources.length}): a resposta foi exibida.`
                : "Não há fonte: o sistema não entrega a resposta do modelo como válida."}
          </p>
          <p className={`${CODE} whitespace-pre-wrap`}>{answer}</p>
        </Step>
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
          <dd>{model}</dd>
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

export function ChatMessage({
  role,
  content,
  sources,
  debug,
  question,
}: Message & { question?: string }) {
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
        {debug && question && (
          <Walkthrough
            question={question}
            answer={content}
            sources={sources ?? []}
            debug={debug}
          />
        )}
        {debug && <DebugPanel debug={debug} />}
      </div>
    </div>
  );
}

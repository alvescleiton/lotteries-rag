import { Fragment, useState } from "react";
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
    vectorPreview: number[];
  }[];
  rawAnswer: string;
  model: string;
  stopReason: string | null;
  inputTokens: number;
  outputTokens: number;
  searches: {
    query: string;
    resultCount: number;
    embedding: number[];
  }[];
  modelCalls: {
    inputTokens: number;
    outputTokens: number;
    searchCount: number;
  }[];
  durationMs: number;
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

const TONES = {
  app: "border-l-zinc-400",
  server: "border-l-emerald-500",
  model: "border-l-violet-500",
};

const CODE =
  "rounded-lg bg-zinc-100 px-2 py-1 font-mono text-xs wrap-anywhere whitespace-pre-wrap dark:bg-zinc-900";

const MUTED = "text-xs text-zinc-600 tabular-nums dark:text-zinc-300";

function number(value: number) {
  return value.toLocaleString("pt-BR");
}

function count(total: number, singular: string, plural: string) {
  return `${number(total)} ${total === 1 ? singular : plural}`;
}

function vector(preview: number[]) {
  return `[${preview.map((value) => value.toFixed(4)).join(", ")}, …]`;
}

// A busca de lib/ai/retrieval/search.ts, pronta para colar no DBeaver,
// com a coluna do vetor a mais para estudo.
function toSql(embedding: number[]) {
  return `with pergunta as (
  select '${JSON.stringify(embedding)}'::vector as v
)
select d.name, c.page,
       1 - (c.embedding <=> p.v) as similaridade,
       c.content,
       c.embedding
  from chunks c
  join documents d on d.id = c.document_id
 cross join pergunta p
 order by c.embedding <=> p.v
 limit 5;`;
}

function CopyButton({ label, text }: { label: string; text: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
    setTimeout(() => setStatus("idle"), 2000);
  }

  return (
    <button
      type="button"
      onClick={() => void copy()}
      className="min-h-11 rounded-full border border-zinc-300 px-4 text-xs font-medium hover:border-emerald-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:border-zinc-600"
    >
      <span aria-live="polite">
        {status === "copied"
          ? "Copiado"
          : status === "failed"
            ? "Não foi possível copiar"
            : label}
      </span>
    </button>
  );
}

function Encoding({ embedding }: { embedding: number[] }) {
  return (
    <>
      <p className={CODE}>{vector(embedding.slice(0, 6))}</p>
      <details>
        <summary className={`${SUMMARY} text-xs`}>
          Ver os {embedding.length} números
        </summary>
        <p className={CODE}>{JSON.stringify(embedding)}</p>
      </details>
      <div className="flex flex-wrap gap-2">
        <CopyButton label="Copiar vetor" text={JSON.stringify(embedding)} />
        <CopyButton label="Copiar SQL para o DBeaver" text={toSql(embedding)} />
      </div>
    </>
  );
}

function Step({
  tone,
  who,
  title,
  meta,
  children,
}: {
  tone: keyof typeof TONES;
  who: string;
  title: string;
  meta?: string;
  children?: React.ReactNode;
}) {
  return (
    <li className={`${CARD} border-l-4 ${TONES[tone]}`}>
      <p className={MUTED}>{who}</p>
      <p className="font-semibold">{title}</p>
      {meta && <p className={MUTED}>{meta}</p>}
      {children && (
        <div className="mt-2 flex flex-col gap-2 leading-relaxed wrap-anywhere">
          {children}
        </div>
      )}
    </li>
  );
}

function Chunks({
  chunks,
  sources,
}: {
  chunks: Debug["retrieved"];
  sources: Source[];
}) {
  return (
    <ol className="flex flex-col gap-1">
      {chunks.map((chunk, index) => {
        const { documentName, page, content, similarity } = chunk;
        const cited = sources.some(
          (source) =>
            source.documentName === documentName &&
            source.page === page &&
            source.citedText === content,
        );

        return (
          <li
            key={index}
            className={`rounded-lg border px-2 ${
              cited
                ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950"
                : "border-zinc-200 dark:border-zinc-700"
            }`}
          >
            <details>
              <summary className={`${SUMMARY} text-xs tabular-nums`}>
                Similaridade {similarity.toFixed(3)} · {documentName}, página{" "}
                {page}
                {cited && " · citado na resposta"}
              </summary>
              <div className="mb-2 flex flex-col gap-1">
                <p className={MUTED}>Texto enviado ao Claude:</p>
                <p className={EXCERPT}>{content}</p>
                <p className={MUTED}>
                  Na importação, “passage: ” + este texto virou o vetor:
                </p>
                <p className={CODE}>{vector(chunk.vectorPreview)}</p>
              </div>
            </details>
          </li>
        );
      })}
    </ol>
  );
}

// Reconstrói a ordem real: cada chamada ao modelo, e as buscas que ela pediu.
function groupByCall({ modelCalls, searches, retrieved }: Debug) {
  let searchStart = 0;
  let chunkStart = 0;

  return modelCalls.map((call) => {
    const callSearches = searches
      .slice(searchStart, searchStart + call.searchCount)
      .map((search) => {
        const chunks = retrieved.slice(
          chunkStart,
          chunkStart + search.resultCount,
        );
        chunkStart += search.resultCount;
        return { ...search, chunks };
      });
    searchStart += call.searchCount;

    return { ...call, searches: callSearches };
  });
}

function Trace({
  question,
  historyCount,
  answer,
  sources,
  debug,
}: {
  question: string;
  historyCount: number;
  answer: string;
  sources: Source[];
  debug: Debug;
}) {
  const calls = groupByCall(debug);
  const seconds = (debug.durationMs / 1000).toLocaleString("pt-BR", {
    maximumFractionDigits: 1,
  });
  const delivered = answer === debug.rawAnswer;
  const verdict =
    debug.stopReason === "refusal"
      ? "O modelo recusou a pergunta."
      : sources.length > 0
        ? `Há citação (${count(sources.length, "trecho", "trechos")}).`
        : debug.searches.length === 0
          ? "Não houve busca nem citação."
          : "Houve busca, mas nenhuma citação.";

  return (
    <details className="mt-1 text-sm">
      <summary className={`${SUMMARY} text-zinc-600 dark:text-zinc-300`}>
        Como essa resposta foi montada
        <span className="font-normal tabular-nums">
          {" "}
          · {count(calls.length, "chamada", "chamadas")} ao Claude ·{" "}
          {count(debug.searches.length, "busca", "buscas")} ·{" "}
          {count(sources.length, "trecho citado", "trechos citados")} · {seconds}{" "}
          s
        </span>
      </summary>

      <ol className="mt-2 flex flex-col gap-2">
        <Step
          tone="app"
          who="Navegador → servidor"
          title="Pergunta enviada"
          meta={
            historyCount > 0
              ? `Junto com ${count(historyCount, "mensagem anterior", "mensagens anteriores")} da conversa`
              : "Primeira mensagem da conversa"
          }
        >
          <p className={CODE}>{question}</p>
        </Step>

        {calls.map((call, index) => (
          <Fragment key={index}>
            <Step
              tone="model"
              who={`Claude · chamada ${index + 1}`}
              title={
                call.searches.length > 0
                  ? `Decidiu buscar (${count(call.searches.length, "busca", "buscas")})`
                  : "Escreveu a resposta"
              }
              meta={`${number(call.inputTokens)} tokens de entrada, ${number(call.outputTokens)} de saída`}
            />
            {call.searches.map((search, searchIndex) => (
              <Step
                key={searchIndex}
                tone="server"
                who="Nosso servidor · search_documents"
                title={`Buscou e devolveu ${count(search.chunks.length, "trecho", "trechos")}`}
              >
                <p className="font-medium">1. Busca escrita pelo Claude</p>
                <p className={CODE}>query: {search.query}</p>
                <p className="font-medium">
                  2. Encoding: o texto vira {search.embedding.length} números
                </p>
                <p className={MUTED}>Transformers.js, multilingual-e5-small</p>
                <Encoding embedding={search.embedding} />
                <p className="font-medium">
                  3. O pgvector compara com os vetores dos trechos
                </p>
                <p className={MUTED}>
                  A similaridade mede proximidade de assunto, não se o trecho tem
                  a resposta. Quem escolhe o que citar é o Claude.
                </p>
                <Chunks chunks={search.chunks} sources={sources} />
              </Step>
            ))}
          </Fragment>
        ))}

        <Step
          tone="server"
          who="Nosso servidor · regra de ouro"
          title={verdict}
          meta={
            delivered
              ? "O texto do modelo foi entregue."
              : "O texto do modelo foi descartado e trocado por uma mensagem padrão."
          }
        >
          {!delivered && (
            <>
              <p>O que o modelo escreveu:</p>
              <p className={CODE}>{debug.rawAnswer || "(vazio)"}</p>
              <p>O que o usuário recebeu:</p>
              <p className={CODE}>{answer}</p>
            </>
          )}
        </Step>
      </ol>

      <p className={`${MUTED} mt-2`}>
        Total: {number(debug.inputTokens)} tokens de entrada,{" "}
        {number(debug.outputTokens)} de saída · modelo {debug.model} · parada{" "}
        {debug.stopReason ?? "não informada"}
      </p>
    </details>
  );
}

export function ChatMessage({
  role,
  content,
  sources,
  debug,
  question,
  historyCount = 0,
}: Message & { question?: string; historyCount?: number }) {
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
        {debug && question && (
          <Trace
            question={question}
            historyCount={historyCount}
            answer={content}
            sources={sources ?? []}
            debug={debug}
          />
        )}
      </div>
    </div>
  );
}

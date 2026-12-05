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
  systemPrompt: string;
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

// As etapas que formam a sigla RAG.
type Phase = "Retrieval" | "Augmentation" | "Generation";

function Step({
  phase,
  tone,
  who,
  title,
  meta,
  children,
}: {
  phase?: Phase;
  tone: keyof typeof TONES;
  who: string;
  title: string;
  meta?: string;
  children?: React.ReactNode;
}) {
  return (
    <li className={`${CARD} border-l-4 ${TONES[tone]}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <p className={MUTED}>{who}</p>
        {phase && (
          <p className="rounded-full border border-zinc-300 px-2 text-xs font-medium dark:border-zinc-600">
            {phase}
          </p>
        )}
      </div>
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

// Cores de quem faz cada etapa, as mesmas das bordas dos passos.
const DOTS = {
  app: "bg-zinc-400",
  server: "bg-emerald-500",
  model: "bg-violet-500",
};

type Stage = { label: string; tone: keyof typeof DOTS; phase?: Phase };

// O mesmo caminho dos passos abaixo, uma etapa por linha.
function Overview({
  calls,
  refused,
}: {
  calls: ReturnType<typeof groupByCall>;
  refused: boolean;
}) {
  const stages: Stage[] = [
    { label: "Pergunta", tone: "app" },
    ...calls.flatMap((call, index): Stage[] => {
      if (call.searches.length === 0) {
        const label = refused ? "Claude recusa" : "Claude responde";
        return [{ label, tone: "model", phase: "Generation" }];
      }
      const stages: Stage[] = [
        { label: "Claude decide buscar", tone: "model" },
        {
          label: "Embedding + Busca no pgvector",
          tone: "server",
          phase: "Retrieval",
        },
      ];
      // Os trechos só são anexados se houver uma próxima chamada.
      if (index < calls.length - 1) {
        stages.push({
          label: "Trechos anexados",
          tone: "server",
          phase: "Augmentation",
        });
      }
      return stages;
    }),
    { label: "Confere citação", tone: "server" },
  ];

  return (
    <div className={`${CARD} mt-1`}>
      <p className={MUTED}>Caminho resumido</p>
      <ol aria-label="Resumo do caminho" className="mt-2">
        {stages.map(({ label, tone, phase }, index) => (
          <li key={index} className="relative flex items-center gap-3 py-1">
            {/* Linha que liga uma etapa à seguinte. */}
            {index < stages.length - 1 && (
              <span
                aria-hidden="true"
                className="absolute top-1/2 left-1 h-full w-px bg-zinc-300 dark:bg-zinc-600"
              />
            )}
            <span
              aria-hidden="true"
              className={`relative size-2 shrink-0 rounded-full ${DOTS[tone]}`}
            />
            <span className="min-w-0 flex-1">{label}</span>
            {phase && <span className={MUTED}>{phase}</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}

// O "A" do RAG: o que a aplicação junta e envia ao modelo na chamada seguinte.
function Augmentation({
  nextCall,
  systemPrompt,
  question,
  historyCount,
  chunks,
}: {
  nextCall: number;
  systemPrompt: string;
  question: string;
  historyCount: number;
  chunks: Debug["retrieved"];
}) {
  return (
    <Step
      phase="Augmentation"
      tone="server"
      who="Aplicação → Claude"
      title={`Montou o contexto da chamada ${nextCall}`}
      meta="O modelo não aprende os documentos: os trechos vão junto com a pergunta."
    >
      <details>
        <summary className={`${SUMMARY} text-xs`}>1. Instruções</summary>
        <p className={CODE}>{systemPrompt}</p>
      </details>
      <p className={MUTED}>
        2. Histórico:{" "}
        {historyCount > 0
          ? count(historyCount, "mensagem anterior", "mensagens anteriores")
          : "nenhuma mensagem anterior"}
      </p>
      <p className={MUTED}>3. Pergunta: {question}</p>
      <p className={MUTED}>4. O pedido de busca feito pelo próprio Claude</p>
      <details>
        <summary className={`${SUMMARY} text-xs`}>
          5. Resultado da busca:{" "}
          {count(chunks.length, "trecho", "trechos")}
        </summary>
        <ol className="flex flex-col gap-2">
          {chunks.map(({ documentName, page, content }, index) => (
            <li key={index}>
              <p className={MUTED}>
                {documentName}, página {page}
              </p>
              <p className={EXCERPT}>{content}</p>
            </li>
          ))}
        </ol>
      </details>
    </Step>
  );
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
      <summary className={`${SUMMARY} py-1`}>
        Como essa resposta foi montada
        <span className={`${MUTED} block font-normal`}>
          {count(calls.length, "chamada", "chamadas")} ao Claude ·{" "}
          {count(debug.searches.length, "busca", "buscas")} ·{" "}
          {count(sources.length, "trecho citado", "trechos citados")} · {seconds}{" "}
          s
        </span>
      </summary>

      <Overview calls={calls} refused={debug.stopReason === "refusal"} />

      <ol className="mt-2 flex flex-col gap-2">
        <Step
          tone="app"
          who="Navegador → aplicação"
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
              phase={call.searches.length === 0 ? "Generation" : undefined}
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
                phase="Retrieval"
                tone="server"
                who="Aplicação · search_documents"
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
            {call.searches.length > 0 && index < calls.length - 1 && (
              <Augmentation
                nextCall={index + 2}
                systemPrompt={debug.systemPrompt}
                question={question}
                historyCount={historyCount}
                // Cada chamada leva os trechos de todas as buscas até aqui.
                chunks={calls
                  .slice(0, index + 1)
                  .flatMap(({ searches }) =>
                    searches.flatMap((search) => search.chunks),
                  )}
              />
            )}
          </Fragment>
        ))}

        <Step
          tone="server"
          who="Aplicação · regra de ouro"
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

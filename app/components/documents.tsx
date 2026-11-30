"use client";

import { useRef, useState } from "react";
import { SiteHeader } from "./site-header";

type Chunk = { page: number; content: string; embedding?: number[] };
type ImportResult = { fileName: string; pageCount: number; chunks: Chunk[] };

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const GENERIC_ERROR =
  "Não foi possível importar o arquivo. Tente de novo em instantes.";

const FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400";

function count(total: number, singular: string, plural: string) {
  return `${total} ${total === 1 ? singular : plural}`;
}

/**
 * Contrato com a rota:
 * POST /api/documents  (multipart/form-data, campo "file")
 *   2xx  → { fileName, pageCount, chunks: { page, content, embedding? }[] }
 *   erro → { error: string } (texto mostrado ao usuário)
 */
async function importFile(file: File): Promise<ImportResult> {
  const body = new FormData();
  body.append("file", file);

  const response = await fetch("/api/documents", { method: "POST", body });
  const data: (Partial<ImportResult> & { error?: unknown }) | null =
    await response.json().catch(() => null);

  if (
    response.ok &&
    data?.fileName !== undefined &&
    data.pageCount !== undefined &&
    Array.isArray(data.chunks)
  ) {
    const { fileName, pageCount, chunks } = data;
    return { fileName, pageCount, chunks };
  }
  if (typeof data?.error === "string") throw new Error(data.error);
  if (response.status === 404) {
    throw new Error("A rota POST /api/documents ainda não existe.");
  }
  throw new Error(GENERIC_ERROR);
}

export function Documents() {
  const [result, setResult] = useState<ImportResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File | undefined) {
    if (!file || isLoading) return;
    setResult(null);
    setError(null);

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setError("Escolha um arquivo PDF.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError("O arquivo passa de 10 MB. Escolha um menor.");
      return;
    }

    setIsLoading(true);
    try {
      setResult(await importFile(file));
    } catch (cause) {
      // fetch lança TypeError quando não consegue falar com o servidor.
      const isNetworkError = cause instanceof TypeError;
      setError(
        cause instanceof Error && !isNetworkError
          ? cause.message
          : GENERIC_ERROR,
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex h-dvh flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100">
      <SiteHeader current="documents" />

      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
          <h1 className="text-3xl leading-tight font-semibold tracking-tight">
            Documentos
          </h1>
          <p className="mt-3 text-lg text-zinc-600 dark:text-zinc-300">
            Importe um PDF e veja os trechos extraídos dele. Por enquanto, nada
            é salvo.
          </p>

          <div
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setIsDragging(false);
              void handleFile(event.dataTransfer.files[0]);
            }}
            className={`mt-8 flex flex-col items-center gap-4 rounded-3xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
              isDragging
                ? "border-emerald-600 bg-emerald-50 dark:border-emerald-400 dark:bg-zinc-700"
                : "border-zinc-300 bg-white dark:border-zinc-600 dark:bg-zinc-800"
            }`}
          >
            <p className="text-zinc-600 dark:text-zinc-300">
              Arraste um PDF de até 10 MB para cá
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(event) => {
                void handleFile(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
            <button
              type="button"
              disabled={isLoading}
              onClick={() => fileInputRef.current?.click()}
              className={`min-h-11 rounded-full bg-emerald-700 px-6 font-semibold text-white transition-colors enabled:hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-600 dark:disabled:bg-zinc-700 dark:disabled:text-zinc-400 ${FOCUS_RING}`}
            >
              {isLoading ? "Importando…" : "Importar PDF"}
            </button>
          </div>

          <p role="status" className="sr-only">
            {isLoading ? "Importando o arquivo" : ""}
          </p>

          {error && (
            <p
              role="alert"
              className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100"
            >
              {error}
            </p>
          )}

          {result && (
            <section aria-labelledby="result-title" className="mt-10">
              <h2
                id="result-title"
                className="text-xl font-semibold wrap-anywhere"
              >
                {result.fileName}
              </h2>
              <p className="mt-1 text-zinc-600 dark:text-zinc-300">
                {count(result.pageCount, "página", "páginas")},{" "}
                {count(result.chunks.length, "trecho", "trechos")}
              </p>
              <ol className="mt-5 flex flex-col gap-3">
                {result.chunks.map(({ page, content, embedding }, index) => (
                  <li
                    key={index}
                    className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-800"
                  >
                    <div className="flex flex-wrap justify-between gap-x-4 text-sm">
                      <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                        Trecho {index + 1}, página {page}
                      </span>
                      <span className="text-zinc-600 tabular-nums dark:text-zinc-300">
                        {count(content.length, "caractere", "caracteres")}
                      </span>
                    </div>
                    <p className="mt-2 max-h-72 overflow-y-auto leading-relaxed wrap-anywhere whitespace-pre-wrap">
                      {content}
                    </p>
                    {embedding && (
                      <p className="mt-3 border-t border-zinc-200 pt-3 font-mono text-xs wrap-anywhere text-zinc-600 dark:border-zinc-700 dark:text-zinc-300">
                        Vetor com {embedding.length} dimensões: [
                        {embedding
                          .slice(0, 5)
                          .map((value) => value.toFixed(4))
                          .join(", ")}
                        , …]
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

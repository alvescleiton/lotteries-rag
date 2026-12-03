"use client";

import { useState, type FormEvent } from "react";
import { SiteHeader } from "./site-header";

type SearchResult = {
  documentName: string;
  page: number;
  content: string;
  similarity: number;
};

const GENERIC_ERROR = "Não foi possível buscar. Tente de novo em instantes.";

const FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400";

/**
 * Contrato com a rota:
 * POST /api/search  (JSON: { query: string })
 *   2xx  → { results: { documentName, page, content, similarity }[] }
 *   erro → { error: string } (texto mostrado ao usuário)
 */
async function searchChunks(query: string): Promise<SearchResult[]> {
  const response = await fetch("/api/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  const data: { results?: SearchResult[]; error?: unknown } | null =
    await response.json().catch(() => null);

  if (response.ok && Array.isArray(data?.results)) return data.results;
  if (typeof data?.error === "string") throw new Error(data.error);
  if (response.status === 404) {
    throw new Error("A rota POST /api/search ainda não existe.");
  }
  throw new Error(GENERIC_ERROR);
}

export function Search() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = query.trim();
    if (!text || isLoading) return;

    setResults(null);
    setError(null);
    setIsLoading(true);
    try {
      setResults(await searchChunks(text));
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
      <SiteHeader current="search" />

      <main className="relative min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
          <h1 className="text-3xl leading-tight font-semibold tracking-tight">
            Busca
          </h1>
          <p className="mt-3 text-lg text-zinc-600 dark:text-zinc-300">
            Veja quais trechos dos documentos têm o significado mais próximo da
            sua pergunta.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 flex flex-wrap gap-3">
            <label htmlFor="search-query" className="sr-only">
              Pergunta
            </label>
            <input
              id="search-query"
              type="text"
              value={query}
              maxLength={500}
              autoComplete="off"
              placeholder="Ex.: quantos acertos são premiados?"
              onChange={(event) => setQuery(event.target.value)}
              className={`min-h-11 min-w-0 flex-1 basis-64 rounded-full border border-zinc-300 bg-white px-5 placeholder:text-zinc-500 dark:border-zinc-600 dark:bg-zinc-800 dark:placeholder:text-zinc-400 ${FOCUS_RING}`}
            />
            <button
              type="submit"
              disabled={isLoading || !query.trim()}
              className={`min-h-11 rounded-full bg-emerald-700 px-6 font-semibold text-white transition-colors enabled:hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-600 dark:disabled:bg-zinc-700 dark:disabled:text-zinc-400 ${FOCUS_RING}`}
            >
              {isLoading ? "Buscando…" : "Buscar"}
            </button>
          </form>

          <p role="status" className="sr-only">
            {isLoading
              ? "Buscando trechos"
              : results
                ? `${results.length} trechos encontrados`
                : ""}
          </p>

          {error && (
            <p
              role="alert"
              className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100"
            >
              {error}
            </p>
          )}

          {results?.length === 0 && (
            <p className="mt-8 text-zinc-600 dark:text-zinc-300">
              Nenhum trecho encontrado. Importe um documento primeiro.
            </p>
          )}

          {results && results.length > 0 && (
            <ol className="mt-8 flex flex-col gap-3">
              {results.map(
                ({ documentName, page, content, similarity }, index) => (
                  <li
                    key={index}
                    className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-800"
                  >
                    <div className="flex flex-wrap justify-between gap-x-4 text-sm">
                      <span className="font-semibold wrap-anywhere text-emerald-800 dark:text-emerald-300">
                        {index + 1}. {documentName}, página {page}
                      </span>
                      <span className="text-zinc-600 tabular-nums dark:text-zinc-300">
                        Similaridade {similarity.toFixed(3)}
                      </span>
                    </div>
                    <p className="mt-2 leading-relaxed wrap-anywhere whitespace-pre-wrap">
                      {content}
                    </p>
                  </li>
                ),
              )}
            </ol>
          )}
        </div>
      </main>
    </div>
  );
}

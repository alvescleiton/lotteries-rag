import type Anthropic from '@anthropic-ai/sdk'
import type { SearchResult, Source } from '../types'

// Ida: converte um trecho do banco para o formato que a API sabe citar.
export function toSearchResultBlock(chunk: SearchResult): Anthropic.Beta.BetaSearchResultBlockParam {
  return {
    type: 'search_result',
    source: `${chunk.documentName}#page=${chunk.page}`,
    title: `${chunk.documentName}, página ${chunk.page}`,
    content: [{ type: 'text', text: chunk.content }],
    citations: { enabled: true },
  }
}

// Volta: descobre em quais trechos a resposta se apoiou.
// A resposta vem em vários blocos de texto, e só alguns trazem citações.
export function toSources(content: Anthropic.Beta.BetaContentBlock[], retrieved: SearchResult[]): Source[] {
  // Map pela posição do trecho: o mesmo trecho citado duas vezes aparece uma só.
  const sources = new Map<number, Source>()

  for (const block of content) {
    if (block.type !== 'text') continue

    for (const citation of block.citations ?? []) {
      if (citation.type !== 'search_result_location') continue

      // O índice segue a ordem em que os trechos foram enviados, a mesma de `retrieved`.
      const { documentName, page } = retrieved[citation.search_result_index]

      sources.set(citation.search_result_index, {
        documentName,
        page,
        citedText: citation.cited_text,
      })
    }
  }

  return [...sources.values()]
}

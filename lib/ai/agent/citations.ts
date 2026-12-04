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
      const chunk = retrieved[citation.search_result_index]

      // Citação para um trecho que não enviamos não vale como fonte.
      if (!chunk) continue

      sources.set(citation.search_result_index, {
        documentName: chunk.documentName,
        page: chunk.page,
        // Às vezes a API devolve `cited_text` vazio (aponta para um bloco que não existe
        // no resultado). Como cada trecho é um bloco só, mostramos o trecho inteiro.
        citedText: citation.cited_text.trim() ? citation.cited_text : chunk.content,
      })
    }
  }

  return [...sources.values()]
}

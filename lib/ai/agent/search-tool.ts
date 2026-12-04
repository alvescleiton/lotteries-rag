import { tool } from 'langchain'
import { z } from 'zod'
import { searchChunks } from '../retrieval/search'
import { toSearchResultBlock } from './citations'
import { SEARCH_QUERY_DESCRIPTION, SEARCH_TOOL_DESCRIPTION } from './prompts'

// A ferramenta que o modelo pode pedir. Quem executa é o nosso código.
export const searchDocuments = tool(
  async ({ query }) => {
    const outcome = await searchChunks(query)
    const { chunks } = outcome
    const content =
      chunks.length > 0 ? chunks.map(toSearchResultBlock) : 'Nenhum trecho encontrado.'

    // Duas saídas: `content` vai para o modelo; `outcome` (trechos e vetor) fica só com o nosso código.
    return [content, outcome]
  },
  {
    name: 'search_documents',
    description: SEARCH_TOOL_DESCRIPTION,
    // Os argumentos vêm do modelo: valide como qualquer entrada externa.
    schema: z.object({
      query: z.string().trim().min(1).max(500).describe(SEARCH_QUERY_DESCRIPTION),
    }),
    responseFormat: 'content_and_artifact',
  },
)

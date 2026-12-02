import { tool } from 'langchain'
import { z } from 'zod'
import { toSearchResultBlock } from './ask'
import { searchChunks } from './search'
import { searchDocumentsTool } from './tools'

// No LangChain, descrição, schema e execução ficam juntos em um só objeto.
export const searchDocuments = tool(
  async ({ query }) => {
    const chunks = await searchChunks(query)
    const content =
      chunks.length > 0 ? chunks.map(toSearchResultBlock) : 'Nenhum trecho encontrado.'

    // Duas saídas: `content` vai para o modelo; `chunks` fica só com o nosso código.
    return [content, chunks]
  },
  {
    name: 'search_documents',
    // Mesma descrição do agente manual, para a comparação ser justa.
    description: searchDocumentsTool.description ?? '',
    schema: z.object({
      query: z
        .string()
        .trim()
        .min(1)
        .max(500)
        .describe(
          'Pergunta completa em português, compreensível sem o restante da conversa. Ex.: "Em quais dias a Lotofácil é sorteada?"',
        ),
    }),
    responseFormat: 'content_and_artifact',
  },
)

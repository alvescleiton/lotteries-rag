import type Anthropic from '@anthropic-ai/sdk'
import { z } from 'zod'
import { searchChunks, type SearchResult } from './search'

// O que o Claude enxerga.
// Ele decide usar a ferramenta lendo o nome e as descrições, então elas são prompt.
export const searchDocumentsTool: Anthropic.Beta.BetaTool = {
  name: 'search_documents',
  description: `Busca trechos nos documentos importados sobre loterias.
Use antes de responder qualquer pergunta sobre loterias: formas de apostar, sorteios, prêmios e prazos.
Não use para cumprimentos ou agradecimentos.`,
  // strict: a API garante que os argumentos seguem o schema abaixo.
  strict: true,
  input_schema: {
    type: 'object',
    properties: {
      query: {
        type: 'string',
        description:
          'Pergunta completa em português, compreensível sem o restante da conversa. Ex.: "Em quais dias a Lotofácil é sorteada?"',
      },
    },
    required: ['query'],
    additionalProperties: false,
  },
}

const inputSchema = z.object({
  query: z.string().trim().min(1).max(500),
})

// O que o nosso código executa quando o Claude pede.
export async function runSearchDocuments(input: unknown): Promise<SearchResult[]> {
  // Os argumentos vêm do modelo: valide como qualquer entrada externa.
  const { query } = inputSchema.parse(input)

  return searchChunks(query)
}

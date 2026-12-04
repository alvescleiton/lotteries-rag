import { getPool } from '../database/client'
import type { SearchOutcome, SearchResult } from '../types'
import { embedQuery } from './embeddings'

const TOP_K = 5
// Quantos números de cada vetor vão para a tela.
export const VECTOR_PREVIEW_SIZE = 6

// Pergunta → vetor → os trechos mais próximos no banco.
export async function searchChunks(query: string, limit = TOP_K): Promise<SearchOutcome> {
  const embedding = await embedQuery(query)

  const { rows } = await getPool().query<SearchResult>(
    `select d.name as "documentName",
            c.page,
            c.content,
            1 - (c.embedding <=> $1::vector) as similarity,
            (c.embedding::real[])[1:$3::int] as "vectorPreview"
       from chunks c
       join documents d on d.id = c.document_id
      order by c.embedding <=> $1::vector
      limit $2`,
    [JSON.stringify(embedding), limit, VECTOR_PREVIEW_SIZE],
  )

  return { queryEmbedding: embedding, chunks: rows }
}

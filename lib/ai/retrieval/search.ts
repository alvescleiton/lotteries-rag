import { getPool } from '../database/client'
import type { SearchResult } from '../types'
import { embedQuery } from './embeddings'

const TOP_K = 5

// Pergunta → vetor → os trechos mais próximos no banco.
export async function searchChunks(query: string, limit = TOP_K): Promise<SearchResult[]> {
  const embedding = await embedQuery(query)

  const { rows } = await getPool().query<SearchResult>(
    `select d.name as "documentName",
            c.page,
            c.content,
            1 - (c.embedding <=> $1::vector) as similarity
       from chunks c
       join documents d on d.id = c.document_id
      order by c.embedding <=> $1::vector
      limit $2`,
    [JSON.stringify(embedding), limit],
  )

  return rows
}

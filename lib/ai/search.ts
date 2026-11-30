import { getPool } from './db'
import { embedQuery } from './embeddings'

const TOP_K = 5

export type SearchResult = {
  documentName: string
  page: number
  content: string
  similarity: number
}

// Procura no banco os trechos mais próximos de um vetor.
export async function findSimilarChunks(embedding: number[], limit = TOP_K): Promise<SearchResult[]> {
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

// Atalho usado pela tela /search: texto → vetor → busca.
export async function searchChunks(query: string, limit = TOP_K): Promise<SearchResult[]> {
  return findSimilarChunks(await embedQuery(query), limit)
}

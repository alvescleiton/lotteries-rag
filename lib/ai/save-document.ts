import { getPool } from './db'
import type { Chunk } from './split-pages'

export type EmbeddedChunk = Chunk & { embedding: number[] }

export async function saveDocument(
  name: string,
  pageCount: number,
  chunks: EmbeddedChunk[],
): Promise<void> {
  const client = await getPool().connect()

  try {
    await client.query('begin')
    await client.query('delete from documents where name = $1', [name])

    const { rows } = await client.query<{ id: string }>(
      'insert into documents (name, page_count) values ($1, $2) returning id',
      [name, pageCount],
    )
    const documentId = rows[0].id

    for (const [index, { page, content, embedding }] of chunks.entries()) {
      await client.query(
        `insert into chunks (document_id, chunk_index, page, content, embedding)
         values ($1, $2, $3, $4, $5::vector)`,
        [documentId, index, page, content.replaceAll('\u0000', ''), JSON.stringify(embedding)],
      )
    }

    await client.query('commit')
  } catch (error) {
    await client.query('rollback')
    throw error
  } finally {
    client.release()
  }
}

import { saveDocument } from '../database/save-document'
import { embedPassages } from '../retrieval/embeddings'
import { readPdf } from './read-pdf'
import { splitPages } from './split-pages'

export async function ingestDocument(fileName: string, data: Uint8Array) {
  const { pageCount, pages } = await readPdf(data)
  const chunks = await splitPages(pages)
  const embeddings = await embedPassages(chunks.map((chunk) => chunk.content))

  await saveDocument(
    fileName,
    pageCount,
    chunks.map((chunk, index) => ({ ...chunk, embedding: embeddings[index] })),
  )

  return { fileName, pageCount, chunks, saved: true }
}

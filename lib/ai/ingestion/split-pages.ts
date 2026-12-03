import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters'
import type { Chunk, DocumentPage } from '../types'

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 800,
  chunkOverlap: 150
})

export async function splitPages(pages: DocumentPage[]): Promise<Chunk[]> {
  const chunks: Chunk[] = []

  for (const { number, text } of pages) {
    const contents = await splitter.splitText(text)

    for (const content of contents) {
      chunks.push({ page: number, content })
    }
  }

  return chunks
}

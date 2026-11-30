import { InvalidDocumentError } from '@/lib/ai/errors'
import { readPdf } from '@/lib/ai/read-pdf'
import { splitPages } from '@/lib/ai/split-pages'
import { embedPassages } from '@/lib/ai/embeddings'

const MAX_FILE_SIZE = 10 * 1024 * 1024

export async function POST(request: Request) {
  const formData = await request.formData().catch(() => null)
  const file = formData?.get('file')

  if (!(file instanceof File)) {
    return Response.json(
      { error: 'Envie um arquivo PDF.' },
      { status: 400 }
    )
  }

  if (file.size > MAX_FILE_SIZE) {
    return Response.json(
      { error: 'O arquivo passa de 10 MB. Escolha um menor.' },
      { status: 413 },
    )
  }

  try {
    const data = new Uint8Array(await file.arrayBuffer())
    const { pageCount, pages } = await readPdf(data)
    const chunks = await splitPages(pages)
    const embeddings = await embedPassages(chunks.map((chunk) => chunk.content))

    return Response.json({
      fileName: file.name,
      pageCount,
      chunks: chunks.map((chunk, index) => ({ ...chunk, embedding: embeddings[index] })),
    })
  } catch (error) {
    if (error instanceof InvalidDocumentError) {
      return Response.json(
        { error: error.message },
        { status: 422 }
      )
    }

    console.error('[documents]', error)
    return Response.json(
      { error: 'Não foi possível importar o arquivo. Tente de novo mais tarde.'},
      { status: 500 }
    )
  }
}

import { InvalidDocumentError } from '@/lib/ai/errors'
import { ingestDocument } from '@/lib/ai/ingestion/ingest'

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

    return Response.json(await ingestDocument(file.name, data))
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

import { extractText, getDocumentProxy } from 'unpdf'
import { InvalidDocumentError } from './errors'

const MAX_PAGES = 200

export type DocumentPage = {
  number: number
  text: string
}

export async function readPdf(
  data: Uint8Array,
): Promise<{ pageCount: number; pages: DocumentPage[] }> {
  const pdf = await getDocumentProxy(data, { maxImageSize: 16_777_216 }).catch(
    (cause: unknown) => {
      throw new InvalidDocumentError(
        'Não foi possível abrir o PDF. Confira se ele não está corrompido ou com senha.',
        { cause },
      )
    },
  )

  if (pdf.numPages > MAX_PAGES) {
    throw new InvalidDocumentError(`O PDF passa de ${MAX_PAGES} páginas. Divida o arquivo.`)
  }

  const { text } = await extractText(pdf)

  const pages = text
    .map((pageText, index) => ({ number: index + 1, text: pageText.trim() }))
    .filter((page) => page.text !== '')

  if (pages.length === 0) {
    throw new InvalidDocumentError('O PDF não tem texto. Ele pode ser uma imagem digitalizada.')
  }

  return { pageCount: pdf.numPages, pages }
}

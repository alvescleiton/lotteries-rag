import { pipeline, type FeatureExtractionPipeline } from '@huggingface/transformers'

const MODEL = 'Xenova/multilingual-e5-small'
const BATCH_SIZE = 16

export const EMBEDDING_DIMENSIONS = 384

let extractorPromise: Promise<FeatureExtractionPipeline> | undefined

function getExtractor(): Promise<FeatureExtractionPipeline> {
  extractorPromise ??= pipeline('feature-extraction', MODEL, { dtype: 'q8' }).catch(
    (error: unknown) => {
      extractorPromise = undefined
      throw error
    },
  )

  return extractorPromise
}

async function embed(texts: string[]): Promise<number[][]> {
  const extractor = await getExtractor()
  const embeddings: number[][] = []

  for (let start = 0; start < texts.length; start += BATCH_SIZE) {
    const batch = texts.slice(start, start + BATCH_SIZE)
    const output = await extractor(batch, { pooling: 'mean', normalize: true })

    embeddings.push(...(output.tolist() as number[][]))
  }

  return embeddings
}

export function embedPassages(passages: string[]): Promise<number[][]> {
  return embed(passages.map((passage) => `passage: ${passage}`))
}

export async function embedQuery(query: string): Promise<number[]> {
  const [embedding] = await embed([`query: ${query}`])

  return embedding
}

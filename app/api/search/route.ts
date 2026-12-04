import { z } from 'zod'
import { searchChunks } from '@/lib/ai/retrieval/search'

const bodySchema = z.object({
  query: z.string().trim().min(1).max(500),
})

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null)
  const result = bodySchema.safeParse(body)

  if (!result.success) {
    return Response.json(
      { error: 'Escreva uma pergunta com até 500 caracteres.' },
      { status: 400 },
    )
  }

  try {
    const { chunks } = await searchChunks(result.data.query)

    return Response.json({ results: chunks })
  } catch (error) {
    console.error('[search]', error)

    return Response.json(
      { error: 'Não foi possível buscar. Tente de novo mais tarde.' },
      { status: 500 },
    )
  }
}

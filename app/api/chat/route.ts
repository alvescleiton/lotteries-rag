import { z } from 'zod'
import { ask } from '@/lib/ai/ask'
import { AIUnavailableError } from '@/lib/ai/errors'

const messageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(10_000),
})

const bodySchema = z.object({
  messages: z
    .array(messageSchema)
    .min(1)
    .max(50)
    .refine((messages) => messages.at(-1)?.role === 'user')
})

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null)
  const result = bodySchema.safeParse(body)

  if (!result.success) {
    return Response.json(
      { error: 'Não foi possível ler a pergunta. Revise o texto ou comece uma nova conversa.' },
      { status: 400 },
    )
  }

  try {
    const answer = await ask(result.data.messages)
    return Response.json({ answer })
  } catch (error) {
    console.error('[chat]', error)

    if (error instanceof AIUnavailableError) {
      return Response.json(
        { error: 'O assistente está indisponível agora. Tente de novo em instantes.' },
        { status: 503 },
      )
    }

    return Response.json(
      { error: 'Algo deu errado do nosso lado. Tente de novo mais tarde.' },
      { status: 500 },
    )
  }
}

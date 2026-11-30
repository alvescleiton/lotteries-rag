import Anthropic from '@anthropic-ai/sdk'
import { AIUnavailableError } from './errors'

const MODEL = 'claude-opus-5-5'

const SYSTEM_PROMPT = `Você tira dúvidas sobre as regras das loterias do Sorte Online.
Responda em português, de forma direta e em texto simples, sem Markdown.
Se a pergunta não for sobre regras de loterias, diga que só trata desse assunto.
Se não tiver certeza de uma informação, diga isso claramente.`

const REFUSAL_ANSWER = 'Não posso responder a essa pergunta.'

export type ChatMessage = {
  role: 'user' | 'assistant'
  content: string
}

const client = new Anthropic({
  timeout: 20_000, maxRetries: 1
})

export async function ask(messages: ChatMessage[]): Promise<string> {
  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 16_000,
      system: SYSTEM_PROMPT,
      output_config: {
        effort: 'low'
      },
      messages,
    })

    console.log('[ask]', response.stop_reason, response.usage)

    if (response.stop_reason === 'refusal') return REFUSAL_ANSWER

    const text = response.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('\n')
      .trim()

    if (!text) throw new AIUnavailableError()

    return text
  } catch (error) {
    if (
      error instanceof Anthropic.APIConnectionError ||
      error instanceof Anthropic.RateLimitError ||
      error instanceof Anthropic.InternalServerError
    ) {
      throw new AIUnavailableError({
        cause: error
      })
    }

    throw error
  }
}

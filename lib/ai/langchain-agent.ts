import Anthropic from '@anthropic-ai/sdk'
import { ChatAnthropic } from '@langchain/anthropic'
import { AIMessage, createAgent, modelCallLimitMiddleware, ToolMessage } from 'langchain'
import { MAX_TURNS, NO_SEARCH_ANSWER, SYSTEM_PROMPT, type AgentAnswer } from './agent'
import { MODEL, NOT_FOUND, REFUSAL_ANSWER, toSources, type ChatMessage } from './ask'
import { AIUnavailableError } from './errors'
import { searchDocuments } from './langchain-tools'
import type { SearchResult } from './search'

const model = new ChatAnthropic({
  model: MODEL,
  maxTokens: 16_000,
  maxRetries: 1,
  clientOptions: { timeout: 20_000 },
  outputConfig: { effort: 'low' },
  betas: ['server-side-fallback-2026-07-01'],
  // Parâmetros da API que o LangChain não expõe vão por aqui.
  invocationKwargs: { fallbacks: 'default' },
})

// Substitui o nosso `for`: chamar, executar a ferramenta, devolver e repetir.
const agent = createAgent({
  model,
  tools: [searchDocuments],
  systemPrompt: SYSTEM_PROMPT,
  middleware: [modelCallLimitMiddleware({ runLimit: MAX_TURNS, exitBehavior: 'end' })],
})

async function invokeAgent(history: ChatMessage[]) {
  try {
    return await agent.invoke({ messages: history })
  } catch (error) {
    if (
      error instanceof Anthropic.APIConnectionError ||
      error instanceof Anthropic.RateLimitError ||
      error instanceof Anthropic.InternalServerError
    ) {
      throw new AIUnavailableError({ cause: error })
    }

    throw error
  }
}

export async function runLangChainAgent(history: ChatMessage[]): Promise<AgentAnswer> {
  const result = await invokeAgent(history)

  // O resultado traz a conversa inteira; interessa só o que foi gerado agora.
  const generated = result.messages.slice(history.length)
  const aiMessages = generated.filter((message) => AIMessage.isInstance(message))
  const toolMessages = generated.filter((message) => ToolMessage.isInstance(message))

  const chunksOf = (message?: ToolMessage) => (message?.artifact ?? []) as SearchResult[]

  // Mesma ordem em que os trechos foram enviados: as citações apontam por posição.
  const retrieved = toolMessages.flatMap(chunksOf)

  const searches = aiMessages
    .flatMap((message) => message.tool_calls ?? [])
    .map((call) => ({
      query: String(call.args.query),
      resultCount: chunksOf(toolMessages.find((message) => message.tool_call_id === call.id)).length,
    }))

  const final = aiMessages.at(-1)

  if (!final) throw new AIUnavailableError()

  const rawAnswer = final.text.trim()

  const debug = {
    searches,
    retrieved,
    rawAnswer,
    model: String(final.response_metadata.model ?? MODEL),
    stopReason: (final.response_metadata.stop_reason as string | undefined) ?? null,
    inputTokens: aiMessages.reduce((sum, m) => sum + (m.usage_metadata?.input_tokens ?? 0), 0),
    outputTokens: aiMessages.reduce((sum, m) => sum + (m.usage_metadata?.output_tokens ?? 0), 0),
  }

  if (debug.stopReason === 'refusal') {
    return { answer: REFUSAL_ANSWER, sources: [], debug }
  }

  if (!rawAnswer) throw new AIUnavailableError()

  const content = Array.isArray(final.content) ? final.content : []
    // O LangChain tipa o conteúdo de forma genérica; em execução, são os blocos da Anthropic.
  const sources = toSources(content as unknown as Anthropic.Beta.BetaContentBlock[], retrieved)

  // A regra de ouro continua sendo nossa: o framework não faz isso.
  if (sources.length === 0) {
    const answer = searches.length === 0 ? NO_SEARCH_ANSWER : NOT_FOUND

    return { answer, sources, debug }
  }

  return { answer: rawAnswer, sources, debug }
}

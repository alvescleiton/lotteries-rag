import Anthropic from '@anthropic-ai/sdk'
import { ChatAnthropic } from '@langchain/anthropic'
import {
  AIMessage,
  createAgent,
  modelCallLimitMiddleware,
  ToolMessage,
  type BaseMessage,
} from 'langchain'
import { AIUnavailableError } from '../errors'
import type { AgentAnswer, ChatMessage, SearchResult } from '../types'
import { toSources } from './citations'
import { NO_SEARCH_ANSWER, NOT_FOUND, REFUSAL_ANSWER, SYSTEM_PROMPT } from './prompts'
import { searchDocuments } from './search-tool'

const MODEL = 'claude-opus-5-5'

// Limite de chamadas ao modelo: sem ele, um agente pode ficar em laço e gastar sem parar.
const MAX_MODEL_CALLS = 4

const model = new ChatAnthropic({
  model: MODEL,
  maxTokens: 16_000,
  maxRetries: 1,
  clientOptions: { timeout: 20_000 },
  outputConfig: { effort: 'low' },
  // Se o modelo recusar por política, a API tenta outro na mesma chamada.
  betas: ['server-side-fallback-2026-07-01'],
  // Parâmetros da API que o LangChain não expõe vão por aqui.
  invocationKwargs: { fallbacks: 'default' },
})

// O agente: o modelo decide se busca, o LangChain executa a ferramenta e repete o ciclo.
const agent = createAgent({
  model,
  tools: [searchDocuments],
  systemPrompt: SYSTEM_PROMPT,
  middleware: [modelCallLimitMiddleware({ runLimit: MAX_MODEL_CALLS, exitBehavior: 'end' })],
})

// Ponto de entrada: executar o agente, ler o que aconteceu e conferir a fonte.
export async function runAgent(history: ChatMessage[]): Promise<AgentAnswer> {
  const messages = await invokeAgent(history)
  const { final, debug } = readRun(messages.slice(history.length))

  return checkSources(final, debug)
}

async function invokeAgent(history: ChatMessage[]): Promise<BaseMessage[]> {
  try {
    const result = await agent.invoke({ messages: history })

    return result.messages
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

// Extrai das mensagens geradas as buscas feitas, os trechos e a resposta final.
function readRun(generated: BaseMessage[]) {
  const aiMessages = generated.filter((message) => AIMessage.isInstance(message))
  const toolMessages = generated.filter((message) => ToolMessage.isInstance(message))
  const final = aiMessages.at(-1)

  if (!final) throw new AIUnavailableError()

  const chunksOf = (message?: ToolMessage) => (message?.artifact ?? []) as SearchResult[]

  const searches = aiMessages
    .flatMap((message) => message.tool_calls ?? [])
    .map((call) => ({
      query: String(call.args.query),
      resultCount: chunksOf(toolMessages.find((message) => message.tool_call_id === call.id)).length,
    }))

  const debug: AgentAnswer['debug'] = {
    searches,
    // Mesma ordem em que os trechos foram enviados: as citações apontam por posição.
    retrieved: toolMessages.flatMap(chunksOf),
    rawAnswer: final.text.trim(),
    model: String(final.response_metadata.model ?? MODEL),
    stopReason: (final.response_metadata.stop_reason as string | undefined) ?? null,
    inputTokens: aiMessages.reduce((sum, m) => sum + (m.usage_metadata?.input_tokens ?? 0), 0),
    outputTokens: aiMessages.reduce((sum, m) => sum + (m.usage_metadata?.output_tokens ?? 0), 0),
  }

  return { final, debug }
}

// Regra de ouro: sem citação, o texto do modelo não é entregue. O framework não faz isso.
function checkSources(final: AIMessage, debug: AgentAnswer['debug']): AgentAnswer {
  if (debug.stopReason === 'refusal') {
    return { answer: REFUSAL_ANSWER, sources: [], debug }
  }

  if (!debug.rawAnswer) throw new AIUnavailableError()

  const content = Array.isArray(final.content) ? final.content : []
  // O LangChain tipa o conteúdo de forma genérica; em execução, são os blocos da Anthropic.
  const sources = toSources(content as unknown as Anthropic.Beta.BetaContentBlock[], debug.retrieved)

  if (sources.length === 0) {
    const answer = debug.searches.length === 0 ? NO_SEARCH_ANSWER : NOT_FOUND

    return { answer, sources, debug }
  }

  return { answer: debug.rawAnswer, sources, debug }
}

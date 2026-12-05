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
import type { AgentAnswer, ChatMessage, SearchOutcome } from '../types'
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
  const startedAt = performance.now()
  const messages = await invokeAgent(history)
  const durationMs = performance.now() - startedAt
  const { final, debug } = readRun(messages.slice(history.length), durationMs)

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
function readRun(generated: BaseMessage[], durationMs: number) {
  const aiMessages = generated.filter((message) => AIMessage.isInstance(message))
  const toolMessages = generated.filter((message) => ToolMessage.isInstance(message))
  const final = aiMessages.at(-1)

  if (!final) throw new AIUnavailableError()

  // A ferramenta guarda no artifact o vetor da busca e os trechos encontrados.
  const outcomeOf = (message?: ToolMessage) => message?.artifact as SearchOutcome | undefined

  const searches = aiMessages
    .flatMap((message) => message.tool_calls ?? [])
    .map((call) => {
      const outcome = outcomeOf(toolMessages.find((message) => message.tool_call_id === call.id))

      return {
        query: String(call.args.query),
        resultCount: outcome?.chunks.length ?? 0,
        embedding: outcome?.queryEmbedding ?? [],
      }
    })

  // Só conta o que foi mesmo ao modelo: o aviso de limite do middleware não tem consumo.
  const modelCalls = aiMessages
    .filter((message) => message.usage_metadata)
    .map((message) => ({
      inputTokens: message.usage_metadata?.input_tokens ?? 0,
      outputTokens: message.usage_metadata?.output_tokens ?? 0,
      searchCount: message.tool_calls?.length ?? 0,
    }))

  const debug: AgentAnswer['debug'] = {
    modelCalls,
    durationMs,
    searches,
    // Mesma ordem em que os trechos foram enviados: as citações apontam por posição.
    retrieved: toolMessages.flatMap((message) => outcomeOf(message)?.chunks ?? []),
    rawAnswer: final.text.trim(),
    systemPrompt: SYSTEM_PROMPT,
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

// Formatos de dados compartilhados pelo sistema.

// Conversa
export type ChatMessage = {
  role: 'user' | 'assistant'
  content: string
}

// Importação: página do PDF → trecho → trecho com vetor
export type DocumentPage = {
  number: number
  text: string
}

export type Chunk = {
  page: number
  content: string
}

export type EmbeddedChunk = Chunk & { embedding: number[] }

// Busca
export type SearchResult = {
  documentName: string
  page: number
  content: string
  similarity: number
}

// Resposta
export type Source = {
  documentName: string
  page: number
  citedText: string
}

export type AgentAnswer = {
  answer: string
  sources: Source[]
  // Bastidores do agente, exibidos na tela.
  debug: {
    searches: { query: string; resultCount: number }[]
    retrieved: SearchResult[]
    rawAnswer: string
    model: string
    stopReason: string | null
    inputTokens: number
    outputTokens: number
  }
}

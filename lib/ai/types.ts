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
  // Primeiros números do vetor salvo na importação, só para exibir.
  vectorPreview: number[]
}

export type SearchOutcome = {
  // Vetor gerado a partir da pergunta ("query: ...").
  queryEmbedding: number[]
  chunks: SearchResult[]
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
    // Uma entrada por chamada ao modelo, na ordem em que aconteceram.
    modelCalls: { inputTokens: number; outputTokens: number; searchCount: number }[]
    durationMs: number
    // `embedding` é o vetor completo da busca, para exibir e testar no banco.
    searches: { query: string; resultCount: number; embedding: number[] }[]
    retrieved: SearchResult[]
    rawAnswer: string
    // Instruções enviadas ao modelo em toda chamada.
    systemPrompt: string
    model: string
    stopReason: string | null
    inputTokens: number
    outputTokens: number
  }
}

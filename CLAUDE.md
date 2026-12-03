# Tira-dúvidas das Loterias (RAG + Agente)

## Objetivo
Projeto de estudo de RAG e agentes.
Escopo: perguntas informativas sobre loterias (formas de apostar, sorteios, prêmios).
Fora do escopo: acessar conta, consultar pedidos, fazer apostas ou pagamentos.
O assistente só explica; não executa nada nem vê dados de usuário.
Documentos: material público importado pela tela de documentos (não versionado).

## Ambiente
- Windows + WSL (Ubuntu). TUDO é instalado e roda dentro do WSL:
  Node (via nvm), Git, Docker Engine (direto no WSL, sem Docker Desktop), projeto Next.js.
- Única exceção: DBeaver, instalado no Windows, conectando em localhost:5432.

## Stack
- Next.js (App Router) + TypeScript (front + back no mesmo projeto)
- Claude via API da Anthropic (chat/agente)
- Transformers.js + Xenova/multilingual-e5-small (embeddings locais, 384 dimensões,
  prefixos "passage: " e "query: ")
- Postgres + pgvector via Docker Compose
- unpdf (leitura de PDF) e LangChain.js (chunking e agente)
- Zod

## Estrutura
- lib/ai/  → núcleo de IA em TS puro, SEM depender do Next
  - agent/      → responder perguntas (agent.ts: runAgent; ferramenta, prompts, citações)
  - ingestion/  → importar PDF (ingest.ts: ingestDocument; leitura e chunks)
  - retrieval/  → embeddings e busca por similaridade
  - database/   → conexão e gravação no Postgres
  - types.ts    → formatos de dados compartilhados
  - errors.ts
- app/     → telas e rotas de API, só como "casca" que chama lib/ai
- db/      → schema.sql
- Código em inglês. Mensagens ao usuário e prompts em português.
- Testes manuais pelo navegador, sem scripts de terminal.

## Princípio didático
Primeiro na mão, depois com LangChain, para entender o que o framework abstrai.
O sistema atual mantém só a versão com LangChain; a versão na mão está na tag
`versao-na-mao`.

## Regra de ouro
- Responder SOMENTE com base nos documentos importados no banco vetorial.
- Sem informação nos documentos: "Não encontrei essa informação nos documentos."
- Sem busca na internet e sem usar o conhecimento prévio do modelo como fonte.
- Toda resposta cita a fonte (documento e trecho).
- Informações que mudam (valores, horários, prazos) são apresentadas com a data do documento, quando o documento informar.

## Etapas
- [x] 0. Ambiente
- [x] 1. Chat: tela + rota de API + Claude (ainda sem documentos)
- [x] 2. Importação: tela de upload, leitura do PDF e chunks visíveis na tela
- [x] 3. Embeddings + pgvector: salvar os chunks e buscar por similaridade
- [x] 4. RAG: chat responde só pelos documentos, com fonte e painel de debug
- [x] 5. Agente na mão: busca vira ferramenta
- [x] 6. Mesmo agente com LangChain (comparar)
- [ ] 7. Apresentação para o time

## Onde parei
Etapa 6 concluída e sistema simplificado: só o agente com LangChain (lib/ai/agent/agent.ts),
com lib/ai organizada em pastas. As citações (search_result) funcionam através do framework.
Próximo: etapa 7 (apresentação para o time).

Limitações conhecidas:
- Sem login; o chat (fontes, passo a passo, debug) e /search expõem os trechos. Só para estudo local.
- A pergunta, o histórico e os trechos vão para a API da Anthropic.
- Não ativar o tracing do LangSmith sem avaliar: ele envia perguntas e trechos para fora.
- Perguntas fora do assunto chegam a 0,81 de similaridade; um corte por similaridade não basta.
- A regra de ouro confere se há citação, não se o texto foi bem interpretado.

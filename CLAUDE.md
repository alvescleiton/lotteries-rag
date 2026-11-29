# Tira-dúvidas das Loterias (RAG + Agente)

## Objetivo
Projeto de estudo para eu aprender RAG e agentes, e depois apresentar ao time.
Escopo: só perguntas sobre REGRAS das loterias (Mega-Sena, Lotofácil, Quina...).
Nada de conta, pedidos ou pagamentos. Documentos: regras públicas da CAIXA e FAQ público.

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
- LangChain.js (leitura de PDF, chunking, versão "framework" do agente)
- Zod

## Estrutura
- lib/ia/   → núcleo de IA em TS puro, SEM depender do Next (embeddings, db, ingestão, agente)
- scripts/  → demos no terminal (importar, buscar, perguntar), rodando com tsx
- app/      → páginas e rotas de API, só como "casca" que chama lib/ia

## Princípio didático
Primeiro na mão, depois com LangChain, para entender o que o framework abstrai.

## Etapas
- [x] 0. Ambiente: Node (nvm), Git, Docker, projeto Next.js, docker-compose com pgvector, DBeaver, chave da API
- [ ] 1. Primeira chamada ao Claude via SDK (script perguntar.ts simples)
- [ ] 2. Embeddings com Transformers.js + similaridade entre frases calculada na mão
- [ ] 3. Banco: tabela chunks, INSERT e busca com <=> (SQL na mão, com pg)
- [ ] 4. Ingestão: LangChain (loader + splitter) → embeddings → Postgres (script importar.ts)
- [ ] 5. RAG fixo: busca → prompt com trechos → Claude responde citando a fonte
- [ ] 6. Agente na mão: busca vira ferramenta, loop de tool calling com o SDK
- [ ] 7. Mesmo agente com LangChain (comparar com a versão manual)
- [ ] 8. Rotas de API + front: tela de importação, chat e painel de debug
- [ ] 9. Preparar a apresentação para o time

## Onde parei
(atualizo aqui ao fim de cada sessão)

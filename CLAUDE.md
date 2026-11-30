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
- unpdf (leitura de PDF) e LangChain.js (chunking, versão "framework" do agente)
- Zod

## Estrutura
- lib/ai/  → núcleo de IA em TS puro, SEM depender do Next
- app/     → telas e rotas de API, só como "casca" que chama lib/ai
- Código em inglês. Mensagens ao usuário e prompts em português.
- Testes manuais pelo navegador, sem scripts de terminal.

## Princípio didático
Primeiro na mão, depois com LangChain, para entender o que o framework abstrai.

## Regra de ouro
- Responder SOMENTE com base nos documentos importados no banco vetorial.
- Sem informação nos documentos: "Não encontrei essa informação nos documentos."
- Sem busca na internet e sem usar o conhecimento prévio do modelo como fonte.
- Toda resposta cita a fonte (documento e trecho).

## Etapas
- [x] 0. Ambiente
- [x] 1. Chat: tela + rota de API + Claude (ainda sem documentos)
- [x] 2. Importação: tela de upload, leitura do PDF e chunks visíveis na tela
- [x] 3. Embeddings + pgvector: salvar os chunks e buscar por similaridade
- [ ] 4. RAG: chat responde só pelos documentos, com fonte e painel de debug
- [ ] 5. Agente na mão: busca vira ferramenta
- [ ] 6. Mesmo agente com LangChain (comparar)
- [ ] 7. Apresentação para o time

## Onde parei
Etapa 3 concluída: ingestão (PDF → chunks → embeddings → pgvector) e busca por similaridade em /search.
Próximo: etapa 4 (RAG no chat, com fonte e painel de debug).
Observado: perguntas fora do assunto chegam a 0,81 de similaridade; não dá para confiar só em um corte.

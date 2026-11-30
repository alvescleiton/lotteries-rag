# Tira-dúvidas das Loterias (RAG + Agente)

Projeto de estudo: um assistente que responde somente com base nos documentos
importados, citando a fonte. Sem vínculo com a CAIXA ou com qualquer empresa.

## Como funciona

PDF → texto (unpdf) → trechos (LangChain.js) → vetores (Transformers.js) → Postgres + pgvector

pergunta → vetor → trechos mais próximos → Claude → resposta com fontes

## Stack

Next.js, TypeScript, Claude (API da Anthropic), Transformers.js
(multilingual-e5-small), Postgres + pgvector, LangChain.js, Zod.

## Como rodar

Requisitos: Node (veja `.nvmrc`), Docker e uma chave da API da Anthropic.

```bash
npm install
cp .env.example .env   # preencha a senha e a ANTHROPIC_API_KEY
npm run docker:up
docker compose exec -T db sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < db/schema.sql
npm run dev
```

Abra http://localhost:3000, importe um PDF em `/documents` e pergunte no chat.
O modelo de embeddings é baixado no primeiro uso.

## Etapas

- [x] Chat, importação, embeddings, busca e RAG com citações
- [ ] Agente na mão
- [ ] Mesmo agente com LangChain

## Limitações

Uso local e didático: não há login, e as telas de debug expõem os trechos.
A pergunta, o histórico e os trechos são enviados à API da Anthropic.

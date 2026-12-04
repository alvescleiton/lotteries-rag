# Tira-dúvidas das Loterias (RAG + Agente)

Projeto de estudo: um assistente que responde somente com base nos documentos
importados, citando a fonte. Sem vínculo com a CAIXA ou com qualquer empresa.

## Como funciona

**Importação:** PDF → texto (unpdf) → trechos (LangChain.js) → vetores
(Transformers.js) → Postgres + pgvector

**Pergunta:** o agente (LangChain.js + Claude) decide se precisa buscar, escreve a
busca, recebe os trechos mais próximos e responde com citações. Uma resposta sem
citação não é entregue: essa regra é garantida pelo código, não só pelo prompt.

Os embeddings são gerados localmente. A redação da resposta é feita pelo Claude,
pela API da Anthropic.

## Estrutura

```
lib/ai/              núcleo de IA em TypeScript, sem depender do Next
├── agent/           responder perguntas
│   ├── agent.ts         ponto de entrada: runAgent
│   ├── search-tool.ts   ferramenta de busca que o modelo pede
│   ├── prompts.ts       prompt, descrições e mensagens fixas
│   └── citations.ts     trechos → fontes citadas
├── ingestion/       importar o PDF
│   ├── ingest.ts        ponto de entrada: ingestDocument
│   ├── read-pdf.ts
│   └── split-pages.ts
├── retrieval/       busca por significado
│   ├── search.ts
│   └── embeddings.ts
├── database/        conexão e gravação no Postgres
├── types.ts
└── errors.ts
app/                 telas e rotas de API, uma casca que chama lib/ai
db/schema.sql        extensão vector e tabelas
```

## Telas

| Caminho | O que faz |
|---|---|
| `/` | chat; cada resposta tem o painel "Como essa resposta foi montada" |
| `/documents` | importa um PDF e mostra os trechos gerados |
| `/search` | busca por similaridade, sem o modelo de linguagem (só pelo endereço, fora do menu) |

O painel do chat mostra, na ordem em que aconteceu: as chamadas ao Claude e seus
tokens, a busca que ele escreveu, o vetor gerado, os trechos com similaridade
(os citados aparecem destacados) e a conferência da regra de ouro. Ele também
copia um SQL pronto para repetir a busca direto no banco.

## Stack

Next.js, TypeScript, LangChain.js, Claude (API da Anthropic), Transformers.js
(multilingual-e5-small), Postgres + pgvector, unpdf, Zod.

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
O banco começa vazio: nenhum documento é versionado. O modelo de embeddings é
baixado no primeiro uso.

## Como o projeto evoluiu

1. Chat simples com o Claude
2. Importação de PDF e divisão em trechos
3. Embeddings e busca por similaridade
4. RAG com citações
5. Agente escrito na mão, com a busca como ferramenta
6. O mesmo agente com LangChain.js, que é a versão atual

O agente escrito na mão e o RAG de fluxo fixo continuam no histórico de commits.

## Limitações

- Uso local e didático: não há login.
- O painel do chat e a tela `/search` expõem trechos e vetores no navegador.
- A pergunta, o histórico e os trechos são enviados à API da Anthropic.
- A regra de ouro confere se há citação, não se o texto foi bem interpretado.

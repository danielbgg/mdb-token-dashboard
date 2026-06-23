# HealthPass Token Dashboard Demo

Demo para geracao e utilizacao de tokens em procedimentos de saude com:
- MongoDB Atlas como banco obrigatorio
- API Node.js/Express para metricas
- Dashboard web em React com graficos nativos
- Embed de Atlas Charts via iframe

## 1. Prerequisitos

- Node.js 20+
- Acesso a um cluster MongoDB Atlas

## 2. Configuracao

Copie `.env.example` para `.env` na raiz e preencha os valores:

- `MONGODB_URI` (string de conexao Atlas)
- `MONGODB_DB_NAME` (database da demo)
- `API_PORT` (padrao `4000`)
- `CORS_ORIGIN` (padrao `http://localhost:5173`)
- `VITE_API_BASE_URL` (padrao `http://localhost:4000`)
- `VITE_ATLAS_CHART_EMBED_URL` (URL de embed do Atlas Charts)

## 3. Instalar dependencias

```bash
npm --prefix apps/api install
npm --prefix apps/web install
```

## 4. Gerar massa de dados no Atlas

```bash
npm --prefix apps/api run seed
```

Esse seed cria:
- 5.000 tokens
- 5.000 validacoes
- 15.000 eventos de uso (generated, used, validated)

## 5. Rodar API e frontend

Terminal 1:
```bash
npm --prefix apps/api run dev
```

Terminal 2:
```bash
npm --prefix apps/web run dev
```

Acesse `http://localhost:5173`.

## 6. Endpoints da API

- `GET /health`
- `GET /api/overview`
- `GET /api/tokens/timeseries`
- `GET /api/validations/by-procedure`
- `GET /api/validations/rejection-reasons`
- `GET /api/events/channel-distribution`

Todos os endpoints aceitam `start` e `end` em ISO query params.

## 7. Atlas Charts

1. Crie um grafico no Atlas Charts usando a colecao `tokenUsageEvents`.
2. Copie a URL de embed.
3. Defina `VITE_ATLAS_CHART_EMBED_URL`.
4. Recarregue o frontend para exibir o iframe no painel "Atlas Charts Embedded View".

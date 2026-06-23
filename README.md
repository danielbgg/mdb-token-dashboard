# HealthPass Token Dashboard

Uma dashboard completa para demonstração de geração, validação e utilização de tokens de saúde, integrando **MongoDB Atlas** como banco de dados central com visualizações nativas e embeds do **Atlas Charts**.

## 📋 Visão Geral

Este projeto é uma aplicação full-stack que simula um sistema de gestão de tokens para operações de saúde. Ele oferece:

- **Backend**: API REST em Node.js + Express com endpoints analíticos
- **Frontend**: Dashboard React com visualizações em tempo real
- **Banco de Dados**: MongoDB Atlas com 3 coleções principais
- **Visualizações**: Gráficos nativos (Recharts) + Dashboards embarcados do Atlas Charts
- **Dados Sintéticos**: 5.000 tokens gerados automaticamente com eventos associados

## 🏗️ Arquitetura

```
mdb-token-dashboard/
├── apps/
│   ├── api/                  # Backend Node.js + Express
│   │   ├── src/
│   │   │   ├── server.ts     # Entry point da aplicação
│   │   │   ├── routes/
│   │   │   │   └── dashboard.ts    # 5 endpoints analíticos
│   │   │   ├── lib/
│   │   │   │   ├── db.ts           # Conexão MongoDB (pool)
│   │   │   │   ├── config.ts       # Validação de env vars
│   │   │   │   ├── load-env.ts     # Loader de .env compartilhado
│   │   │   │   └── date-range.ts   # Utilitário de filtro temporal
│   │   │   └── scripts/
│   │   │       └── seed-atlas.ts   # Geração de dados sintéticos
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── web/                  # Frontend React + Vite
│       ├── src/
│       │   ├── App.tsx       # Componente principal do dashboard
│       │   ├── App.css       # Estilos HealthPass
│       │   └── lib/
│       │       └── api.ts    # Cliente HTTP tipado
│       ├── vite.config.ts    # Config Vite com envDir apontando à raiz
│       ├── package.json
│       └── tsconfig.json
│
├── .env                      # Variáveis de ambiente (raiz)
├── .env.example
├── package.json              # Monorepo com npm workspaces
└── README.md
```

## 📊 Modelagem de Dados

### Coleções MongoDB

#### 1. `tokens` - Registro de Tokens Gerados
Armazena cada token de autenticação emitido para beneficiários.

```javascript
{
  _id: ObjectId,
  tokenId: String,            // UUID único
  beneficiaryId: String,      // ID do beneficiário (formato BEN-XXXXXX)
  createdAt: Date,            // Timestamp de emissão
  expiresAt: Date,            // Validade do token
  status: String              // "active" | "expired" | "revoked"
}
```

**Índices**:
- `{ createdAt: 1 }` - Para filtros temporais
- `{ tokenId: 1 }` - Para lookup rápido

---

#### 2. `tokenValidations` - Histórico de Validações
Cada vez que um token é solicitado/validado, um registro é criado.

```javascript
{
  _id: ObjectId,
  tokenId: String,            // Referência ao token
  procedureCode: String,      // Código do procedimento (CONSULTA_CLINICA, EXAME_SANGUE, etc)
  requestedAt: Date,          // Quando foi solicitada a validação
  validatedAt: Date,          // Quando foi validada (decisão tomada)
  decision: String,           // "approved" | "rejected"
  rejectionReason: String,    // Se rejected: "Coverage limit exceeded", etc
  approvalRate: Number        // Taxa de aprovação (0-1)
}
```

**Índices**:
- `{ requestedAt: 1 }` - Para filtros temporais
- `{ procedureCode: 1 }` - Para agrupamento por procedimento
- `{ decision: 1 }` - Para contagem rápida de aprovações/rejeições

---

#### 3. `tokenUsageEvents` - Log de Eventos de Utilização
Cada ação (geração, uso, validação) gera um evento de auditoria.

```javascript
{
  _id: ObjectId,
  tokenId: String,
  eventType: String,          // "generated" | "used" | "validated"
  eventAt: Date,              // Timestamp do evento
  channel: String,            // "web" | "mobile" | "api"
  metadata: {
    procedureCode: String,
    beneficiaryId: String
  }
}
```

**Índices**:
- `{ eventAt: 1 }` - Para séries temporais
- `{ eventType: 1, eventAt: 1 }` - Para agregações por tipo

---

## 🔍 Consultas por Visualização

### 1. **Overview Cards** (GET `/api/overview`)

#### Query 1: Total de Tokens Gerados
```javascript
db.collection("tokens").countDocuments({ 
  createdAt: { $gte: start, $lte: end } 
})
```

#### Query 2: Total de Aprovações
```javascript
db.collection("tokenValidations").countDocuments({
  requestedAt: { $gte: start, $lte: end },
  decision: "approved"
})
```

#### Query 3: Total de Rejeições
```javascript
db.collection("tokenValidations").countDocuments({
  requestedAt: { $gte: start, $lte: end },
  decision: "rejected"
})
```

#### Query 4: Taxa de Aprovação (%)
```
approvalRate = approvals / max(approvals + rejections, 1)
```

#### Query 5: Tempo Médio de Validação
```javascript
db.collection("tokenValidations").aggregate([
  {
    $match: {
      requestedAt: { $gte: start, $lte: end }
    }
  },
  {
    $project: {
      durationMinutes: {
        $divide: [
          { $subtract: ["$validatedAt", "$requestedAt"] },
          1000 * 60
        ]
      }
    }
  },
  {
    $group: {
      _id: null,
      avgValidationMinutes: { $avg: "$durationMinutes" }
    }
  }
])
```

---

### 2. **Token Lifecycle by Day** (Gráfico Linha - GET `/api/tokens/timeseries`)

Mostra evolução diária de tokens gerados, usados e validados.

```javascript
db.collection("tokenUsageEvents").aggregate([
  {
    $match: {
      eventAt: { $gte: start, $lte: end }
    }
  },
  {
    $group: {
      _id: {
        day: { $dateToString: { format: "%Y-%m-%d", date: "$eventAt" } },
        eventType: "$eventType"
      },
      count: { $sum: 1 }
    }
  },
  {
    $group: {
      _id: "$_id.day",
      generated: {
        $sum: { $cond: [{ $eq: ["$_id.eventType", "generated"] }, "$count", 0] }
      },
      used: {
        $sum: { $cond: [{ $eq: ["$_id.eventType", "used"] }, "$count", 0] }
      },
      validated: {
        $sum: { $cond: [{ $eq: ["$_id.eventType", "validated"] }, "$count", 0] }
      }
    }
  },
  { $sort: { _id: 1 } },
  {
    $project: {
      _id: 0,
      day: "$_id",
      generated: 1,
      used: 1,
      validated: 1
    }
  }
])
```

---

### 3. **Approvals by Procedure** (Gráfico Barras - GET `/api/validations/by-procedure`)

Agrupamento de aprovações e rejeições por tipo de procedimento.

```javascript
db.collection("tokenValidations").aggregate([
  {
    $match: {
      requestedAt: { $gte: start, $lte: end }
    }
  },
  {
    $group: {
      _id: {
        procedureCode: "$procedureCode",
        decision: "$decision"
      },
      count: { $sum: 1 }
    }
  },
  {
    $group: {
      _id: "$_id.procedureCode",
      approved: {
        $sum: { $cond: [{ $eq: ["$_id.decision", "approved"] }, "$count", 0] }
      },
      rejected: {
        $sum: { $cond: [{ $eq: ["$_id.decision", "rejected"] }, "$count", 0] }
      }
    }
  },
  { $sort: { approved: -1 } },
  { $limit: 8 }
])
```

---

### 4. **Usage by Channel** (Gráfico Pizza - GET `/api/events/channel-distribution`)

Distribuição de uso entre web, mobile e API.

```javascript
db.collection("tokenUsageEvents").aggregate([
  {
    $match: {
      eventAt: { $gte: start, $lte: end }
    }
  },
  {
    $group: {
      _id: "$channel",
      count: { $sum: 1 }
    }
  },
  { $sort: { count: -1 } },
  {
    $project: {
      _id: 0,
      channel: "$_id",
      count: 1
    }
  }
])
```

---

### 5. **Rejection Reasons** (Lista - GET `/api/validations/rejection-reasons`)

Top motivos de rejeição com contagens.

```javascript
db.collection("tokenValidations").aggregate([
  {
    $match: {
      requestedAt: { $gte: start, $lte: end },
      decision: "rejected"
    }
  },
  {
    $group: {
      _id: "$rejectionReason",
      count: { $sum: 1 }
    }
  },
  { $sort: { count: -1 } },
  { $limit: 6 },
  {
    $project: {
      _id: 0,
      reason: { $ifNull: ["$_id", "Not provided"] },
      count: 1
    }
  }
])
```

---

### 6. **Atlas Charts Embedded Dashboard**

Um dashboard completo embarcado no Atlas Charts mostrando aprovações por procedimento com filtros e interatividade.

**Configuração**:
- **Data Source**: Coleção `tokenValidations`
- **Tipo de Gráfico**: Grouped Bar Chart
- **Agregação no Chart**:
  ```javascript
  [
    {
      $group: {
        _id: "$procedureCode",
        approved: { $sum: { $cond: [{ $eq: ["$decision", "approved"] }, 1, 0] } },
        rejected: { $sum: { $cond: [{ $eq: ["$decision", "rejected"] }, 1, 0] } }
      }
    },
    { $sort: { approved: -1 } }
  ]
  ```

---

## 🚀 Getting Started

### Pré-requisitos

- **Node.js** 18+ com npm workspaces suportado
- **MongoDB Atlas** cluster ativo com credenciais de acesso
- **Atlas Charts** habilitado no mesmo projeto
- Git configurado com acesso ao repositório

### 1. Configuração do Ambiente

Clone o repositório:
```bash
git clone https://github.com/seu-usuario/mdb-token-dashboard.git
cd mdb-token-dashboard
```

Crie um arquivo `.env` na raiz do projeto:
```bash
cp .env.example .env
```

Preencha com suas credenciais:
```dotenv
MONGODB_URI=mongodb+srv://usuario:senha@cluster.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB_NAME=healthpass_demo
API_PORT=4000
CORS_ORIGIN=http://localhost:5173
VITE_API_BASE_URL=http://localhost:4000
VITE_ATLAS_CHART_EMBED_URL=https://charts.mongodb.com/charts-xxxxx/embed/dashboards?id=xxxxx&theme=light&autoRefresh=true
```

### 2. Instalar Dependências

```bash
npm install
```

Isso instala dependências em ambos `apps/api` e `apps/web` via workspaces.

### 3. Seed de Dados Sintéticos

Gera 5.000 tokens, 5.000 validações e 15.000 eventos de uso:

```bash
npm run seed
```

**Output esperado**:
```
injected env (6) from ../../.env
Seed completed for Atlas database healthpass_demo
Inserted 5000 tokens, 5000 validations, 15000 usage events
✓ Indexes created on all collections
```

### 4. Executar os Serviços

**Terminal 1 - Backend (porta 4000)**:
```bash
npm run dev:api
```

**Terminal 2 - Frontend (porta 5173)**:
```bash
npm run dev:web
```

Abra o navegador em `http://localhost:5173`

---

## 📡 Endpoints da API

Todos os endpoints aceitam query parameters `start` e `end` em formato ISO (padrão: últimos 30 dias).

### GET `/api/overview`
Retorna KPIs principais: tokens gerados, aprovações, rejeições, taxa de aprovação, tempo médio de validação.

**Response**:
```json
{
  "generatedTokens": 5000,
  "approvals": 4410,
  "rejections": 590,
  "approvalRate": 0.882,
  "avgValidationMinutes": 8.5
}
```

---

### GET `/api/tokens/timeseries`
Série temporal de eventos diários (gerados, usados, validados).

**Response**:
```json
[
  {
    "day": "2026-05-25",
    "generated": 167,
    "used": 165,
    "validated": 160
  },
  ...
]
```

---

### GET `/api/validations/by-procedure`
Aprovações e rejeições agrupadas por tipo de procedimento.

**Response**:
```json
[
  {
    "procedureCode": "CONSULTA_CLINICA",
    "approved": 880,
    "rejected": 120
  },
  ...
]
```

---

### GET `/api/validations/rejection-reasons`
Top motivos de rejeição com contagens.

**Response**:
```json
[
  {
    "reason": "Coverage limit exceeded",
    "count": 234
  },
  ...
]
```

---

### GET `/api/events/channel-distribution`
Distribuição de uso por canal (web, mobile, api).

**Response**:
```json
[
  { "channel": "web", "count": 8500 },
  { "channel": "mobile", "count": 4200 },
  { "channel": "api", "count": 2300 }
]
```

---

## 🎨 Frontend

### Componentes Principais

- **Topbar**: Branding HealthPass + filtro de período (7/14/30 dias)
- **Metric Cards**: 5 KPIs principais
- **Token Lifecycle Chart**: Gráfico de linha mostrando evolução diária
- **Channel Distribution**: Pizza chart
- **Approvals by Procedure**: Bar chart
- **Rejection Reasons**: Lista com counts
- **Atlas Charts Panel**: Embed iframe do dashboard do Atlas Charts

### Variáveis de Ambiente Necessárias

```
VITE_API_BASE_URL       → URL da API (padrão: http://localhost:4000)
VITE_ATLAS_CHART_EMBED_URL → URL de embed do Atlas Charts
```

---

## 📈 Integração com Atlas Charts

### Passo 1: Criar um Dashboard no Atlas Charts

1. Abra **Atlas Charts** no projeto MongoDB
2. Clique em **Create Dashboard**
3. Selecione a data source `tokenValidations` collection

### Passo 2: Adicionar um Chart

1. Clique **Add Chart**
2. Configure:
   - **Data Source**: `tokenValidations`
   - **Chart Type**: Grouped Bar (ou seu tipo preferido)
   - **Query/Aggregation**: Cole o pipeline desejado
   - **Encoding**: Configure eixos X/Y e séries

### Passo 3: Publicar e Gerar URL de Embed

1. Clique **Save and Close**
2. Clique **Share** → **Embed**
3. Escolha:
   - **Public Link** (sem autenticação)
   - **Authenticated** (requer login)
4. Copie a URL gerada

### Passo 4: Adicionar ao .env

```
VITE_ATLAS_CHART_EMBED_URL=https://charts.mongodb.com/charts-xxxxx/embed/dashboards?id=xxxxx&theme=light&autoRefresh=true
```

### Passo 5: Reiniciar Frontend

```bash
npm --prefix apps/web run dev
```

O iframe aparecerá na seção "Atlas Charts Embedded View".

---

## 🔧 Build para Produção

### Compilar TypeScript + Vite

```bash
npm run build
```

Gera artefatos em:
- `apps/api/dist/` → Backend pronto para Node.js
- `apps/web/dist/` → Frontend estático para servir via CDN/Web Server

### Executar Build em Produção

```bash
# Backend
NODE_ENV=production node apps/api/dist/server.js

# Frontend
npm --prefix apps/web run preview
```

---

## 📝 Variáveis de Ambiente

Consulte `.env.example` para referência completa:

| Variável | Descrição | Exemplo |
|----------|-----------|---------|
| `MONGODB_URI` | String de conexão MongoDB Atlas | `mongodb+srv://user:pass@cluster.mongodb.net` |
| `MONGODB_DB_NAME` | Nome do banco de dados | `healthpass_demo` |
| `API_PORT` | Porta do servidor backend | `4000` |
| `CORS_ORIGIN` | Origin permitida para CORS | `http://localhost:5173` |
| `VITE_API_BASE_URL` | URL base para requisições do frontend | `http://localhost:4000` |
| `VITE_ATLAS_CHART_EMBED_URL` | URL de embed do dashboard Atlas Charts | `https://charts.mongodb.com/...` |

---

## 🛠️ Desenvolvimento

### Estrutura de Commits

Utilizamos branch feature `001-healthpass-dashboard-demo` durante desenvolvimento:

```bash
git checkout -b 001-healthpass-dashboard-demo
# ... fazer mudanças ...
git add .
git commit -m "feat: descrição da mudança"
git push origin 001-healthpass-dashboard-demo
```

### Merge para Main

```bash
git checkout main
git merge 001-healthpass-dashboard-demo
git push origin main
```

---

## 📚 Stack Tecnológico

| Camada | Tecnologia |
|--------|-----------|
| **Backend** | Node.js 18+, Express 5, TypeScript 5.9 |
| **Frontend** | React 19, Vite 8, Recharts 3, TypeScript 5 |
| **Banco de Dados** | MongoDB Atlas |
| **Visualizações** | Recharts (nativo), Atlas Charts (embed) |
| **Build** | TypeScript Compiler, Vite |
| **Monorepo** | npm workspaces |

---

## 🐛 Troubleshooting

### Erro: `Cannot retrieve data` no embed do Atlas Charts

**Causas comuns**:
1. O chart não está publicado ou o embed não está habilitado
2. A URL de embed está incorreta ou expirou
3. O data source não consegue acessar a coleção
4. A query do chart tem erro

**Solução**:
- Abra o chart diretamente no Atlas Charts e clique refresh
- Verifique se o cluster está ativo e acessível
- Valide as permissões do usuário MongoDB

### Variáveis VITE_* não aparecem no frontend

**Causa**: Vite lê variáveis de ambiente no build/startup, não em runtime.

**Solução**:
```bash
# Reinicie o dev server
npm --prefix apps/web run dev
```

### Erro: "Cannot find package" ao rodar seed

**Causa**: `.env` não foi carregado corretamente.

**Solução**:
```bash
# Verifique que .env está na raiz do monorepo
ls -la | grep .env

# Rode o seed novamente
npm run seed
```

---

## 📄 Licença

MIT

---

## 👨‍💻 Autor

Daniel Gonçalves - MongoDB Developer

---

## 📞 Suporte

Para dúvidas ou issues, abra uma issue no repositório GitHub.

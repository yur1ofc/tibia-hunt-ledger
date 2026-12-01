# Hunt Ledger

Diário de caça moderno para Tibia — registro, análise e compartilhamento de sessões de hunt.

## 🎯 Visão Geral

**Hunt Ledger** é uma aplicação full-stack para jogadores de Tibia registrarem, analisarem e compartilharem sessões de caça. O foco está na normalização de métricas por hora (XP/h, lucro/h, supplies/h) para permitir comparações justas entre sessões de durações diferentes, e no catálogo comunitário com médias agregadas por hunt, faixa de level e vocação.

### Stack Tecnológica

- **Framework**: Next.js 15 (App Router) + React 19 + TypeScript 5
- **Estilização**: Tailwind CSS 3.4 (tema RPG/Tibia dark: obsidian/ink + ember-gold + emerald + arcane)
- **Banco de Dados**: SQLite via Prisma 6 (esquema pronto para Postgres/Supabase)
- **Autenticação**: Sessões em cookie httpOnly (`hl_session`), scrypt para hash de senha, token SHA-256
- **Validação**: Zod 4
- **Gráficos**: SVG customizado (sem bibliotecas externas)
- **Ícones**: SVG inline (sem bibliotecas externas)
- **Fontes**: Cinzel (display) + Inter (body) via Google Fonts

### Arquitetura

```
src/
├── app/                          # Next.js App Router
│   ├── (auth)/                   # Login/Register (layout sem SiteHeader)
│   ├── (marketing)/              # Páginas públicas: landing, hunts, library
│   ├── api/                      # Rotas de API (REST JSON)
│   └── dashboard/                # Área logada (requireUser + AppShell)
├── components/
│   ├── ui/                       # Design system: primitives + icons
│   ├── app-shell.tsx             # Layout do dashboard (sidebar + header)
│   ├── session-form.tsx          # Form completo: importador + campos manuais
│   ├── sessions.tsx              # SessionRow, SessionTable, SessionDetailView, SessionMetrics
│   ├── session-actions.tsx       # Toggle visibilidade / delete (client)
│   ├── compare-view.tsx          # Comparador lado a lado com deltas
│   ├── character-manager.tsx     # CRUD de personagens (client)
│   ├── community.tsx             # HuntCard, HuntCardCompact, VocationLegend
│   └── charts.tsx                # SessionTrendPanel (SVG trend chart)
├── features/
│   ├── sessions/
│   │   ├── dto.ts                # SessionView + toSessionView + sessionInclude
│   │   └── queries.ts            # getUserDashboard, getUserSessions, getSessionForUser
│   ├── community/
│   │   ├── queries.ts            # getCommunityCatalog, getHuntDetail, getPlatformStats
│   │   └── filters.ts            # parseCommunityFilters, filterQuery, hasActiveFilters
│   └── library/
│       └── queries.ts            # getCreatureDirectory, getCreatureDetail, getItemDirectory, getItemDetail
├── lib/
│   ├── domain.ts                 # Enums, metadados, constantes (vocações, slots, imbuements, etc.)
│   ├── analyzer.ts               # Parser tolerante de analyzers (JSON + texto pt-BR/en)
│   ├── metrics.ts                # Normalização por hora, médias, percentDelta, xpPerHourAt100Stamina
│   ├── format.ts                 # Formatadores pt-BR (compact, gp, duração, datas)
│   ├── validation.ts             # Schemas Zod (auth, character, session, analyzer)
│   ├── auth.ts                   # getCurrentUser, requireUser, cookie session
│   ├── password.ts               # scrypt hash/verify
│   ├── db.ts                     # Prisma client singleton
│   ├── json.ts                   # Helpers JSON (stringify/parse para campos JSON no SQLite)
│   ├── api.ts                    # Erros de API, CSRF same-origin, readJson
│   └── cn.ts                     # classNames helper (clsx-like)
├── prisma/
│   ├── schema.prisma             # Modelo completo (inclui V3: MapRegion, Waypoint, HuntRoute)
│   └── seed.ts                   # Seed determinístico com dados realistas
└── scripts/
    └── verify-analyzer.ts        # Testes manuais do parser de analyzer
```

### Modelo de Dados (resumo)

**Core**
- `User` — email único, name, passwordHash, createdAt
- `AuthSession` — tokenHash (SHA-256), userId, expiresAt
- `Character` — pertence a User; name, vocation, level, skills (melee/distance/magic/shielding), promoted, accountType, world; snapshot salvo em cada sessão

**Hunts & Mundo**
- `HuntLocation` — slug único, name, city, region, min/maxLevel, difficulty, accent, tagsJson, description
- `Creature` — hp, xp, weaknesses/immunities (JSON), isBoss, notes
- `HuntLocationCreature` — associação hunt↔creature com note
- `Item` — category, npcValue, marketValue, imbuementTags, isConsumable, notes
- `CreatureDrop` — creature↔item, chance, min/maxQuantity
- `GameEvent` — name, kind (XP/LOOT/RESPAWN/SEASONAL), dates

**Sessões**
- `HuntSession` — characterId, huntLocationId, title, startedAt, durationMinutes, visibility, source, xpGained, lootTotal, suppliesTotal, staminaPercent, area, lootRule, pullsStrategy, rotation (string[]), equipment (JSON), imbuements (JSON), consumables (JSON), notes, strategyNotes, isEvent, characterLevel/vocation/promoted/accountType (snapshot)
- `HuntSessionEvent` — sessão↔evento
- `SessionCreature` — kills detalhados (creatureId, name, quantity, xpEach)
- `SessionItem` — loot detalhado (itemId, name, quantity, unitValue, totalValue, valueType)
- `SessionSupply` — supplies usados (itemId, name, quantity, totalCost)

**V3 — Mapa/Rotas (estrutura pronta)**
- `MapRegion` — huntLocationId, name, imageUrl, boundsJson
- `Waypoint` — regionId, huntLocationId, x/y/z, label, kind, connectedTo (JSON)
- `HuntRoute` — huntLocationId, name, description, waypointsJson, estimatedDuration, difficulty

## 🚀 Como Rodar Localmente

### Pré-requisitos
- Node.js ≥ 20 (testado com 22+)
- npm ≥ 10

### Instalação e Setup

```bash
# 1. Clone/entre no diretório
cd tibia-hunt-ledger

# 2. Instale dependências
npm install

# 3. Configure o banco (cria SQLite, roda migrações e seed)
npm run setup
# ou manualmente:
# npx prisma db push
# npx tsx prisma/seed.ts

# 4. Inicie o servidor de desenvolvimento
npm run dev
```

A aplicação estará disponível em **http://localhost:3000**

Login de demonstração: `demo@huntledger.gg` / `demo1234`

## 🗺️ Mapa Interativo (`/map`)

Mapa real do Tibia renderizado com Leaflet (CRS simples sobre tiles locais em `public/map-tiles/{andar}/0/{x}/{y}.png`, extraídos do [tibiamaps.io](https://tibiamaps.io/downloads)). Seletor de andar z=0..15 (★ = superfície z=7), zoom/pan suaves, pins de spawn/entrada/escada e rotas de caça plotados nas coordenadas reais do jogo. Para regenerar os tiles:

```bash
node scripts/build-map-tiles.mjs <pasta-com-os-PNGs-extraídos-do-tibiamaps>

# preenche com PNG transparente os tiles faltantes dentro do bounding box de
# cada andar — elimina os 404 de tiles (o TibiaWiki/tibiamaps é espesso; sem
# isso o Leaflet pede tiles que não existem e loga 404 no console)
node scripts/fill-map-tiles.mjs
```

> O `next start` faz cache da listagem de `public/` na subida do processo. Se você adicionar tiles/sprites **depois** de subir o servidor de produção, reinicie-o para que os novos arquivos sejam servidos (o dev server não tem esse problema).

Waypoints, spawns e rotas em `MapRegion` / `Waypoint` / `HuntRoute`. O mapa tem toggle **Nomes** (labels de cidades/ilhas reais — Yalahar, Thais, Carlin, Venore, Ab'Dendriel, Edron, Darashia, Ankrahmun, Port Hope, Liberty Bay, Svargrond, Oramond, Krailos, Rookgaard, etc. — com visibilidade ajustada por zoom) e toggle **Sprites de spawns** (mostra o sprite real da criatura principal do hunt nos waypoints `SPAWN`, apenas a partir do zoom 2 para não poluir; clicar no marcador abre detalhes + link da hunt). As coordenadas de Yalahar (Arena & Zoo) são reais (z=7, x≈32803–32837, y≈31222–31248); para reaplicá-las no banco sem reseed: `npx tsx scripts/fix-map-coords.ts`.

## 🎨 Sprites de Criaturas e Itens (TibiaWiki)

Os sprites são servidos de `public/images/creatures/` e `public/images/items/` com convenção `{slug}.{webp|png|gif}`. O componente `<TibiaSprite kind slug name />` consulta `public/images/manifest.json` (cache em módulo) para saber a extensão exata do arquivo e cai num ícone temático se a slug não estiver no manifest — **zero requisições 404**.

Para baixar sprites reais do TibiaWiki (Fandom) em lotes e fazer **upsert no banco** (a mesma slug do arquivo vira o slug da linha no SQLite — `Creature.slug` / `Item.slug`):

```bash
# baixa até 25 sprites de criaturas + upsert no DB, 350ms entre requisições
npx tsx scripts/import-tibiawiki.ts --kind creatures --limit 25 --delay 350

# baixa apenas os que ainda não existem localmente (e garante o registro no DB)
npx tsx scripts/import-tibiawiki.ts --kind creatures --only-missing --limit 400 --delay 350

# mesma coisa para itens
npx tsx scripts/import-tibiawiki.ts --kind items --limit 500 --delay 350

# só baixa imagens, sem tocar no banco
npx tsx scripts/import-tibiawiki.ts --kind items --limit 50 --no-db
```

> Rode em lotes pequenos. O script usa a API MediaWiki pública do TibiaWiki, baixa via `curl` (o CDN do Fandom bloqueia o TLS do Node) e salva os arquivos localmente — nenhuma imagem fica hospedada externamente.

### Auditoria do catálogo (HP/XP reais + remoção de páginas inválidas)

O TibiaWiki tem páginas de lista/artigo na mesma categoria de criaturas e itens ("Ankrahmun Libraries", "Quick Looting", "Boots"). O importador baixa tudo que a busca `incategory:` retorna, então é preciso auditar:

```bash
# valida cada página contra a infobox correta (Infobox Creature / Infobox Object),
# extrai HP/XP reais das criaturas, remove do banco (e apaga o sprite) o que não
# for criatura/item de verdade, e regenera o manifest.json
npx tsx scripts/audit-catalog.ts --delay 300

# só regenera o manifest.json a partir dos arquivos em disco
npx tsx scripts/audit-catalog.ts --only manifest
```

Resultado da última auditoria: **310 criaturas** (todas com HP/XP reais da infobox) e **227 itens** válidos; ~409 páginas não-item removidas (bosses e artigos que estavam misturados na busca de itens).

### Credenciais de Demonstração

O seed cria um usuário demo pronto para uso:

- **Email**: `demo@huntledger.gg`
- **Senha**: `demo1234`

Também cria 10 usuários adicionais, 12 personagens, 10 hunts, 21 criaturas, 41 itens, 35 sessões (30 públicas, 5 de evento), e estrutura V3 de mapa/waypoints/rotas.

### Scripts Úteis

```bash
npm run dev          # Servidor de desenvolvimento (hot reload)
npm run build        # Build de produção
npm run start        # Inicia build de produção
npm run typecheck    # TypeScript strict check (tsc --noEmit)
npm run lint         # ESLint
npm run db:push      # Aplica schema no banco (sem reset)
npm run db:seed      # Executa apenas o seed
npm run db:reset     # Reseta banco + seed (cuidado: apaga dados)
```

## 📖 Guia Rápido de Uso

### 1. Primeira Sessão
1. Faça login com `demo@huntledger.gg` / `demo1234`
2. Vá em **Dashboard → Nova sessão**
3. Selecione um personagem (ou crie um em **Personagens**)
4. **Importe seu analyzer** (cole o texto do jogo ou JSON / envie .txt/.json) → clique em "Interpretar analyzer" → "Aplicar aos campos"
5. Revise os números, adicione **setup** (equipamento, imbuements, rotação de spells, consumíveis, pulls)
6. Salve → a sessão aparece no histórico e alimenta o comparador

### 2. Comparando Duas Sessões
- **Dashboard → Comparador**: escolha duas sessões (mesmo respawn ou diferentes)
- Métricas normalizadas por hora + deltas absolutos e percentuais
- Diff de equipamento, imbuements, rotação e estratégia lado a lado

### 3. Catálogo Comunitário
- **/hunts**: filtros por vocação, faixa de level, objetivo (XP/lucro/zero waste), FACC/PACC, com/sem imbuements
- **/hunts/[slug]**: médias por faixa de level e vocação, melhor vs. pior sessão (setup/rotação/notas), sessões de evento separadas
- **/s/[id]**: sessão pública compartilhável (link direto)

### 4. Biblioteca
- **/library/creatures**: busca por nome, HP/XP/fraquezas, hunts onde aparece
- **/library/items**: busca por nome/categoria, valor NPC/market, tags de imbuement, criaturas que dropam

## 🧪 Testando o Parser de Analyzer

O parser (`src/lib/analyzer.ts`) aceita:
- **JSON** do Hunt Analyzer / TibiaXP / outros (campos por alias + path matching)
- **Texto** pt-BR ou inglês (seções: Session/Duration, XP Gained, Loot, Supplies, Creatures/Monsters, Items/Loot, Supplies/Potions)
- **Legado** (formato simples `Key: Value`)

```bash
# Teste rápido via script
npx tsx scripts/verify-analyzer.ts
```

## 🔐 Autenticação e Segurança

- **Password**: scrypt (N=16384, r=8, p=1) + salt 16 bytes
- **Session**: cookie `hl_session` (httpOnly, secure, sameSite=lax, 30 dias), token SHA-256 armazenado em `AuthSession.tokenHash`
- **CSRF**: verificação `origin` vs `host` em todas as mutações (`src/lib/api.ts`)
- **API**: todas retornam JSON; erros padronizados (`ApiError` com statusCode)

## 📊 Métricas e Normalização

Todas as métricas "por hora" usam **duração real da sessão** (`durationMinutes`):

```
xpPerHour      = (xpGained / durationMinutes) * 60
lootPerHour    = (lootTotal / durationMinutes) * 60
suppliesPerHour= (suppliesTotal / durationMinutes) * 60
balancePerHour = ((lootTotal - suppliesTotal) / durationMinutes) * 60
```

**Stamina**: `xpAt100Stamina = xpPerHour * (100 / staminaPercent)` — permite comparar sessões em condições iguais.

**Médias comunitárias**: apenas sessões `PUBLIC` + `isEvent = false`. Sessões de evento (Double XP, Rapid Respawn) ficam separadas.

## 🎨 Design System (Tailwind Tokens)

Cores principais (definidas em `tailwind.config.ts` + `globals.css`):

| Token | Hex | Uso |
|-------|-----|-----|
| `ink-950` | `#0a0c10` | Background base |
| `ink-900` | `#0f1218` | Cards, painéis |
| `ink-850` | `#151921` | Hover, inputs |
| `ink-100` | `#e8ecf1` | Texto principal |
| `ink-500` | `#5a6377` | Texto muted |
| `ember-400` | `#e8b056` | **Acent principal** (ouro/amber) |
| `emerald-accent` | `#4ec9a0` | Lucro, positivo |
| `crimson-accent` | `#e85d5d` | Prejuízo, negativo |
| `arcane-accent` | `#9b87f5` | Magic, imbuements, eventos |
| `sky-400` | `#6fb3e0` | Market, info |

Tipografia: `font-display` (Cinzel) para títulos, `font-sans` (Inter) para corpo.

## 🗺️ V3 — Mapa Interativo (Estrutura Pronta)

O schema já inclui:
- `MapRegion` — regiões com imagem e bounds
- `Waypoint` — coordenadas x/y/z, label, tipo, conexões
- `HuntRoute` — array ordenado de waypoints, duração estimada

O frontend pode consumir via `hunt.routes` + `hunt.waypoints` + `region` no detalhe da hunt (`/hunts/[slug]`). A renderização do mapa (Leaflet/MapLibre/Canvas) é o próximo passo.

## 📝 Notas de Implementação

- **Sem libs de gráfico/ícone** — tudo SVG customizado inline
- **SQLite enums** → strings validadas no código (Zod + `domain.ts`)
- **Campos JSON** → serializados como string no SQLite, helpers em `lib/json.ts`
- **Float para XP/currency** — Prisma `Float` (SQLite REAL), arredondado na apresentação
- **Snapshot de personagem** — cada sessão guarda `characterLevel`, `vocation`, `promoted`, `accountType` para filtros históricos corretos
- **Analyzer tolerante** — nunca inventa valores; retorna `warnings` com campos não reconhecidos
- **Seed determinístico** — `Math.seedrandom` para reprodutibilidade; par comparador em Mutated Tigers (sem imbue ~268k vs com imbue ~384k XP/h)
- **`dynamic = "force-dynamic"`** — páginas que leem banco usam rendering dinâmico para evitar acoplamento em build

## 📄 Licença

MIT — projeto independente, não afiliado à CipSoft GmbH. Tibia é marca registrada da CipSoft. Dados de criaturas/itens são referências aproximadas de demonstração.

---

**Hunt Ledger** — feito para quem gosta de números tanto quanto de caçar. 🏹✨
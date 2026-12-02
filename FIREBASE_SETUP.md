# Firebase Setup — preparação para produção com Firestore

O projeto roda no **Vercel** (hosting/deploy) com **Prisma + SQLite** localmente. A migração planejada é: **Firestore (Firebase) como banco de produção**, mantendo o Vercel como hosting.

## O que já está preparado no código

- `src/lib/firebase-admin.ts` — cliente Firebase Admin, **inicialização preguiçosa** e **opcional**:
  - `isFirebaseConfigured(): boolean` — true só quando `FIREBASE_PROJECT_ID` + `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY` existirem.
  - `getFirestoreDb(): Promise<Firestore | null>` — retorna o Firestore, ou `null` se não configurado.
  - Enquanto as env vars não existirem, a app segue no Prisma/SQLite (não quebra).
- `.env.example` — placeholders `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` (com exemplo de chave com `\n`).
- `.gitignore` — ignora credenciais (`*firebase-adminsdk*.json`, `firebase-service-account.json`, `serviceAccountKey.json`).

## Passo a passo para ativar com Firebase

1. **Criar projeto**: Firebase Console (console.firebase.google.com) → criar projeto novo.
2. **Habilitar Firestore**: Database → criar database → modo nativo.
3. **Service Account**: Project Settings → Service Accounts → *Generate new private key* → baixar o JSON.
4. **Variáveis de ambiente**:
   - **Local** (`.env.local`):
     - `FIREBASE_PROJECT_ID="meu-projeto"`
     - `FIREBASE_CLIENT_EMAIL="firebase-adminsdk-xxx@meu-projeto.iam.gserviceaccount.com"`
     - `FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"` (colar com `\n` literais; o código converte para quebras reais)
   - **Vercel** (produção, preview, development): `npx vercel env add FIREBASE_PROJECT_ID production` → depois `FIREBASE_CLIENT_EMAIL` → depois `FIREBASE_PRIVATE_KEY`. Repetir para `preview` e `development` se desejar.
5. **Migração de dados**: a camada de acesso a dados hoje fica concentrada no `db` (Prisma) em `src/lib/db.ts` e nas queries em `src/features/*/queries.ts`. O seam de troca é `getFirestoreDb()`. Plano recomendado: migrar as queries para Firestore via SDK Admin; popular com dados de `prisma/dev.db`; em produção o `prisma db push` deixa de se aplicar.
6. **Segurança**: nunca commitar o JSON da service account nem as env vars reais. O `.env` está no `.gitignore`; os arquivos JSON de credencial também.
7. **Deploy**: push na branch `main` → deploy automático de produção na Vercel.

## Ativação — projeto `tibia-hunt-b7dac` (já criado no Console)

### No Console do Firebase
1. **Firestore**: Database → *Create database* → modo nativo (escolha a região, ex.: `southamerica-east1`).
2. **Authentication**: providers **Google** e **E-mail/Senha** já ativados. Em *Settings → Authorized domains*, adicione:
   - `tibia-hunt-ledger.vercel.app` e `*.vercel.app` (deployments da Vercel)
   - `localhost` já vem por padrão.
3. **Service Account**: Project Settings → Service Accounts → *Generate new private key* → guarde o JSON em local seguro (NUNCA no repositório).

### Variáveis de ambiente
**`.env.local` (desenvolvimento)** — copie de `.env.example`:
- `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`, `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` (valores públicos do app web — já no `.env.example`).
- `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` (do JSON da service account; cole a chave com `\n` literais).

**Vercel (production, preview e development)** — as `NEXT_PUBLIC_*` são embutidas no build, então configure ANTES de redeployar:
```
npx vercel env add NEXT_PUBLIC_FIREBASE_API_KEY production
npx vercel env add NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN production
npx vercel env add NEXT_PUBLIC_FIREBASE_PROJECT_ID production
npx vercel env add NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET production
npx vercel env add NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID production
npx vercel env add NEXT_PUBLIC_FIREBASE_APP_ID production
npx vercel env add NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID production
npx vercel env add FIREBASE_PROJECT_ID production
npx vercel env add FIREBASE_CLIENT_EMAIL production
npx vercel env add FIREBASE_PRIVATE_KEY production   # cole a chave com \n literais
```
Repita trocando `production` por `preview` e `development`. Depois: `git push` (redeploy automático) ou `npx vercel --prod`.

### Firestore — regras de segurança (coleções server-side; ver `firestore.rules`)
```
// authSessions, characters e huntSessions: clientes NUNCA leem/escrevem —
// todo acesso é via Admin SDK no servidor (allow read, write: if false).
// `huntSessions` é a coleção usada pelo fallback de produção (POST/GET
// /api/sessions sem DATABASE_URL).
```

### Onde o código já está ligado
- `src/lib/firebase-client.ts` — init client-side seguro (SSR-safe, analytics só no browser).
- `src/components/firebase-auth-provider.tsx` — provider montado no layout raiz; `useFirebaseAuth()` dá `user`, `signInWithGoogle`, `signInWithEmail`, `signUpWithEmail`, `logout`.
- `src/components/firebase-auth-buttons.tsx` — botões Google + e-mail/senha em `/login` e `/register` (não renderiza nada se o Firebase não estiver configurado → fallback local continua).
- `src/app/api/sessions/route.ts` — sem banco relacional, grava/lê a coleção `huntSessions` via Admin SDK (o GET público lista `visibility == "PUBLIC"`).
- `src/lib/characters-store.ts` — personagens persistem na coleção `characters` via Admin SDK quando não há `DATABASE_URL`.
- `src/lib/firebase-admin.ts` — Admin SDK (server) com `getFirestoreDb()`.
- `scripts/rotate-firebase-key.mjs` — rotaciona `FIREBASE_PRIVATE_KEY`/`FIREBASE_CLIENT_EMAIL` no `.env.local` e na Vercel (production/preview/development) sem imprimir a chave.

## Status

- ✅ Typecheck (`npx tsc --noEmit`) sem erros.
- ✅ Build de produção ok (`next build`).
- ✅ Deploy Vercel concluído (Ready) — com fallback local enquanto as env vars não são adicionadas.
- ⏳ Após configurar as env vars na Vercel e as regras do Firestore, o login Google/e-mail e o compartilhamento passam a usar o Firestore automaticamente.

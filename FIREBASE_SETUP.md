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

## Status

- ✅ Typecheck (`npx tsc --noEmit`) sem erros.
- ✅ Build de produção ok (`next build`).
- ✅ Deploy Vercel concluído (Ready) — aguardando `DATABASE_URL` válida (hoje SQLite local) até a ativação do Firestore.
- ⏳ Quando as env vars do Firebase forem configuradas, ativar `getFirestoreDb()` nas queries.

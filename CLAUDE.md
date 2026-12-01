# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

Hunt Ledger is a Portuguese-language Tibia hunt-session tracker built with Next.js 15 App Router, React 19, TypeScript, Prisma 6, SQLite, and Tailwind CSS. Read `README.md` for product behavior, demo data, design tokens, and the detailed data model.

## Common commands

- `npm install` — install dependencies.
- `npm run setup` — apply the Prisma schema to the local SQLite database and seed demo data. Requires `DATABASE_URL` to be configured for Prisma (see `.env`/Prisma configuration).
- `npm run dev` — start the development server at `http://localhost:3000`.
- `npm run build` / `npm run start` — build and run the production app.
- `npm run typecheck` — run strict TypeScript checking (`tsc --noEmit`).
- `npm run lint` — run the configured lint script (`next lint`).
- `npx tsx scripts/verify-analyzer.ts` — run the analyzer parser's standalone verification script; there is no test framework or single-test runner configured in `package.json`.
- `npm run db:push` — apply the Prisma schema without resetting data.
- `npm run db:seed` — seed the database.
- `npm run db:reset` — reset the database and reseed it; this deletes local database data.

## Architecture and conventions

- `src/app` is the Next.js App Router: route groups `(marketing)` and `(auth)` provide public/auth layouts, `/dashboard` is the authenticated workspace, and `src/app/api` contains JSON route handlers. Pages that query the database are dynamically rendered rather than build-time data sources.
- `src/features` owns server-side read/query logic by product area. Session query functions map Prisma records into the shared `SessionView` DTO (`src/features/sessions/dto.ts`); community and library query modules assemble their public catalog views. Keep database query composition out of presentation components.
- `src/components` contains shared UI and feature-facing components. Server-rendered pages/components call feature queries; interactive forms and controls use client components and the API routes.
- `src/lib` contains cross-cutting domain logic: `domain.ts` is the source of string-enum values and metadata, `validation.ts` defines Zod input schemas, `metrics.ts` calculates normalized session metrics, `analyzer.ts` parses pasted/imported hunt analyzers, and `auth.ts`/`api.ts` implement cookie auth, API authentication, same-origin mutation checks, and standardized JSON errors. Use these shared functions instead of duplicating rules in routes or UI.
- API mutation flow generally follows: validate same-origin where applicable, authenticate with `apiUser`, parse JSON, validate with Zod, verify resource ownership, derive computed metrics on the server, then persist via Prisma. See `src/app/api/sessions/route.ts` as the session-creation example.
- Prisma schema is in `prisma/schema.prisma`; seed data is in `prisma/seed.ts`. SQLite stores enum-like values as strings validated in application code, and structured JSON columns as serialized strings handled with helpers in `src/lib/json.ts`. Session rows snapshot character level/vocation/account details so historic filtering remains stable if a character changes.
- All per-hour metrics use actual `durationMinutes`. Standard community aggregates include public, non-event sessions; event sessions are kept separate. Preserve these rules when changing metrics, dashboard summaries, or community queries.
- TypeScript path alias `@/*` resolves to `src/*`. UI styling uses Tailwind; chart and icon rendering is custom inline SVG rather than chart/icon packages.

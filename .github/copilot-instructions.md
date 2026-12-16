# Khedma project instructions

## Project map and detected stack

- Frontend: React 19, TypeScript, Vite, React Router, Lucide, Recharts, and Oxlint.
- API: Express 5 and TypeScript in `server/src`; `api/index.ts` exports the Express app for Vercel.
- Data: PostgreSQL through Prisma 6. The active API schema and migrations are in `server/prisma`; a matching schema also exists at the repository root.
- Authentication: JWT bearer tokens and bcryptjs password hashes; role checks use Prisma's `Role` enum.
- Realtime: Socket.IO events are emitted from the Express API.
- Deployment: Vercel builds the Vite frontend and rewrites `/api/*` to `api/index.ts`.
- Payments: the schema has a generic `Payment` model, but there is no payment provider integration or payment API.
- No Figma integration or design-token source is present.

Do not assume the duplicate Prisma schemas are disposable. Keep schema edits and generated migrations consistent with the server's Prisma workflow; do not make a migration against a live database without explicit human approval.

## Development and validation

Use the existing npm scripts; do not add dependencies or scripts unless the task needs them:

- `npm run lint` — Oxlint.
- `npm run build` — frontend TypeScript project build and Vite production build.
- `npm run api:build` — API TypeScript build.
- `npm run api:test` — Vitest/Supertest API integration tests.

For code changes, run the focused relevant tests and builds. Before declaring work complete, report the exact commands and outcomes. If API integration tests cannot safely run against a dedicated local/test PostgreSQL database, say so; never point them at production or modify production data. The repository has no formatter configured, so preserve the surrounding formatting and do not add a formatter dependency just for a check.

## Implementation conventions

- Preserve the current app architecture and existing user-visible behavior unless the request explicitly asks to change it.
- Follow the existing TypeScript, React, Express, Zod, Prisma, and CSS patterns. Prefer small changes and typed request/response shapes.
- Validate API inputs with Zod, return explicit errors, and preserve authentication/authorization checks on protected routes.
- Keep secrets out of source, logs, prompts, MCP configuration, and test output. Use existing environment names from the code or `.env.example`; never invent credentials. Never open or copy local `.env*` files into commits.
- Do not use database, deployment, or external-service tools to change production resources. Require human approval before destructive operations, schema/data migrations, or production changes.
- Treat the PostgreSQL MCP server as read-only and use it only with an explicitly supplied local/development connection. Do not send private source, user data, or credentials to external MCP services.
- Add or update tests for behavior introduced or fixed. Avoid tests that require production services or mutate production data.
- For visual changes, preserve Khedma's existing green/cream visual system, responsive layouts, and accessible interactions.

## Completion report

Summarize changed files, behavior, tests/builds run, checks skipped and why, and any manual setup or human approval still required. Do not claim a check passed if it was not run.

---
name: api-development
description: Add or change Khedma Express API endpoints safely; use for routes, request/response contracts, validation, authentication, or realtime behavior.
---
# API development

1. Inspect nearby routes, shared types/helpers, Prisma models, auth middleware, and API consumers first.
2. Define the request/response and error contract before implementation.
3. Validate untrusted input with the existing Zod dependency and enforce authentication/role checks at the route boundary.
4. Use Prisma through existing patterns; avoid exposing password hashes, tokens, or unnecessary records.
5. Preserve status codes, response shapes, and Socket.IO semantics unless the request changes them.
6. Add focused Supertest/Vitest coverage for success, validation, authorization, and relevant conflict cases.
7. Run `npm run api:build`; run `npm run api:test` only against a dedicated local/test database.

# Khedma Team Guide

This guide helps new and current contributors understand Khedma's architecture, run the project locally, trace common request flows, and make changes safely. It reflects the code currently in this repository; it is not a promise that every product idea or integration has been implemented.

## Contents

- [1. Product and current scope](#1-product-and-current-scope)
- [2. Technology at a glance](#2-technology-at-a-glance)
- [3. Repository map](#3-repository-map)
- [4. Architecture and request flow](#4-architecture-and-request-flow)
- [5. Local development on Windows](#5-local-development-on-windows)
- [6. Configuration and secrets](#6-configuration-and-secrets)
- [7. Frontend walkthrough](#7-frontend-walkthrough)
- [8. API walkthrough](#8-api-walkthrough)
- [9. Authentication and authorization](#9-authentication-and-authorization)
- [10. Database and Prisma workflow](#10-database-and-prisma-workflow)
- [11. Realtime events](#11-realtime-events)
- [12. Testing and quality checks](#12-testing-and-quality-checks)
- [13. Deployment](#13-deployment)
- [14. Safe contribution workflow](#14-safe-contribution-workflow)
- [15. Current limitations and integration status](#15-current-limitations-and-integration-status)
- [16. دليل الفريق بالمصري](#16-دليل-الفريق-بالمصري)

## 1. Product and current scope

Khedma is a home-maintenance marketplace. The interface lets customers explore home services and sign in; the API supports service/provider discovery, bookings, notifications, messaging, reviews, and administrator views.

The project is a working full-stack foundation, but not every visible or modeled concept is a completed end-to-end feature. In particular, the Prisma schema contains a generic `Payment` model, but the repository does not contain a payment-provider integration or payment API.

## 2. Technology at a glance

| Area | Technology | How it is used here |
|---|---|---|
| Frontend | React 19, TypeScript, Vite | Single-page web application |
| Navigation | React Router | Routes for home, service catalog, login, and dashboard |
| UI | CSS, Lucide React, Recharts | Existing responsive design, icons, dashboard chart, and global assistant |
| API | Express 5, TypeScript | JSON endpoints in `server/src/index.ts` |
| Validation | Zod | Request validation at API route boundaries |
| Database access | Prisma 6 | Typed data access and schema management |
| Database | PostgreSQL | Users, services, bookings, messages, and related records |
| Authentication | JWT and bcryptjs | Bearer access tokens and password hashes |
| Realtime | Socket.IO | Booking and message events |
| AI assistant | `@google/genai` | Server-side Gemini conversations constrained by active services |
| API tests | Vitest and Supertest | HTTP-level tests for Express endpoints |
| Lint | Oxlint | Existing repository lint command |
| Hosting/routing | Vercel | Builds the frontend and routes `/api/*` to the Express app |

Use the versions declared in `package.json` and `server/package.json`; do not infer versions from this table or install a second toolchain unnecessarily.

## 3. Repository map

```text
.
├── api/
│   └── index.ts                 # Vercel entry point; exports the Express app
├── docs/
│   └── TEAM_GUIDE.md            # This guide
├── prisma/
│   └── schema.prisma            # Root-level matching Prisma schema
├── server/
│   ├── prisma/
│   │   ├── migrations/          # API/database migration history
│   │   ├── schema.prisma        # Active API Prisma schema
│   │   └── seed.ts              # Local demo data seeder
│   ├── src/
│   │   ├── index.ts             # Express app, routes, auth, Socket.IO
│   │   └── index.test.ts        # API integration tests
│   ├── .env.example             # Example API environment-variable names
│   └── package.json             # API scripts/dependencies
├── src/
│   ├── components/              # Shared React components
│   ├── components/AssistantCharacter.tsx # Global Khedma Assistant launcher/chat
│   ├── data/services.ts         # Shared service presentation helpers
│   ├── lib/api.ts               # Shared fetch helper and bearer token
│   ├── pages/                   # Home, Services, Login, Dashboard
│   ├── App.tsx                  # React Router routes
│   └── main.tsx                 # Frontend entry point
├── vercel.json                  # Build output and API/SPA rewrites
├── vite.config.ts               # Vite configuration
└── package.json                 # Root frontend and combined scripts
```

### Important schema detail

There are two Prisma schemas. `server/prisma/schema.prisma` is the active schema for the API and sits next to the migration history. A matching schema also exists at `prisma/schema.prisma`. Do not assume either copy is disposable: keep schema changes consistent and follow the server's Prisma workflow. Do not apply migrations to a live database without explicit human approval.

## 4. Architecture and request flow

```mermaid
flowchart LR
  Browser[React app in browser] -->|fetch JSON /api/...| Vite[Vite development server]
  Vite -->|local API URL or same-origin path| API[Express app: server/src/index.ts]
  Browser -->|production /api/* rewrite| Vercel[Vercel API entry: api/index.ts]
  Vercel --> API
  API -->|Prisma Client| DB[(PostgreSQL)]
  API -->|Server-side AI request| Gemini[Google Gemini API]
  API -->|Socket.IO events| Browser
```

In local development, the frontend normally runs on port `5173` and the API on port `4000`. The shared frontend API helper uses `VITE_API_URL` when supplied and otherwise requests same-origin `/api/...` paths. Check the current local Vite/API setup before changing proxy or origin assumptions.

A typical HTTP request follows this path:

1. A page/component calls `api<T>()` from `src/lib/api.ts`.
2. The helper adds JSON headers and, when present, the `khedma_token` bearer token.
3. Express middleware applies security headers, CORS, and JSON parsing.
4. The route validates incoming data with Zod and checks auth/role requirements.
5. Prisma queries or updates PostgreSQL.
6. Express returns a JSON response; selected routes also emit Socket.IO events.

## 5. Local development on Windows

### Prerequisites

- A supported Node.js installation with `npm`.
- A local/development PostgreSQL database for API features and integration tests.
- Git and an editor such as VS Code.

### Install and start the frontend

From the repository root in PowerShell:

```powershell
npm install
npm run dev
```

The Vite development server prints its local URL, normally `http://localhost:5173`.

### Configure and start the API

In a second PowerShell terminal:

```powershell
Set-Location server
npm install
Copy-Item .env.example .env
```

Edit `server/.env` locally and set `DATABASE_URL` to a dedicated local/development PostgreSQL database. Use appropriate local values for the other settings. Never copy real credentials into source control, chat, logs, or documentation.

Then generate the Prisma Client and start the API:

```powershell
npm run db:generate
npm run dev
```

The API normally listens on `http://localhost:4000`. Check `GET http://localhost:4000/api/health` to see whether it can reach the configured database. The health endpoint reports degraded status if the database query fails.

### Optional demo data

`server/prisma/seed.ts` inserts demo users, categories, services, and related records into the database selected by `DATABASE_URL`.

```powershell
Set-Location server
npm run db:seed
```

Only seed a disposable local/development database. The demo password in the seed code is for local demonstration and must never be reused as a real account password.

## 6. Configuration and secrets

The tracked example at `server/.env.example` documents the current API setting names:

| Variable | Purpose |
|---|---|
| `PORT` | Local API listening port |
| `DATABASE_URL` | PostgreSQL connection used by Prisma |
| `JWT_SECRET` | Secret used to sign API access tokens; production requires it |
| `FRONTEND_URL` | Allowed frontend origin(s); the API accepts a comma-separated list |

The Prisma datasource also supports `DATABASE_URL_UNPOOLED` as a direct connection URL for schema operations. Use it only when your deployment/database setup provides one.

The frontend API helper recognizes `VITE_API_URL` as an optional API base URL. Vite-exposed variables are public to browser code; never put secrets in `VITE_*` variables.

Safety rules:

- Keep populated `.env` files local and out of commits.
- Use only existing variable names unless the application code is deliberately changed to support a new one.
- Never print a complete database URL, JWT secret, access token, or password in a report.
- Do not point local scripts or tests at a production database.
- Review `.gitignore` before adding any secret/configuration file.

## 7. Frontend walkthrough

### Routes

`src/App.tsx` declares the main routes:

| Path | Page | Access |
|---|---|---|
| `/` | `Home` | Public |
| `/services` | `Services` | Public |
| `/login` | `Login` | Public |
| `/dashboard` | `Dashboard` | Requires a locally stored token |

Unknown routes redirect to `/`.

### Shared API helper

The frontend helper centralizes the API base URL, JSON content type, and bearer token:

```ts
const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = localStorage.getItem('khedma_token')
  const headers = new Headers(options.headers)

  if (options.body) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  })
  const body = await response.json().catch(() => ({}))

  if (!response.ok) throw new Error(body.error || 'Request failed')
  return body as T
}
```

When adding an API call, reuse this helper and define the expected response type at the call site. Handle loading, empty, and error states explicitly rather than hiding request errors.

### Current frontend data sources

- Home and the service catalog load their service data from `GET /api/v1/services`.
- The reviews page loads public review summaries from `GET /api/v1/reviews`.
- Login calls `POST /api/v1/auth/login` and stores the token/user in browser `localStorage`.
- The dashboard loads bookings and, for administrators, dashboard metrics from the API.

Do not assume the home-page cards and live catalog are currently backed by the same data source.

## 8. API walkthrough

The Express app is defined in `server/src/index.ts`. The Vercel entry point at `api/index.ts` imports and exports the same app.

### Current route groups

| Route | Purpose | Access |
|---|---|---|
| `GET /api/health` | API/database health | Public |
| `POST /api/v1/auth/register` | Register a customer | Public |
| `POST /api/v1/auth/login` | Authenticate and issue access token | Public |
| `GET /api/v1/services` | Search/filter/paginate active services | Public |
| `GET /api/v1/reviews` | Search, filter, and paginate public reviews | Public |
| `GET /api/v1/providers` | List verified providers | Public |
| `GET /api/v1/providers/:id` | Read provider details | Public |
| `POST /api/v1/assistant/messages` | Send a validated message and receive a catalog-backed AI reply | Public, rate-limited |
| `POST /api/v1/bookings` | Create a booking | Authenticated customer/admin |
| `GET /api/v1/bookings` | List bookings visible to current role/user | Authenticated |
| `PATCH /api/v1/bookings/:id/status` | Change booking status | Staff/admin, with staff ownership check |
| `GET /api/v1/notifications` | List current user's notifications | Authenticated |
| `PATCH /api/v1/notifications/:id/read` | Mark own notification read | Authenticated |
| `GET /api/v1/messages/:roomId` | Read room messages | Authenticated |
| `POST /api/v1/messages/:roomId` | Create a message | Authenticated |
| `POST /api/v1/bookings/:id/reviews` | Review a completed own booking | Authenticated |
| `GET /api/v1/admin/dashboard` | Administrator metrics/recent bookings | Admin |
| `GET /api/v1/admin/users` | List user summaries | Admin |
| `PATCH /api/v1/admin/providers/:id/verification` | Change provider verification | Admin |

Unknown `/api/*` routes return a JSON 404. Treat these paths as the current implementation; verify the route code before relying on behavior not described here.

### Example: request with a bearer token

```ts
const result = await api<{ data: Array<{ id: string; status: string }> }>(
  '/api/v1/bookings',
)

console.log(result.data)
```

### Example: validate a request with Zod

The API uses `safeParse` to reject invalid request bodies with a 400 response:

```ts
const schema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(72),
})

const parsed = schema.safeParse(req.body)
if (!parsed.success) {
  return res.status(400).json({
    error: 'Invalid registration data',
    details: parsed.error.flatten(),
  })
}
```

Keep route validation close to the route, return explicit errors, and avoid returning database fields that clients do not need.

## 9. Authentication and authorization

- Passwords are hashed with `bcryptjs`; the API does not store raw passwords.
- Successful login returns a signed JWT access token with a 15-minute expiry.
- The frontend stores the access token as `khedma_token` and attaches it as `Authorization: Bearer ...`.
- The Express `authenticate` middleware verifies the bearer token and attaches the user's ID, email, name, and role to the request.
- `authorize(...)` checks the current user's role. Some routes also perform record-level ownership checks.
- Roles are Prisma enum values: `USER`, `STAFF`, and `ADMIN`.

Example route pattern:

```ts
app.post(
  '/api/v1/bookings',
  authenticate,
  authorize('USER', 'ADMIN'),
  async (req, res) => {
    // Validate the request, apply ownership rules, then access Prisma.
  },
)
```

Authentication is not a substitute for authorization: a valid token alone must not grant access to another user's records. Preserve both role checks and ownership checks when editing protected routes.

## 10. Database and Prisma workflow

The Prisma schema describes users, staff profiles, categories, services, bookings, payments, reviews, notifications, and messages. The API's active schema and migrations live under `server/prisma`.

Useful commands from `server/`:

```powershell
npm run db:generate
npm run db:migrate
npm run db:seed
```

- `db:generate` generates Prisma Client from the active server schema.
- `db:migrate` runs the existing `prisma migrate dev` workflow. Use this only against an appropriate development database.
- `db:seed` writes the repository's demo records to the database selected by `DATABASE_URL`.

For schema changes:

1. Inspect both Prisma schema copies and the existing server migrations.
2. Update the schema consistently.
3. Create and review a migration through the server Prisma workflow against a disposable local/development database.
4. Run relevant API builds/tests.
5. Have a human review migration impact before any production rollout.

Never apply a migration or modify production data without explicit human approval. A migration file being present does not mean it has been applied to any database.

## 11. Realtime events

The API creates a Socket.IO server alongside its HTTP server. Current events include:

- `booking-created` and `booking-updated`, emitted to `user:<userId>`.
- `message-created`, emitted to the message room ID.
- A `join-user` socket event that joins a socket to a user room.

The frontend code should be checked before assuming it subscribes to a particular event. When changing realtime behavior, verify both the event name/payload on the API side and the matching client behavior. Do not broadcast private booking or message details to rooms without verifying room membership/authorization.

## 12. Testing and quality checks

Run these commands from the repository root:

```powershell
npm run lint
npm run build
npm run api:build
npm run api:test
```

| Command | Checks |
|---|---|
| `npm run lint` | Oxlint |
| `npm run build` | Frontend TypeScript project build and Vite production build |
| `npm run api:build` | API TypeScript build |
| `npm run api:test` | Vitest/Supertest API integration tests |

**Important:** API integration tests use the configured database and include a customer registration test that creates a record. Run them only against a dedicated local/test database, never production. If a safe database is not configured, report that the tests were skipped and why.

Add focused tests for new or changed behavior. Keep the existing test framework; do not add dependencies or scripts just to mirror a sample.

## 13. Deployment

`vercel.json` configures the frontend build (`npm run build`), serves `dist`, and rewrites `/api/*` to `/api/index`. `api/index.ts` exports the existing Express app from `server/src/index.ts`.

Before any deployment or production change:

1. Inspect the exact change and its expected impact.
2. Run relevant lint, tests, and builds.
3. Check required environment variables using the existing names and the deployment environment's secure configuration.
4. Obtain explicit human approval for production changes, database migrations, or destructive operations.
5. Never include secret values in source or deployment logs.

This repository does not contain a Stripe deployment, payment webhook, or Figma configuration.

## 14. Safe contribution workflow

1. Find the existing route/component/schema and nearby tests before editing.
2. Confirm expected behavior and whether the change affects frontend, API, database, auth, realtime, or deployment.
3. Keep the change narrowly scoped; preserve current contracts unless they are intentionally changing.
4. Validate untrusted API inputs; preserve authentication, role checks, and resource ownership rules.
5. Add focused regression tests for changed behavior.
6. Run the smallest relevant test plus the relevant build/lint checks.
7. Review the final diff for unrelated files, secrets, generated output, and accidental configuration changes.
8. Report commands actually run, outcomes, and any checks that could not safely run.

For team-wide coding conventions, see [`.github/copilot-instructions.md`](../.github/copilot-instructions.md). For Copilot agents, skills, hooks, and MCP setup, see [`.github/engineering/README.md`](../.github/engineering/README.md).

## 15. Current limitations and integration status

- The schema has a generic `Payment` model, but there is no payment provider integration or payment API.
- The assistant uses `GEMINI_API_KEY` only on the server and keeps conversation context in the active browser session; it does not persist chat history.
- No Figma project, MCP server, or design-token source is configured.
- The login page supports login; although the API has a registration endpoint, a complete customer registration UI is not currently present in the inspected routes.
- The home page and assistant both consume the active service catalog; the assistant only recommends records returned by the API.
- The root and server Prisma schemas are duplicated and must be kept consistent when relevant.
- API integration tests require a dedicated database and can create data.
- There is no formatter script configured.

Verify these details against the code when implementing related features; this guide should be updated when the architecture materially changes.

## 16. دليل الفريق بالمصري

الجزء ده بيشرح المشروع بالمصري علشان أي حد جديد في الفريق يعرف يشغّله، ويفهم كل جزء مسؤول عن إيه، ويعدّل فيه من غير ما يبوّظ سلوك موجود.

### فكرة المشروع وحالته دلوقتي

Khedma منصة لخدمات صيانة البيت. الواجهة بتخلّي العميل يتصفح الخدمات ويسجّل دخول، والـ API فيه إمكانيات لعرض الخدمات ومقدمي الخدمة، وإنشاء الحجوزات، والإشعارات، والرسائل، والتقييمات، وصفحات الإدارة.

خلي بالك إن وجود موديل في قاعدة البيانات مش معناه إن الميزة متوصلة كاملة للمستخدم. مثلًا فيه موديل `Payment` عام في Prisma، لكن مفيش ربط مع Stripe أو بوابة دفع تانية، ومفيش payment API حاليًا.

### التقنيات المستخدمة

| الجزء | التقنية | بتعمل إيه هنا |
|---|---|---|
| الواجهة | React 19 وTypeScript وVite | تطبيق الويب |
| التنقل | React Router | صفحات الرئيسية والخدمات والدخول والداشبورد |
| عناصر الواجهة | CSS وLucide وRecharts | التنسيق والأيقونات ورسم الداشبورد |
| الـ API | Express 5 وTypeScript | استقبال وإرجاع طلبات JSON |
| التحقق من البيانات | Zod | مراجعة البيانات اللي جاية للـ API |
| التعامل مع الداتابيز | Prisma 6 | استعلامات Typed على PostgreSQL |
| قاعدة البيانات | PostgreSQL | المستخدمين والخدمات والحجوزات وباقي السجلات |
| تسجيل الدخول | JWT وbcryptjs | توكن دخول وتخزين آمن لهاش الباسورد |
| التحديث اللحظي | Socket.IO | إرسال أحداث الحجز والرسائل |
| الاختبارات | Vitest وSupertest | اختبار طلبات الـ API |
| فحص الكود | Oxlint | أوامر الـ lint الموجودة في المشروع |
| الاستضافة | Vercel | بناء الواجهة وتوجيه `/api/*` للـ Express app |

### خريطة الملفات

- `src/pages/`: صفحات الموقع: الرئيسية والخدمات والدخول والداشبورد.
- `src/components/`: مكونات مشتركة زي الـ Navbar والـ ProtectedRoute.
- `src/lib/api.ts`: دالة `api<T>()` المشتركة اللي بتبعت الطلبات وبتضيف التوكن.
- `src/data/services.ts`: بيانات كروت الخدمات الثابتة اللي بتظهر في الرئيسية.
- `server/src/index.ts`: تطبيق Express، والـ routes، والتحقق من الدخول، وSocket.IO.
- `server/src/index.test.ts`: اختبارات الـ API.
- `server/prisma/schema.prisma`: Prisma schema اللي بيستخدمها الـ API.
- `server/prisma/migrations/`: تاريخ ملفات الـ migrations.
- `server/prisma/seed.ts`: بيانات تجريبية للتطوير المحلي.
- `prisma/schema.prisma`: نسخة تانية من الـ schema؛ ما تعتبرهاش ملف زيادة من غير ما تتأكد.
- `api/index.ts`: مدخل Vercel اللي بيصدّر نفس Express app.
- `vercel.json`: إعدادات بناء الواجهة وتوجيه الـ API والـ SPA.

### تدفق الطلب من الواجهة للداتابيز

1. مكون React بينادي `api<T>()` من `src/lib/api.ts`.
2. الدالة بتبعت JSON وبتضيف `Authorization: Bearer ...` لو فيه توكن محفوظ.
3. Express بيستقبل الطلب وبيطبّق middleware زي CORS وJSON parsing.
4. الـ route بيتأكد من البيانات بـ Zod، وبيتحقق من تسجيل الدخول والصلاحية لو مطلوب.
5. Prisma بيتعامل مع PostgreSQL.
6. الـ API بيرجع JSON، وبعض العمليات بتبعت event بـ Socket.IO كمان.

### تشغيل المشروع على Windows

محتاج Node.js وnpm، وPostgreSQL محلي أو قاعدة تطوير منفصلة علشان وظائف الـ API والاختبارات.

شغّل الواجهة من جذر المشروع:

```powershell
npm install
npm run dev
```

في نافذة PowerShell تانية جهّز الـ API:

```powershell
Set-Location server
npm install
Copy-Item .env.example .env
```

عدّل `server/.env` محليًا وحط `DATABASE_URL` لقاعدة محلية أو تطوير مخصصة. ما تحطش بيانات سرية حقيقية في Git أو الشات أو اللوجز.

بعدها:

```powershell
npm run db:generate
npm run dev
```

الواجهة غالبًا بتشتغل على `http://localhost:5173` والـ API على `http://localhost:4000`. جرّب `GET /api/health` علشان تعرف إذا الـ API قادر يوصل لقاعدة البيانات.

لو محتاج بيانات تجريبية، نفّذ `npm run db:seed` من فولدر `server`، وعلى قاعدة تطوير قابلة للمسح فقط. ما تستخدمش قاعدة الإنتاج.

### المتغيرات والإعدادات

الأسماء الموجودة فعلًا في `server/.env.example`:

- `PORT`: بورت الـ API محليًا.
- `DATABASE_URL`: رابط PostgreSQL اللي Prisma بيستخدمه.
- `JWT_SECRET`: سر توقيع التوكن؛ مطلوب في production.
- `FRONTEND_URL`: أصل الواجهة المسموح للـ API، وممكن يبقى أكتر من أصل مفصول بفواصل.
- `DATABASE_URL_UNPOOLED`: Prisma ممكن يستخدمه كاتصال مباشر لعمليات الـ schema لو بيئة النشر موفراه.
- `VITE_API_URL`: اختياري كعنوان أساسي للـ API من الواجهة، وأي متغير `VITE_*` بيبقى ظاهر للمتصفح؛ ما تحطش فيه سر.

ما تخمّنش أسماء متغيرات جديدة، وما تعرضش رابط قاعدة البيانات أو التوكن أو الباسورد كامل في تقرير.

### صفحات الواجهة والـ API

| المسار | الصفحة/الوظيفة |
|---|---|
| `/` | الصفحة الرئيسية |
| `/services` | كتالوج الخدمات |
| `/login` | تسجيل الدخول |
| `/dashboard` | الداشبورد، وبيحتاج توكن محفوظ |
| `GET /api/v1/services` | قائمة الخدمات مع بحث وتقسيم صفحات |
| `GET /api/v1/providers` | مقدمي الخدمة المتحقق منهم |
| `POST /api/v1/auth/login` | تسجيل الدخول وإرجاع access token |
| `POST /api/v1/auth/register` | تسجيل عميل من ناحية الـ API |
| `POST /api/v1/bookings` | إنشاء حجز بعد التحقق من الدخول |
| `GET /api/v1/bookings` | عرض الحجوزات اللي المستخدم مسموحله يشوفها |
| `GET /api/v1/admin/dashboard` | إحصائيات للمسؤول فقط |

الصفحة الرئيسية بتستخدم بيانات خدمات ثابتة من `src/data/services.ts`، لكن كتالوج الخدمات بيجيب البيانات من الـ API. ما تفترضش إن الاتنين نفس مصدر البيانات.

### مثال: استدعاء API من الواجهة

```ts
const result = await api<{
  data: Array<{ id: string; status: string }>
}>('/api/v1/bookings')

console.log(result.data)
```

استخدم دالة `api<T>()` بدل ما تعمل `fetch` مختلف في كل مكون، وحدد نوع الـ response، واتعامل بوضوح مع التحميل والخطأ والنتيجة الفاضية.

### تسجيل الدخول والصلاحيات

- الباسورد بيتخزن كـ hash باستخدام `bcryptjs`، مش كنص صريح.
- تسجيل الدخول بيرجع JWT مدته 15 دقيقة.
- الواجهة بتحفظه تحت `khedma_token` وبتبعته في هيدر `Authorization`.
- middleware اسمه `authenticate` بيتأكد من التوكن وبيحط معلومات المستخدم في الطلب.
- `authorize(...)` بيتأكد من الدور: `USER` أو `STAFF` أو `ADMIN`.
- بعض الـ routes بتحتاج كمان تحقق إن السجل يخص المستخدم نفسه.

وجود توكن صحيح مش معناه إن المستخدم مسموحله يشوف حجوزات غيره. حافظ على تحقق الصلاحية والملكية الاتنين.

### Prisma والـ migrations

أوامر الداتابيز بتتعمل من فولدر `server`:

```powershell
npm run db:generate
npm run db:migrate
npm run db:seed
```

`db:migrate` بيشغّل `prisma migrate dev`، يعني استخدمه على قاعدة تطوير مناسبة، مش production. قبل أي تعديل:

1. راجع schema السيرفر والنسخة اللي في جذر المشروع والـ migrations الموجودة.
2. خلّي نسخ الـ schema متوافقة لما يكون التغيير محتاج كده.
3. أنشئ وراجع migration على قاعدة محلية/تطوير قابلة للاسترجاع.
4. شغّل build والاختبارات المطلوبة.
5. خُد موافقة بشرية صريحة قبل أي تطبيق على production.

وجود ملف migration في Git مش دليل إنه اتطبق على أي قاعدة.

### Socket.IO

الـ API بيبعت أحداث زي:

- `booking-created`
- `booking-updated`
- `message-created`

راجع كود الواجهة قبل ما تفترض إنها مشتركة في حدث معين. أي تغيير في الـ realtime لازم يراجع اسم الحدث والـ payload واشتراك العميل وصلاحية دخول الـ rooms. ما تبعتش بيانات حجز أو رسالة لغرفة من غير ما تتأكد مين يقدر يدخلها.

### الاختبارات والبناء

من جذر المشروع:

```powershell
npm run lint
npm run build
npm run api:build
npm run api:test
```

`api:test` بيستخدم قاعدة البيانات اللي متظبطة، وفيه اختبار تسجيل عميل بيضيف سجل. شغّله على قاعدة اختبار/تطوير مخصصة فقط، وماتشغلوش على الإنتاج. لو مفيش قاعدة آمنة، اذكر إن الاختبار اتخطى والسبب.

### النشر والمساهمات

Vercel بيشغّل `npm run build`، وبيقدّم `dist`، وبيحوّل `/api/*` لـ `api/index.ts` اللي بيصدّر نفس Express app.

قبل التغيير: افهم السلوك الحالي، راجع الاختبارات القريبة، عدّل بأضيق نطاق، حافظ على الصلاحيات والـ API contracts، أضف test مركز، وشغّل أوامر التحقق المناسبة. راجع الـ diff وما تسيبش ملفات `.env` أو بيانات سرية في الكوميت.

أي نشر production أو migration أو عملية مدمرة محتاجة موافقة بشرية واضحة. ما نعدّلش بيانات الإنتاج.

### حاجات لسه مش متوصلة بالكامل

- مفيش بوابة دفع أو Stripe integration، رغم وجود موديل `Payment`.
- مفيش إعداد Figma أو design-token source في المشروع.
- فيه API للتسجيل، لكن الواجهة المفحوصة حاليًا فيها صفحة دخول ومفيهاش تدفق تسجيل عميل كامل.
- الرئيسية بتعرض خدمات ثابتة والكتالوج بيستخدم الـ API.
- نسخ Prisma schema مكررة، فلازم تتراجع مع بعض وقت تعديل الداتا.
- اختبارات الـ API محتاجة قاعدة مخصصة وممكن تضيف بيانات.
- مفيش formatter script متظبط في المشروع.

حدّث الدليل ده لما بنية المشروع أو التدفقات الفعلية تتغير.

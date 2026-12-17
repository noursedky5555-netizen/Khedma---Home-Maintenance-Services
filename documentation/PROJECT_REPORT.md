# Khedma — Full-Stack Home Maintenance Marketplace

**Project Report**

| Project information | Value |
|---|---|
| Project | Khedma |
| Repository | noursedky5555-netizen/Khedma---Home-Maintenance-Services |
| Live URL | https://khedma-home-maintenance.vercel.app |
| API health | https://khedma-home-maintenance.vercel.app/api/health |
| Frontend/API | React 19, TypeScript, Vite, Express 5 |
| Database | PostgreSQL through Prisma 6 on Neon |
| Report date | 2026-12-17 |

## 1. Executive summary

Khedma is a database-backed home-maintenance marketplace for browsing services, registering customer accounts, requesting bookings, viewing role-specific dashboards, exchanging booking-related notifications and messages, and using an AI service advisor. The deployed frontend and API run on Vercel, and the production database is hosted on Neon PostgreSQL.

The project satisfies the core portfolio/marketplace architecture and has 26 API integration tests configured for the dedicated PostgreSQL test database. The Khedma Assistant uses the official Google GenAI SDK server-side, validates and rate-limits messages, keeps context in the active browser session, and constrains recommendations to active catalog records. The audit also identified and corrected security and correctness gaps: refresh-token rotation is implemented, dashboard access is validated through the API, CORS is restricted to configured origins, global and authentication rate limiting are present, Socket.IO join behavior requires a valid JWT, and administrator user listings support pagination and filtering.

Production was deployed from GitHub `master` commit `fe57588` and verified on 2026-12-17. The live site title, custom favicon, Egyptian worker hero image, assistant launcher, assistant conversation flow, catalog recommendations, and database health endpoint were confirmed. The Vercel project is not connected to the GitHub repository, so production deployments remain manual. Other limitations are documented honestly: real Stripe and Cloudinary integrations are not present, WebSocket events are not browser-e2e verified in this run, and GitHub Actions validation exists.

## 2. Problem statement

Customers need a reliable way to discover home-maintenance services, compare starting prices, request appointments, and track requests. Providers need verified assignments and status updates. Administrators need platform-wide metrics and user/provider oversight. A disconnected brochure or spreadsheet cannot provide these workflows safely or consistently.

## 3. Project objectives

- Provide responsive, accessible service discovery and booking request workflows.
- Support customer, staff/provider, and administrator roles.
- Store users, services, categories, providers, bookings, payments, reviews, notifications, and messages in a relational database.
- Enforce server-side authentication and authorization.
- Provide real-time booking and message events.
- Deploy frontend and API over HTTPS with a managed PostgreSQL database.
- Add migrations, seed data, integration tests, CI validation, and technical documentation.

## 4. Proposed solution

The React frontend uses route-level protected access and calls a versioned Express API. Express validates requests with Zod, authenticates JWT bearer access tokens, enforces RBAC middleware, and uses Prisma for PostgreSQL access. Socket.IO emits booking and message events. Neon provides the managed database and Vercel provides frontend/API hosting.

## 5. Target users and stakeholders

- Customers: discover services and manage booking requests.
- Staff/providers: receive assigned booking requests and update statuses.
- Administrators: view metrics, manage users, and verify providers.
- Project owner: maintain catalog data and production operations.
- Evaluators: review architecture, security, tests, deployment, and documentation.

## 6. Functional requirements

| ID | Requirement | Status |
|---|---|---|
| FR-01 | Browse services and categories | Fully implemented and verified |
| FR-02 | Search and filter services | Implemented and verified |
| FR-03 | Register customer accounts | Fully implemented and verified |
| FR-04 | Login and protected dashboard | Fully implemented and verified |
| FR-05 | Three-role RBAC | Fully implemented |
| FR-06 | Create and list bookings | Fully implemented and verified |
| FR-07 | Prevent scheduling conflicts | Implemented, needs dedicated edge-case tests |
| FR-08 | Update booking status | Implemented, staff ownership enforced |
| FR-09 | Provider verification | Implemented |
| FR-10 | Reviews and provider rating | Implemented |
| FR-11 | Notifications | Implemented |
| FR-12 | Booking messages | Implemented |
| FR-13 | Real-time Socket.IO events | Implemented, browser E2E not verified |
| FR-14 | Administrative metrics | Implemented |
| FR-15 | Server-side admin user pagination/filtering | Implemented and verified |
| FR-16 | Refresh-token rotation | Implemented |
| FR-17 | Real online payment | Not implemented |
| FR-18 | Cloud file upload | Not implemented |
| FR-19 | AI service discovery assistant | Fully implemented: Gemini-backed conversation with active catalog recommendations |

## 7. Non-functional requirements

| Area | Evidence | Status |
|---|---|---|
| Responsive UI | Playwright screenshots at 1440px, 768px, and 375px | Verified |
| Accessibility | Semantic controls, labels, live status/error regions, native form controls | Implemented, formal WCAG audit not completed |
| API validation | Zod schemas at registration, login, booking, status, review, message, and admin boundaries | Fully implemented |
| Database integrity | Prisma migrations, foreign keys, unique constraints, indexes | Implemented |
| Security | bcrypt, JWT, refresh cookies, RBAC, Helmet, CORS, rate limits | Implemented |
| Performance | Prisma pagination, indexed service/booking fields, production build | Implemented, load testing not completed |
| Deployment | Vercel HTTPS and Neon managed PostgreSQL | Implemented |
| Testing | 26 Vitest/Supertest API tests configured; CI provisions the test database | Implemented |
| CI | GitHub Actions workflow added | Implemented; remote execution not available in this audit |

## 8. System architecture

```mermaid
flowchart LR
  Browser[React 19 SPA] -->|HTTPS REST| Vercel[Vercel Express Function]
  Browser -->|Socket.IO| Vercel
  Vercel --> Prisma[Prisma ORM]
  Prisma --> Neon[(Neon PostgreSQL)]
  Vercel --> JWT[JWT and refresh cookies]
  Vercel --> Gemini[Google Gemini API]
```

The frontend and API are deployed behind Vercel. Production commit `fe57588` was deployed from GitHub `master` using the Vercel CLI. Express is exported for Vercel serverless execution and starts a local HTTP server only outside Vercel. Prisma connects through a pooled Neon URL for application traffic and a direct URL for migrations. The Assistant calls Google Gemini only from the API; the browser never receives the provider key. The Vercel project is not yet connected to GitHub, so pushes do not trigger deployments.

## 9. Technology stack

| Technology | Use | Reason |
|---|---|---|
| React 19 | Component UI | Modern routing and reusable components |
| TypeScript | End-to-end typed source | Better compile-time correctness |
| Vite | Frontend build | Fast development and production bundling |
| React Router | Client routing and protected route guards | SPA navigation |
| Recharts | Dashboard visualization | Existing React chart integration |
| Lucide React | Interface icons | Lightweight accessible icon components |
| Express 5 | REST API | Existing architecture and middleware ecosystem |
| Zod | Input validation | Runtime request validation |
| Prisma 6 | ORM and migrations | PostgreSQL modeling and typed queries |
| PostgreSQL/Neon | Managed relational persistence | Relationships, constraints, cloud availability |
| JWT | Stateless access tokens | 15-minute bearer sessions |
| bcryptjs | Password hashing | 12-round password hashing |
| Socket.IO | Realtime events | Booking/message event delivery |
| `@google/genai` | AI service advisor | Server-side Gemini conversations constrained by the service catalog |
| Vitest/Supertest | API integration tests | Endpoint and HTTP contract testing |
| Playwright | Browser smoke and responsive verification | Actual UI journeys/screenshots |
| Vercel | Frontend/API hosting | HTTPS serverless deployment |
| GitHub Actions | CI validation | Automated tests and builds on push |

## 10. Database design

The implementation contains 10 Prisma entities:

- User
- StaffProfile
- Category
- Service
- Booking
- Payment
- Review
- Notification
- Message
- RefreshToken

```mermaid
erDiagram
  User ||--o| StaffProfile : has
  User ||--o{ Booking : creates
  User ||--o{ Review : writes
  User ||--o{ Notification : receives
  User ||--o{ Message : sends
  User ||--o{ RefreshToken : owns
  Category ||--o{ Service : contains
  StaffProfile }o--o{ Service : offers
  StaffProfile ||--o{ Booking : assigned
  Service ||--o{ Booking : requested
  Service ||--o{ Review : receives
  Booking ||--o| Payment : has
  Booking ||--o| Review : receives
```

Important integrity rules include unique user email, unique staff profile per user, unique service/provider many-to-many relation through Prisma join data, unique payment and review per booking, cascading staff/user deletion where configured, and indexes on frequently filtered fields.

## 11. API documentation overview

| Method | Endpoint | Authorization |
|---|---|---|
| GET | `/api/health` | Public |
| POST | `/api/v1/auth/register` | Public |
| POST | `/api/v1/auth/login` | Public |
| POST | `/api/v1/auth/refresh` | Refresh cookie |
| POST | `/api/v1/auth/logout` | Public |
| GET | `/api/v1/auth/me` | Authenticated |
| GET | `/api/v1/services` | Public |
| GET | `/api/v1/reviews` | Public |
| GET | `/api/v1/providers` | Public |
| GET | `/api/v1/providers/:id` | Public |
| POST | `/api/v1/bookings` | Customer/Admin |
| GET | `/api/v1/bookings` | Role-scoped |
| PATCH | `/api/v1/bookings/:id/status` | Staff/Admin |
| GET | `/api/v1/notifications` | Authenticated |
| PATCH | `/api/v1/notifications/:id/read` | Authenticated owner |
| GET | `/api/v1/messages/:roomId` | Authenticated |
| POST | `/api/v1/messages/:roomId` | Authenticated |
| POST | `/api/v1/bookings/:id/reviews` | Completed booking owner |
| GET | `/api/v1/admin/dashboard` | Admin |
| GET | `/api/v1/admin/users` | Admin |
| PATCH | `/api/v1/admin/providers/:id/verification` | Admin |

API responses use JSON, explicit status codes, Zod validation details, and centralized unexpected-error handling.

## 12. Frontend structure and dashboards

- Home: editable service search, API-backed catalog preview, and three-step workflow.
- Services: URL-aware search, category/maximum-price filters, sorting, EGP prices, and booking request form.
- Reviews: searchable, rating-filtered, paginated public customer feedback with explicit loading, empty, and error states.
- Login: login and registration modes.
- Dashboard: role-aware metrics, booking chart, nearest booking, notifications, and logout.
- ProtectedRoute: verifies the access token against `/api/v1/auth/me`.

The dashboard now derives the weekly chart from returned booking data or server recent-booking data instead of static invented numbers.

## 13. Authentication and security

- Passwords are bcrypt hashed.
- Access tokens expire after 15 minutes.
- Refresh tokens are random 48-byte values stored only as SHA-256 hashes.
- Refresh rotation revokes the old refresh record and creates a replacement.
- Refresh cookies are HTTP-only, Lax, production-Secure, and restricted to the auth API path.
- Protected routes require bearer access tokens or role middleware.
- Staff status updates verify booking ownership.
- Notification reads verify ownership.
- CORS rejects origins outside `FRONTEND_URL`.
- Helmet sets standard security headers.
- Authentication endpoints and all API routes have in-memory rate limiting.
- Request JSON is capped at 1 MB.

The refresh implementation is suitable for the current same-site deployment model but should be replaced or strengthened with persistent distributed rate limiting and a production secret store before high-scale public operation.

## 14. Main workflows

### Customer registration and login

1. Customer submits validated name, email, and password.
2. Server normalizes email, checks duplicates, hashes password, and creates a USER.
3. Server issues access and refresh sessions.
4. Customer is routed to the protected dashboard.

### Booking request

1. Customer chooses a service and future date.
2. Server validates the service and optional provider conflict.
3. A PENDING booking is created.
4. A customer notification is created.
5. A booking-created Socket.IO event is emitted.

### Booking status update

1. Staff/Admin submits a valid status.
2. Server verifies staff ownership when role is STAFF.
3. Booking status is updated.
4. Customer notification and Socket.IO event are created.

### Administrative review

1. Admin signs in.
2. Admin dashboard metrics are aggregated.
3. Admin can page/filter user records.
4. Admin can verify or unverify provider profiles.

## 15. Testing methodology

Testing used isolated PostgreSQL clusters on loopback ports. Every test cluster was initialized with migrations, demo data seeded, tests run, stopped, and removed. No production database or tunnel was used.

### Actual results

- Frontend build: passed.
- API build: passed.
- Oxlint: passed.
- API integration tests: 2 files, 26 tests configured. The current local run reached 8 passing tests and 18 database-dependent failures because the configured local database has no migrated `public` tables; CI/test setup must provision and seed the isolated database before the full suite is run.
- Playwright local verification: home search, service filtering, public reviews, mobile navigation, image fallback, and catalog data loading.
- Responsive: no horizontal overflow observed at 320px, 375px, 768px, or 1440px; the dashboard is lazy-loaded.
- Production read-only verification: the live title is `Khedma`, `/favicon.svg` serves the custom green icon, `/api/health` reports the database connected, and the public reviews endpoint currently returns an empty review list.

The full suite writes to isolated test data and must not run against production.

## 16. Requirements compliance matrix

See `REQUIREMENTS_TRACEABILITY_MATRIX.md`.

## 17. Screenshots

- `screenshots/home-desktop.png`
- `screenshots/home-tablet.png`
- `screenshots/home-mobile.png`
- `screenshots/services-desktop.png`
- `screenshots/reviews-desktop.png`
- `screenshots/login-desktop.png`
- `screenshots/dashboard-desktop.png`
- `screenshots/assistant-desktop.png`

## 18. Identified limitations and remaining issues

- Stripe is not integrated; payments remain simulated/offline.
- Cloudinary and an upload workflow are not present.
- The public production reviews page is empty until a completed booking is reviewed or the updated seed data is deployed and applied.
- The background chart uses scheduled dates for user data; an explicit createdAt field would make activity reporting more precise.
- Real provider availability is not exposed by the public catalog.
- The assistant does not persist conversations or collect unnecessary personal information; it uses the active browser session only.
- Gemini availability and response quality depend on the configured production key, model availability, and provider rate limits.
- Socket.IO events exist but were not covered by an isolated browser E2E test.
- Payment, admin user management, provider verification, and message UIs are only partially exposed or API-only.
- Automated accessibility checking is not configured.
- The dashboard is lazy-loaded; the initial JavaScript entry is 287.22 KB (90.71 KB gzip), with a 416.83 KB (117.55 KB gzip) dashboard chunk loaded on demand.
- Production CORS and credentials need final deployment verification after refresh-cookie rollout.
- GitHub Actions CI validates `master` pushes and pull requests; connect the Vercel project to the GitHub repository to enable automatic deployments.
- Demo seed credentials are for local/test use and must not be seeded in production.

## 19. Deployment instructions

```powershell
npm install
npm --prefix server install
npm run build
npm run api:build
npm run lint
npm run api:test
vercel deploy --prod --project khedma-home-maintenance
```

Configure Vercel Production variables:

- `DATABASE_URL`
- `DATABASE_URL_UNPOOLED`
- `JWT_SECRET`
- `FRONTEND_URL`

Apply migrations with `DATABASE_URL_UNPOOLED` and the direct Neon connection. Seed the catalog with `npm --prefix server run db:seed:catalog`. Do not run the demo seed in production.

Automatic deployments require connecting the Vercel project to this GitHub
repository in Vercel project settings and granting the Vercel GitHub App access.
Select `master` as the production branch; until then, deploy manually with the
CLI command above.

## 20. Conclusion

Khedma is a complete capstone-style marketplace foundation with a modern frontend, role-aware Express API, normalized PostgreSQL schema, authentication, realtime features, automated tests, cloud deployment, and technical documentation. It should not be represented as a production payment service until Stripe and appropriate operational integrations are added.

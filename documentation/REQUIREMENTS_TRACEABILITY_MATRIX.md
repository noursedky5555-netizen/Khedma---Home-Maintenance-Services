# Khedma Requirements Traceability Matrix

## Source

The matrix traces the attached `Web Programming Semester Project Specification and Rubric.pdf` to implemented code and actual verification evidence.

| Requirement | Classification | Evidence | Remaining action |
|---|---|---|---|
| Component-based React architecture | Fully implemented and verified | `src/`, React Router, reusable components | None |
| Protected route guard | Fully implemented and verified | `src/components/ProtectedRoute.tsx`, `/auth/me` | None |
| Responsive desktop/tablet/mobile | Fully implemented and verified | CSS breakpoints; 320/375/768/1440 Playwright checks show no horizontal overflow | Formal visual regression not configured |
| WCAG 2.1 AA intent | Implemented but needs improvement | Semantic labels, visible focus, live errors | Run formal automated/manual WCAG audit |
| Interactive dashboard | Fully implemented and verified | Recharts and role metrics | Add real provider/user data pages as UI |
| Server-side pagination | Implemented | Services and admin users endpoints | Add UI pagination controls |
| Multi-criteria filtering | Fully implemented and verified | Service search, category, maximum price, sorting, and review rating/search filters | None |
| REST API with `/api/v1` | Fully implemented | Versioned Express routes | None |
| Centralized error handling | Implemented | Final Express error middleware | Add structured logging |
| JWT with refresh rotation | Implemented | HTTP-only refresh cookie and hash storage | Rotate distributed deployment secrets normally |
| Three user roles | Fully implemented | `Role.USER`, `Role.STAFF`, `Role.ADMIN` | None |
| Backend RBAC | Fully implemented and verified | Middleware in `server/src/index.ts` | Add dedicated negative staff-role tests |
| Realtime notifications/chat | Fully implemented | Socket.IO events and message routes | Browser E2E for socket events |
| Cloud upload | Not implemented | No upload flow or Cloudinary SDK | Add only if the rubric project demands media uploads |
| Payment integration | Not implemented | Payment model only; offline/simulated UI | Stripe integration if real payments are required |
| 6–8+ database entities | Fully implemented | 10 Prisma models | None |
| Relational constraints | Fully implemented | Prisma foreign keys and unique relations | None |
| Migrations | Fully implemented | Three migration directories | Apply future schema changes normally |
| Seed scripts | Fully implemented | Catalog and demo seed | Keep demo seed out of production |
| Strategic indexes | Implemented | Service, booking, notification, message, review indexes | Run EXPLAIN for real workloads |
| OWASP-oriented protections | Implemented but needs improvement | Prisma, Zod, bcrypt, JWT, Helmet, CORS, rate limit | Add CSP policy tuning and security headers audit |
| API rate limiting | Implemented | General and auth in-memory limits | Use Redis/distributed limiter for scaling |
| Secrets outside Git | Implemented | `.env*` ignored and Vercel variables | Verify no secret history |
| 15+ automated tests | Fully implemented | 26 API tests are configured; CI provisions PostgreSQL for execution | Add frontend component tests |
| AI service discovery | Fully implemented and verified | `AssistantCharacter`, `POST /api/v1/assistant/messages`, Gemini server integration, and active service catalog recommendations | Add dedicated browser regression coverage for Arabic and provider outages |
| GitHub repository | Unable to verify balance/branches | Repository exists; local history inspected | Verify collaborator/PR/branch evidence |
| Live HTTPS frontend/API | Fully implemented and verified after latest deployment | Vercel URL serves the Khedma title and custom favicon; `/api/health` reports connected database | Verify after future deployments |
| Managed cloud database | Fully implemented | Neon project | No production mutation in this audit |
| Automated CI/CD | Partially implemented | GitHub Actions validation workflow | Connect GitHub push-to-Vercel deployment |
| README and live URL | Fully implemented | README and DEPLOYMENT.md | Add latest architecture diagrams/test credentials |
| Final technical report | Fully implemented | `PROJECT_REPORT.md` and generated PDF/DOCX | None |
| Final presentation | Fully implemented | `KHEDMA_PROJECT_PRESENTATION.pptx`, 19 slides | None |

## Rubric estimate

This is an evidence-based implementation estimate, not an instructor grade:

| Criterion | Evidence state | Likely range |
|---|---|---|
| System design and documentation | Strong schema/API/report; wireframes not clearly supplied | Satisfactory to exemplary |
| Frontend engineering and UI/UX | Responsive, role routes, dashboard, screenshots; bundle warning remains | Satisfactory to exemplary |
| Backend/API/database depth | Normalized database, RBAC, pagination/filtering, 26 tests, catalog-constrained AI endpoint | Satisfactory to exemplary |
| Advanced features | Realtime Socket.IO and refresh rotation; no cloud media/payment | Satisfactory/partially complete |
| Security and RBAC | Server-side RBAC and hardened auth; distributed rate limit absent | Satisfactory |
| Deployment/DevOps | Live Vercel/Neon, manual/CLI deployment; CI added | Satisfactory |
| Testing/Git/oral | 26 tests and CI; Git balance/defense cannot be inferred | Satisfactory |

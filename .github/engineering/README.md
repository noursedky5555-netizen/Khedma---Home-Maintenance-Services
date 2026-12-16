# Engineering workspace

This folder is the neutral, human-facing index for Khedma's development conventions and Copilot-assisted workflows. Copilot discovery requires the files themselves to remain in its standard workspace locations; the role definitions, skills, hooks, and MCP configuration are therefore stored under `.github/` and in the root `.mcp.json`.

## Technology inventory

- Frontend: React 19, TypeScript, Vite, React Router, Lucide, and Recharts.
- Backend: Express 5, TypeScript, Zod, JWT/bcryptjs, and Socket.IO.
- Database: PostgreSQL with Prisma 6; migrations are under `server/prisma/migrations`.
- Deployment: Vercel frontend build and `/api/*` rewrite to the Express app.
- Payments: only a generic Prisma `Payment` model exists; no provider integration was found.
- Design: no Figma project or integration was found.

## Custom agents

Open the Agents picker in VS Code and select the role matching the task:

| Agent | Best for |
|---|---|
| [Software Architect](../agents/software-architect.agent.md) | Architecture analysis and scoped implementation plans |
| [Frontend Developer](../agents/frontend-developer.agent.md) | React, TypeScript, CSS, and browser-facing behavior |
| [Backend Developer](../agents/backend-developer.agent.md) | Express routes, auth, validation, and realtime API work |
| [Database Engineer](../agents/database-engineer.agent.md) | PostgreSQL, Prisma models, indexes, and migrations |
| [UI/UX Designer](../agents/ui-ux-designer.agent.md) | Visual hierarchy, interaction flow, and design critique |
| [Security Auditor](../agents/security-auditor.agent.md) | Read-only, defensive code/configuration reviews |
| [QA and Test Engineer](../agents/qa-test-engineer.agent.md) | Regression tests and safe test execution |
| [Performance Optimizer](../agents/performance-optimizer.agent.md) | Evidence-based frontend/API/database optimization |
| [Code Reviewer](../agents/code-reviewer.agent.md) | Read-only review of a diff and nearby code |

Agents provide focused instructions; they do not replace human review, tool approvals, or repository checks.

## Agent Skills

Skills are available automatically when relevant and can also be invoked from the chat slash-command picker:

| Skill | Use for |
|---|---|
| [Professional frontend design](../skills/professional-frontend-design/SKILL.md) | Polished layouts and UI hierarchy |
| [Responsive development](../skills/responsive-development/SKILL.md) | Mobile/tablet/desktop layouts |
| [Accessibility](../skills/accessibility/SKILL.md) | Semantics, keyboard, screen readers, and contrast |
| [Systematic debugging](../skills/systematic-debugging/SKILL.md) | Evidence-led defect diagnosis |
| [Test-driven development](../skills/test-driven-development/SKILL.md) | Red/green regression workflow |
| [Security reviews](../skills/security-reviews/SKILL.md) | Defensive, read-only security assessment |
| [API development](../skills/api-development/SKILL.md) | Express endpoint and contract changes |
| [Database optimization](../skills/database-optimization/SKILL.md) | Prisma/PostgreSQL query and index work |
| [Performance optimization](../skills/performance-optimization/SKILL.md) | Measured performance improvements |
| [Browser automation](../skills/browser-automation/SKILL.md) | Playwright browser-flow verification |

## MCP servers and manual setup

The root `.mcp.json` uses Copilot's portable workspace `mcpServers` format:

- **Playwright** — starts through `npx`; Node.js 18+ and network access to download the package/browser are required.
- **GitHub** — hosted GitHub MCP endpoint; sign in with GitHub in VS Code and approve the server/tool access when prompted. Access depends on your GitHub account and organization policy.
- **Context7** — hosted documentation server; normally no credential is needed, but network/service limits apply.
- **PostgreSQL** — uses the existing `DATABASE_URL` process environment variable and the PostgreSQL server's read-only query interface. VS Code must inherit that variable; the MCP server does not read `server/.env`. Configure it only with a local/development connection and preferably a read-only database role. Do not point it at production.

No Figma server is configured because no Figma use was found. No Stripe server is configured: the schema has a provider-neutral payment record, but no Stripe dependency, API, webhook, or credentials. Add either integration only when the project adopts it.

VS Code's MCP workspace-root `.mcp.json` support is experimental in the documented setup and may need enabling in the MCP Servers customization UI. Review each publisher and trust prompt before starting a server. MCP tools can read data or communicate outside the repository; do not submit secrets, private user data, or sensitive source to them.

## Hooks and guardrails

- `.github/hooks/security-guard.json` runs a pre-tool guard that denies requests referencing common local secret/credential file paths. It is a safety net, not a security boundary.
- The same guard asks for human approval before recognized database writes, external-resource mutations, migrations, deployment, restore, force-push, or production commands. Keep explicit human review in place; pattern checks cannot identify every production operation.
- `.github/hooks/quality-gates.json` runs lint, frontend build, API build, then API integration tests at agent turn completion. API tests run only when the existing `DATABASE_URL` resolves to loopback; otherwise the hook blocks completion and asks for a dedicated local/test database. Never use production or a production tunnel.
- The project has no formatter configured. The quality gate runs the existing Oxlint check; contributors should preserve nearby formatting rather than adding an unrequested formatter dependency.
- Hooks require an enabled Copilot harness, workspace trust, and Node.js. Review the hook scripts before enabling them; organization policy may disable hooks.
- Destructive operations, data migrations, and production changes always require explicit human approval. These hooks do not authorize any such action.

## Validation commands

Run from the repository root:

```powershell
npm run lint
npm run build
npm run api:build
npm run api:test
```

The API tests may create records, so use a dedicated local/test database. Do not run them against production. See [the project Copilot instructions](../copilot-instructions.md) for the full contribution and safety rules.

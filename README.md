# Khedma

Khedma is a full-stack home maintenance marketplace for booking vetted cleaning, repair, plumbing, electrical and handyman services.

## Stack

- React 19, TypeScript and Vite
- Express API with JWT authentication and role-based access control
- Prisma with PostgreSQL
- Socket.IO real-time booking events
- Google Gemini-powered service assistant with catalog-backed recommendations
- Vitest and Supertest

## Team documentation

See the [bilingual team guide](docs/TEAM_GUIDE.md) for the editable Markdown source or download the [PDF version](docs/TEAM_GUIDE.pdf). It covers architecture, setup, API and database workflows, testing, deployment, code examples, and the Egyptian Arabic walkthrough.

## Local development

```powershell
npm install
npm run dev
```

In a second terminal:

```powershell
cd server
npm install
copy .env.example .env
npm run dev
```

The frontend runs at `http://localhost:5173` and the API at `http://localhost:4000`.

## Demo accounts

All demo accounts use `password123`.

| Role | Email |
|---|---|
| User | user@khedma.demo |
| Staff | provider@khedma.demo |
| Admin | admin@khedma.demo |

## Database

Configure `server/.env` with PostgreSQL connection strings and a private `GEMINI_API_KEY` (the optional `GEMINI_MODEL` defaults to `gemini-3.5-flash-lite`). Generate and apply the schema:

```powershell
cd server
npm run db:generate
npm run db:migrate
npm run db:seed
```

## Validation

```powershell
npm run build
npm run api:build
npm run api:test
```

Health check: `GET http://localhost:4000/api/health`

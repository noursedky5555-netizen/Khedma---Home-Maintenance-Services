# Deployment

## Live services

- Frontend and API: https://khedma-home-maintenance.vercel.app
- API/database check: https://khedma-home-maintenance.vercel.app/api/health
- Vercel project: `khedma-home-maintenance`
- Neon project: `khedma-prod` (`aws-eu-central-1`)

The production API uses the pooled Neon URL for application requests. Keep the
direct URL for Prisma migrations. Configure these Vercel Production variables:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Pooled Neon connection string for app traffic |
| `DATABASE_URL_UNPOOLED` | Direct Neon connection string for Prisma migrations |
| `JWT_SECRET` | Random, private signing secret |
| `FRONTEND_URL` | Production site URL |
| `GEMINI_API_KEY` | Private Google Gemini API key for the Khedma Assistant |
| `GEMINI_MODEL` | Optional Gemini model override; defaults to `gemini-3.5-flash-lite` |

Never commit connection strings or JWT secrets. Keep preview environments
separate from production credentials.

## Migrations and catalog

Apply committed Prisma migrations with the direct connection configured as
`DATABASE_URL_UNPOOLED`:

```powershell
npx prisma migrate deploy --schema .\server\prisma\schema.prisma
```

The production database was initialized with these migrations and seeded with
catalog records only. The EGP prices are illustrative starting estimates; have
the platform owner verify them before accepting real customers. To add the
catalog to another database, configure its connection variables and run:

```powershell
npm --prefix server run db:seed:catalog
```

The standard demo seed (`db:seed`) creates accounts with a known demo password
and is for local development only. Do not run it in production.

## Deploying

From the repository root, use the authenticated Vercel CLI:

```powershell
vercel deploy --prod --project khedma-home-maintenance
```

The production site was deployed from GitHub `master` commit `fe57588` on
2026-12-17. The site title, custom favicon, and `GET /api/health` were verified
after deployment. The assistant launcher, Gemini-backed reply, and service recommendation card were also verified in production.

The Vercel project is not connected to its GitHub repository, so pushes do not
deploy automatically. To enable automatic deployments, open the Vercel project
settings, connect
`noursedky5555-netizen/Khedma---Home-Maintenance-Services`, grant the Vercel
GitHub App access to the repository if prompted, and verify that `master` is the
production branch. Until then, production releases require the CLI command
above. Verify the site and `GET /api/health` after each deployment.

## Payments and uploads

Payments remain offline/simulated; no Stripe account or credentials are
configured. The current app has no user-upload flow, so Cloudinary is not
required. Do not collect card details or treat a simulated payment as a real
transaction.

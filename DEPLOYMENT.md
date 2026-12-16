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

After deployment, verify the site and `GET /api/health`. Git-based automatic
deployments are not connected; production deployments currently require the
CLI command above.

## Payments and uploads

Payments remain offline/simulated; no Stripe account or credentials are
configured. The current app has no user-upload flow, so Cloudinary is not
required. Do not collect card details or treat a simulated payment as a real
transaction.

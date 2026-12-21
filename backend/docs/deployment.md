# Deployment

## Docker Compose

The repository-root `docker-compose.yml` runs PostgreSQL, a one-shot Prisma migration job, the
NestJS API, and the built frontend behind Nginx. The database is not published to the host.

```bash
cp .env.example .env
# Replace the placeholder secrets; use URL-safe hex for POSTGRES_PASSWORD.
docker compose up --build -d
docker compose ps
```

The frontend is available at `http://localhost:8080` by default. For a public deployment, set
`FRONTEND_PORT` and `CORS_ORIGIN` to match your host, terminate TLS at a trusted reverse proxy, and
use HTTPS so the refresh-token cookie is sent securely. Keep `.env` out of source control and use
your hosting provider's secret manager instead of committing production secrets.

Migrations run before the API starts. PostgreSQL data persists in the `nexora-postgres` volume.
Back up this volume and test restores before production upgrades.

### Prisma Studio

Start the optional Studio service from the repository root after configuring `.env`:

```bash
docker compose --profile tools up --build studio
```

Open `http://localhost:5555`. Studio is only bound to localhost and connects to the same database
as the application. Stop it with `Ctrl+C`.

## Application readiness

Set `VITE_USE_DEMO_AUTH=false` to use database-backed login and registration. Set
`VITE_USE_DEMO_ERP_DATA=false` to use the existing API-backed CRM leads/customers, inventory
products/stock/movements, sales orders/customers, purchase orders, finance trial balance, and HR
employee directory. The UI limits live-mode actions to API operations that are implemented.

Other workflows remain demo-only because the backend does not expose the necessary routes:
lead-stage edits and activities, warehouse management and stock adjustments, sales quotes/invoices
and payments, suppliers/requisitions/goods receipts, finance invoices/expenses/journals, and HR
attendance/leave/payroll. Keep `VITE_USE_DEMO_DATA=true` for those unfinished employee workflows;
demo records and client-side changes are not persisted business data.

The backend exposes `/api/v1/health/live` and `/api/v1/health/ready`. Swagger is available at `/docs`.

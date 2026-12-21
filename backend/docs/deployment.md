# Deployment

## Docker Compose

The repository-root `docker-compose.yml` runs PostgreSQL, a one-shot Prisma migration job, the
NestJS API, and the built frontend behind Nginx. The database is not published to the host.
The API and frontend use the Dockerfiles in their respective directories; PostgreSQL uses the
official `postgres:16-alpine` image.

```bash
cp .env.example .env
# Replace every placeholder before deploying.
docker compose up --build -d
docker compose ps
```

### Environment variables

These variables are required by the production Compose stack:

| Variable | Purpose |
| --- | --- |
| `POSTGRES_DB` | PostgreSQL database name |
| `POSTGRES_USER` | PostgreSQL application user |
| `POSTGRES_PASSWORD` | PostgreSQL password; use URL-safe hex because it is also embedded in `DATABASE_URL` |
| `DATABASE_URL` | Prisma connection string; use the Compose service hostname `db` |
| `JWT_ACCESS_SECRET` | Access-token signing key; at least 32 characters in production |

PostgreSQL applies `POSTGRES_DB`, `POSTGRES_USER`, and `POSTGRES_PASSWORD` only when initializing
an empty data directory. Changing them in `.env` does not update credentials in an existing volume.
For an existing deployment, inspect the actual superuser and rotate its password through an
authenticated PostgreSQL session; never remove the volume to resolve an authentication error.

Optional variables have defaults in `docker-compose.yml`: `FRONTEND_PORT` (`8080`),
`CORS_ORIGIN` (`http://localhost:8080`), `VITE_API_BASE_URL` (`/api/v1`),
`VITE_USE_DEMO_AUTH` (`false`), `VITE_USE_DEMO_ERP_DATA` (`false`), and
`VITE_USE_DEMO_DATA` (`true`). The three `VITE_*` settings are baked into the web image at build
time, so rebuild it after changing them. Demo data is not persisted and should only be enabled when
that behavior is intended. `NODE_ENV`, `PORT`, and `API_PREFIX` are fixed by the Compose service
configuration.

The frontend is available at `http://localhost:8080` by default. For a public deployment, set
`FRONTEND_PORT` and `CORS_ORIGIN` to match your host, terminate TLS at a trusted reverse proxy, and
use HTTPS so the refresh-token cookie is sent securely. Keep `.env` out of source control and use
your hosting provider's secret manager instead of committing production secrets.

Migrations run before the API starts. PostgreSQL data persists in the `nexora-postgres` volume.
Back up this volume and test restores before production upgrades.

### Health and connectivity checks

PostgreSQL uses `pg_isready`; the API image checks `/api/v1/health/ready`, which queries the
database; and the frontend image checks its Nginx root page. The migration job is expected to exit
with status `0` before the API starts. Verify the whole request path with:

```bash
docker compose ps --all
curl --fail http://localhost:8080/api/v1/health/ready
curl --head --fail http://localhost:8080/
```

The readiness request goes through Nginx to the API and performs a database query.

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

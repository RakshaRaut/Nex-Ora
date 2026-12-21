# Nexora ERP Backend

NestJS, Prisma, and PostgreSQL backend for the Nexora ERP platform.

## Run locally

```bash
cd backend
npm install
cp .env.example .env
npx prisma generate
npx prisma migrate dev --name init
npm run start:dev
```

Swagger UI: `http://localhost:3000/docs`

## Docker

```bash
# From the repository root, after configuring .env:
docker compose up --build -d
```

See [docs/deployment.md](docs/deployment.md) for deployment configuration and current application
readiness limitations.

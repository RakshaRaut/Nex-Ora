# Nexora Architecture

Nexora uses a modular NestJS monolith with Prisma and PostgreSQL. Business modules expose thin
REST controllers and contain transaction and authorization logic in services. Organization isolation
is enforced at the service and guard boundaries. Infrastructure integrations are separated from
domain modules so they can be extracted later.

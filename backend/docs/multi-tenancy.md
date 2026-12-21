# Multi-Tenancy

Every organization-owned record has an `organizationId`. Requests require JWT organization context
and an organization membership. The `OrganizationGuard` rejects missing memberships and
cross-organization access. Background jobs must carry organization identifiers and validate access
before processing.

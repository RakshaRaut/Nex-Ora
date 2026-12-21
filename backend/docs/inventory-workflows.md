# Inventory Workflows

Stock adjustments run in serializable Prisma transactions. Negative on-hand balances are rejected.
Every successful stock mutation creates a stock movement. Transfers require positive quantities,
distinct warehouses, and sufficient available stock at the source.

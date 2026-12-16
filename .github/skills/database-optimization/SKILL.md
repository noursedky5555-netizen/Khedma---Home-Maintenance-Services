---
name: database-optimization
description: Improve Khedma Prisma/PostgreSQL query performance and schema efficiency; use when investigating slow queries, indexes, or data access.
---
# Database optimization

1. Identify the slow operation and inspect its Prisma query, schema, existing indexes, and expected data volume.
2. Prefer query-shape improvements and appropriate indexes supported by workload evidence.
3. Use `EXPLAIN`/`EXPLAIN ANALYZE` only with safe, bounded, non-production data; `ANALYZE` executes the query.
4. Keep both Prisma schema copies consistent when relevant and create migrations through the server Prisma workflow.
5. Explain migration lock/table impact, deployment ordering, and rollback limitations.
6. Use read-only database access; never modify production data or apply a production migration without human approval.
7. Verify query/result semantics and run appropriate builds/tests.

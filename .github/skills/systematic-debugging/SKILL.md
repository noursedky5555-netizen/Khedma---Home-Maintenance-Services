---
name: systematic-debugging
description: Diagnose Khedma defects methodically from reproducible evidence; use when behavior, builds, tests, or integrations fail unexpectedly.
---
# Systematic debugging

1. Reproduce the issue and capture the exact error, input, and relevant environment context without exposing secrets.
2. Trace the behavior from the entry point through existing helpers, API contracts, and data access.
3. Compare expected and actual behavior; isolate the smallest failing layer before changing code.
4. Form a testable hypothesis and use the smallest diagnostic or regression test that can confirm it.
5. Fix the root cause with a surgical change; avoid broad catches and success-shaped fallbacks.
6. Run the focused regression test, relevant lint/build commands, and nearby tests when needed.
7. Report verified cause, changed behavior, commands/results, and any unresolved uncertainty.

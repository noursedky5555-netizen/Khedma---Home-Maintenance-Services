---
name: test-driven-development
description: Use a focused red-green-regression workflow for Khedma behavior changes; use when fixing bugs or adding API/UI behavior.
---
# Test-driven development

1. Read the implementation and existing tests; identify externally observable behavior and edge cases.
2. Add the smallest test that demonstrates the missing or incorrect behavior.
3. Run it and verify it fails for the expected reason.
4. Implement the minimal change, preserving established API and UI behavior.
5. Re-run the focused test, then relevant test/build/lint commands.
6. API integration tests may modify their database. Confirm a dedicated local/test database before running; never test against production.
7. Report skipped checks honestly and do not weaken assertions merely to pass.

---
name: browser-automation
description: Verify Khedma browser flows with Playwright MCP; use for UI smoke tests, responsive checks, and user-journey regression verification.
---
# Browser automation

1. Confirm the local frontend/API environment and target URL; do not target production unless a human explicitly approves a non-mutating check.
2. Use Playwright MCP to navigate, inspect, and interact with the app using realistic, non-sensitive test data.
3. Prefer deterministic selectors based on roles, labels, and visible text over implementation details.
4. Verify success, validation/error states, keyboard access, and relevant mobile/desktop layouts.
5. Do not submit real bookings, alter live accounts, or include credentials/personal data in browser prompts or reports.
6. Capture only the minimum evidence needed; summarize exact steps and distinguish browser checks from automated test-suite results.

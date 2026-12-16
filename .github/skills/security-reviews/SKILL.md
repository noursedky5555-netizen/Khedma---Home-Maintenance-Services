---
name: security-reviews
description: Conduct a defensive, evidence-based security review of Khedma code and configuration; use for security assessments or security-sensitive changes.
---
# Security reviews

1. Keep the review read-only and scoped to the supplied code/configuration and its direct call paths.
2. Trace authentication, authorization, validation, sensitive data flow, error handling, and relevant deployment settings.
3. Check how secrets are sourced and ensure no values from local `.env*` files are read into responses or committed.
4. Report only evidence-backed risks with severity, file/line, impact, and practical mitigations.
5. Do not execute exploit payloads, probe external systems, access production data, or make changes during a review.
6. Separate confirmed findings from recommendations and explain unreviewed areas.

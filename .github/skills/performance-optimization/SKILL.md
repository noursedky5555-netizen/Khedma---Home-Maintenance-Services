---
name: performance-optimization
description: Measure and improve Khedma frontend/API/database performance without speculative changes; use when investigating latency, rendering, or bundle growth.
---
# Performance optimization

1. Define the affected user journey and obtain a reproducible baseline.
2. Locate the bottleneck with browser profiling, bundle output, API timings, or safe database query plans.
3. Optimize only the measured hot path; preserve correctness, accessibility, and existing contracts.
4. Avoid premature caching, unbounded concurrency, expensive production probes, or extra dependencies without evidence.
5. Compare the same measurement before and after the change.
6. Run focused regression tests and relevant frontend/API builds; report method, results, and remaining uncertainty.

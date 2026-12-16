---
name: responsive-development
description: Build and verify responsive Khedma layouts across mobile, tablet, and desktop; use for CSS/layout changes or new page components.
---
# Responsive development

1. Inspect existing breakpoints and responsive rules in `src/components/site.css` before adding more.
2. Start from the narrow layout where practical, then add only breakpoints needed by the content.
3. Use flexible grid/flex constraints, fluid sizing, and content-driven wrapping; avoid fixed widths that overflow.
4. Preserve tap target size, readable line length, visible focus, and navigation access on small screens.
5. Check long text, empty/loading states, and the 320px minimum viewport already supported by the app.
6. Use the Playwright MCP when available to inspect the actual page at mobile/tablet/desktop sizes; otherwise state that visual browser checks were not run.
7. Run `npm run lint` and `npm run build`.

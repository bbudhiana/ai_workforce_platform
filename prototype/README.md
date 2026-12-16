# IndoEZ AI Workforce — AI Operations Center (UI prototype)

Interactive front-end prototype of the IndoEZ AI Workforce Dashboard. Navy / Electric Blue / Cyan visual system, slogan **Build Smarter. Grow Faster.**

## Run

```bash
npm install
npm run dev       # local dev server
npm run build     # typecheck + production build
npm run preview   # serve the production build
npm test          # Vitest reducer/logic tests
npm run typecheck
```

## What is real vs. simulated

- **Real (in-browser):** all ten modules, navigation, task/approval/workflow/content/lead actions, agent profiles and direct instructions, command palette (`Ctrl/Cmd + K`), CSV export, localStorage persistence (`indoez-ai-workforce-v1`), reset demo data.
- **Simulated:** every AI agent, task, approval, workflow run, lead, content asset, integration and metric. There is **no backend, login, database, n8n, or OpenAI connection**. Dates use January 2027 as the prototype "today" (Tuesday, 5 January 2027).
- Recommended production stack from the brief (Laravel + PostgreSQL + n8n + OpenAI) is not part of this prototype.

## Key files

- `src/data.ts` — illustrative seed dataset
- `src/logic.ts` — pure reducer and derived metrics (`src/logic.test.ts` covers them)
- `src/store.tsx` — context + localStorage persistence
- `src/pages/*` — the ten modules
- `src/components/*` — shell chrome, drawers, modals, command palette
- `src/App.tsx` — app shell, overlays, toasts, routing state

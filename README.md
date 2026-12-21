# IndoEZ AI Workforce

> **Build Smarter. Grow Faster.**

An AI Operations Center for a founder-led team: five AI employees, a task queue, an approval gate for external actions, automation, CRM, marketing, knowledge base, and analytics — in one dark, real-time workspace.

Built with **Laravel 13**, **Inertia + React 19**, **Tailwind CSS 4**, **MariaDB**, **Reverb** (WebSockets), **OpenAI**, and **n8n**.

![Laravel](https://img.shields.io/badge/Laravel-13-FF2D20?logo=laravel&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![MariaDB](https://img.shields.io/badge/MariaDB-12-003545?logo=mariadb&logoColor=white)
![PHP 8.4+](https://img.shields.io/badge/PHP-8.4%2B-777BB4?logo=php&logoColor=white)
![Tests](https://img.shields.io/badge/tests-96%20passing-brightgreen)
![License](https://img.shields.io/badge/license-Proprietary-lightgrey)

---

## Table of Contents

- [About](#about)
- [Features](#features)
- [Screens & Modules](#screens--modules)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
    - [Prerequisites](#prerequisites)
    - [Quick Start (Docker)](#quick-start-docker)
    - [Manual Setup](#manual-setup)
- [Configuration](#configuration)
- [Integrations](#integrations)
- [Business Rules](#business-rules)
- [Project Structure](#project-structure)
- [Testing & Quality](#testing--quality)
- [Backup & Restore](#backup--restore)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Roadmap & Known Limits](#roadmap--known-limits)
- [Documentation](#documentation)
- [Security](#security)
- [Contributing](#contributing)
- [License](#license)

---

## About

IndoEZ AI Workforce is a **single-tenant, single-founder** internal platform that turns a founder's goals into delegated work and keeps **external actions behind an approval gate** — approved requests are recorded once and dispatched to a post-approval job.

- **AI employees** (Dian, Arka, Nara, Raka, Maya) have roles, mandates, skills, and availability.
- **Work** lives in a validated task pipeline; AI produces drafts, never silent external actions.
- **Approvals** are the Founder's decision log for publish, email, spend, and deploy.
- **Automation** (n8n), **CRM**, **Marketing**, **Knowledge**, **Analytics**, and **Settings** are wired to the database — not to mock state.
- **Everything is audited**: mutations land in `audit_logs` with redacted payloads; mutations ping other open tabs over Reverb.

The UI is a React + Inertia application served by Laravel; there is no separate API layer or token store. Business rules run on the server, and the browser only holds UI state (drawers, modals, command palette, toasts).

### Status

| Area                                                 | State                                                                                                 |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| 10-module UI, auth, server-side rules                | ✅ Working                                                                                            |
| AI task runs (queue + timeout + retry + kill switch) | ✅ Working (`fake` default; `openai` when key is set)                                                 |
| n8n runs + signed callback                           | ✅ Working (local `simulated` mode without a webhook)                                                 |
| Realtime multi-tab updates (Reverb)                  | ✅ Working                                                                                            |
| Audit log, security headers, throttle                | ✅ Working                                                                                            |
| Analytics computed from DB, CSV export, daily digest | ✅ Working                                                                                            |
| Backup script                                        | ✅ Working (schedule it with cron)                                                                    |
| Post-approval executor                               | ✅ Working (publishes linked content and sends outbound email; other categories record a run receipt) |
| Active OpenAI / n8n credentials                      | ⚠️ Optional — fill to go live                                                                         |

---

## Features

### Command center

- **Overview** — workforce score, delivery pulse, next Founder gate, activity feed, delegate form.
- **AI Employees** — profiles, mandates, skills, autonomy, pause / reactivate, and "send instruction" (becomes a task).
- **Tasks & Projects** — assign work with a real due date, move through the validated status pipeline, run an agent on a task and read the deliverable draft in the drawer.
- **Approvals** — pending queue and decision history; approve or reject once (with note); decisions are immutable and logged.

### Operations & growth

- **Automation** — workflow cards with trigger, status, success rate; pause/activate; run a workflow (calls n8n or records a local `simulated` run); "Open n8n" link.
- **Knowledge Hub** — documents with sections, search, per-user bookmarks.
- **Business & CRM** — leads with a one-stage-at-a-time pipeline (`new → qualified → proposal → negotiation → won`) and owner agents.
- **Marketing Studio** — monthly content calendar generated from the server clock, content lifecycle (`draft → review → scheduled → published`), new content brief.
- **Analytics & Reports** — 30-day rolling windows (current vs previous) computed from tasks, approvals, agent runs, and workflow runs; weekly chart, workload donut, per-agent table, CSV export from the server.

### Platform

- **Settings** — workspace name, timezone, guardrails, integration status (read from the environment), and an **Activity & audit** viewer.
- **Realtime** — every successful mutation broadcasts a payload-free ping; other tabs reload their Inertia props automatically.
- **Security** — session auth (registration closed), 2FA + passkeys + email verification via Fortify, CSRF, rate limiting, security headers, redacted audit payloads.
- **AI safety** — external actions never run unapproved; a global kill switch (`WORKFORCE_AI_ENABLED`) stops AI work without a redeploy.
- **Daily digest** — email summary of active agents, completed tasks (24h), and pending approvals at 07:00 workspace time.

---

## Screens & Modules

| Module              | What you can do                                     | Backend rules                                                                                                                                              |
| ------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Overview            | See live metrics, delegate work, open the next gate | Aggregate from DB; delegation creates a task + activity                                                                                                    |
| AI Employees        | Pause/reactivate, send instructions                 | Paused agents reject new tasks and instructions                                                                                                            |
| Tasks & Projects    | Create, filter, change status, Run with AI          | `backlog → in_progress → review → completed`; reopen clears completion; due date stored as timestamp                                                       |
| Approvals           | Approve / reject with note                          | Decisions are one-shot, immutable, audited; approval dispatches the execution job                                                                          |
| Automation          | Toggle, run, open n8n                               | Runs are recorded in `workflow_runs`; failures recorded with error                                                                                         |
| Knowledge Hub       | Search, read, bookmark, create                      | Bookmarks are per user; sections stored separately                                                                                                         |
| Business & CRM      | Add lead, advance stage                             | One stage per action; won cannot go back                                                                                                                   |
| Marketing Studio    | Calendar, content status changes                    | Lifecycle enforced server-side; publishing requires an approved Approval (or `require_approval=false`) and submitting for review creates a pending request |
| Analytics & Reports | Switch 30-day window, export CSV                    | All numbers come from SQL, never literals                                                                                                                  |
| Settings            | Workspace, guardrails, audit log                    | Changes persisted; every mutation audited                                                                                                                  |

---

## Architecture

```
Browser (React 19 + Inertia + Tailwind 4)
  │  HTTP + JSON props
  ▼
Laravel 13
  ├── Controllers / Form Requests / Support (WorkforceState, WorkforceAnalytics, WorkforceClock, TaskIntake)
  ├── Middleware: auth · throttle · AuditMutations · NotifyWorkforceChange · SecurityHeaders
  ├── Queue (database): RunAgentTask → AgentOrchestrator (fake | openai)
  │                     ExecuteApprovedAction
  ├── Scheduler: workforce:digest · queue pruning
  ├── Reverb (WebSocket, public channel `workforce`, payload-free ping)
  └── Events: WorkforceUpdated
        │
        ▼
MariaDB 12  ├── domain tables (agents, tasks, approvals, workflows, documents, leads, content, activities, settings)
            └── Laravel tables (users, sessions, cache, jobs, failed_jobs, audit_logs, agent_runs)
```

**Design principles**

- **Single source of truth** is MariaDB; the UI receives serialized props from `WorkforceState::build()`.
- **Business rules on the server**: enums, transitions, approval gates, metrics, audit.
- **External actions are async and gated**: queue + retry + backoff + kill switch.
- **Secrets stay on the server**: no API keys in React (`resources/js/`) or in git.

```mermaid
flowchart LR
  B[Browser] -->|Inertia props| L[Laravel 13]
  L --> Q[Queue worker]
  Q --> AI[OpenAI / FakeOrchestrator]
  Q --> N8N[n8n webhook]
  L --> DB[(MariaDB)]
  L --> RV[Reverb → other tabs]
  L --> M[Daily digest mail]
  W[n8n callback] -->|HMAC signed| L
```

---

## Tech Stack

| Layer      | Technology                                                                      |
| ---------- | ------------------------------------------------------------------------------- |
| Backend    | PHP 8.4+ (8.5 in the container), Laravel 13                                     |
| Frontend   | React 19, TypeScript 5.7, Inertia v3, Tailwind CSS 4, Radix UI, Lucide icons    |
| Build      | Vite+ (`vite-plus`), `@inertiajs/vite`, `@tailwindcss/vite`, Wayfinder          |
| Database   | MariaDB 12 (MySQL protocol), `database` drivers for queue/session/cache         |
| Realtime   | Laravel Reverb + `laravel-echo` + `pusher-js`                                   |
| Auth       | Laravel Fortify (password, 2FA, passkeys, verification; no public registration) |
| AI         | `App\Contracts\AgentOrchestrator` → `FakeOrchestrator` / `OpenAiOrchestrator`   |
| Automation | n8n webhooks + HMAC-signed callback                                             |
| Mail       | Laravel Mail (log driver by default; SMTP for production)                       |
| Quality    | PHPUnit 12, Pint, Larastan/PHPStan (level 7), `tsc --noEmit`                    |
| Runtime    | FrankenPHP / Caddy (or any PHP web server with `public/` as root)               |

---

## Getting Started

### Prerequisites

- **Docker + Docker Compose v2** (recommended), or a LAMP-style stack with:
    - PHP ≥ 8.4 with `pdo_mysql`, `mbstring`, `openssl`, `xml`, `curl`, `zip`, `intl`
    - Node.js ≥ 20 + npm
    - Composer v2
    - MariaDB 10.3+ (12 tested) or MySQL
- ~2 vCPU / 2 GB RAM / 5 GB disk for the five containers (app, reverb, queue, scheduler, mariadb)
- Ports: `7003` (app, via the shared FrankenPHP stack) and `7011` (Reverb) for local dev

> The image `budhiana/my-frankenphp:1.0.6.2` already contains PHP 8.5, Node 26, and Composer 2.11; with Docker you only need Docker on the host.

### Quick Start (Docker)

This repository is designed to sit inside the shared `frankenphp`/`mariadb` stack on the `fr_network` network. The app container (`frankenphp`) is **not** defined in `docker-compose.yml` — that file adds the three long-running workers: `reverb`, `queue`, and `scheduler`.

```bash
# 1. Clone
git clone <repo-url> ai_workforce_platform
cd ai_workforce_platform

# 2. Environment
cp .env.example .env
#    Edit .env: APP_URL, DB_*, FOUNDER_EMAIL/PASSWORD, (optional) OPENAI/N8N/Reverb
#    Then generate an application key:
docker exec frankenphp sh -lc 'cd /var/www/html/ai_workforce_platform && php artisan key:generate'

# 3. Writable folders (container runs as uid 1000)
chmod -R 775 storage bootstrap/cache

# 4. Database (create once as admin)
docker exec -it mariadb mariadb -u<admin-user> -p
#   CREATE DATABASE ai_workforce CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
#   CREATE USER 'aiworkforce'@'%' IDENTIFIED BY '<strong-password>';
#   GRANT ALL PRIVILEGES ON ai_workforce.* TO 'aiworkforce'@'%';
#   FLUSH PRIVILEGES;

# 5. Dependencies & assets
composer install --no-dev --optimize-autoloader --no-interaction
npm ci && npm run build

# 6. Schema + Founder + demo data
docker exec frankenphp sh -lc 'cd /var/www/html/ai_workforce_platform && php artisan migrate --force && php artisan db:seed --force'

# 7. Workers: Reverb, queue, scheduler
docker compose up -d
docker compose ps

# 8. Verify
curl -sI http://localhost:7003/ | head -3      # 302 → /login
docker exec frankenphp sh -lc 'cd /var/www/html/ai_workforce_platform && php artisan test'
```

Open **http://localhost:7003** and log in with `FOUNDER_EMAIL` / `FOUNDER_PASSWORD` from `.env`.

> The first login with the seeded account should be followed by a password change (Settings → Security) and enabling 2FA.

See **[docs/INSTALL.md](docs/INSTALL.md)** for the complete step-by-step guide (production domain + TLS, integrations, go-live, backup, troubleshooting).

### Manual Setup

Without Docker, run the same steps on your host:

```bash
composer install
cp .env.example .env
php artisan key:generate

# Set DB_* to your MariaDB/MySQL instance, then:
php artisan migrate --force
php artisan db:seed --force

npm ci && npm run build
php artisan serve --host=0.0.0.0 --port=8000
```

Run the long-running workers separately (supervisor/systemd):

```bash
php artisan queue:work --queue=default --tries=3 --backoff=10,60 --max-time=3600 --sleep=3
php artisan schedule:work
php artisan reverb:start --host=0.0.0.0 --port=8080   # optional
```

Serve `public/` from Nginx/Caddy in production and point `APP_URL` at your domain.

---

## Configuration

All configuration lives in `.env`; defaults are read through `config/workforce.php`. `.env.example` already ships sensible Docker-local defaults.

### Application

| Variable     | Purpose                            | Example                         |
| ------------ | ---------------------------------- | ------------------------------- |
| `APP_NAME`   | Product name shown in the UI/title | `IndoEZ AI Workforce`           |
| `APP_ENV`    | `local` or `production`            | `production`                    |
| `APP_DEBUG`  | Stack traces in responses          | `false` in production           |
| `APP_KEY`    | Cookie/session encryption          | generated                       |
| `APP_URL`    | Public base URL                    | `https://workforce.example.com` |
| `APP_LOCALE` | UI language                        | `en`                            |

### Database, queue, session, cache

```dotenv
DB_CONNECTION=mysql
DB_HOST=mariadb
DB_PORT=3306
DB_DATABASE=ai_workforce
DB_USERNAME=aiworkforce
DB_PASSWORD=<strong-password>

SESSION_DRIVER=database
QUEUE_CONNECTION=database
CACHE_STORE=database
```

> Laravel uses the `mysql` driver for MariaDB (same PDO protocol). Use a dedicated DB user, not `root`.

### Founder & demo data

| Variable              | Purpose                                                                         |
| --------------------- | ------------------------------------------------------------------------------- |
| `FOUNDER_EMAIL`       | Seed account email (first login)                                                |
| `FOUNDER_PASSWORD`    | Seed account password (used only by the seeder)                                 |
| `WORKFORCE_DEMO_DATE` | Anchor date for the demo dataset (`2027-01-05` default)                         |
| `WORKFORCE_TIMEZONE`  | IANA zone used for every UI date label and the digest schedule (`Asia/Jakarta`) |

### AI

| Variable               | Default                     | Notes                                                                  |
| ---------------------- | --------------------------- | ---------------------------------------------------------------------- |
| `WORKFORCE_AI_ENABLED` | `true`                      | **Kill switch.** `false` blocks AI endpoints/jobs and skips the digest |
| `WORKFORCE_AI_DRIVER`  | `fake`                      | `fake` = offline dummy output; `openai` = live Chat Completions        |
| `OPENAI_API_KEY`       | —                           | Required for `openai`                                                  |
| `OPENAI_MODEL`         | `gpt-4o-mini`               | Any chat model on your account                                         |
| `OPENAI_BASE_URL`      | `https://api.openai.com/v1` | Override for compatible endpoints                                      |
| `OPENAI_TIMEOUT`       | `90`                        | Seconds                                                                |

### n8n

| Variable              | Purpose                                                    |
| --------------------- | ---------------------------------------------------------- |
| `N8N_WEBHOOK_URL`     | Base webhook URL; empty ⇒ runs are recorded as `simulated` |
| `N8N_BASE_URL`        | Used by the "Open n8n" button                              |
| `N8N_API_KEY`         | Sent as `X-N8N-API-KEY` on webhook calls                   |
| `N8N_CALLBACK_SECRET` | HMAC-SHA256 secret for `POST /webhooks/n8n/callback`       |

### Realtime (Reverb)

```dotenv
REVERB_APP_ID=...
REVERB_APP_KEY=...
REVERB_APP_SECRET=...
REVERB_HOST=reverb          # service name inside Docker
REVERB_PORT=8080
REVERB_SCHEME=http

VITE_REVERB_APP_KEY=<same as REVERB_APP_KEY>
VITE_REVERB_HOST=localhost
VITE_REVERB_PORT=7011
VITE_REVERB_SCHEME=http
```

`VITE_*` values are baked into the JS bundle at build time — rerun `npm run build` after changing them. Leave `VITE_REVERB_APP_KEY` empty to disable WebSockets (the app still works; other tabs just need a manual refresh).

### Mail

```dotenv
MAIL_MAILER=log                # local dev: emails land in storage/logs/laravel.log
# production:
MAIL_MAILER=smtp
MAIL_HOST=smtp.example.com
MAIL_PORT=587
MAIL_USERNAME=...
MAIL_PASSWORD=...
MAIL_FROM_ADDRESS="no-reply@example.com"
```

---

## Integrations

### OpenAI

1. Set `WORKFORCE_AI_DRIVER=openai` and `OPENAI_API_KEY=sk-...`.
2. `php artisan config:cache` and restart the queue worker.
3. Check **Settings → Integrations** shows `openai · <model>` in green.
4. Run **Run with AI** on a task — the run is stored in `agent_runs` (model, tokens, output) and the task moves to `review`.

The prompt sent to OpenAI includes the agent's name/role/mandate, the task title, project, priority, due date, and description. Do not put secrets in task descriptions.

**Failure behavior:** 429/5xx retried twice, then the job fails; the task returns to `backlog` and the error is recorded in the drawer and activity feed.

### n8n

**Without a webhook URL** (default): a manual run is recorded as `simulated` and succeeds locally, so the Automation module stays usable.

**With n8n running:**

1. Create a workflow with a Webhook node (`POST`) in n8n.
2. Point `N8N_WEBHOOK_URL` at the base URL, e.g. `https://n8n.example.com/webhook`.
3. Runs call `{N8N_WEBHOOK_URL}/{n8n_workflow_id or workflow.id}` with `X-N8N-API-KEY`.
4. Optional completion callback: n8n posts `{"execution_id": "...", "status": "success"|"failed", "error": "..."}` to `POST /webhooks/n8n/callback` with header `X-N8N-Signature: <hex HMAC-SHA256 of raw body using N8N_CALLBACK_SECRET>`. The endpoint is session-less, throttled, and updates `workflow_runs`.

### Realtime

Laravel Reverb broadcasts a payload-free `workforce.updated` event on the public `workforce` channel after every successful mutation. Open tabs reload their props automatically. For HTTPS production, proxy `wss://$DOMAIN/reverb` to the `reverb` container and set `VITE_REVERB_HOST/PORT/SCHEME` accordingly.

### Daily digest

`php artisan workforce:digest` runs daily at **07:00** in `WORKFORCE_TIMEZONE` (schedule in `routes/console.php`). It sends one plain-text email to `FOUNDER_EMAIL` with active agents, tasks completed in the last 24 hours, and pending approvals. Skipped when `daily_digest` is off in Settings or when the kill switch is off.

---

## Business Rules

| Domain        | Rule                                                                                                                                                                                                                                                                                                                                              |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Tasks**     | `backlog → in_progress → review → completed`; reopening clears `completed_at`; completion never double-counts. Due dates are accepted as `YYYY-MM-DD`, stored as UTC timestamps (`due_at`), and rendered in the workspace timezone.                                                                                                               |
| **Approvals** | Pending requests can be decided once (`approved` / `rejected`); decisions are immutable and audited. Approving dispatches `ExecuteApprovedAction`.                                                                                                                                                                                                |
| **Agents**    | A paused agent cannot receive new tasks or instructions. Existing work is kept.                                                                                                                                                                                                                                                                   |
| **Leads**     | Advance exactly one stage per action: `new → qualified → proposal → negotiation → won`.                                                                                                                                                                                                                                                           |
| **Content**   | Lifecycle `draft → review → scheduled → published` (unscheduling returns to `review`). Moving to `review`/`scheduled` creates a pending Approval linked to the content when `require_approval` is on; publishing requires an approved Approval (or the guardrail off); approving a content Approval publishes it through `ExecuteApprovedAction`. |
| **Workflows** | Toggle changes local status; a manual run creates a `workflow_runs` row and calls n8n (or `simulated`).                                                                                                                                                                                                                                           |
| **Settings**  | Only the Founder account exists (single-role). Changes are persisted and audited.                                                                                                                                                                                                                                                                 |
| **Audit**     | Every successful non-GET mutation is logged to `audit_logs` (actor, route, IP, user agent, redacted payload).                                                                                                                                                                                                                                     |
| **Demo data** | Seeded content is labelled illustrative in the UI.                                                                                                                                                                                                                                                                                                |

---

## Project Structure

```
ai_workforce_platform/
├── app/
│   ├── Console/Commands/SendDailyDigest.php   # workforce:digest
│   ├── Contracts/AgentOrchestrator.php         # AI engine seam
│   ├── Events/WorkforceUpdated.php             # broadcast ping
│   ├── Http/
│   │   ├── Controllers/                        # Workforce, Task, Approval, Agent, Workflow, Knowledge, CRM, Marketing, Analytics, N8nCallback, Settings
│   │   ├── Middleware/                         # AuditMutations, NotifyWorkforceChange, SecurityHeaders, Inertia, Appearance
│   │   └── Requests/                           # Form request validation
│   ├── Jobs/                                   # RunAgentTask, ExecuteApprovedAction
│   ├── Mail/DailyDigest.php
│   ├── Models/                                 # Agent, Task, Approval, Workflow, WorkflowRun, Document*, Lead, ContentItem, Activity, Setting, AuditLog, AgentRun
│   ├── Services/Ai/                            # FakeOrchestrator, OpenAiOrchestrator
│   ├── Services/Automation/N8nClient.php
│   └── Support/                                # WorkforceState, WorkforceAnalytics, WorkforceClock, TaskIntake, Markdown, WorkforceNotifier
├── config/workforce.php                        # app-specific configuration
├── database/
│   ├── migrations/                             # 22 migrations (domain + Laravel tables)
│   └── seeders/                                # DatabaseSeeder + WorkforceSeeder (demo dataset)
├── docs/
│   ├── INSTALL.md                              # full install / deployment guide
│   └── realization-plan.md                     # architecture decisions and plan
├── prototype/                                  # original Vite prototype (reference + logic tests)
├── resources/
│   ├── css/ , views/
│   └── js/
│       ├── workforce/                          # the product UI (pages, components, logic, store)
│       ├── pages/ , layouts/ , components/     # starter-kit auth/settings pages
│       └── echo.ts                             # Reverb client
├── routes/
│   ├── web.php                                 # authenticated domain routes + n8n callback
│   ├── settings.php                            # profile / security / appearance
│   ├── console.php                             # scheduler
│   └── channels.php
├── scripts/backup-db.sh                        # gzipped mariadb-dump, 14-file retention
├── tests/Feature/                              # 96 tests (PHPUnit)
├── docker-compose.yml                          # reverb, queue, scheduler services
└── vite.config.ts , package.json , composer.json
```

---

## Testing & Quality

```bash
# Backend feature tests (SQLite in-memory, queue sync, mail array)
docker exec frankenphp sh -lc 'cd /var/www/html/ai_workforce_platform && php artisan test'
# → 96 passed (371 assertions)

# On the host without Docker:
php artisan test

# Frontend type check and production build
npm run types:check
npm run build

# Formatting / linting (PHP)
vendor/bin/pint --test
vendor/bin/pint            # fix
```

CI (`.github/workflows/tests.yml`) runs `composer setup` + `composer ci:check`, which runs `npm run check` (Vite+ formatter/lint), `npm run types:check` (TypeScript), `phpstan analyse` (level 7), and `php artisan test`.

The test suite covers: auth redirects, task pipeline, approval immutability, agent pause rules, lead stage machine, content transitions, document bookmarks, settings persistence, AI queue + kill switch + OpenAI mock, n8n webhook + failure, audit redaction, broadcast event, security headers, CSV export, daily digest, post-approval job, and the signed n8n callback.

---

## Backup & Restore

```bash
# Dump the database to ./backups (gzipped, keeps the last 14)
./scripts/backup-db.sh

# Restore (stop workers first so nothing writes mid-restore)
docker compose stop queue scheduler
gunzip -c backups/ai_workforce-YYYYMMDD-HHMMSS.sql.gz \
  | docker exec -i mariadb mariadb -uaiworkforce -p'<password>' ai_workforce
docker compose start queue scheduler
```

Schedule it on the host:

```cron
15 2 * * * cd /path/to/ai_workforce_platform && ./scripts/backup-db.sh >> storage/logs/backup.log 2>&1
```

Also keep `.env`, reverse-proxy config, and n8n webhook secrets outside the DB.

---

## Deployment

Production checklist (full detail in [docs/INSTALL.md](docs/INSTALL.md)):

Push ke branch `main` menjalankan [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) ke VPS `aiworkforce.indoez.com` memakai GitHub Secrets (`SSH_*`, `APP_ENV`, `DB_*`, `REPO_TOKEN`).

1. `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL=https://<domain>`, unique `APP_KEY`.
2. Domain + HTTPS in Caddy/Nginx; root at `public/`.
3. `composer install --no-dev --optimize-autoloader`, `npm ci`, `npm run build`.
4. `php artisan migrate --force`, then `php artisan optimize`.
5. Run `queue:work`, `schedule:work`, and `reverb:start` as managed services (the provided `docker-compose.yml` or supervisor/systemd).
6. Keep `WORKFORCE_AI_ENABLED=true` only when the selected driver has credentials; fill `N8N_CALLBACK_SECRET` before enabling callbacks.
7. Back up MariaDB daily and test a restore.

---

## Troubleshooting

| Symptom                                              | Likely cause                                                 | Fix                                                                              |
| ---------------------------------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| App returns 302 loop to `/login`                     | `sessions` table missing or `APP_URL` mismatch               | `php artisan migrate --force`; align `APP_URL` with the browser URL              |
| 500 after deploy                                     | Missing `APP_KEY` or incomplete `composer install`           | `php artisan key:generate`; `composer install`; check `storage/logs/laravel.log` |
| Blank page / assets 404                              | `npm run build` not run, or `VITE_*` changed without rebuild | `npm run build`                                                                  |
| "Run with AI" never finishes                         | Queue worker not running                                     | `docker compose ps`; `docker logs aiworkforce-queue`                             |
| AI run fails with `OPENAI_API_KEY is not configured` | Driver `openai` without a key                                | Add key or set `WORKFORCE_AI_DRIVER=fake`                                        |
| Workflow run always `simulated`                      | `N8N_WEBHOOK_URL` empty                                      | Fill it, `php artisan config:cache`, restart queue                               |
| Other tabs don't update                              | Reverb not running or `VITE_REVERB_*` wrong                  | `docker compose up -d reverb`; rebuild after changing `VITE_*`                   |
| Digest email never arrives                           | `MAIL_MAILER=log` or `daily_digest=false`                    | Configure SMTP; enable in Settings → Workspace                                   |
| Permission denied on `storage/`                      | Files owned by root                                          | `chown -R 1000:1000 storage bootstrap/cache` (inside container path)             |
| Dates show "Tomorrow" when they should be today      | Wrong timezone or clock                                      | Set `WORKFORCE_TIMEZONE`; `php artisan config:cache`                             |

More scenarios and commands in **[docs/INSTALL.md — Troubleshooting](docs/INSTALL.md#troubleshooting)**.

---

## Roadmap & Known Limits

Implemented: server-side state, validated transitions, approval gate, AI run pipeline, n8n trigger + signed callback, Reverb realtime, audit log, analytics from DB, CSV export, daily digest, backup script.

Deliberate limits for v1 (documented rather than hidden):

- **Single-tenant, single Founder role** — no teams, roles, or multi-user permissions yet.
- **`ExecuteApprovedAction` has a real sender for content publishing and outbound email** — approving a content-linked Approval publishes the asset, and `Outbound`/`email` approvals send via the configured Laravel mailer. Other categories (spend, deploy, client portal) record a succeeded run receipt until their services are connected (marked `shortcut:` in code).
- **Task pagination is client-side** — fine for the current dataset; move to server-side pagination when task volume grows.
- **No live OpenAI/n8n credentials in the repository** — defaults are `fake` / `simulated` until you supply them.
- **Starter settings pages** (`/settings/profile`, `/settings/security`, `/settings/appearance`) remain for account management.
- **PHPStan level 7** is clean; feature tests, `npm run check`, `tsc`, and Pint are clean.

---

## Documentation

| Document                                             | What it covers                                                                                                                                |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| [docs/INSTALL.md](docs/INSTALL.md)                   | Complete install & deployment tutorial: preparation, DB, `.env`, build, workers, verification, integrations, go-live, backup, troubleshooting |
| [docs/RUNBOOK-MANUAL.md](docs/RUNBOOK-MANUAL.md)     | Runbook manual VPS: start/restart Caddy (`frankenphp`), MariaDB, worker Reverb/queue/scheduler, verifikasi WebSocket, troubleshooting         |
| [docs/realization-plan.md](docs/realization-plan.md) | Architecture decisions, module → backend map, business rules, risks                                                                           |
| `prototype/README` (if present)                      | Original Vite prototype used as the UI reference                                                                                              |

---

## Security

- **Auth**: session-based; public registration is disabled (Fortify features: password reset, email verification, 2FA, passkeys). The seeded Founder account is the only login.
- **Rate limiting**: 120 requests/minute on app routes, 6/minute on password update, 120/minute on the n8n callback.
- **Headers**: `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` via `SecurityHeaders`.
- **Audit**: mutating requests are logged with redacted secrets (`password`, `token`, `api_key`, `secret`, `recovery_code`).
- **Secrets**: `.env` is git-ignored; secrets never reach the frontend bundle. Rotate the Founder password and DB credentials before production.
- **External actions**: never executed without Founder approval; AI output is rendered as escaped Markdown.

If you find a vulnerability, report it privately to the maintainers rather than opening a public issue.

---

## Contributing

1. Create a branch from `main`.
2. Make the change and keep it consistent with existing patterns (server-side validation, feature test for non-trivial logic).
3. Run:
    ```bash
    php artisan test
    npm run types:check
    npm run build
    vendor/bin/pint --test
    ```
4. Open a pull request describing what changed and how it was verified.

Conventions: TypeScript strict, React components in `resources/js/workforce/`, business rules in `app/`, tests in `tests/Feature/`, new env variables documented in `.env.example` and `docs/INSTALL.md`.

---

## License

Proprietary — © IndoEZ. All rights reserved. Contact the maintainers before using, distributing, or modifying this software.

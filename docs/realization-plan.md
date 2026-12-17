# Rencana Realisasi — IndoEZ AI Workforce

Dokumen ini menjembatani prototipe UI/UX (Vite + React) menjadi aplikasi nyata dengan **Laravel 13 + MariaDB + FrankenPHP**.

> **Baru memasang sistem ini dari nol?** Ikuti langkah praktis di [INSTALL.md](./INSTALL.md) (persiapan, database, `.env`, build, worker, integrasi live, go-live, backup). Dokumen ini fokus pada keputusan arsitektur dan rencana pengembangan.

## 1. Keputusan arsitektur

| Area            | Pilihan                                                                       | Alasan                                                                                                                  |
| --------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Backend         | **Laravel 13** (PHP 8.5 tersedia)                                             | Rilis stabil terbaru; minimum PHP 8.3                                                                                   |
| Database        | **MariaDB 12.3**                                                              | Sudah tersedia di container `mariadb`; didukung Laravel 10.3+                                                           |
| Web server      | **FrankenPHP / Caddy**                                                        | Sudah berjalan; Caddyfile `:73` sudah mengarah ke `public`                                                              |
| Frontend        | **React 19 + TypeScript + Tailwind 4 + Inertia**                              | Mempertahankan UI yang sudah ada; routing, auth, validasi, dan data dari Laravel tanpa membuat API/token layer terpisah |
| Auth            | Laravel React starter kit + Policies                                          | Login, session, CSRF, password reset, verifikasi email                                                                  |
| Async           | Queue `database` + scheduler                                                  | Belum ada container Redis; cukup untuk v1                                                                               |
| AI / automation | OpenAI + n8n lewat interface (`AgentOrchestrator`, `N8nClient`) + queued jobs | Tidak boleh memblokir request; eksternal action wajib approval                                                          |
| Realtime        | **Reverb** (WebSocket, channel publik tanpa payload)                          | Tab yang terbuka refresh otomatis saat workspace berubah                                                                |

**Rekomendasi:** gunakan **Inertia + React**, bukan SPA terpisah + Sanctum. UI tetap React, tetapi halaman, auth, validasi, dan data dimiliki Laravel. Jika nanti butuh mobile app/API publik, endpoint API bisa ditambahkan tanpa membongkar UI.

**Asumsi:** satu workspace/internal tool, satu Founder, belum multi-tenant. Jika akan dijual ke banyak perusahaan, keputusan multi-tenant harus diambil **sebelum migrasi** (lihat bagian 12).

---

## 2. Status implementasi (17 Desember 2026)

**Sudah berjalan di `http://localhost:7003`** (port internal Caddy `:73`, dipublish sebagai `7003`):

- Container `frankenphp` + `mariadb` aktif; port 73 terpublish; folder project ter-mount.
- Laravel 13.47 terpasang di root project, dengan React 19 + Inertia + Tailwind 4.
- Database `ai_workforce` + user aplikasi `aiworkforce` (bukan root) dibuat.
- Migrasi awal + seeder Founder dijalankan.
- UI prototipe (10 modul) sudah menjadi halaman Inertia `/` dan tampil identik dengan prototipe.
- Login/logout berfungsi; tamu diarahkan ke `/login`.
- Font self-hosted (@fontsource), tidak lagi mengambil dari CDN (CDN font diblokir di environment ini).
- `npm run build` dan `npm run types:check` bersih; **96 feature test / 371 assertion** lulus.
- Prototipe Vite asli disimpan di `prototype/` (referensi + test logic).

**Sudah nyata (Fase 1–4, vertical slice):**

- Registrasi publik dimatikan; halaman/link sign up dihapus. Password Founder dari `FOUNDER_PASSWORD` di `.env`.
- Skema domain di MariaDB: agents, projects, tasks, approvals, workflows, workflow_runs, documents (+sections, bookmarks), leads, content_items, activities, settings, audit_logs.
- Seeder demo (`WorkforceSeeder`) mereplikasi dataset prototipe, termasuk label sumber data ilustratif di UI.
- UI membaca state dari server (`WorkforceState::build`) dan semua aksi berikut menulis ke database:
  assign task, ubah status task (dengan counter `monthly_done`), approve/reject, pause/activate agent, instruksi ke agent (jadi task), toggle & run workflow, tambah dokumen, bookmark, tambah/advance lead, tambah/ubah status konten, ubah settings.
- Aturan bisnis pindah ke server: validasi enum, agent paused ditolak, approval yang sudah diputus tidak bisa diputus ulang, setiap aksi tercatat di `activities`.
- Test feature mencakup task, approval, agent, workflow, lead, content, document, settings.

**Sudah nyata juga (Fase 5–6, AI + automation + realtime):**

- `docker-compose.yml` di root project: `aiworkforce-reverb` (port host `7011` → `8080`), `aiworkforce-queue` (queue worker), `aiworkforce-scheduler` (`schedule:work`). Ketiga service hidup bersama stack `frontend` di network `fr_network`.
- **AI**: kontrak `App\Contracts\AgentOrchestrator`, implementasi `FakeOrchestrator` (offline, default) dan `OpenAiOrchestrator` (Chat Completions API, retry 429/5xx, timeout 90 dtk). Binding dipilih di `AppServiceProvider` lewat env.
    - Tombol **Run with AI** di drawer task → `POST /tasks/{task}/ai` → membuat `agent_runs` status `queued` → job `RunAgentTask` (queue `database`, `tries=3`, backoff `10,60`, timeout 120 dtk).
    - Job mengisi `agent_runs` (status, driver, model, token in/out, output, error) dan memindahkan task ke `review`. Agent yang di-pause setelah dispatch tidak dijalankan; kill switch `WORKFORCE_AI_ENABLED=false` memblokir endpoint.
    - Output AI dirender sebagai Markdown yang di-escape (`App\Support\Markdown`), ditampilkan di drawer task (status + model + error).
- **n8n**: `App\Services\Automation\N8nClient` memanggil `N8N_WEBHOOK_URL/{n8n_workflow_id|workflow.id}` dengan `X-N8N-API-KEY`. Tanpa `N8N_WEBHOOK_URL`, run dicatat `simulated` (tetap sukses lokal). Kegagalan dicatat `failed` + pesan error di session dan activity. `workflow_runs` kini punya kolom `n8n_execution_id` + `error`.
- **Realtime**: `App\Events\WorkforceUpdated` (`ShouldBroadcast`, channel publik `workforce`, event `workforce.updated`, tanpa payload). Middleware `NotifyWorkforceChange` memancarkan event setelah setiap mutasi non-GET yang berhasil; frontend (`resources/js/echo.ts`, `laravel-echo` + `pusher-js` via Reverb) me-reload props `workforce` di tab lain. Teruji dengan dua tab: aksi di tab A muncul di tab B tanpa reload.
- **Audit**: middleware `AuditMutations` mencatat semua mutasi (actor, route name, model + id terkait untuk record ber-id integer, payload yang sudah di-redact, IP, user agent) ke `audit_logs`. Halaman Settings → **Activity & audit** menampilkan 40 entri terbaru dari server.
- **Security headers** (`X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`) via middleware `SecurityHeaders`.
- **Scheduler** (`routes/console.php`): prune failed jobs & batches mingguan.
- `/dashboard` (link bawaan starter) redirect ke `/` (Operations Center); passkey verify redirect ke `/`.
- Halaman **Settings → Integrations** menampilkan status live dari server (`fake|openai`, model, n8n webhook, Reverb).
- Test: **96 feature test / 371 assertion** lulus (termasuk `AiAndAutomationTest`: queue, kill switch, agent paused, orchestrator gagal, OpenAI mock, n8n mock, audit redaction + auditable, security headers, broadcast event, dan `BackendFeaturesTest`: CSV per periode, digest, post-approval executor, signed n8n callback).
- `scripts/backup-db.sh [out-dir]` — `mariadb-dump` ter-gzip ke `backups/` (retensi 14 file). Sudah diuji dump + restore ke DB yang sama (25 tabel).

**Perbaikan audit prioritas (17 Desember 2026):**

- `ExecuteApprovedAction` mengeksekusi aksi nyata: Approval dengan `content_id` mempublikasikan `content_items` terkait (idempoten, activity Marketing), kategori `Outbound`/`email` mengirim email lewat mailer Laravel, kategori lain mencatat run sukses; job tidak lagi bergantung pada kill switch AI dan mencatat run `failed` lewat hook `failed()` bila eksekusi gagal.
- Gate publish konten di server: transisi `ContentStatus` dan `TaskStatus` divalidasi (`canTransitionTo`); publish konten wajib Approval berstatus `approved` yang tertaut ke konten saat `require_approval` aktif (default `true`), dan submit review/scheduled otomatis membuat permintaan Approval pending. `require_approval=false` membuka publish langsung.
- CSV analytics memakai `WorkforceAnalytics::build()` untuk jendela `current`/`previous` yang dipilih (Delivered/Utilization dari task selesai 30 hari di jendela itu).
- UI Task drawer menonaktifkan transisi ilegal dan copy sidebar tidak lagi menyebut mode prototipe.
- PHPStan level 7 bersih (0 error), `vendor/bin/pint --test` bersih, `npm run check` bersih.

**Login sementara:** `founder@indoez.ai` + `FOUNDER_PASSWORD` di `.env` (rotasi sebelum production).

**Yang belum nyata:**

- `OPENAI_API_KEY` belum diisi (driver default masih `fake`); n8n belum dijalankan sebagai container — `N8N_WEBHOOK_URL` kosong sehingga run workflow masih `simulated`. Callback n8n bertanda tangan HMAC sudah tersedia di `POST /webhooks/n8n/callback`.
- Kategori approval selain konten dan outbound (`Campaign` spend, `Engineering` deploy, `Brand`) belum terhubung ke layanan eksternal; job hanya mencatat run receipt.
- Policy/otorisasi granular belum ada — semua route memakai middleware auth+verified, satu peran Founder.
- Guardrail settings selain `require_approval` dan `daily_digest` (`two_factor`, `audit_log`, `auto_run_low_risk`) baru tersimpan sebagai preferensi; penegakan penuh belum ada.
- Halaman starter `/settings/profile`, `/settings/security`, `/settings/appearance` masih ada (fitur akun nyata; shell sidebar starter). `dashboard.tsx`, `app-header.tsx`, `placeholder-pattern.tsx` sudah dihapus.
- Backup belum dijadwalkan otomatis (skrip sudah ada, tinggal cron/host scheduler).

---

## 3. Arsitektur target

```
Browser
  │  http://localhost:7003
  ▼
Caddy / FrankenPHP
  │  public/index.php
  ▼
Laravel 13
  ├── Inertia + React (resources/js)
  ├── Controllers / Form Requests / Policies
  ├── Actions / Services / Events
  ├── Queue worker ──► OpenAI / n8n
  ├── Scheduler ─────► digest, sinkronisasi, retry
  └── MariaDB (mariadb:3306)
```

Prinsip:

- **Satu sumber kebenaran**: data domain di MariaDB, bukan `localStorage`.
- **UI state tetap di React**: drawer, modal, command palette, toast, tab.
- **Business rule di backend**: status transition, approval, metrics, audit.
- **Aksi eksternal selalu async**: queue + approval + idempotency.
- **Jangan menaruh prompt/API key di frontend.**

---

## 4. Fase implementasi

Estimasi untuk 1 developer, UI sudah tersedia.

### Fase 0 — Environment & repository (0,5–1 hari)

- Recreate container, verifikasi port 73 dan mount.
- `git init` dan commit prototipe sebagai baseline.
- Buat database `ai_workforce` + user aplikasi (bukan root).
- Siapkan `.env` Laravel; jangan commit kredensial.
- Pastikan `storage/` dan `bootstrap/cache/` dapat ditulis user container (uid 1000).

### Fase 1 — Fondasi Laravel + auth (2–3 hari)

- Scaffold Laravel 13 dengan React starter kit (Inertia), di folder sementara, lalu merge UI.
- Pindahkan `src/` ke `resources/js/`; `index.css` ke `resources/css/app.css`; gunakan `laravel-vite-plugin`.
- Login, logout, password reset, verifikasi email. Registrasi publik ditutup; akun Founder dibuat lewat seeder/undangan.
- Layout persisten: Sidebar, Topbar, footer, toast, command palette.
- Role awal: `founder` (semua akses) dan `operator` (read-only, opsional).
- Feature test: tamu diarahkan ke login; non-Founder tidak bisa approve.

### Fase 2 — Skema database & domain (3–4 hari)

- Migrations, Eloquent models, factories, seeders.
- Enum PHP untuk status/priority/channel.
- Index untuk filter dan query dashboard.
- `DemoSeeder` mereplikasi data prototipe.
- Metrics dihitung dari query/agregat, bukan counter yang mudah salah.

### Fase 3 — Backend per modul (6–8 hari)

Implementasikan **vertical slice** satu modul sampai selesai sebelum lanjut. Urutan yang disarankan:

1. Tasks & Projects
2. Approvals
3. Agents
4. Overview
5. Knowledge
6. CRM
7. Marketing
8. Automation
9. Analytics
10. Settings

Setiap modul: route, controller, form request, action/service, policy, activity log, feature test.

### Fase 4 — Integrasi UI ke server (5–7 hari)

- Ganti `WorkforceContext`/reducer/localStorage dengan props Inertia + `useForm`/`router`.
- Form create/update memakai validasi Laravel; error ditampilkan di field.
- Filter/search/pagination dilakukan server-side lewat query string.
- Status action memakai PATCH + optimistic UI secukupnya, lalu reload partial.
- Drawer/modal/palette tetap client state.
- Hapus tombol “reset demo” dari production; sediakan `php artisan demo:reset` hanya untuk local.

### Fase 5 — AI & n8n (5–8 hari, bisa paralel)

- `AgentRunner` interface + implementasi OpenAI.
- Job `RunAgentTask`: timeout, retry, idempotency key, token/cost log.
- Prompt disimpan di config/DB, bukan di komponen React.
- `WorkflowRunner` interface + implementasi n8n; `DemoWorkflowRunner` untuk lokal.
- Webhook callback n8n dengan signature; update `workflow_runs`.
- Approval gate: email, publish, spend, deploy tidak boleh dieksekusi sebelum approval.
- Kill switch: pause semua agent/workflow.

### Fase 6 — Operasional & realtime (2–4 hari)

- Polling untuk activity/approval; Reverb hanya jika benar-benar perlu.
- Notifikasi database + email digest harian lewat scheduler.
- Queue monitoring, failed jobs, log terstruktur.
- Audit log viewer dan retensi data.

### Fase 7 — Hardening & deployment (3–5 hari)

- Test suite lengkap + Playwright smoke test.
- CI: `php artisan test`, `npm run build`, `npm run typecheck`, Pint, Larastan.
- Security review, backup/restore drill, performance check.
- Production: `APP_ENV=production`, `APP_DEBUG=false`, `php artisan optimize`, queue worker + scheduler, HTTPS.

**Total:** sekitar 4–6 minggu. MVP tanpa AI/n8n (Fase 0–4): sekitar 3 minggu.

---

## 5. Skema database

Tabel utama:

| Tabel                                                       | Kolom penting                                                                                                                                        |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `users`                                                     | name, email, password, role (`founder`/`operator`), 2FA                                                                                              |
| `agents`                                                    | name, slug, role, department, initials, accent, status, focus, mandate, monthly_target, success_rate, autonomy, skills JSON                          |
| `projects`                                                  | name, slug, description, status, starts_on, due_on                                                                                                   |
| `tasks`                                                     | project_id, agent_id, created_by, title, description, status, priority, source, due_date, completed_at                                               |
| `approvals`                                                 | requested_by_agent_id, title, description, category, risk_level, scope, decision_due_at, status, decided_by, decided_at, decision_note, payload JSON |
| `workflows`                                                 | name, slug, description, status, trigger, nodes, n8n_workflow_id, last_run_at                                                                        |
| `workflow_runs`                                             | workflow_id, status, trigger, n8n_execution_id, started_at, finished_at, error, payload                                                              |
| `documents`                                                 | title, slug, excerpt, category, author_agent_id, read_minutes, published_at                                                                          |
| `document_sections`                                         | document_id, heading, body, sort_order                                                                                                               |
| `document_bookmarks`                                        | user_id, document_id (unique composite)                                                                                                              |
| `leads`                                                     | company, contact_name, contact_role, value_idr, stage, source, owner_agent_id, next_step, last_activity_at                                           |
| `content_items`                                             | title, channel, publish_date, status, owner_agent_id, format, campaign, excerpt, published_at                                                        |
| `activities`                                                | actor_type/actor_id, kind, text, context, subject_type/subject_id, created_at                                                                        |
| `settings`                                                  | workspace_name, timezone, daily_digest, require_approval, auto_run_low_risk, audit_log, two_factor                                                   |
| `integration_connections`                                   | provider, status (`demo`/`connected`/`off`), config terenkripsi                                                                                      |
| `audit_logs`                                                | user_id, action, auditable_type/id, before JSON, after JSON, ip, user_agent                                                                          |
| `agent_runs`                                                | agent_id, task_id, status, model, input_tokens, output_tokens, cost, output JSON, error                                                              |
| `notifications`, `jobs`, `failed_jobs`, `sessions`, `cache` | tabel standar Laravel                                                                                                                                |

Aturan data:

- **Uang** disimpan sebagai integer rupiah (`value_idr`), bukan float. Tampilan “Rp x jt” hanya formatting.
- **Tanggal** disimpan UTC; tampilan `Asia/Jakarta`.
- **Status** memakai string + enum PHP cast; hindari `ENUM` MariaDB agar mudah berevolusi.
- **Metrics** (`monthly_done`, success rate, pipeline value, capacity) dihitung dari data, bukan disimpan sebagai counter.
- **Approval yang sudah diputuskan tidak boleh diubah**; koreksi dilakukan dengan record baru/audit.
- **Soft delete** hanya untuk data yang memang boleh dihapus; approval/audit tidak dihapus.
- Index minimal: `tasks(status, agent_id, due_date)`, `approvals(status)`, `leads(stage)`, `content_items(publish_date, status)`, `activities(created_at)`.

---

## 6. Peta modul → backend

| Modul UI         | Route/aksi utama                                                                          | Aturan penting                                                                                               |
| ---------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Overview         | `GET /`, aggregate metrics, delegate                                                      | Delegasi membuat task Dian + activity                                                                        |
| AI Employees     | `GET /agents`, `PATCH /agents/{agent}/status`, `POST /agents/{agent}/instructions`        | Agent paused tidak boleh menerima task baru                                                                  |
| Tasks & Projects | `GET/POST /tasks`, `PATCH /tasks/{task}/status`                                           | Transisi status tervalidasi; completed mengisi `completed_at`; metrics ikut berubah                          |
| Approvals        | `GET /approvals`, `POST /approvals/{approval}/decision`                                   | Hanya Founder; reject wajib catatan; keputusan idempoten; audit; approve menjalankan `ExecuteApprovedAction` |
| Automation       | `GET /automation`, `PATCH /workflows/{workflow}/status`, `POST /workflows/{workflow}/run` | Run lewat queue; simpan `workflow_runs`; toggle sinkron ke n8n                                               |
| Knowledge        | `GET /knowledge`, `POST /documents`, `PATCH /documents/{document}/bookmark`               | Search server-side; bookmark per user; sections terpisah                                                     |
| Business & CRM   | `GET /crm`, `POST /leads`, `PATCH /leads/{lead}/stage`                                    | State machine stage; won memicu onboarding workflow                                                          |
| Marketing        | `GET /marketing`, `POST /content`, `PATCH /content/{content}/status`                      | Draft → review → scheduled → published; publish butuh Approval `approved` (kecuali `require_approval=false`) |
| Analytics        | `GET /analytics`, `GET /analytics/export`                                                 | Agregat SQL; CSV dari `WorkforceAnalytics::build()` sesuai jendela `period`                                  |
| Settings         | `GET/PATCH /settings`                                                                     | Hanya Founder; perubahan dicatat di audit                                                                    |

Gunakan `routes/web.php` + Inertia. Contoh:

```php
Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/', OverviewController::class)->name('overview');
    Route::get('/tasks', [TaskController::class, 'index'])->name('tasks.index');
    Route::post('/tasks', [TaskController::class, 'store'])->name('tasks.store');
    Route::patch('/tasks/{task}/status', [TaskController::class, 'updateStatus'])->name('tasks.status');
    Route::post('/approvals/{approval}/decision', [ApprovalController::class, 'decide'])->name('approvals.decide');
    // ...
});
```

---

## 7. Business rules yang harus pindah ke backend

- **Task**: `backlog → in_progress → review → completed`; reopen dari completed kembali ke `in_progress`. Completion mengisi `completed_at`; metrics bulanan dihitung dari sini.
- **Approval**: pending hanya bisa diputuskan sekali; approve/reject menulis audit + activity; aksi lanjutan dijalankan job setelah commit.
- **Agent**: pause memblokir task baru dan instruksi; task yang sudah berjalan tetap disimpan, tidak dihapus.
- **Lead**: new → qualified → proposal → negotiation → won; won tidak bisa mundur tanpa koreksi eksplisit; won memicu onboarding.
- **Content**: draft → review → scheduled → published; publish hanya setelah approval; unschedule kembali ke review.
- **Workflow**: toggle mengubah status lokal + n8n; run manual membuat `workflow_runs` dan tidak menunggu n8n di request.
- **Settings**: `require_approval=false` harus memunculkan warning; di production sebaiknya dikunci oleh kebijakan, bukan hanya toggle.
- **Semua aksi** menulis activity; aksi sensitif menulis audit log.

---

## 8. Integrasi AI & n8n

### AI

- `App\Contracts\AgentRunner` dengan method `run(Agent $agent, AgentContext $context): AgentResult`.
- Implementasi awal: OpenAI via HTTP client Laravel; model, temperature, dan prompt di config.
- Setiap run dicatat di `agent_runs` (token, biaya, durasi, error).
- Job `RunAgentTask` dengan timeout, retry terbatas, dan idempotency key.
- Output terstruktur (JSON schema) agar mudah divalidasi.
- Tool/aksi yang boleh dipanggil agent dibatasi allowlist.
- Jangan pernah mengirim kredensial atau data sensitif ke prompt.

### n8n

- `App\Contracts\WorkflowRunner` + `N8nWorkflowRunner`.
- Simpan `n8n_workflow_id`; trigger lewat webhook/API.
- Callback webhook diverifikasi signature; update `workflow_runs`.
- `DemoWorkflowRunner` mensimulasikan run untuk lokal tanpa n8n.
- Timeout, retry, dan dead-letter/failed jobs wajib ada.

### Guardrail

- Aksi yang menghubungi klien, mempublikasikan konten, membelanjakan uang, atau deploy **wajib** approval.
- Approval disimpan sebelum job eksekusi; job mengecek status approval lagi (defense in depth).
- Ada kill switch global dan per-agent.

---

## 9. Migrasi frontend

| Prototipe                    | Laravel                                                                                |
| ---------------------------- | -------------------------------------------------------------------------------------- |
| `src/pages/*`                | `resources/js/pages/*`                                                                 |
| `src/components/ui.tsx`      | `resources/js/components/ui/*`                                                         |
| `src/index.css`              | `resources/css/app.css`                                                                |
| `App.tsx` shell              | `resources/js/layouts/AppLayout.tsx` + Inertia persistent layout                       |
| `WorkforceContext` + reducer | page props + `useForm`/`router`                                                        |
| `localStorage`               | MariaDB                                                                                |
| `src/logic.ts` metrics       | query/aggregate backend + helper presentasi                                            |
| `src/logic.test.ts`          | pindahkan aturan ke PHP feature/unit test; pertahankan test helper presentasi bila ada |

Yang tetap di client:

- Drawer/modal, command palette, toast, tab, filter UI sementara, animasi.
- Search debounce dan query string.
- Loading/empty/error state.

Yang harus hilang dari production:

- Data seed yang bisa di-reset dari UI.
- Label “demo” pada data yang sudah nyata (kecuali integrasi yang memang belum tersambung).
- `localStorage` sebagai sumber data.

---

## 10. Docker, environment, dan deployment

### Database

Buat user khusus (jangan root):

```sql
CREATE DATABASE ai_workforce CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'aiworkforce'@'%' IDENTIFIED BY '<password-kuat>';
GRANT ALL PRIVILEGES ON ai_workforce.* TO 'aiworkforce'@'%';
FLUSH PRIVILEGES;
```

`.env` inti:

```dotenv
APP_URL=http://localhost:7003
DB_CONNECTION=mariadb
DB_HOST=mariadb
DB_PORT=3306
DB_DATABASE=ai_workforce
DB_USERNAME=aiworkforce
DB_PASSWORD=<password-kuat>
SESSION_DRIVER=database
QUEUE_CONNECTION=database
CACHE_STORE=database
```

Catatan: jika `config/database.php` hasil scaffold tidak memiliki koneksi `mariadb`, gunakan `DB_CONNECTION=mysql` (protokol PDO yang sama) atau tambahkan konfigurasi `mariadb`. MariaDB 12.3 kompatibel dengan driver MySQL Laravel.

### Worker & scheduler

Approval follow-up, AI, dan n8n tidak boleh berjalan di request. Tambahkan service terpisah (image yang sama, volume yang sama):

```yaml
worker:
    image: budhiana/my-frankenphp:1.0.6.2
    working_dir: /var/www/html/ai_workforce_platform
    command: php artisan queue:work --sleep=1 --tries=3 --timeout=120
    volumes:
        - /home/baban/Projects/aiproject/ai_workforce_platform:/var/www/html/ai_workforce_platform
    depends_on: [mariadb]

scheduler:
    image: budhiana/my-frankenphp:1.0.6.2
    working_dir: /var/www/html/ai_workforce_platform
    command: php artisan schedule:work
    volumes:
        - /home/baban/Projects/aiproject/ai_workforce_platform:/var/www/html/ai_workforce_platform
    depends_on: [mariadb]
```

Sesuaikan `user: "1000:1000"` dan permission `storage/`, `bootstrap/cache/`.

### Caddy

Konfigurasi `:73` yang ada sudah benar untuk Laravel (`try_files` + `php_server`). Yang perlu dipastikan:

- Port 73 benar-benar terpublish.
- Asset Vite berada di `public/build` dan nama file ber-hash.
- Header cache `/build/*` tidak menahan `index.html` (saat ini hanya `/build/*`, aman).
- Security headers (CSP/HSTS) ditambahkan setelah HTTPS/domain final.

### Backup

- Backup harian `mariadb-dump` ke volume/host terpisah.
- Uji restore sebelum production.
- Jangan hanya mengandalkan volume `dbdata`.

---

## 11. Testing & definition of done

### Test

- Feature test per modul: create task, update status, approve/reject, advance lead, content transition, bookmark, settings.
- Policy test: hanya Founder yang boleh approve/settings; agent tidak punya akses login.
- State machine test: transisi ilegal ditolak; completion tidak double-count.
- CSV test: header, jumlah baris, escaping.
- Playwright smoke: login → overview → create task → change status → approve → refresh (data tetap).
- CI wajib: `php artisan test`, `npm run build`, `npm run typecheck`, Pint, Larastan.

### Definition of Done MVP

- Login wajib; tidak ada data tanpa autentikasi.
- Semua perubahan bertahan setelah refresh/restart (MariaDB).
- Task/approval/lead/content mengikuti aturan transisi.
- Metrics dashboard konsisten dengan data.
- Approval decisions tercatat di audit log.
- Tidak ada aksi eksternal tanpa approval.
- Responsive di 390px dan 1440px; tidak ada overflow horizontal.
- Tidak ada kredensial di repository/frontend.
- `http://localhost:7003` menyajikan aplikasi dari `public/index.php`.

---

## 12. Keputusan yang harus diambil sebelum coding

1. **Inertia vs API SPA** — rekomendasi Inertia. Jika ada rencana mobile app/API publik sejak awal, pertimbangkan API + Sanctum.
2. **Single-tenant vs multi-tenant** — jika akan dijual ke banyak perusahaan, tambahkan `workspaces` + `workspace_id` sekarang; retrofit setelah data berjalan jauh lebih mahal.
3. **OpenAI/n8n sekarang atau nanti** — bangun interface + demo mode dulu; kredensial bisa menyusul.
4. **Realtime** — polling cukup untuk v1; Reverb hanya jika kebutuhan live sudah jelas.
5. **Domain/HTTPS production** — port 73 untuk lokal; production sebaiknya domain + TLS.

---

## 13. Risiko utama

- **Port 73 dan mount belum aktif** di container yang berjalan; tanpa recreate, aplikasi tidak bisa diakses.
- **Kredensial root DB** sebaiknya segera dirotasi dan tidak dipakai aplikasi.
- **Perbedaan sumber state**: jika UI masih memakai localStorage saat backend sudah ada, data akan tidak konsisten. Migrasi harus tuntas per modul.
- **Counter vs derived metrics**: menyimpan `monthly_done` sebagai counter rawan double-credit; hitung dari `completed_at`.
- **Aksi eksternal tanpa approval** adalah risiko bisnis/keamanan tertinggi.
- **Queue worker tidak berjalan** membuat AI/n8n/approval follow-up tidak pernah selesai; ini harus menjadi bagian deployment, bukan afterthought.
- **Container user uid 1000** bisa menyebabkan error permission pada `storage/`/`bootstrap/cache/` jika file dibuat oleh root.
- **n8n/OpenAI** menambah biaya, latency, dan failure mode; butuh timeout, retry, budget cap, dan kill switch.

---

## 14. Langkah berikutnya

1. ~~Recreate container dan verifikasi `http://localhost:7003` + mount folder.~~ Selesai.
2. ~~Siapkan database/user aplikasi + scaffold Laravel 13 + merge UI.~~ Selesai; `git init` belum.
3. ~~Fase 2: migrations, models, enum, seeder domain.~~ Selesai (12 tabel + `WorkforceSeeder`).
4. ~~Vertical slice Tasks & Projects.~~ Selesai; termasuk Approvals, Agents, Workflows, Knowledge, CRM, Marketing, Settings.
5. ~~Fase 5: queue worker + scheduler di compose, integrasi OpenAI + n8n lokal, run workflow dengan timeout/retry/kill switch.~~ Selesai (driver default `fake`; isi `OPENAI_API_KEY` + `N8N_WEBHOOK_URL` untuk live).
6. ~~Fase 6: Reverb, audit log viewer.~~ Selesai (teruji 2 tab).
7. ~~`git init` + commit baseline.~~ Selesai (`9dc4407`). Tersisa: jadwalkan `scripts/backup-db.sh` (cron), rotasi kredensial (root DB dipakai project lain di container yang sama).

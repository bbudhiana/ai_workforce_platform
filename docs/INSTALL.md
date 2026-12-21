# Panduan Implementasi & Deployment — IndoEZ AI Workforce

Panduan langkah demi langkah untuk **memasang, menjalankan, dan memakai** IndoEZ AI Workforce dari server kosong sampai siap dipakai produksi. Dokumen ini ditulis berurutan: jangan lompat tahap, karena tiap tahap bergantung pada tahap sebelumnya.

- **Target pembaca:** developer / operator yang memegang server baru.
- **Hasil akhir:** aplikasi berjalan di domain Anda (HTTPS), login Founder berfungsi, data tersimpan di MariaDB, AI/n8n/realtime/queue/digest aktif, dan backup berjalan harian.
- **Estimasi waktu:** 60–90 menit untuk setup lokal dengan Docker; tambah 30–60 menit untuk domain + TLS + integrasi live.

> **Catatan variabel environment:** dokumen ini memakai `$APP_DIR` untuk folder aplikasi (contoh: `/home/baban/Projects/aiproject/ai_workforce_platform`), `$DOMAIN` untuk domain production (contoh: `workforce.example.com`), dan `<...>` untuk nilai rahasia yang Anda isi sendiri. Jangan pernah commit file `.env` atau kredensial apa pun.

---

## Daftar Isi

1. [Arsitektur ringkas](#1-arsitektur-ringkas)
2. [Persiapan](#2-persiapan)
3. [Tahap 1 — Siapkan repositori & folder aplikasi](#tahap-1--siapkan-repositori--folder-aplikasi)
4. [Tahap 2 — Siapkan database MariaDB](#tahap-2--siapkan-database-mariadb)
5. [Tahap 3 — Konfigurasi `.env`](#tahap-3--konfigurasi-env)
6. [Tahap 4 — Install dependency & build frontend](#tahap-4--install-dependency--build-frontend)
7. [Tahap 5 — Migrasi & seed data](#tahap-5--migrasi--seed-data)
8. [Tahap 6 — Jalankan aplikasi (web server)](#tahap-6--jalankan-aplikasi-web-server)
9. [Tahap 7 — Jalankan worker & scheduler](#tahap-7--jalankan-worker--scheduler)
10. [Tahap 8 — Verifikasi instalasi](#tahap-8--verifikasi-instalasi)
11. [Tahap 9 — Integrasi live (OpenAI, n8n, realtime, email digest)](#tahap-9--integrasi-live-openai-n8n-realtime-email-digest)
12. [Tahap 10 — Ambil alih akun Founder & keamanan](#tahap-10--ambil-alih-akun-founder--keamanan)
13. [Tahap 11 — Penggunaan harian](#tahap-11--penggunaan-harian)
14. [Tahap 12 — Go live ke production](#tahap-12--go-live-ke-production)
15. [Tahap 13 — Backup & restore](#tahap-13--backup--restore)
16. [Tahap 14 — Update & maintenance](#tahap-14--update--maintenance)
17. [Troubleshooting](#troubleshooting)
18. [Checklist go-live](#checklist-go-live)

---

## 1. Arsitektur ringkas

```
Browser
  │  https://<domain>
  ▼
Caddy / FrankenPHP  ──►  public/index.php
  │
  ▼
Laravel 13 (Inertia + React 19)
  ├── Controllers / Form Requests / Support
  ├── Queue worker (database) ──► OpenAI / n8n
  ├── Scheduler ───────────────► digest harian, prune queue
  └── Reverb (WebSocket) ──────► reload props antar-tab
  │
  ▼
MariaDB (container `mariadb`)  ──► DB `ai_workforce`
```

Komponen yang **wajib** ada:

| Komponen                                           | Fungsi                                              | Tanpa ini                                |
| -------------------------------------------------- | --------------------------------------------------- | ---------------------------------------- |
| PHP 8.4+ (di sini PHP 8.5 di container FrankenPHP) | Menjalankan Laravel                                 | —                                        |
| MariaDB / MySQL                                    | Data domain                                         | Aplikasi tidak bisa login/simpan apa pun |
| Node.js 20+ + npm                                  | Build asset React (hanya saat build, bukan runtime) | Halaman blank / asset 404                |
| Web server dengan `public/` sebagai root           | Serve aplikasi                                      | —                                        |
| Queue worker                                       | Menjalankan AI job & pasca-approval                 | "Run with AI" tidak pernah selesai       |
| Scheduler                                          | Digest harian & housekeeping                        | Tidak ada email digest                   |

Komponen yang **opsional** (bisa mix-and-match):

| Komponen       | Fungsi                               | Alternatif tanpa ini                                  |
| -------------- | ------------------------------------ | ----------------------------------------------------- |
| Reverb         | Realtime reload antar-tab            | Halaman tetap jalan, cukup refresh manual             |
| OpenAI API key | Agen benar-benar menghasilkan output | Driver `fake` (offline, output dummy)                 |
| n8n            | Menjalankan workflow sungguhan       | Run workflow dicatat `simulated` (tetap sukses lokal) |
| SMTP           | Email digest & reset password        | `MAIL_MAILER=log` (email hanya masuk log)             |

Yang tidak boleh dilakukan:

- Menaruh API key di frontend (`resources/js/`) — semua kunci hanya di `.env` server.
- Memakai user DB `root` untuk aplikasi.
- Menjalankan `php artisan migrate:fresh` di production — script ini menolak saat `APP_ENV=production` (DB::prohibitDestructiveCommands), tapi tetap jangan.

---

## 2. Persiapan

### 2.1 Kebutuhan perangkat

**Minimal (semua dalam satu server/Docker):**

| Komponen                   | Versi / catatan                                                                         |
| -------------------------- | --------------------------------------------------------------------------------------- |
| Docker + Docker Compose v2 | `docker compose version` → v2.x                                                         |
| CPU/RAM                    | 2 vCPU / 2 GB RAM cukup untuk 5 container (app, reverb, queue, scheduler, mariadb)      |
| Disk                       | 5 GB (image + DB + log + backup)                                                        |
| Port                       | 80/443 (atau port host lain saat lokal, mis. 7003 untuk app dan 7011 untuk Reverb)      |
| PHP (di dalam container)   | ≥ 8.4 dengan ekstensi: `pdo_mysql`, `mbstring`, `openssl`, `xml`, `curl`, `zip`, `intl` |
| Node.js + npm              | Node ≥ 20 (build asset; tidak perlu di server production bila build dilakukan di CI)    |
| Composer                   | v2                                                                                      |

Di lingkungan ini image `budhiana/my-frankenphp:1.0.6.2` sudah berisi PHP 8.5 + Node 26 + Composer 2.11, jadi Anda hanya butuh Docker di host.

**Jika tidak memakai Docker**, siapkan terpisah: PHP-FPM + Nginx/Caddy, MariaDB, Node, Composer, supervisord (untuk `queue:work` dan `schedule:work`), dan proses `reverb:start` (atau matikan realtime dengan `VITE_REVERB_APP_KEY` kosong).

### 2.2 Cek environment di server

```bash
docker --version
docker compose version
# atau (non-Docker):
php -v && composer --version && node -v && npm -v && mysql --version
```

### 2.3 Siapkan kredensial sebelum mulai

Kumpulkan ini dulu supaya tidak bolak-balik mengedit `.env`:

| Nilai                          | Cara mendapatkan                                                                            |
| ------------------------------ | ------------------------------------------------------------------------------------------- |
| Password user DB `aiworkforce` | Buat sendiri: minimal 24 karakter acak, mis. `openssl rand -base64 32`                      |
| Password Founder               | Buat sendiri: minimal 12 karakter campuran (production mewajibkan ini)                      |
| `OPENAI_API_KEY`               | https://platform.openai.com/api-keys (opsional; kosongkan untuk mode `fake`)                |
| URL webhook n8n                | Dari n8n → Workflow → Webhook node → Production URL, mis. `https://n8n.example.com/webhook` |
| `N8N_CALLBACK_SECRET`          | Buat sendiri: `openssl rand -hex 32`                                                        |
| Konfigurasi SMTP               | Dari provider email (opsional; tanpa ini gunakan `MAIL_MAILER=log`)                         |

> **Jangan pakai password `root` MariaDB untuk aplikasi.** User aplikasi harus punya hak hanya pada database `ai_workforce`.

---

## Tahap 1 — Siapkan repositori & folder aplikasi

### 1.1 Ambil kode

```bash
git clone <repo-url> "$APP_DIR"
cd "$APP_DIR"
```

Jika Anda menyalin dari mesin lain (tidak ada remote git), cukup salin foldernya lalu pastikan versi PHP/Node sesuai daftar di atas.

### 1.2 Buat file `.env`

```bash
cp .env.example .env
```

Anda akan mengisi nilainya di Tahap 3. Untuk saat ini cukup pastikan file ada dan tidak di-commit (`.env` sudah ada di `.gitignore`).

> `.env.example` sudah diisi nilai default untuk stack Docker (database `mysql`/`mariadb`, host `mariadb`, `ai_workforce`). Anda tetap perlu menimpa kredensial di Tahap 3 — **jangan** menjalankan `php artisan migrate` sebelum `.env` selesai.

### 1.3 Pastikan folder bisa ditulis proses container

Container memakai user `1000:1000`. Jalankan dari host (bukan dari dalam container):

```bash
mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache
chmod -R 775 storage bootstrap/cache
```

Jika host Anda bukan UID 1000, gunakan `chown -R 1000:1000 storage bootstrap/cache`.

### 1.4 (Docker) Siapkan jaringan bersama

Semua container project ini memakai network `fr_network` yang sama dengan container `frankenphp` (web server) dan `mariadb`. Cek dulu:

```bash
docker network ls | grep fr_network
```

Jika belum ada:

```bash
docker network create fr_network
```

---

## Tahap 2 — Siapkan database MariaDB

### 2.1 Buat database dan user aplikasi

Masuk ke container MariaDB sebagai admin (di lingkungan ini `root` + password admin MariaDB; di server baru Anda menyediakan admin sendiri):

```bash
docker exec -it mariadb mariadb -u<admin-user> -p
```

Jalankan SQL (ganti `<password-kuat>` dengan password dari Tahap 2.3):

```sql
CREATE DATABASE IF NOT EXISTS ai_workforce
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'aiworkforce'@'%' IDENTIFIED BY '<password-kuat>';
GRANT ALL PRIVILEGES ON ai_workforce.* TO 'aiworkforce'@'%';
FLUSH PRIVILEGES;
```

Verifikasi:

```sql
SHOW DATABASES LIKE 'ai_workforce';
SHOW GRANTS FOR 'aiworkforce'@'%';
```

Harus muncul `GRANT ALL PRIVILEGES ON \`ai_workforce\`.* TO \`aiworkforce\`@\`%\``.

### 2.2 Uji koneksi dari user aplikasi

```bash
docker exec mariadb mariadb -uaiworkforce -p'<password-kuat>' ai_workforce -e "SELECT 1;"
```

Hasil `1` berarti siap. Jika `Access denied`, ulangi 2.1 (cek nama host `'%'`).

**Tanpa Docker:** syntax SQL sama; sambungkan dengan `mysql -h <host> -u root -p`.

---

## Tahap 3 — Konfigurasi `.env`

Edit `.env` dan sesuaikan blok berikut. Ini adalah konfigurasi produksi yang direkomendasikan (untuk lokal, `APP_ENV=local`, `APP_DEBUG=true`, dan URL `http://localhost:7003` juga sah).

### 3.1 Bagian aplikasi

```dotenv
APP_NAME="IndoEZ AI Workforce"
APP_ENV=production
APP_KEY=
APP_DEBUG=false
APP_URL=https://$DOMAIN

APP_LOCALE=en
APP_FALLBACK_LOCALE=en
APP_FAKER_LOCALE=en_US
```

Lalu buat application key (satu kali):

```bash
docker exec frankenphp sh -lc 'cd /var/www/html/ai_workforce_platform && php artisan key:generate'
```

Contoh path di dalam container `/var/www/html/ai_workforce_platform` mengikuti mount di `docker-compose.yml`. Jika Anda memasang folder di lokasi lain, sesuaikan kedua sisi (`docker-compose.yml` volume dan path di perintah `docker exec`).

### 3.2 Bagian database, session, queue, cache

```dotenv
DB_CONNECTION=mysql
DB_HOST=mariadb
DB_PORT=3306
DB_DATABASE=ai_workforce
DB_USERNAME=aiworkforce
DB_PASSWORD=<password-kuat>

SESSION_DRIVER=database
QUEUE_CONNECTION=database
CACHE_STORE=database
BROADCAST_CONNECTION=reverb
```

> Laravel memakai koneksi `mysql` untuk MariaDB — protokol PDO-nya sama. `DB_HOST=mariadb` adalah nama container di network `fr_network`; jika MariaDB ada di host lain, isi hostname yang benar.

### 3.3 Mailer

Untuk mencoba tanpa SMTP:

```dotenv
MAIL_MAILER=log
```

Untuk produksi dengan SMTP (wajib bila ingin digest harian benar-benar terkirim):

```dotenv
MAIL_MAILER=smtp
MAIL_HOST=smtp.example.com
MAIL_PORT=587
MAIL_USERNAME=<user>
MAIL_PASSWORD=<password>
MAIL_FROM_ADDRESS="no-reply@$DOMAIN"
MAIL_FROM_NAME="IndoEZ AI Workforce"
```

### 3.4 Akun Founder

```dotenv
FOUNDER_EMAIL=founder@indoez.ai
FOUNDER_PASSWORD=<password-founder>
```

- `FOUNDER_EMAIL` + `FOUNDER_PASSWORD` dipakai **hanya oleh seeder** untuk membuat akun awal (Tahap 5).
- Mengubah nilainya setelah seeding **tidak** mengubah akun yang sudah ada. Untuk mengganti password nanti: login → Settings → Security, atau jalankan `php artisan db:seed --class=DatabaseSeeder --force` ulang (hati-hati: seeder juga meng-upsert data demo).
- Password production minimal 12 karakter dengan huruf besar-kecil, angka, dan simbol (`Password::defaults()`).

### 3.5 AI + n8n

```dotenv
WORKFORCE_AI_ENABLED=true
WORKFORCE_AI_DRIVER=fake          # ganti ke `openai` setelah API key diisi
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_TIMEOUT=90

N8N_WEBHOOK_URL=                   # kosong = run workflow dicatat `simulated`
N8N_BASE_URL=http://localhost:5678 # dipakai link "Open n8n"
N8N_API_KEY=
N8N_CALLBACK_SECRET=
```

| Variabel                     | Efek                                                                                                                                 |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `WORKFORCE_AI_ENABLED=false` | Kill switch total: semua job AI berhenti, endpoint `POST /tasks/{task}/ai` ditolak, digest dilewati. Bisa diubah tanpa deploy ulang. |
| `WORKFORCE_AI_DRIVER=fake`   | Orchestrator offline; output dummy berlabel; cocok untuk develop/demo.                                                               |
| `WORKFORCE_AI_DRIVER=openai` | Panggilan nyata ke Chat Completions API; butuh `OPENAI_API_KEY`.                                                                     |
| `N8N_WEBHOOK_URL`            | Base URL webhook n8n. Run memanggil `{N8N_WEBHOOK_URL}/{n8n_workflow_id atau id workflow}`. Kosong → `simulated`.                    |

### 3.6 Kalender & zona waktu

```dotenv
WORKFORCE_TIMEZONE=Asia/Jakarta
WORKFORCE_DEMO_DATE=2027-01-05
```

- `WORKFORCE_TIMEZONE` dipakai untuk semua label tanggal di UI (`Today/Tomorrow`, tanggal topbar, kalender Marketing) dan jadwal digest.
- `WORKFORCE_DEMO_DATE` adalah tanggal anchor data demo (seeder). Ganti bila Anda ingin data demo "mengikuti" tanggal lain; tidak memengaruhi data yang dibuat user.

### 3.7 Realtime (Reverb)

Lokal (Reverb di host `localhost:7011`, mengikuti `docker-compose.yml`):

```dotenv
REVERB_APP_ID=946438
REVERB_APP_KEY=<kunci>
REVERB_APP_SECRET=<rahasia>
REVERB_HOST=reverb
REVERB_PORT=8080
REVERB_SCHEME=http

VITE_REVERB_APP_KEY=<kunci yang sama dengan REVERB_APP_KEY>
VITE_REVERB_HOST=localhost
VITE_REVERB_PORT=7011
VITE_REVERB_SCHEME=http
```

> `VITE_*` di-bake ke bundle JavaScript saat **build**. Setiap kali mengubah `VITE_REVERB_*` atau `VITE_APP_NAME`, jalankan `npm run build` ulang.
> Jika Reverb tidak dipakai, kosongkan `VITE_REVERB_APP_KEY` → frontend otomatis tidak membuka koneksi WebSocket (`realtimeEnabled = false`).

### 3.8 Cek ulang

```bash
docker exec frankenphp sh -lc 'cd /var/www/html/ai_workforce_platform && php artisan about --only=environment,drivers'
```

Pastikan Database = `mysql`, Queue = `database`, Broadcasting = `reverb`, Mail sesuai pilihan, URL benar.

---

## Tahap 4 — Install dependency & build frontend

Jalankan dari host (Node tersedia di host, atau jalankan di dalam container FrankenPHP yang juga punya Node):

```bash
composer install --no-dev --optimize-autoloader --no-interaction
npm ci
npm run build
npm run types:check
```

- `composer install --no-dev` melewati dependency test/lint — cocok untuk production. Untuk development gunakan `composer install`.
- `npm ci` mengikuti `package-lock.json` persis.
- `npm run build` menghasilkan `public/build/` (asset ber-hash, di-ignore git).
- `npm run types:check` harus bersih (0 error).

**Jika mengubah `docker-compose.yml` volume** (folder project tidak di `/home/baban/Projects/aiproject/ai_workforce_platform`), edit path di blok `volumes:` pada `docker-compose.yml` sebelum lanjut.

Setelah build, pastikan asset ada:

```bash
ls public/build/manifest.json
```

---

## Tahap 5 — Migrasi & seed data

### 5.1 Jalankan migrasi

```bash
docker exec frankenphp sh -lc 'cd /var/www/html/ai_workforce_platform && php artisan migrate --force'
```

Perintah ini membuat semua tabel (users, agents, projects, tasks, approvals, workflows, workflow_runs, documents, document_sections, document_bookmarks, leads, content_items, activities, settings, audit_logs, agent_runs, jobs, sessions, cache, dst.).

### 5.2 Seed Founder + data demo

```bash
docker exec frankenphp sh -lc 'cd /var/www/html/ai_workforce_platform && php artisan db:seed --force'
```

Yang dibuat `DatabaseSeeder`:

1. **Akun Founder** dari `FOUNDER_EMAIL` / `FOUNDER_PASSWORD` (email sudah terverifikasi).
2. **Dataset demo** (`WorkforceSeeder`): 5 agen, 4 project, 10 task, 5 approval, 6 workflow, dokumen, lead, konten, aktivitas, dan setting workspace (`IndoEZ HQ`, `Asia/Jakarta`).

> **Data demo diberi label ilustratif di UI.** Jika ingin mulai dari data bersih tanpa demo, lihat [Tahap 12.4](#124-start-bersih-tanpa-data-demo).

Verifikasi cepat:

```bash
docker exec mariadb mariadb -uaiworkforce -p'<password-kuat>' ai_workforce \
  -e "SELECT COUNT(*) AS users FROM users; SELECT COUNT(*) AS agents FROM agents; SELECT COUNT(*) AS tasks FROM tasks;"
```

Harus: users=1, agents=5, tasks=10.

### 5.3 Catatan jika migrasi gagal

- `Table 'x' already exists`: database bekas instalasi lain. Hanya di environment non-production dan bila Anda yakin datanya boleh hilang:
    ```bash
    docker exec frankenphp sh -lc 'cd /var/www/html/ai_workforce_platform && php artisan migrate:fresh --seed --force'
    ```
- `Access denied for user`: kembali ke Tahap 2 & 3.2.
- `could not find driver`: ekstensi `pdo_mysql` tidak ada di PHP runtime — pakai image yang benar.

---

## Tahap 6 — Jalankan aplikasi (web server)

Panduan ini memakai container `frankenphp` yang sudah ada di host (Caddy mount volume project di `/var/www/html/ai_workforce_platform` dan listen di `:73`, dipublish ke `7003`).

### 6.1 Verifikasi konfigurasi Caddy

Blok `:73` di `/home/baban/Projects/frontend/Caddyfile` harus berisi:

```
:73 {
    root * /var/www/html/ai_workforce_platform/public
    ...
    try_files {path} {path}/ /index.php?{query}
    php_server
    file_server
}
```

Reload Caddy setelah mengubahnya:

```bash
docker exec frankenphp sh -lc 'caddy reload --config /etc/caddy/Caddyfile'
```

### 6.2 Verifikasi web server hidup

```bash
curl -sI http://localhost:7003/ | head -3
```

- `302` ke `/login` → benar (tamu diarahkan ke login).
- `500` → cek `storage/logs/laravel.log`.
- Koneksi ditolak → container `frankenphp` belum mount folder atau port belum dipublish.

### 6.3 (Alternatif lokal tanpa Docker)

```bash
php artisan serve --host=0.0.0.0 --port=8000
```

Lalu buka `http://localhost:8000`. Untuk production tanpa Docker gunakan Nginx/Caddy dengan root ke `public/` dan jalankan `php-fpm`.

---

## Tahap 7 — Jalankan worker & scheduler

Tiga service ini didefinisikan di `docker-compose.yml` project:

| Service     | Container               | Peran                                                               |
| ----------- | ----------------------- | ------------------------------------------------------------------- |
| `reverb`    | `aiworkforce-reverb`    | WebSocket server (host port `7011` → `8080`)                        |
| `queue`     | `aiworkforce-queue`     | Menjalankan job: `RunAgentTask`, `ExecuteApprovedAction`, broadcast |
| `scheduler` | `aiworkforce-scheduler` | `schedule:work`: digest harian, prune queue mingguan                |

### 7.1 Jalankan

```bash
cd "$APP_DIR"
docker compose up -d
docker compose ps
```

Tunggu ~5 detik, lalu cek log:

```bash
docker logs --tail 20 aiworkforce-reverb
docker logs --tail 20 aiworkforce-queue
docker logs --tail 20 aiworkforce-scheduler
```

Tidak boleh ada error fatal berulang. Catatan: `aiworkforce-reverb` menjalankan `php artisan config:clear` saat start — ini normal.

### 7.2 Cek scheduler

```bash
docker exec frankenphp sh -lc 'cd /var/www/html/ai_workforce_platform && php artisan schedule:list'
```

Harus tampil tiga entri, termasuk:

```
0 7 * * *  php artisan workforce:digest ... Next Due: ...
```

### 7.3 Catatan setelah mengubah `.env` di production

Container `reverb` sudah `config:clear` otomatis. Untuk aplikasi & worker, jalankan:

```bash
docker exec frankenphp sh -lc 'cd /var/www/html/ai_workforce_platform && php artisan config:cache && php artisan route:cache && php artisan view:cache'
docker restart aiworkforce-queue aiworkforce-scheduler
```

(Jika memakai `config:cache`, ingat: **setiap** perubahan `.env` harus diikuti `config:cache` ulang, kalau tidak Laravel membaca cache lama.)

### 7.4 (Alternatif tanpa Docker)

Jalankan lewat supervisor/systemd:

- `php artisan queue:work --queue=default --tries=3 --backoff=10,60 --max-time=3600 --sleep=3`
- `php artisan schedule:work`
- `php artisan reverb:start --host=0.0.0.0 --port=8080` (opsional bila realtime dipakai)

---

## Tahap 8 — Verifikasi instalasi

Jalankan berurutan; jangan lanjut sebelum semuanya lolos.

### 8.1 Test suite

```bash
docker exec frankenphp sh -lc 'cd /var/www/html/ai_workforce_platform && php artisan test'
```

Harapan: **88 passed (336 assertions)**. Test memakai SQLite in-memory + queue sync + mail array (lihat `phpunit.xml`), jadi tidak menyentuh database production.

### 8.2 Smoke test manual di browser

1. Buka `http://localhost:7003/` → harus redirect ke `/login`.
2. Login `founder@indoez.ai` + `FOUNDER_PASSWORD`.
3. Cek **Overview**: skor workforce, "Next Founder gate" menampilkan approval pending nyata, badge delta on-time.
4. Klik **AI Employees → Dian → Run with AI** (atau buka task lalu tombol Run with AI di drawer). Dengan driver `fake`, job berjalan di queue dan output muncul di drawer (status + model + markdown). Cek `docker logs aiworkforce-queue` menunjukkan job diproses.
5. Buka **Tasks & Projects** → New task → pilih tanggal di input date → simpan → refresh: data tetap ada, tanggal tampil sebagai `Today/Tomorrow/Mar 4` sesuai tanggal.
6. **Approvals** → Approve salah satu → status berubah, activity tercatat, dan job `ExecuteApprovedAction` masuk queue.
7. **Analytics & Reports** → Export CSV → file ter-download; angka KPI berasal dari DB (bukan literal).
8. **Automation** → Run workflow → status/aktivitas sesuai (dengan `N8N_WEBHOOK_URL` kosong: `simulated`).
9. **Settings → Activity & audit**: mutasi tadi tercatat dengan IP & payload ter-redact.
10. Realtime: buka dua tab, lakukan aksi di tab A → tab B reload props otomatis (jika Reverb aktif).

### 8.3 Cek tambahan

```bash
# Security headers hadir?
curl -sI http://localhost:7003/login | grep -iE "x-frame-options|referrer-policy|x-content-type"
# Worker tidak ada error?
docker logs --tail 10 aiworkforce-queue
# Digest bisa dijalankan manual (dengan MAIL_MAILER=log, lihat storage/logs/laravel.log)
docker exec frankenphp sh -lc 'cd /var/www/html/ai_workforce_platform && php artisan workforce:digest'
```

---

## Tahap 9 — Integrasi live (OpenAI, n8n, realtime, email digest)

Semua langkah ini opsional per komponen. Setiap kali selesai mengubah `.env`, jalankan ulang cache & restart worker (Tahap 7.3) lalu `npm run build` bila yang berubah variabel `VITE_*`.

### 9.1 OpenAI (agen menghasilkan output nyata)

1. Isi di `.env`:
    ```dotenv
    WORKFORCE_AI_DRIVER=openai
    OPENAI_API_KEY=sk-...
    OPENAI_MODEL=gpt-4o-mini        # sesuaikan model yang tersedia di akun Anda
    OPENAI_TIMEOUT=90
    ```
2. Terapkan: `php artisan config:cache` lalu `docker restart aiworkforce-queue`.
3. Verifikasi di **Settings → Integrations**: OpenAI API harus hijau dan menampilkan `openai · <model>`.
4. Jalankan "Run with AI" pada satu task. Output disimpan di `agent_runs` (model, token in/out, output) dan task pindah ke `review`.
5. Jika gagal: cek `storage/logs/laravel.log` dan kartu run di drawer task. Job retry otomatis 3× (backoff 10dtk, 60dtk) lalu tercatat `failed` + task kembali `backlog`.

**Kill switch darurat:** ubah `WORKFORCE_AI_ENABLED=false` → `config:cache` → restart queue. Semua job AI langsung tidak dieksekusi; endpoint AI menolak.

**Biaya & keamanan:**

- Setiap run memakai token berbayar di akun OpenAI Anda. Batasi model ke yang murah untuk default.
- Data yang dikirim ke OpenAI: judul task, project, priority, due, deskripsi task, serta nama/role/mandat agen. Jangan menaruh rahasia di deskripsi task.

### 9.2 n8n

**Mode A — belum ada n8n (default):** biarkan `N8N_WEBHOOK_URL` kosong. Run tetap tercatat di `workflow_runs` dengan status `simulated` dan UI tetap bisa dipakai.

**Mode B — n8n sudah berjalan (lokal atau hosted):**

1. Di n8n, buat workflow dengan **Webhook node** (method `POST`). Catat URL production-nya.
2. Di `.env`:
    ```dotenv
    N8N_WEBHOOK_URL=https://n8n.example.com/webhook
    N8N_BASE_URL=https://n8n.example.com     # untuk tombol "Open n8n"
    N8N_API_KEY=<api key n8n>                 # dikirim sebagai header X-N8N-API-KEY
    N8N_CALLBACK_SECRET=$(openssl rand -hex 32)
    ```
3. Terapkan: `config:cache` + `docker restart aiworkforce-queue`.
4. Pemetaan workflow: setiap baris `workflows` punya id (`wf-1` … `wf-6`) dan `n8n_workflow_id` (nullable). Webhook dipanggil ke `{N8N_WEBHOOK_URL}/{n8n_workflow_id ?: workflow.id}`.
    - Cukup buat satu webhook per workflow dengan path `wf-1`, `wf-2`, dst., **atau** isi kolom `n8n_workflow_id`:
        ```bash
        docker exec mariadb mariadb -uaiworkforce -p'<password-kuat>' ai_workforce \
          -e "UPDATE workflows SET n8n_workflow_id='<id-di-n8n>' WHERE id='wf-1';"
        ```
5. Pesan yang dikirim ke n8n: `{"workflow":"wf-1","name":"...","workflow_run_id":123}`.
6. **Callback (opsional):** agar status run berubah dari `running` ke `success`/`failed` saat n8n selesai, tambahkan HTTP Request node di akhir workflow n8n:

    ```
    POST https://$DOMAIN/webhooks/n8n/callback
    Header: Content-Type: application/json
    Header: X-N8N-Signature: <HMAC-SHA256 hex dari body mentah, pakai N8N_CALLBACK_SECRET>
    Body: {"execution_id": "<id eksekusi n8n>", "status": "success"}   # atau "failed" + "error"
    ```

    Endpoint ini **tidak** memakai session; autentikasinya adalah HMAC-SHA256 dari body mentah dengan `N8N_CALLBACK_SECRET` (fallback ke `N8N_API_KEY`). Body tidak cocok → `401`; secret belum diisi → `503`; execution_id tak dikenal → `404`.

    Contoh perhitungan signature di n8n (Code node, crypto builtin):

    ```js
    const crypto = require('crypto');
    const body = JSON.stringify({
        execution_id: $json.executionId,
        status: 'success',
    });
    const signature = crypto
        .createHmac('sha256', '<N8N_CALLBACK_SECRET>')
        .update(body)
        .digest('hex');
    return [{ json: { body, signature } }];
    ```

    Lalu HTTP Request node: kirim `body` sebagai **raw** body dan header `X-N8N-Signature: {{ $json.signature }}`.

**Keamanan:** siapa pun yang bisa memanggil webhook n8n Anda bisa memicu workflow. Batasi dengan autentikasi basic/header di sisi n8n atau firewall IP.

### 9.3 Realtime (Reverb)

> Langkah manual lengkap untuk start/restart Caddy, worker, dan verifikasi WebSocket di VPS ada di [docs/RUNBOOK-MANUAL.md](RUNBOOK-MANUAL.md).

- Lokal sudah dikonfigurasi (Tahap 3.7 + service `reverb` di `docker-compose.yml`).
- Production dengan HTTPS: Reverb berada di belakang reverse proxy Caddy pada domain yang sama:
    - Caddy mem-proxy path Reverb (`/app/*`, `/apps/*`) ke `aiworkforce-reverb:8080` di jaringan `fr_network`.
    - `REVERB_HOST=aiworkforce-reverb`, `REVERB_PORT=8080`, `REVERB_SCHEME=http` dipakai server/queue untuk publish internal.
    - Browser memakai `VITE_REVERB_HOST=aiworkforce.indoez.com`, `VITE_REVERB_PORT=443`, `VITE_REVERB_SCHEME=https`, dan `VITE_REVERB_APP_KEY` yang sama dengan `REVERB_APP_KEY`.
    - `REVERB_APP_ID`, `REVERB_APP_KEY`, `REVERB_APP_SECRET` dibuat acak sekali oleh deploy dan disimpan di `.env` VPS.
- Contoh blok Caddy (site `aiworkforce.indoez.com`):
    ```caddyfile
    @reverb path /app/* /apps/*
    handle @reverb {
        reverse_proxy aiworkforce-reverb:8080
    }
    handle {
        root * /var/www/html/aiworkforce.indoez.com/public
        php_server
        file_server
    }
    ```
- Setelah mengubah `VITE_*`: `npm run build`.
- Bila realtime tidak dipakai: kosongkan `VITE_REVERB_APP_KEY` dan set `BROADCAST_CONNECTION=null`, lalu `npm run build`. Aplikasi tetap berfungsi; tab lain perlu refresh manual.

### 9.4 Email digest harian

Scheduler menjalankan `php artisan workforce:digest` setiap hari jam **07:00** pada zona `WORKFORCE_TIMEZONE`.

1. Isi `MAIL_*` dengan SMTP nyata (Tahap 3.3).
2. Pastikan setting workspace `daily_digest = true` (default di Settings → Workspace; bisa di-toggle dari UI).
3. Uji:
    ```bash
    docker exec frankenphp sh -lc 'cd /var/www/html/ai_workforce_platform && php artisan workforce:digest'
    ```
4. Isi email: jumlah agen aktif, task selesai 24 jam terakhir, daftar approval pending (judul, due, risiko), tanggal dalam zona workspace.
5. Bila `WORKFORCE_AI_ENABLED=false` atau `daily_digest=false`, command selesai tanpa mengirim email (by design).

---

## Tahap 10 — Ambil alih akun Founder & keamanan

### 10.1 Login pertama

- URL: `http://localhost:7003/login` (atau `https://$DOMAIN/login`).
- Kredensial: `FOUNDER_EMAIL` + `FOUNDER_PASSWORD` dari `.env`.

### 10.2 Ganti password & aktifkan 2FA

1. Login → buka **Settings → Profile** (atau menu akun) → ubah nama/email bila perlu.
2. **Settings → Security** → ganti password. Setelah itu `FOUNDER_PASSWORD` di `.env` boleh dihapus/dikosongkan (tidak dipakai runtime).
3. Aktifkan **Two-Factor Authentication** dari halaman Security.
4. Password reset publik (`/forgot-password`) butuh email aktif; tanpa SMTP, reset tidak sampai — pastikan 2FA recovery code disimpan.

### 10.3 Checklist keamanan

- [ ] `APP_ENV=production`, `APP_DEBUG=false`.
- [ ] `APP_KEY` terisi (unique per environment).
- [ ] `.env` tidak masuk git (`git check-ignore .env` → `.env`).
- [ ] Database memakai user khusus `aiworkforce` (bukan root).
- [ ] Password `root` MariaDB tidak dipakai aplikasi; rotasi bila pernah bocor.
- [ ] HTTPS aktif (Tahap 12).
- [ ] `FOUNDER_PASSWORD` awal sudah diganti lewat UI.
- [ ] Registrasi publik memang tidak ada (starter kit tidak mengaktifkan `Features::registration()`).
- [ ] Rate limit aktif: route web `throttle:120,1`, password `throttle:6,1`, callback n8n `throttle:120,1`.
- [ ] `php artisan config:cache`, `route:cache`, `view:cache` dijalankan di production.

### 10.4 Rotasi kunci

| Kunci                 | Cara rotasi                                                                                                                                                                                            |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `APP_KEY`             | Sampai data terenkripsi tidak penting: `php artisan key:generate` (semua session/cookie invalid). Untuk production, rencanakan dengan benar — `APP_KEY` dipakai untuk enkripsi cookie & data sensitif. |
| `OPENAI_API_KEY`      | Ganti di `.env` → `config:cache` → restart `aiworkforce-queue`.                                                                                                                                        |
| `N8N_CALLBACK_SECRET` | Ganti di `.env` + di n8n → `config:cache`.                                                                                                                                                             |
| Password DB           | `ALTER USER 'aiworkforce'@'%' IDENTIFIED BY '<baru>';` lalu update `.env` → `config:cache`.                                                                                                            |

---

## Tahap 11 — Penggunaan harian

Alur kerja yang didukung (semua aturan ditegakkan di server):

1. **Delegate work** (Overview) atau **New task** (Tasks & Projects) → pilih agen, prioritas, tanggal jatuh tempo.
2. Agen mengerjakan task: tombol **Run with AI** (bila AI aktif) membuat draft di `review`. Tanpa AI, perubahan status dilakukan manual: `backlog → in_progress → review → completed`.
3. **Approvals**: setiap aksi eksternal (publish, kirim proposal, spend, deploy) menunggu keputusan Founder. Approve → job `ExecuteApprovedAction` mengeksekusi aksi (konten tertaut dipublikasikan; kategori `Outbound`/`email` dikirim lewat mailer terkonfigurasi; kategori lain dicatat sebagai run sukses); reject mencatat keputusan dengan catatan (catatan opsional di server, disarankan diisi). Keputusan tidak bisa diubah dua kali.
4. **Agents**: pause agen memblokir task baru & instruksi untuk agen itu. Instruksi Founder menjadi task baru.
5. **CRM**: lead `new → qualified → proposal → negotiation → won` (satu tahap per aksi).
6. **Marketing**: konten `draft → review → scheduled → published`; transisi divalidasi di server. Saat `require_approval` aktif, memindahkan konten ke review/scheduled membuat permintaan Approval tertaut (`content_id`), dan publish hanya diizinkan setelah Approval disetujui (atau setelah `require_approval` dimatikan di Settings). Approve permintaan konten langsung mempublikasikannya lewat `ExecuteApprovedAction`.
7. **Automation**: toggle status & run manual; lihat hasil di `Last result`.
8. **Analytics**: pilih jendela 30 hari (current/previous) → KPI, grafik mingguan, beban agen, tabel produktivitas; **Export CSV** dari server memakai jendela terpilih (kolom `Delivered`/`Utilization %` dihitung dari task selesai di jendela itu).
9. **Settings**: nama workspace, timezone, guardrail (require approval, auto-run low risk, daily digest, audit log, 2FA), status integrasi, dan **Activity & audit** (40 entri terbaru).

Aturan penting yang tidak bisa diakali dari UI:

- Task selesai mengisi `completed_at`; reopen menghapusnya (tidak double-count).
- Approval hanya bisa diputus sekali; keputusan tercatat di `audit_logs` (payload ter-redact: password/token/secret tidak disimpan).
- Status task adalah `in_progress` selama AI berjalan; gagal → kembali `backlog` + alasan di activity.
- Setiap aktivitas juga tercatat di `activities`; mutasi HTTP di `audit_logs`.

**Peran tim:** saat ini aplikasi single-workspace, satu peran Founder (operator read-only belum diimplementasikan). Jangan berbagi akun; bila butuh lebih dari satu pengguna, tambahkan peran sebelum membuka akses tim.

---

## Tahap 12 — Go live ke production

### 12.1 Domain + HTTPS

1. Arahkan DNS `$DOMAIN` ke IP server.
2. Tambahkan blok Caddy untuk domain (di dalam container ini, Caddyfile `/home/baban/Projects/frontend/Caddyfile`):

    ```
    $DOMAIN {
        root * /var/www/html/ai_workforce_platform/public
        encode zstd br gzip
        try_files {path} {path}/ /index.php?{query}
        php_server
        file_server
    }
    ```

    HTTPS otomatis disediakan Caddy (pastikan `auto_https` tidak dimatikan untuk blog ini; konfigurasi global server saat ini `auto_https off` — untuk production, gunakan instance Caddy terpisah atau aktifkan HTTPS dengan sertifikat/sertifikat sendiri).

3. Jika port 80/443 tersedia di host, publish port 80 & 443 ke container web server.
4. Update `.env`: `APP_URL=https://$DOMAIN`, `VITE_REVERB_HOST=$DOMAIN`, `VITE_REVERB_PORT=443`, `VITE_REVERB_SCHEME=https` (bila Reverb di belakang proxy), lalu `npm run build`.
5. Verifikasi: `curl -sI https://$DOMAIN/login` → 200, header `Strict-Transport-Security` dapat ditambahkan di Caddy (middleware SecurityHeaders sudah menambahkan `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).

### 12.2 Optimasi Laravel

```bash
docker exec frankenphp sh -lc 'cd /var/www/html/ai_workforce_platform && php artisan optimize'
```

Perintah ini menjalankan `config:cache`, `route:cache`, `view:cache`, `event:cache`. Setiap perubahan `.env`/route/view harus diikuti `php artisan optimize` (atau `optimize:clear` saat debugging).

### 12.3 Review sebelum dibuka

- [ ] `php artisan test` hijau (88 test).
- [ ] `npm run build` & `npm run types:check` hijau.
- [ ] Login → semua 10 modul bebas overflow di 1440px & 390px.
- [ ] Satu siklus penuh: buat task → Run with AI → approve → activity & audit muncul.
- [ ] Reverb/Koneksi WS tidak error di console browser (F12).
- [ ] `php artisan schedule:list` menampilkan digest.

### 12.4 Start bersih tanpa data demo

Dataset demo berguna untuk mencoba aplikasi, tetapi untuk pemakaian nyata Anda mungkin ingin mulai kosong. Karena seeder juga membuat akun Founder, pisahkan keduanya:

1. Pastikan `.env` berisi `FOUNDER_EMAIL`/`FOUNDER_PASSWORD` final.
2. **Hanya di environment yang datanya boleh hilang:**
    ```bash
    docker exec frankenphp sh -lc 'cd /var/www/html/ai_workforce_platform && php artisan migrate:fresh --force'
    ```
3. Buat lagi Founder + setting workspace tanpa demo. Buat file sementara `bootstrap-admin.php` **di `/tmp` host** lalu jalankan dengan bootstrap Laravel di dalam container (pola ini sudah diuji: mencetak `users=1 agents=5`):

    ```bash
    cat > /tmp/bootstrap-admin.php <<'PHP'
    <?php
    require '/var/www/html/ai_workforce_platform/vendor/autoload.php';
    $app = require '/var/www/html/ai_workforce_platform/bootstrap/app.php';
    $app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

    App\Models\User::updateOrCreate(
        ['email' => config('workforce.founder.email')],
        [
            'name' => 'Founder',
            'password' => Illuminate\Support\Facades\Hash::make(config('workforce.founder.password')),
            'email_verified_at' => now(),
        ],
    );

    App\Models\Setting::updateOrCreate(['id' => 1], [
        'workspace_name' => 'IndoEZ HQ',
        'timezone' => 'Asia/Jakarta (GMT+7)',
        'require_approval' => true,
        'two_factor' => true,
        'audit_log' => true,
        'auto_run_low_risk' => false,
        'daily_digest' => true,
    ]);

    echo "Founder + workspace settings created.\n";
    PHP

    docker cp /tmp/bootstrap-admin.php frankenphp:/tmp/bootstrap-admin.php
    docker exec frankenphp sh -lc 'cd /var/www/html/ai_workforce_platform && php /tmp/bootstrap-admin.php'
    ```

    > **Catatan:** `php artisan tinker` di image ini gagal karena direktori history PsySH (`/config`) tidak bisa ditulis user `1000:1000`. Gunakan pola `php -r` / file bootstrap di atas (menu tidak perlu artefak permanen di repo) untuk operasi satu-off, atau buat command artisan kecil (mis. `app/Console/Commands/BootstrapAdmin.php`) bila operasi serupa akan sering dipakai.

4. Tanpa data demo, halaman Overview/Analytics menghitung dari data nyata (0 task → KPI 0 / "No deliveries yet", yang normal).

> **Jangan** menjalankan `migrate:fresh` pada instalasi yang sudah berisi data yang ingin dipertahankan. Selalu ambil backup dulu (Tahap 13).

---

## Tahap 13 — Backup & restore

Skrip tersedia di `scripts/backup-db.sh`: dump ter-gzip ke `./backups`, retensi 14 file terakhir.

### 13.1 Backup manual

```bash
cd "$APP_DIR"
./scripts/backup-db.sh
ls -lh backups/
```

Skrip membaca `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` dari `.env` dan memanggil `docker exec mariadb mariadb-dump`. Pastikan nama container `mariadb` sesuai environment Anda.

### 13.2 Jadwalkan backup harian (cron host)

```cron
# crontab -e
15 2 * * * cd /home/baban/Projects/aiproject/ai_workforce_platform && ./scripts/backup-db.sh >> storage/logs/backup.log 2>&1
```

Salin folder `backups/` ke lokasi lain (storage terpisah / offsite) — backup di disk yang sama tidak melindungi dari kegagalan disk.

### 13.3 Restore

```bash
# Hentikan aplikasi & worker agar tidak ada tulisan saat restore
docker compose stop queue scheduler
# Restore (contoh file tertentu)
gunzip -c backups/ai_workforce-YYYYMMDD-HHMMSS.sql.gz \
  | docker exec -i mariadb mariadb -uaiworkforce -p'<password-kuat>' ai_workforce
docker compose start queue scheduler
```

> `aiworkforce-reverb` tidak perlu dihentikan saat restore (hanya membaca event; tidak menulis DB). Jika ingin benar-benar hening, `docker compose stop` juga dapat dipakai.

Uji restore minimal sekali sebelum go-live, dan lakukan drill berkala. Ingat: restore menimpa data saat ini.

### 13.4 File yang juga perlu dibackup

Data domain ada di MariaDB; yang tidak **harus** ter-ignore git tapi perlu dipegang: `.env`, `storage/app` (jika ada file upload), konfigurasi Caddy/reverse proxy, dan `N8N_CALLBACK_SECRET`/webhook n8n.

---

## Tahap 14 — Update & maintenance

### 14.1 Deploy versi baru

Push ke branch `main` (atau jalankan workflow **Deploy to VPS** lewat `workflow_dispatch`) memicu `.github/workflows/deploy.yml`:

- Kode di-deploy ke `/home/baban/Projects/website/aiworkforce.indoez.com` (mount container `frankenphp` di `/var/www/html/aiworkforce.indoez.com`), domain `https://aiworkforce.indoez.com`.
- Workflow memakai GitHub Secrets: `SSH_HOST`, `SSH_PORT`, `SSH_USER`, `SSH_KEY`, `APP_ENV`, `DB_HOST`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_ROOT_PASSWORD`, `REPO_TOKEN`.
- Deploy menyiapkan database + user MariaDB, menulis `.env` production (APP_KEY + kredensial Reverb dibuat sekali dan dipertahankan, password founder default diganti acak dan disimpan di `.env` VPS), menjalankan `composer install --no-dev`, `npm ci && npm run build`, migrasi, seed demo sekali (penanda `storage/app/.demo_seeded`), cache Laravel, lalu me-recreate container `aiworkforce-queue`, `aiworkforce-scheduler`, dan `aiworkforce-reverb`.
- Ambil password founder dari `.env` di VPS (`FOUNDER_PASSWORD`); jangan bagikan nilainya.
- Reverb aktif lewat reverse proxy Caddy (`/app/*`, `/apps/*` → `aiworkforce-reverb:8080`); `BROADCAST_CONNECTION=reverb` dan `VITE_REVERB_*` mengarah ke `https://aiworkforce.indoez.com`.
- Sebelum push, jalankan `composer ci:check` di lokal.

Deploy manual bila diperlukan (urutan start Caddy → worker dan verifikasi ada di [docs/RUNBOOK-MANUAL.md](RUNBOOK-MANUAL.md)):

```bash
cd "$APP_DIR"
git pull
composer install --no-dev --optimize-autoloader --no-interaction
npm ci && npm run build
docker exec frankenphp sh -lc 'cd /var/www/html/aiworkforce.indoez.com && php artisan migrate --force && php artisan optimize'
docker restart aiworkforce-queue aiworkforce-scheduler aiworkforce-reverb
```

### 14.2 Monitoring

| Apa             | Perintah                                                                                             |
| --------------- | ---------------------------------------------------------------------------------------------------- |
| Log Laravel     | `tail -f "$APP_DIR/storage/logs/laravel.log"`                                                        |
| Job gagal       | `docker exec frankenphp sh -lc 'cd /var/www/html/ai_workforce_platform && php artisan queue:failed'` |
| Retry job gagal | `php artisan queue:retry all`                                                                        |
| Status workers  | `docker compose ps` / `docker logs --tail 50 aiworkforce-queue`                                      |
| Kesehatan HTTP  | `curl -fsS http://localhost:7003/up` (route health `/up` bawaan Laravel)                             |
| Scheduler       | `docker logs --tail 20 aiworkforce-scheduler`                                                        |

Housekeeping otomatis (scheduler): `queue:prune-failed` dan `queue:prune-batches` mingguan.

### 14.3 Setelah update

- Cek ulang Tahap 8.2 (smoke test) bila update menyentuh UI/route.
- Pastikan migrasi baru berjalan (`php artisan migrate:status`).
- Jika `.env.example` mendapat variabel baru, salin ke `.env` sebelum `optimize`.

---

## Troubleshooting

### Halaman 500 / "Class not found"

- `composer install` belum lengkap, atau `APP_KEY` kosong. Jalankan `php artisan key:generate` dan cek `storage/logs/laravel.log`.

### 302 loop ke `/login` setelah login berhasil

- `SESSION_DRIVER=database` tapi tabel `sessions` belum ada → jalankan `php artisan migrate --force`.
- `APP_URL` tidak cocok dengan domain yang diakses → sesuaikan.
- Jam server melenceng jauh → cookie/session invalid.

### Login gagal padahal password benar

- Akun belum di-seed dengan `FOUNDER_EMAIL` yang sama, atau `FOUNDER_PASSWORD` berisi tanda kutip. Cek:
  `docker exec mariadb mariadb -uaiworkforce -p'...' ai_workforce -e "SELECT email FROM users;"`
- Password tersimpan hash bcrypt; pastikan Anda mengetik password asli (bukan hash).

### Asset tidak muncul / halaman blank (CSS/JS 404)

- `npm run build` belum dijalankan setelah clone/pull, atau folder `public/build` tidak ikut ter-mount.
- `VITE_*` berubah tapi belum rebuild: jalankan `npm run build`.

### "Run with AI" tetap loading / tidak selesai

- Queue worker mati: `docker compose ps` → `aiworkforce-queue` harus Up; cek `docker logs aiworkforce-queue`.
- `QUEUE_CONNECTION=database` dan tabel `jobs` belum ada → `php artisan migrate`.
- `WORKFORCE_AI_ENABLED=false` → endpoint menolak; ubah lalu `config:cache`.
- Driver `openai` tanpa key → run `failed` dengan pesan `OPENAI_API_KEY is not configured`.

### Run OpenAI gagal 401/429

- 401: key salah/kedaluwarsa. 429/5xx: retry otomatis 2× lalu gagal; cek saldo/kuota dan model di akun OpenAI. Ubah `OPENAI_MODEL` bila model tidak tersedia.

### Workflow run selalu `simulated`

- `N8N_WEBHOOK_URL` kosong (disengaja). Isi di `.env`, `config:cache`, restart queue.

### Realtime tidak jalan (tab lain tidak reload)

- `VITE_REVERB_APP_KEY` kosong atau build lama: isi + `npm run build`.
- `VITE_REVERB_HOST/PORT` salah: lokal `localhost:7011`; cek `docker logs aiworkforce-reverb`.
- Browser console menunjukkan gagal WebSocket → cek firewall/port dan scheme (`ws` vs `wss`).
- Container `aiworkforce-reverb` mati: `docker compose up -d reverb`.

### Digest tidak terkirim

- `MAIL_MAILER=log` → lihat `storage/logs/laravel.log`, bukan kotak masuk.
- Setting `daily_digest` false di DB:
  `UPDATE settings SET daily_digest=1 WHERE id=1;`
- `WORKFORCE_AI_ENABLED=false` → digest dilewati.
- Scheduler mati: `docker logs aiworkforce-scheduler`.

### Error permission `storage/` atau `bootstrap/cache/`

- File dibuat root: `docker exec frankenphp sh -lc 'chown -R 1000:1000 /var/www/html/ai_workforce_platform/storage /var/www/html/ai_workforce_platform/bootstrap/cache'`.

### Tanggal di UI salah / masih "Today" kemarin

- `WORKFORCE_TIMEZONE` dan jam server harus benar. Tanggal dihitung di server dari `now()` pada zona `WORKFORCE_TIMEZONE`. Setelah mengubahnya: `config:cache`.

### `php artisan test` gagal `database does not exist` saat pakai SQLite

- Pastikan `phpunit.xml` dipakai (env testing otomatis berlatar SQLite `:memory:`). Jalankan test lewat `php artisan test` di root project.

### Error "Page expired" (419) saat submit

- Session/cookie tidak tersimpan (driver database belum migrate) atau `APP_KEY` berubah (session lama invalid) → refresh/login ulang.

---

## Checklist go-live

- [ ] Database `ai_workforce` + user `aiworkforce` dibuat; password kuat.
- [ ] `.env` lengkap; `APP_ENV=production`, `APP_DEBUG=false`, `APP_KEY` terisi.
- [ ] `composer install --no-dev`, `npm ci`, `npm run build`, `npm run types:check` bersih.
- [ ] `php artisan migrate --force` sukses (tanpa data demo bila start bersih).
- [ ] Akun Founder login; password awal sudah diganti; 2FA aktif.
- [ ] Web server menyajikan `public/`, HTTPS aktif.
- [ ] Container `reverb`, `queue`, `scheduler` hidup (atau setara supervisor).
- [ ] `php artisan test` → 88 passed.
- [ ] Integrasi (jika dipakai): OpenAI hijau, n8n webhook + callback secret, SMTP, Reverb — semua diverifikasi dari Settings → Integrations.
- [ ] `php artisan optimize` dijalankan; rehearse setelah update `.env`/route.
- [ ] Cron backup harian + uji restore lolos; backup disalin offsite.
- [ ] Review keamanan Tahap 10.3.
- [ ] Smoke test manual Tahap 8.2 lolos.

---

_Dokumen ini mencerminkan kode per 16 Desember 2026. Bila Anda mengubah `docker-compose.yml`, `.env`, atau skema, perbarui bagian terkait di dokumen ini._

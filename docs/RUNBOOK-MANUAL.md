# Runbook Manual — Start, Restart & Verifikasi Stack Production (Caddy + Reverb)

Panduan langkah demi langkah untuk menyalakan ulang stack production **secara manual** di VPS, mulai dari `frankenphp` yang membaca Caddyfile VPS, `mariadb`, lalu worker aplikasi (`aiworkforce-reverb`, `aiworkforce-queue`, `aiworkforce-scheduler`), sampai verifikasi Reverb/WebSocket.

> **Kapan runbook ini dipakai?**
>
> - Start awal atau recovery setelah VPS reboot / container mati.
> - Mengubah Caddyfile VPS (termasuk blok proxy Reverb).
> - Ingin menyalakan/mengulang worker tanpa menunggu pipeline GitHub Actions.
>
> Deploy kode rutin tetap otomatis lewat workflow **Deploy to VPS** (`.github/workflows/deploy.yml`). Workflow itu sudah menulis `.env` production dan me-recreate `queue`, `scheduler`, `reverb`. Runbook ini melengkapi bagian yang **tidak** dikelola workflow: Caddyfile VPS dan urutan start manual.

---

## Gambaran arsitektur

```
Browser ──HTTPS/WSS──► Caddy (container frankenphp :80/:443)
                         ├─ /app/*, /apps/*  ──► aiworkforce-reverb:8080 (jaringan fr_network)
                         └─ /*               ──► /var/www/html/aiworkforce.indoez.com/public (PHP/Laravel)
                                                    │
                                                    ├─ MariaDB (container mariadb)          → session, queue, cache, data
                                                    ├─ aiworkforce-queue                    → queue:work (job async)
                                                    └─ aiworkforce-scheduler                → schedule:work
```

Yang perlu dipahami:

- **Caddyfile adalah file terpisah dari repo aplikasi.** Lokasinya di VPS:
  `/home/baban/Projects/frankenphp/Caddyfile` (bukan git repo, dipakai bersama situs lain di server yang sama).
- Container `frankenphp` dan `mariadb` dijalankan oleh compose di `/home/baban/docker-web/docker-compose.yml`.
- Container worker aplikasi dijalankan oleh compose di `/home/baban/Projects/website/aiworkforce.indoez.com/docker-compose.yml` (project `aiworkforce`).
- Kedua stack berbagi jaringan Docker eksternal `fr_network`. Karena itu **stack web harus start lebih dulu** agar jaringan `fr_network` ada.
- Folder aplikasi VPS `/home/baban/Projects/website/aiworkforce.indoez.com` di-mount ke container sebagai `/var/www/html/aiworkforce.indoez.com` (di `frankenphp`) dan `/var/www/html/ai_workforce_platform` (di worker).

---

## Prasyarat

- Akses SSH ke VPS dengan user yang bisa menjalankan `docker` dan `docker compose`.
- Docker Engine + plugin `docker compose` terpasang di VPS.
- Container `frankenphp` sudah ada image-nya (`budhiana/my-frankenphp:1.0.6.2`) dan port 80/443 bebas.
- File `.env` production ada di `/home/baban/Projects/website/aiworkforce.indoez.com/.env` (dibuat oleh deploy; **jangan pernah di-commit**).

---

## Langkah 0 — Masuk ke VPS

```bash
ssh -i ~/.ssh/id_ed25519 <VPS_USER>@<VPS_HOST>
```

Siapkan variabel bantu agar perintah berikut mudah diikuti (opsional, berlaku di shell Anda):

```bash
WEB_DIR=/home/baban/docker-web
APP_DIR=/home/baban/Projects/website/aiworkforce.indoez.com
CADDYFILE=/home/baban/Projects/frankenphp/Caddyfile
```

(Catatan: `APP_DIR` versi VPS adalah hasil deploy, **bukan** folder repo git lokal `/home/baban/Projects/aiproject/ai_workforce_platform`.)

---

## Langkah 1 — Pastikan Caddyfile VPS punya blok proxy Reverb

Backup dulu sebelum mengedit:

```bash
cp "$CADDYFILE" "$CADDYFILE.bak-$(date +%Y%m%d-%H%M%S)"
```

Di dalam blok `aiworkforce.indoez.com { ... }`, **sebelum** blok `handle {` utama, harus ada route `/app/*` dan `/apps/*` ke container Reverb:

```caddyfile
aiworkforce.indoez.com {
    @reverb {
        path /app/* /apps/*
    }

    handle @reverb {
        reverse_proxy aiworkforce-reverb:8080
    }

    handle {
        root * /var/www/html/aiworkforce.indoez.com/public
        encode zstd br gzip

        # 1. Handle Laravel routing & fallback FIRST
        try_files {path} {path}/ /index.php?{query}

        # 2. Match built assets with long cache
        @vite_assets {
            path /build/*
        }
        header @vite_assets {
            Cache-Control "public, max-age=31536000, immutable"
            Vary "Accept-Encoding"
        }

        # 3. Match other static files
        @static {
            path *.css *.js *.png *.jpg *.jpeg *.gif *.ico *.svg *.woff *.woff2 *.ttf *.eot
        }
        header @static {
            Cache-Control "public, max-age=2592000"
            Vary "Accept-Encoding"
        }

        # 4. Handle PHP execution and File Serving
        php_server
        file_server

        # Security headers
        header {
            X-Content-Type-Options nosniff
            X-Frame-Options DENY
            X-XSS-Protection "1; mode=block"
            Referrer-Policy strict-origin-when-cross-origin
        }
    }

    log {
        output stdout
        format console
        level INFO
    }
}
```

Jika blok `@reverb` / `handle @reverb` belum ada, tambahkan di posisi tersebut (tidak boleh setelah `handle {` utama karena `handle` pertama yang cocok yang dieksekusi). Jika sudah ada, lanjut ke langkah 2.

---

## Langkah 2 — Nyalakan stack web: FrankenPHP/Caddy + MariaDB

```bash
cd "$WEB_DIR"
docker compose up -d
```

Perintah ini:

- menyalakan container `frankenphp` yang membaca `$CADDYFILE` lewat bind mount read-only ke `/etc/caddy/Caddyfile`;
- menyalakan `mariadb` dengan data persisten di `./dbdata`;
- membuat jaringan Docker `fr_network`.

Cek status dan log:

```bash
docker compose ps
docker logs --tail 30 frankenphp
docker network inspect fr_network --format '{{range .Containers}}{{.Name}} {{end}}'
```

### Jika `frankenphp` sudah berjalan dan hanya Caddyfile yang berubah

Validasi dulu, lalu reload tanpa memutus koneksi situs lain:

```bash
docker exec frankenphp frankenphp validate --config /etc/caddy/Caddyfile
docker exec frankenphp frankenphp reload --config /etc/caddy/Caddyfile
```

Output validasi yang benar berakhiran `Valid configuration`.

Jika perlu restart penuh container web:

```bash
cd "$WEB_DIR"
docker compose restart frankenphp
```

> **Hati-hati:** `docker compose down` di `$WEB_DIR` mematikan `frankenphp` dan `mariadb` untuk **semua situs** di server ini (termasuk `www.indoez.com`). Hindari `down -v` karena volume/data MariaDB akan hilang.

---

## Langkah 3 — Nyalakan worker aplikasi: Reverb, queue, scheduler

Pastikan Langkah 2 sudah selesai (jaringan `fr_network` sudah ada), lalu:

```bash
cd "$APP_DIR"

REVERB_PUBLISH_ADDR=127.0.0.1:7011 \
WORKFORCE_CONTAINER_USER=0:0 \
docker compose up -d --force-recreate reverb queue scheduler
```

Penjelasan tiap bagian:

| Bagian                               | Fungsi                                                                                                                                                                                         |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `REVERB_PUBLISH_ADDR=127.0.0.1:7011` | Port Reverb dipublikasikan hanya di loopback VPS (`127.0.0.1:7011 → 8080`). Akses publik tetap lewat Caddy (`/app/*`, `/apps/*`). Tanpa ini, port default `7011:8080` bind ke semua interface. |
| `WORKFORCE_CONTAINER_USER=0:0`       | Menjalankan worker sebagai root di dalam container, sama seperti workflow deploy production, untuk menghindari error permission tulis di `storage/`.                                           |
| `--force-recreate`                   | Memastikan container dibuat ulang dengan kode/config terbaru.                                                                                                                                  |

Cek:

```bash
docker compose ps
docker logs --tail 20 aiworkforce-reverb
docker logs --tail 20 aiworkforce-queue
docker logs --tail 20 aiworkforce-scheduler
```

Log Reverb yang sehat kira-kira berisi:

```
INFO  Configuration cache cleared successfully.
INFO  Starting server on 0.0.0.0:8080 (aiworkforce-reverb).
```

Verifikasi cepat port mapping (harus `host_ip: 127.0.0.1`):

```bash
REVERB_PUBLISH_ADDR=127.0.0.1:7011 WORKFORCE_CONTAINER_USER=0:0 \
docker compose config | sed -n '/^  reverb:/,/^  [a-z]/p' | grep -A8 'ports:'
```

---

## Langkah 4 — Pastikan `.env` aplikasi berisi konfigurasi Reverb

File: `$APP_DIR/.env` (nilai rahasia ada di sini; jangan pernah dicetak/commit).

Nilai yang harus ada:

```dotenv
BROADCAST_CONNECTION=reverb
REVERB_APP_ID=<id-acak>
REVERB_APP_KEY=<key-acak>
REVERB_APP_SECRET=<secret-acak>
REVERB_HOST=aiworkforce-reverb
REVERB_PORT=8080
REVERB_SCHEME=http
REVERB_SERVER_HOST=0.0.0.0
REVERB_SERVER_PORT=8080
VITE_REVERB_APP_KEY=<sama dengan REVERB_APP_KEY>
VITE_REVERB_HOST=aiworkforce.indoez.com
VITE_REVERB_PORT=443
VITE_REVERB_SCHEME=https
```

Cek tanpa menampilkan nilai rahasia:

```bash
cd "$APP_DIR"
grep -E '^(BROADCAST_CONNECTION|REVERB_HOST|REVERB_PORT|REVERB_SCHEME|REVERB_SERVER_HOST|REVERB_SERVER_PORT|VITE_REVERB_HOST|VITE_REVERB_PORT|VITE_REVERB_SCHEME)=' .env
python3 - <<'PY'
env = {}
for line in open('.env'):
    s = line.strip()
    if '=' in s and not s.startswith('#'):
        k, v = s.split('=', 1)
        env[k] = v.strip('"')
print('REVERB_APP_ID len =', len(env.get('REVERB_APP_ID', '')))
print('REVERB_APP_KEY len =', len(env.get('REVERB_APP_KEY', '')))
print('REVERB_APP_SECRET len =', len(env.get('REVERB_APP_SECRET', '')))
print('VITE_REVERB_APP_KEY matches =', env.get('REVERB_APP_KEY') == env.get('VITE_REVERB_APP_KEY'))
PY
```

Jika `.env` diubah manual, bersihkan dan bangun ulang cache Laravel:

```bash
docker exec -w /var/www/html/aiworkforce.indoez.com frankenphp php artisan optimize:clear
docker exec -w /var/www/html/aiworkforce.indoez.com frankenphp php artisan optimize
```

Jika nilai `VITE_REVERB_*` diubah, frontend harus di-build ulang (VPS host tidak punya PHP/Node, jalankan lewat container):

```bash
docker exec -w /var/www/html/aiworkforce.indoez.com frankenphp sh -lc 'npm ci && npm run build'
```

---

## Langkah 5 — Verifikasi menyeluruh

### 5.1 Container dan jaringan

```bash
docker ps --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'
```

Harus ada: `frankenphp`, `mariadb`, `aiworkforce-reverb`, `aiworkforce-queue`, `aiworkforce-scheduler`.

`aiworkforce-reverb` harus menunjukkan `127.0.0.1:7011->8080/tcp`.

Kedua container web dan worker harus berada di `fr_network`:

```bash
docker inspect -f '{{.Name}} -> {{range $k,$v := .NetworkSettings.Networks}}{{$k}} {{end}}' \
  frankenphp aiworkforce-reverb
```

### 5.2 Health Reverb internal (dari container `frankenphp`)

```bash
docker exec frankenphp php -r \
  'echo file_get_contents("http://aiworkforce-reverb:8080/up"), PHP_EOL;'
```

Harapan: `{"health":"OK"}`.

### 5.3 HTTP publik tetap normal

```bash
curl -sS -o /dev/null -w '%{http_code}\n' https://aiworkforce.indoez.com/login
curl -sS -o /dev/null -w '%{http_code}\n' https://aiworkforce.indoez.com/up
```

Harapan: keduanya `200`.

### 5.4 Handshake WebSocket lewat Caddy/TLS

```bash
KEY=$(grep -E '^REVERB_APP_KEY=' "$APP_DIR/.env" | cut -d= -f2- | tr -d '"')

curl -sS -i --http1.1 --max-time 5 \
  -H 'Connection: Upgrade' \
  -H 'Upgrade: websocket' \
  -H 'Sec-WebSocket-Version: 13' \
  -H 'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==' \
  -H 'Origin: https://aiworkforce.indoez.com' \
  "https://aiworkforce.indoez.com/app/${KEY}?protocol=7&client=js&version=8.4.0" | head -15
```

Harapan:

- `HTTP/1.1 101 Switching Protocols`
- header `X-Powered-By: Laravel Reverb`
- ada frame `pusher:connection_established`

Curl akan berakhir dengan timeout setelah koneksi terbuka — itu normal, karena WebSocket dibiarkan tetap tersambung.

> Jangan memverifikasi dengan `GET /app/<key>` biasa tanpa header upgrade; endpoint Reverb didesain untuk handshake Pusher/WebSocket, bukan GET biasa.

### 5.5 Cek browser (opsional)

1. Buka `https://aiworkforce.indoez.com`, login sebagai Founder.
2. Buka DevTools → tab **Network** → filter **WS**. Harus ada koneksi WebSocket ke `wss://aiworkforce.indoez.com/app/...` dengan status `101`.
3. Tab **Console** tidak boleh menampilkan error terkait Echo/WebSocket/`VITE_REVERB_APP_KEY`.

---

## Langkah 6 — Stop / reset bersih

Stop worker aplikasi saja (tidak mempengaruhi Caddy/situs lain):

```bash
cd "$APP_DIR"
docker compose down
```

Restart stack web tanpa menghapus data:

```bash
cd "$WEB_DIR"
docker compose restart
```

Setelah `down`, nyalakan lagi dengan urutan Langkah 2 lalu Langkah 3.

---

## Troubleshooting

| Gejala                                                                           | Penyebab umum                                                                                      | Solusi                                                                                                                                         |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `network fr_network declared as external, but could not be found` saat Langkah 3 | Stack web belum pernah start / `fr_network` dihapus                                                | Jalankan Langkah 2 dulu (`cd /home/baban/docker-web && docker compose up -d`)                                                                  |
| `502 Bad Gateway` pada `/app/*`                                                  | `aiworkforce-reverb` mati, tidak di `fr_network`, atau nama container salah                        | Cek `docker ps`, `docker logs aiworkforce-reverb`, dan `docker inspect`; recreate worker dengan Langkah 3                                      |
| Handshake WS tidak dapat `101`                                                   | Caddyfile belum memuat blok `/app/*` `/apps/*`, atau Caddy belum di-reload                         | Ulangi Langkah 1, validasi & reload Caddy, cek `docker logs --tail 50 frankenphp`                                                              |
| Browser tidak membuka WebSocket / Echo null                                      | `VITE_REVERB_*` kosong/salah atau aset belum di-build ulang                                        | Cek Langkah 4, build ulang `npm ci && npm run build`, lalu hard-refresh browser                                                                |
| Reverb hidup tapi event dari Laravel tidak masuk                                 | `BROADCAST_CONNECTION` bukan `reverb`, atau `REVERB_HOST` tidak bisa di-resolve dari container app | Pastikan `REVERB_HOST=aiworkforce-reverb`, `REVERB_PORT=8080`, `REVERB_SCHEME=http`, lalu `php artisan optimize:clear && php artisan optimize` |
| Worker error permission di `storage/`                                            | Container jalan sebagai UID yang tidak punya izin tulis                                            | Jalankan ulang dengan `WORKFORCE_CONTAINER_USER=0:0` (Langkah 3)                                                                               |
| Port 7011 dipakai proses lain                                                    | Bind `127.0.0.1:7011` bentrok                                                                      | Cek `ss -ltnp \| grep 7011`; pakai alamat lain, mis. `REVERB_PUBLISH_ADDR=127.0.0.1:7012` (Caddy tetap memakai port internal container `8080`) |
| `frankenphp validate` gagal                                                      | Kurung kurawal/format Caddyfile rusak                                                              | Kembalikan dari `Caddyfile.bak-*`, perbaiki blok `@reverb`, ulangi validasi                                                                    |
| Login/route Laravel error setelah edit `.env`                                    | Cache config lama                                                                                  | `php artisan optimize:clear && php artisan optimize` lewat container `frankenphp`                                                              |

Cek log cepat:

```bash
docker logs --tail 50 frankenphp
docker logs --tail 50 aiworkforce-reverb
docker logs --tail 50 aiworkforce-queue
docker logs --tail 50 aiworkforce-scheduler
tail -n 50 "$APP_DIR/storage/logs/laravel.log"
```

---

## Catatan keamanan & operasional

- **Jangan pernah commit `.env`**, kredensial, atau nilai `REVERB_APP_KEY` / `REVERB_APP_SECRET` ke repo.
- Biarkan port Reverb publik tertutup; cukup publish ke `127.0.0.1:7011` dan akses lewat Caddy HTTPS (`443`).
- Caddyfile berada di `/home/baban/Projects/frankenphp/Caddyfile` (folder terpisah, bukan git repo). Setiap perubahan harus di-backup dan direload manual; blok Reverb harus ditambahkan lagi jika Caddyfile di-regenerasi/di-restore dari backup lama.
- Workflow **Deploy to VPS** tetap otomatis me-recreate `queue`, `scheduler`, `reverb` pada setiap push ke `main`. Runbook ini untuk start awal/recovery dan perubahan yang hanya ada di VPS (Caddyfile).
- Sebelum push perubahan kode ke `main`, jalankan `composer ci:check` di lokal.

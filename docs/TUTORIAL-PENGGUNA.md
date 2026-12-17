# Tutorial Pengguna Pertama — IndoEZ AI Workforce Platform

Panduan langkah demi langkah untuk **Founder yang baru pertama kali login** ke IndoEZ AI Workforce Platform. Dokumen ini menjelaskan:

1. apa yang terlihat setelah login dan modul apa saja yang ada,
2. hal-hal yang harus diperhatikan sebelum mulai bekerja,
3. cara mengenali bahwa sistem benar-benar bekerja (bukan sekadar tampilan), dan
4. **satu problem contoh lengkap** yang bisa Anda ikuti dari awal sampai akhir.

- **Pembaca:** Founder / pengguna pertama (bukan developer).
- **Waktu latihan:** sekitar 30–45 menit.
- **Prasyarat:** aplikasi sudah berjalan dan Anda punya `FOUNDER_EMAIL` + `FOUNDER_PASSWORD` dari `.env` server. Untuk operator, pastikan container app, MariaDB, queue worker, scheduler, dan (opsional) Reverb aktif — lihat `docs/INSTALL.md`.

> **Jangan bagikan atau menyalin kredensial, API key, atau password SMTP ke dalam dokumen, task, maupun chat.** Semua kredensial tinggal di `.env` server.

---

## 0. Sebelum Mulai: Hal yang Harus Diperhatikan

Baca bagian ini dulu sebelum mengklik banyak hal. Ini mencegah kesalahpahaman yang paling sering terjadi pada pengguna baru.

| Hal                                    | Yang perlu diketahui                                                                                                                                                                                                                                                                                                                                                                   |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **URL login**                          | `http://localhost:7003/login` (lokal) atau `https://<domain-anda>/login`. Membuka halaman utama saat belum login akan diarahkan ke halaman login.                                                                                                                                                                                                                                      |
| **Akun**                               | Cukup satu peran: **Founder** (pemilik workspace, satu-satunya yang bisa menyetujui aksi eksternal). Saat ini belum ada peran lain. Jangan berbagi akun.                                                                                                                                                                                                                               |
| **Password awal**                      | Ambil dari `.env` (`FOUNDER_PASSWORD`). Setelah login pertama, segera ganti password melalui halaman keamanan akun di `/settings/security` (halaman starter-kit), lalu aktifkan 2FA di sana bila tersedia.                                                                                                                                                                             |
| **Menu Settings di sidebar**           | Berbeda dengan `/settings/security`. Menu **Settings** di sidebar adalah **System Settings workspace**: nama workspace, timezone, guardrail, status integrasi, dan audit log.                                                                                                                                                                                                          |
| **Data awal adalah data contoh**       | Setelah instalasi/seeder, sudah ada 5 agen, 10 task, 5 approval (3 pending), 6 workflow, 7 dokumen, 7 lead, dan 9 konten contoh. Label di bagian bawah Settings menyebutnya _Illustrative sample data_. Ini normal untuk latihan.                                                                                                                                                      |
| **Jangan matikan guardrail**           | Di **Settings → Security & guardrails**, biarkan **Founder approval for external actions** tetap ON. Kalau dimatikan, konten bisa dipublikasikan tanpa approval dan muncul peringatan kuning. Untuk latihan pertama, jangan diubah.                                                                                                                                                    |
| **Approval `Outbound` / email**        | Menyetujui request kategori **Outbound** (contoh: _Send proposal to SMK Negeri 4 Bandung_) benar-benar mengirim email lewat mailer server ke alamat `FOUNDER_EMAIL` di `.env` — **bukan** ke alamat klien. Jika `FOUNDER_EMAIL` tidak valid/tidak punya MX, email akan bounce. Di latihan pertama, lewati dulu request ini kecuali operator sudah memastikan alamat dan SMTP-nya siap. |
| **Kill switch & integrasi**            | Status **OpenAI API**, **n8n**, dan **Realtime** yang benar adalah yang tampil di **Settings → Integrations**. Teks footer "UI concept 1.0 · Illustrative data · No live services connected" adalah label statis prototipe, bukan status koneksi.                                                                                                                                      |
| **Jangan taruh rahasia di brief task** | Saat **Run with AI** dengan driver `openai`, judul, deskripsi task, dan profil agen dikirim ke penyedia AI. Jangan pernah menaruh password, token, atau data pribadi sensitif di task.                                                                                                                                                                                                 |
| **Realtime bersifat opsional**         | Jika Reverb aktif, perubahan dari queue (AI selesai, approval dieksekusi) muncul otomatis di tab yang terbuka. Jika tidak aktif, lakukan refresh halaman untuk melihat hasil terbaru.                                                                                                                                                                                                  |
| **Reset latihan (khusus operator)**    | `php artisan migrate:fresh --seed --force` mengembalikan data demo ke kondisi awal, tetapi **menghapus seluruh data** di database. Jangan jalankan di production atau setelah ada data nyata.                                                                                                                                                                                          |

---

## 1. Login Pertama Kali

1. Buka `http://localhost:7003/` (atau domain Anda). Anda akan diarahkan ke `/login`.
2. Isi **Email address** dengan `FOUNDER_EMAIL` dan **Password** dengan `FOUNDER_PASSWORD` dari `.env`.
3. Klik **Log in** (opsional: centang **Remember me**).
4. Anda akan mendarat di halaman **Overview** dengan sapaan **"Good morning, Founder."**

### Apa yang pertama kali Anda lihat di Overview

- **Empat kartu metrik di atas:**
    - **AI Employees** — jumlah agen dan berapa yang aktif.
    - **Active Tasks** — task yang sedang dikerjakan.
    - **Completed Tasks** — deliverable yang sudah tercatat selesai.
    - **Pending Approval** — jumlah keputusan yang menunggu Anda. Kartu ini bisa diklik untuk membuka Approvals.
- **AI Workforce Performance** — skor workforce, kualitas, kapasitas, orbit 5 agen (bisa diklik untuk membuka profil agen), dan **Next Founder gate** (approval pending berikutnya; ada tombol **Open approval queue**).
- **Delegate work** — kotak instruksi cepat untuk mengirim perintah ke Dian (Founder → Dian). Setiap instruksi menjadi task baru di project **Founder Requests**.
- **Recent Activities** — log aktivitas terbaru (6 entri teratas).
- **AI Employees** — kartu 5 agen; klik kartu untuk melihat profil, status, dan mengirim instruksi langsung.

### Navigasi utama

**Sidebar kiri** berisi 10 modul dalam 4 kelompok:

| Kelompok       | Modul                   | Kegunaan                                                                                            |
| -------------- | ----------------------- | --------------------------------------------------------------------------------------------------- |
| **Command**    | **Overview**            | Ringkasan kondisi workforce dan aktivitas terbaru.                                                  |
|                | **AI Employees**        | Profil 5 agen (Dian, Arka, Nara, Raka, Maya), mandat, beban kerja, pause/activate, kirim instruksi. |
|                | **Tasks & Projects**    | Membuat, memfilter, dan menggerakkan task: Backlog → In progress → In review → Completed.           |
|                | **Approvals**           | Pusat keputusan Founder untuk aksi eksternal: publish, outbound, campaign, engineering, brand.      |
| **Operations** | **Automation**          | Daftar workflow (n8n atau simulasi lokal), toggle aktif/pause, dan **Run now**.                     |
|                | **Knowledge Hub**       | Dokumen, playbook, riset, dan catatan klien yang menjadi memori bersama tim.                        |
| **Growth**     | **Business & CRM**      | Pipeline lead: New Lead → Qualified → Proposal → Negotiation → Won.                                 |
|                | **Marketing Studio**    | Kalender konten dan alur Draft → In review → Scheduled → Published.                                 |
|                | **Analytics & Reports** | KPI 30 hari terakhir vs 30 hari sebelumnya, beban agen, dan **Export CSV**.                         |
| **System**     | **Settings**            | Nama workspace, timezone, daily digest, guardrail keamanan, integrasi, audit log, dan peran akses.  |

**Topbar** (kanan atas):

- Tanggal hari ini (format `D · F Y`).
- Kotak **Search or jump to…** (atau tekan **Ctrl/Cmd + K**) — mencari halaman, agen, task, approval, dokumen, dan lead.
- **Ikon lonceng** — menampilkan jumlah approval pending; klik untuk membuka halaman Approvals.
- Avatar **F** — penanda akun Founder.

**Sidebar kiri bawah** menampilkan status **AI Core · Online** dan jumlah agen aktif. Ini indikator UI; status integrasi sebenarnya ada di Settings → Integrations.

---

## 2. Orientasi Awal: Cek Kesiapan Workspace (5 menit)

Lakukan ini sebelum mengerjakan contoh, supaya Anda tahu apa yang bisa dipakai.

1. Klik **Settings** di sidebar.
2. Perhatikan bagian **Workspace**:
    - **Workspace name**, **Timezone**, dan toggle **Daily Founder digest**.
    - Nama workspace dan timezone baru tersimpan setelah klik **Save workspace** (tombol aktif saat ada perubahan). Toggle digest langsung tersimpan saat diklik.
3. Perhatikan **Security & guardrails**:
    - **Founder approval for external actions** — harus tetap ON (disarankan). Jika ON, ada label _Recommended_.
    - **Auto-run low-risk workflows**, **Immutable audit log**, **Two-factor authentication**.
    - Toggle di bagian ini langsung tersimpan ke server saat diklik (tidak perlu tombol Save).
4. Perhatikan **Integrations**:
    - **OpenAI API** — status **Ready** atau **Not connected**, dengan detail driver/model (mis. `openai · gpt-4o-mini` atau `fake · ...`).
    - **n8n** — **Ready** (webhook terkonfigurasi) atau **Not connected** (run workflow akan dicatat sebagai simulasi lokal).
    - **Realtime (Reverb)** — status pembaruan real-time antar-tab.
    - **GitHub / Google Workspace / Slack** — belum tersambung pada versi ini; tombol **Set up** hanya memberi petunjuk.
    - Kredensial tidak pernah dikirim ke browser; yang tampil hanya status dan nama driver/model.
5. Perhatikan **Activity & audit** — nantinya setiap perubahan yang berhasil akan tercatat di sini.
6. Baca **Access & roles**: Founder (Owner), Dian (Coordinator), spesialis Arka/Nara/Raka/Maya (Execute). Tidak ada peran admin lain.
7. Kembali ke **Overview**.

> **Catatan:** Kalau **OpenAI API** menunjukkan _Not connected_ dan driver `openai`, **Run with AI** akan gagal dan task kembali ke Backlog dengan pesan error. Hubungi operator untuk melengkapi `OPENAI_API_KEY` dan me-restart queue worker, atau gunakan driver `fake` untuk latihan UI.

---

## 3. Problem Contoh: "Pilot AI Admin Sekolah untuk Yayasan Tunas Harapan"

Ikuti problem ini dari awal hingga akhir. Tujuannya bukan hanya menyelesaikan tugas, tetapi **melihat bagaimana setiap modul saling terhubung dan membuktikan aturan server bekerja**.

**Situasi:**
Yayasan Tunas Harapan (sebuah yayasan sekolah) ingin mengurangi beban administrasi guru. Mereka meminta proposal pilot AI senilai **Rp 60 juta**. Anda sebagai Founder ingin:

1. menyimpan catatan/playbook singkat di Knowledge Hub,
2. menugaskan **Raka** (Business Development) untuk membuat draf proposal dengan bantuan AI,
3. mencatat Yayasan Tunas Harapan sebagai lead baru dan memajukannya sampai **Won**,
4. membuat teaser LinkedIn dan mempublikasikannya **lewat approval**,
5. menjalankan workflow standup agen,
6. memeriksa Analytics dan audit log untuk memastikan semuanya tercatat.

Di akhir, semua langkah ini harus terlihat di UI, bertahan setelah reload, dan tercatat di audit log.

### 3.1 Knowledge Hub — simpan konteks terlebih dahulu

1. Buka **Knowledge Hub** di sidebar.
2. Klik **New document**.
3. Isi:
    - **Title:** `Playbook Proposal Pilot AI — Yayasan Tunas Harapan`
    - **Category:** `Business`
    - **Short summary:** `Konteks dan batasan proposal pilot AI admin sekolah untuk Yayasan Tunas Harapan.`
    - **Content:** tulis minimal dua bagian dengan awalan `## ` di baris sendiri, contoh:

        ```markdown
        ## Konteks klien

        Yayasan Tunas Harapan ingin mengurangi beban administrasi guru dengan pilot AI selama 6 minggu. Nilai proposal Rp 60 juta.

        ## Ruang lingkup pilot

        Asesmen kesiapan, pelatihan 2 hari untuk 20 guru, dan pendampingan implementasi. Ukuran keberhasilan: pengurangan waktu administrasi minimal 25%.
        ```

4. Klik **Add document**.
5. **Verifikasi:**
    - Toast hijau muncul: _Document added to the Knowledge Hub. The team can reference it immediately._
    - Dokumen baru muncul di daftar.
    - Klik kartu dokumen → drawer menampilkan 2 section sesuai `##` (waktu baca dihitung otomatis).
    - Klik **Save document** → tombol berubah menjadi **Saved**; dokumen masuk filter **Saved**.
    - Tutup drawer dengan **Done reading**.
    - Ketik judul di kotak _Search documents, playbooks, research…_ → dokumen ditemukan.

**Yang dibuktikan:** dokumen tersimpan di database, section diparse server, pencarian dan bookmark berfungsi. Reload halaman → dokumen dan bookmark tetap ada.

### 3.2 Tasks & Projects — buat task dan jalankan dengan AI

1. Buka **Tasks & Projects**.
2. Klik **New task**.
3. Isi form **Assign new work**:
    - **Task title:** `Draft proposal pilot AI admin sekolah untuk Yayasan Tunas Harapan`
    - **Brief:** `Buat draf proposal 1 halaman untuk Yayasan Tunas Harapan: latar belakang, ruang lingkup pilot 6 minggu, 2 hari pelatihan guru, estimasi biaya Rp 60 juta, dan ukuran keberhasilan (pengurangan waktu administrasi minimal 25%). Bahasa profesional, ringkas, siap ditinjau Founder.`
    - **Assign to:** `Raka · Business Development`
    - **Project:** `Founder Requests`
    - **Priority:** `High`
    - **Due:** biarkan default (7 hari ke depan) atau pilih tanggal lain.
4. Klik **Assign task**.
5. **Verifikasi awal:**
    - Toast hijau: _Task assigned to Raka and added to the backlog._
    - Task baru muncul di daftar dengan status **Backlog**, owner Raka, source _Founder request_.
6. Klik judul task untuk membuka drawer.
    - Perhatikan **Update status**: tombol untuk transisi yang tidak diizinkan tampak redup/disabled. Aturan transisi task:
        - `Backlog` → hanya bisa ke `In progress`
        - `In progress` → boleh ke `Backlog`, `In review`, atau `Completed`
        - `In review` → boleh ke `Backlog`, `In progress`, atau `Completed`
        - `Completed` → hanya bisa dibuka kembali ke `In progress` (tombol **Reopen task**)
7. Klik **Run with AI** di footer drawer.
    - Toast info: _Raka is drafting a first pass. The result lands here in review._
    - **Klik sekali saja dan tunggu.** Jangan mengklik berulang.
8. Amati bagian **AI deliverable** di drawer:
    - Status run bisa `queued` → `succeeded` (atau `failed` bila ada masalah).
    - Saat selesai, muncul model/driver (mis. `openai · deepseek/deepseek-v4.1-flash` atau `fake`) dan output Markdown dari agen.
    - Status task berpindah otomatis: dari **Backlog** → **In progress** saat job berjalan → **In review** setelah sukses.
    - Jika UI tidak berubah sendiri dalam beberapa detik, refresh halaman (Realtime mungkin tidak aktif) lalu buka lagi drawer task.
9. Baca output agen. Jika sudah sesuai, klik **Mark as completed** di footer drawer.
    - Toast hijau: _“…” marked complete. Raka’s monthly delivery count is updated._
    - Status task menjadi **Completed**.
10. **Verifikasi:**
    - Kembali ke **Overview**: task baru muncul di **Completed Tasks** (bertambah) dan **Recent Activities** mencatat _Raka submitted “…” for review_ serta _Raka completed “…”_.
    - Buka **AI Employees → Raka**: angka **Monthly** bertambah 1 (dari 5/9 menjadi 6/9 pada data awal).
    - Reload halaman → status **Completed** dan output AI tetap ada.

**Jika Run with AI gagal:**

- Task otomatis kembali ke **Backlog** dan error tampil di bagian AI deliverable.
- Cek **Settings → Integrations** (OpenAI Ready/Not connected), lalu lihat tabel Troubleshooting di bagian 5.

### 3.3 Business & CRM — catat lead dan majukan sampai Won

1. Buka **Business & CRM**.
2. Klik **New lead**.
3. Isi form **Add a new lead**:
    - **Company / institution:** `Yayasan Tunas Harapan`
    - **Primary contact:** `Ibu Dewi Lestari — Direktur`
    - **Deal value · Rp jt:** `60`
    - **Source:** `Referral`
    - **Owner:** `Raka · Business Development`
    - **Next step:** `Kirim proposal pilot AI`
4. Klik **Add lead**.
    - Toast hijau: _Yayasan Tunas Harapan added to New Lead · Rp 60 jt._
    - Kartu lead muncul di kolom **New Lead**.
5. Pada kartu lead, klik tombol **Advance to …** satu per satu sampai pindah kolom:
    - **Advance to Qualified** → **Advance to Proposal** → **Advance to Negotiation** → **Advance to Won**.
    - Setiap klik memindahkan satu tahap dan mencatat aktivitas.
    - Setelah tahap terakhir, kartu menampilkan badge **Closed won**.
6. **Verifikasi:**
    - KPI **Won this month** bertambah Rp 60 jt; **Open pipeline** berkurang; **Weighted forecast** berubah.
    - **Overview → Recent Activities** menampilkan _Raka added a new lead…_ dan _Deal won: Yayasan Tunas Harapan · Rp 60 jt_.
    - Reload halaman → posisi lead di **Won** tetap.
    - **Catatan:** toast saat Won menyebut "Onboarding workflow triggered", tetapi pada versi ini memindahkan lead ke Won **tidak** otomatis membuat workflow run di halaman Automation. Workflow dijalankan manual di langkah 3.5.

### 3.4 Marketing Studio + Approvals — guardrail publish bekerja

Bagian ini paling penting untuk memahami aturan utama sistem: **tidak ada publikasi tanpa approval Founder**.

1. Buka **Marketing Studio**.
2. Klik **New content**.
3. Isi form **New content brief**:
    - **Working title:** `Teaser LinkedIn: pilot AI admin Yayasan Tunas Harapan`
    - **Channel:** `LinkedIn`
    - **Publish day:** pilih tanggal yang valid di bulan berjalan (mis. `20`; harus antara 1 dan jumlah hari bulan berjalan).
    - **Format:** `Post`
    - **Campaign:** `AI for School Leaders`
    - **Creative brief:** `Satu paragraf tentang bagaimana Yayasan Tunas Harapan mengurangi beban administrasi guru dengan pilot AI; ajakan menghubungi Raka untuk proposal.`
4. Klik **Add to calendar**.
    - Toast hijau: _Content brief added to … as a draft._
    - Konten muncul di kalender dengan status **Draft** (juga di kartu **Drafts**).
    - Kalau konten tanggal lain sulit dilihat, klik kartu/agenda di kalender atau daftar di bawah kalender (tampilan mobile).
5. Klik konten tersebut untuk membuka drawer **Marketing Studio**.
6. Klik **Submit for review**.
    - Status berubah menjadi **In review**.
    - Server otomatis membuat **approval pending** bertajuk `Publish “Teaser LinkedIn: pilot AI admin Yayasan Tunas Harapan”` (kategori **Publish**).
7. Klik **Approve & schedule**.
    - Status berubah menjadi **Scheduled** (sudah dijadwalkan, belum tayang).
8. Sekarang buktikan guardrail-nya: klik **Publish now** **sebelum** approval disetujui.
    - Aksi **ditolak server** dan muncul toast peringatan: _This asset needs Founder approval before it can be published._
    - Ini **bukan bug** — ini aturan keamanan yang bekerja. Status konten tidak berubah.
9. Buka **Approvals** (klik **ikon lonceng** di topbar atau menu **Approvals** di sidebar; badge amber menunjukkan jumlah pending).
    - Di tab **Pending**, pilih request `Publish “Teaser LinkedIn: pilot AI admin Yayasan Tunas Harapan”`.
    - Baca ringkasan, alasan (_Why this needs your review_), risiko, dan pemohon (Maya).
    - Tulis **Decision note**, mis. `Disetujui — jadwalkan sesuai tanggal dan pastikan tautan sesuai brief.`
    - Klik **Approve & proceed**.
    - Toast hijau muncul; request pindah dari **Pending** ke **History** dengan status **approved** dan catatan Anda.
10. **Tunggu beberapa detik**, lalu buka **Marketing Studio** (refresh jika perlu):
    - Konten otomatis berubah menjadi **Published** (diproses queue job `ExecuteApprovedAction` yang tertaut ke approval tadi).
    - KPI **Published** bertambah 1, dan **Recent Activities** mencatat Maya mempublikasikan konten tersebut.
    - Approve pada approval **Publish** yang tertaut konten memang **mengeksekusi publish**; tidak ada email yang dikirim untuk aksi ini.
11. **Latihan reject (opsional, tetap aman):**
    - Di **Approvals → Pending**, pilih request contoh `Launch LinkedIn campaign: AI for School Leaders` (kategori Campaign, nilai Rp 12 jt).
    - Tulis **Decision note**, mis. `Tunda dulu — fokus ke pilot sekolah.`
    - Klik **Reject request**.
    - Request pindah ke **History** dengan status **rejected**; tidak ada aksi eksternal yang dijalankan.
12. **Jangan setujui dulu request Outbound** `Send proposal to SMK Negeri 4 Bandung` pada latihan pertama:
    - Menyetujuinya akan mengirim email nyata lewat SMTP/MAILER server ke alamat `FOUNDER_EMAIL` di `.env` dengan subjek `Approved: Send proposal to SMK Negeri 4 Bandung` (bukan ke alamat sekolah).
    - Jika `MAIL_MAILER=log`, email hanya masuk `storage/logs/laravel.log`; jika SMTP aktif, email masuk ke inbox `FOUNDER_EMAIL`.
    - Setujui hanya jika operator sudah memastikan alamat tujuan valid dan siap menerima email uji.

**Yang dibuktikan:** transisi status divalidasi server, publish diblokir sebelum approval, keputusan approval tercatat permanen (tidak bisa diputus dua kali), dan aksi yang disetujui dieksekusi oleh queue lalu mengubah data nyata.

### 3.5 Automation — aktifkan dan jalankan workflow

1. Buka **Automation**.
2. Perhatikan pill di kanan atas: **n8n · Connected** atau **n8n · Not configured**.
    - Jika **Not configured**, run tetap dicatat di database dengan status `simulated` (simulasi lokal) dan UI tetap menampilkan hasil sukses.
3. Cari kartu **Agent Standup Summary** (status awal **Paused**).
4. Klik switch di kartu tersebut untuk mengaktifkannya.
    - Status berubah menjadi **Active** dan toast muncul: _“Agent Standup Summary” is active. Triggers will run again._
5. Klik **Run now**.
    - Tombol tampil **Running…** sebentar, lalu selesai.
    - Toast: _“Agent Standup Summary” run triggered._
    - **Runs today** bertambah 1 (dari 0 menjadi 1) dan baris status menampilkan `Listening for triggers · last result success`.
6. **Verifikasi:**
    - KPI **Runs today** di atas bertambah.
    - **Overview → Recent Activities** mencatat `Workflow “Agent Standup Summary” ran successfully`.
    - Reload halaman → status Active dan jumlah run tetap.
    - Jika **n8n · Connected**, run dikirim ke webhook n8n; tombol **Open n8n** tersedia di header.
    - Paused workflow tidak bisa dijalankan (**Run now** disabled) — aktifkan dulu.

### 3.6 Analytics & Reports — buktikan data dihitung dari database

1. Buka **Analytics & Reports**.
2. Pastikan periode **Last 30 days** aktif.
    - **Tasks delivered** menghitung task berstatus **Completed** dengan `completed_at` dalam 30 hari terakhir. Task yang baru Anda selesaikan di langkah 3.2 ikut terhitung (angka bisa berbeda dari data demo karena jendela 30 hari mengikuti tanggal hari ini).
    - Perhatikan **On-time delivery**, **Hours saved**, **Cost per task**, grafik **Weekly deliverables**, donut **Workload by agent**, dan tabel **Agent productivity**.
3. Klik **Previous 30 days** → KPI dan grafik berubah sesuai jendela 30 hari sebelumnya.
4. Kembali ke **Last 30 days**, lalu klik **Export CSV**.
    - File `indoez-agent-productivity-last-30-days.csv` (atau `previous-30-days` untuk periode sebelumnya) terunduh.
    - Buka file: ada header dan 5 baris agen (Dian, Arka, Nara, Raka, Maya) dengan kolom `Agent, Role, Delivered, Target, Utilization %, Quality %`.
    - Nilai `Delivered` dihitung dari task selesai di jendela terpilih, bukan angka statis.

### 3.7 Settings — periksa audit dan buktikan persistensi

1. Buka **Settings**, scroll ke **Activity & audit**.
2. Anda harus melihat entri baru dari latihan tadi, antara lain (nama aksi mengikuti route server):
    - `documents.store` (dokumen baru), `documents.bookmark` (bookmark)
    - `tasks.store`, `tasks.run`, `tasks.status`
    - `leads.store`, `leads.advance`
    - `content.store`, `content.status`
    - `approvals.decide` (approve dan/atau reject)
    - `workflows.toggle`, `workflows.run`
3. Klik/lihat ringkasan tiap entri: berisi aktor (`Founder`), ringkasan payload (mis. `status=completed`), dan waktu. Password/token/secret otomatis disensor (`[redacted]`).
4. **Opsional — uji perubahan workspace:**
    - Ubah **Workspace name** menjadi mis. `IndoEZ HQ — Latihan`, lalu klik **Save workspace**.
    - Toast: _Workspace settings saved._ Audit log mendapat entri `settings.workspace`.
    - Kembalikan nama semula dan klik **Save workspace** lagi.
5. **Uji persistensi:** tekan **F5 / reload** browser.
    - Semua perubahan (dokumen, task Completed, lead Won, konten Published, approval di History, workflow run, audit log) harus tetap ada.
    - Di **Overview**, **Completed Tasks** dan **Recent Activities** mencerminkan pekerjaan Anda; **Pending Approval** berkurang sesuai keputusan yang Anda ambil.
    - Di **Approvals → History**, pilih konten yang tadi dipublikasikan: status approval **approved**, catatan keputusan tersimpan.

---

## 4. Bagaimana Mengetahui Sistem Benar-Benar Bekerja

Gunakan daftar ini setiap kali Anda mencoba fitur baru. Tanda bahwa sistem bekerja **bukan** hanya "tombolnya bisa diklik", melainkan:

1. **Ada respons server yang jelas.**
    - Aksi berhasil → toast hijau/info dan UI berubah setelah respons server masuk.
    - Aksi melanggar aturan → toast kuning berisi pesan penolakan (mis. transisi status tidak sah, publish sebelum approval, agen sedang paused, keputusan ganda).
2. **Perubahan bertahan setelah reload.**
    - Semua data tersimpan di MariaDB melalui Inertia props. Jika hilang setelah reload, itu tanda masalah, bukan perilaku normal.
3. **Activity feed dan audit log bertambah.**
    - **Overview → Recent Activities** mencatat kejadian domain (task, approval, workflow, CRM, konten, dokumen).
    - **Settings → Activity & audit** mencatat mutasi HTTP beserta aksi route dan ringkasan payload yang sudah disensor.
4. **AI run punya bukti lengkap.**
    - Drawer task menampilkan **AI deliverable** dengan status (`queued`/`succeeded`/`failed`), driver, model, dan output Markdown; status task berpindah otomatis ke **In review** saat sukses, atau kembali **Backlog** saat gagal dengan pesan error.
5. **Approval adalah gerbang nyata, bukan hiasan.**
    - Konten tidak bisa `published` sebelum approval **Publish** tertaut disetujui.
    - Approval hanya bisa diputus sekali; percobaan kedua (mis. dari tab lain) ditolak dengan pesan _This request has already been decided._
    - Approval yang disetujui memicu job `ExecuteApprovedAction`; untuk konten tertaut, konten berubah menjadi `published` dan run agen tercatat.
6. **Angka laporan berasal dari data.**
    - Menyelesaikan task mengubah **Completed Tasks**, **Monthly** agen, **Tasks delivered**, dan jumlah baris/angka di CSV.
    - Memajukan lead ke Won mengubah **Open pipeline**, **Won this month**, dan **Weighted forecast**.
    - Menjalankan workflow mengubah **Runs today** dan **Last result**.
7. **Realtime (jika aktif).**
    - Buka dashboard di dua tab. Lakukan aksi di tab A (mis. selesaikan task atau putuskan approval). Tab B akan memuat ulang props otomatis dalam ±1 detik via Reverb. Jika realtime tidak dikonfigurasi, tab B perlu refresh manual — ini normal.
8. **Pemeriksaan operator (opsional, dari terminal).**
    - `docker logs --tail 50 aiworkforce-queue` → melihat job `RunAgentTask` / `ExecuteApprovedAction` diproses tanpa error.
    - `docker exec frankenphp sh -lc 'cd /var/www/html/ai_workforce_platform && php artisan queue:failed'` → memastikan tidak ada job gagal.
    - `docker exec frankenphp sh -lc 'cd /var/www/html/ai_workforce_platform && php artisan workforce:digest'` → mengirim email digest harian (jika `MAIL_MAILER` dan `FOUNDER_EMAIL` siap). Scheduler menjalankannya otomatis setiap hari pukul 07:00 zona `WORKFORCE_TIMEZONE`.

---

## 5. Troubleshooting Cepat

| Gejala                                                                                | Kemungkinan penyebab                                                                            | Tindakan                                                                                                                                                    |
| ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Toast kuning _A task cannot move from … to …_ atau _Content cannot move from … to …_  | Transisi status tidak sah menurut aturan server (bukan bug)                                     | Ikuti urutan status yang valid; di drawer task gunakan tombol yang tidak disabled.                                                                          |
| _Run with AI_ langsung ditolak: _AI runs are disabled by the workspace kill switch_   | `WORKFORCE_AI_ENABLED=false` di server                                                          | Minta operator mengaktifkan kill switch, clear/config cache, restart queue.                                                                                 |
| Task tetap **Backlog** dan AI deliverable berstatus `queued` lama                     | Queue worker tidak berjalan / mati, atau job menunggu                                           | Minta operator cek dan restart container `aiworkforce-queue`; refresh halaman. Jangan klik Run with AI berulang.                                            |
| AI deliverable `failed`, task kembali ke **Backlog**                                  | API key salah/kosong, model tidak tersedia, kuota habis, timeout, atau request ditolak penyedia | Baca pesan error di drawer task dan log; perbaiki `.env`/kredensial lewat operator; lalu jalankan ulang.                                                    |
| Pesan _X is paused. Activate X before …_                                              | Agen sedang di-pause                                                                            | Buka **AI Employees**, aktifkan agen lewat switch, atau pilih agen yang aktif.                                                                              |
| Klik **Publish now** → _This asset needs Founder approval before it can be published_ | Approval **Publish** tertaut belum disetujui                                                    | Buka **Approvals**, setujui request `Publish “<judul>”`; tunggu job queue mengeksekusi publish.                                                             |
| Approval sudah **approved** tetapi konten belum **Published**                         | Queue worker belum memproses job atau realtime tidak aktif                                      | Tunggu beberapa detik lalu refresh; jika tetap, minta operator cek queue worker dan log.                                                                    |
| _This request has already been decided_                                               | Approval sudah diputus di tab/perangkat lain                                                    | Refresh halaman; lihat tab **History**. Keputusan tidak bisa diubah.                                                                                        |
| n8n bertanda **Not connected** / run tercatat `simulated`                             | `N8N_WEBHOOK_URL` belum diisi (mode default)                                                    | Normal untuk lokal. Untuk integrasi nyata, operator mengisi webhook n8n sesuai `docs/INSTALL.md` Tahap 9.2.                                                 |
| Email approval/digest tidak masuk inbox                                               | `MAIL_MAILER=log` (hanya ke log), SMTP salah, atau domain `FOUNDER_EMAIL` tidak punya MX/valid  | Cek pengaturan mail lewat operator; di lokal lihat `storage/logs/laravel.log`; pastikan alamat penerima valid.                                              |
| Approval **Outbound** di-approve tetapi tidak sampai ke klien                         | Versi ini selalu mengirim email ke `FOUNDER_EMAIL`, bukan ke alamat klien                       | Itu perilaku saat ini. Jangan gunakan approval Outbound untuk uji pengiriman ke klien nyata.                                                                |
| Angka Analytics tidak menampilkan data demo                                           | Analytics hanya menghitung kejadian dalam jendela 30 hari terakhir                              | Selesaikan task baru untuk melihat angkanya berubah; gunakan **Previous 30 days** untuk pembanding.                                                         |
| Perubahan `.env` tidak terasa                                                         | Config/cache lama atau worker belum restart                                                     | Operator menjalankan `php artisan config:cache` (atau `config:clear`) dan restart `aiworkforce-queue`, `aiworkforce-reverb`, `frankenphp` sesuai kebutuhan. |
| Ingin mengulang latihan dari awal                                                     | Data latihan sudah berubah                                                                      | **Hanya di lingkungan latihan:** operator menjalankan `php artisan migrate:fresh --seed --force` (menghapus seluruh data).                                  |

---

## 6. Checklist Selesai Latihan

Centang jika semua terpenuhi:

- [ ] Bisa login dan memahami 10 modul di sidebar serta fungsi topbar (search, lonceng, tanggal).
- [ ] Sudah memeriksa **Settings → Integrations** dan guardrail tetap ON.
- [ ] Dokumen _Playbook Proposal Pilot AI — Yayasan Tunas Harapan_ ada di Knowledge Hub, punya 2 section, dan bisa di-bookmark.
- [ ] Task untuk Raka selesai dengan bantuan **Run with AI**, output AI terbaca, status akhir **Completed**, dan monthly count Raka bertambah.
- [ ] Lead _Yayasan Tunas Harapan_ (Rp 60 jt) masuk CRM dan berakhir di **Won**; KPI CRM berubah.
- [ ] Konten teaser LinkedIn melewati Draft → In review → Scheduled; **Publish now** diblokir sebelum approval; setelah approval disetujui, konten menjadi **Published** dan keputusan tercatat di **History**.
- [ ] Workflow **Agent Standup Summary** aktif, pernah dijalankan lewat **Run now**, dan **Runs today** bertambah.
- [ ] Analytics menampilkan task baru di periode **Last 30 days** dan **Export CSV** berisi 5 agen.
- [ ] **Settings → Activity & audit** mencatat aksi-aksi latihan; semua data bertahan setelah reload.

---

## 7. Langkah Berikutnya (Setelah Paham Dasar)

- Coba **Delegate work** dari Overview atau kirim **direct instruction** dari profil agen (Dian/Arka/Nara/Raka/Maya) untuk melihat instruksi berubah menjadi task baru.
- Coba **pause** satu agen di **AI Employees**, lalu coba buat task untuk agen tersebut → server menolak; aktifkan kembali untuk melanjutkan.
- Coba buka dua tab dan lihat pembaruan otomatis (jika Reverb aktif).
- Baca `docs/INSTALL.md` untuk integrasi live (OpenAI, n8n, SMTP digest, HTTPS) dan checklist keamanan production.

---

## 8. Ringkasan Peran & Istilah

| Istilah                       | Arti                                                                                                                                                                 |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Founder**                   | Pemilik workspace; satu-satunya yang bisa menyetujui atau menolak approval.                                                                                          |
| **AI Employee / Agen**        | Dian (CTO Assistant/koordinator), Arka (Software Engineer), Nara (AI Researcher), Raka (Business Development), Maya (Marketing Agent).                               |
| **Task**                      | Pekerjaan yang ditugaskan ke agen; status: Backlog, In progress, In review, Completed.                                                                               |
| **Approval**                  | Permintaan izin untuk aksi eksternal (Publish, Outbound, Campaign, Engineering, Deliverable, Brand). Status: pending, approved, rejected; hanya bisa diputus sekali. |
| **AI deliverable / AgentRun** | Hasil eksekusi AI untuk sebuah task atau aksi approval yang disetujui, lengkap dengan status, driver/model, output, dan waktu.                                       |
| **WorkflowRun**               | Catatan satu eksekusi workflow (mis. Manual trigger) dengan status `simulated`/`success`/`failed`.                                                                   |
| **Audit log**                 | Catatan server-side setiap mutasi HTTP yang berhasil, dengan aktor, aksi, ringkasan payload tersensor, dan IP.                                                       |
| **Knowledge Hub**             | Memori bersama tim berisi dokumen/playbook/riset; dapat dicari, dibaca, dan di-bookmark.                                                                             |
| **Guardrail**                 | Aturan yang memaksa approval Founder untuk aksi yang menghubungi pihak luar, membelanjakan uang, mempublikasikan konten, atau menyentuh production.                  |

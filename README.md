# Hana Web

Situs profil dan dasbor log untuk **Hana**, bot AI Discord ([hana-bot](https://github.com/auraauvarose/hana-bot)).

- **Situs:** https://hana.auraauvarose.my.id
- **Admin & log:** https://hana.auraauvarose.my.id/admin (sandi default `hana666`)

Halaman utama berisi penjelasan bot, kemampuan, daftar slash command, cara memasang, FAQ, dan statistik langsung. Halaman **admin** menampilkan keluaran `journalctl` layanan bot dan riwayat percakapan; isinya tidak bisa dibuka tanpa sandi admin.

Frontend ditulis dengan **TypeScript + React + Vite**; backend tetap Python stdlib. Tampilan memakai arah **riso zine**: kertas krem, tinta navy, aksen pink, halftone, dan tipografi Fraunces, dengan tema terang lebih dulu, tema gelap, dwibahasa (Inggris default), dan animasi reveal saat scroll. Lihat `DESIGN.md` dan `PRODUCT.md`.

## Isi

- Profil Hana + avatar dan status online dari Discord API.
- Statistik server, pengguna, pesan tercatat, dan lama online.
- Panduan pemasangan dan daftar perintah.
- Fitur musik di voice channel: `/join`, `/play`, `/skip`, `/stop`, `/leave`; sumber YouTube (cosmicx), SoundCloud, Spotify, dan tautan radio, dengan antrean dan cadangan otomatis. Sumber bisa dikunci per server lewat `/music-source` (otomatis atau manual).
- Panel pengaturan server `/setup` (izin Kelola Server): kanal & jam sapaan pagi/malam, model AI, kepribadian, dan mesin suara. Sapaan harian disimpan per server dan per kanal. Bahasa balasan (Indonesia/English) dipilih per server lewat `/chat-bahasa`.
- Menu admin ber-sandi: konsol layanan (filter tingkat, pencarian, auto-refresh) dan riwayat percakapan.
- API `/api/logs` dan `/api/chat` hanya bisa diakses dengan cookie sesi admin; halaman publik tidak memuat isi log.
- Tema light & gelap dengan toggle (pilihan tersimpan di browser), transisi warna yang halus, animasi scroll penuh; menghormati `prefers-reduced-motion`.
- Pilihan bahasa Indonesia / English lewat menu di header; pilihan tersimpan di browser dan seluruh teks halaman ikut berganti.
- Notifikasi Telegram setiap ada pengunjung (opsional, tanpa dedup — refresh berulang juga dikirim).

## Arsitektur

```text
Discord  ──→  ai-discord-bot (VPS /opt/ai-bot)
                    │
                    ├── SQLite /var/lib/ai-bot/reina.db  ──┐
                    └── journalctl ai-discord-bot ────────┤
                                                          ▼
Browser ──→ Cloudflare ──→ hana-web (Python stdlib, :80)
                              ├── static/  (HTML, CSS, JS)
                              └── /api/*   (status, overview, logs, chat, visit)
                                                       │
                                                       └── Telegram (opsional)
```

- `app.py` — server HTTP memakai stdlib Python, tanpa dependensi eksternal.
- `web/` — sumber frontend React + TypeScript (Vite). `npm run build` menghasilkan `static/`.
- `static/` — hasil build (HTML, aset ber-hash). Dibuat oleh Vite; jangan diedit langsung.
- Database dibuka **read-only** (`mode=ro`), jadi situs tidak pernah menulis ke DB bot.
- Log diambil dari `journalctl -u ai-discord-bot` (atau `HANA_LOG_FILE`).
- Produksi memakai Cloudflare Tunnel ke `http://localhost:80`; TLS ditangani Cloudflare.

## Struktur repo

```text
app.py              server HTTP + API + pembacaan SQLite/journalctl
web/                sumber frontend TypeScript + React + Vite
  index.html        shell halaman utama
  log.html          shell halaman log
  src/
    main.tsx        entry React
    App.tsx         pemilih halaman + hook global
    components/     Layout, Home, Log, UI
    lib/            API client, tipe, hook (tema, reveal, scroll, kunjungan)
    styles.css      design system light/gelap + animasi
  vite.config.ts    build multi-entry ke ../static
static/             hasil build Vite (assets ber-hash)
test_app.py         12 tes stdlib (unittest)
hana-web.service    unit systemd untuk VPS
```

## Menjalankan lokal

Prasyarat: Python 3.10+ dan Node.js 20+ (untuk membangun frontend).

```bash
git clone https://github.com/auraauvarose/hana-web.git
cd hana-web
npm --prefix web ci
npm --prefix web run build
HANA_DEMO=1 HANA_PORT=8080 python3 app.py
```

Buka http://localhost:8080. Mode `HANA_DEMO=1` memakai data Discord contoh; kalau database/log tidak ada, angka dan log tampil kosong tanpa error.

### Frontend dev (hot reload)

Jalankan backend di terminal pertama, lalu Vite di terminal kedua:

```bash
HANA_DEMO=1 HANA_PORT=8080 python3 app.py
npm --prefix web run dev
```

Buka http://localhost:5173. Vite mem-proxy `/api` ke `127.0.0.1:8080`, jadi data live tetap berasal dari backend.

Untuk memakai data asli di VPS:

```bash
HANA_DB=/var/lib/ai-bot/reina.db HANA_SERVICE=ai-discord-bot HANA_PORT=8080 python3 app.py
```

## Konfigurasi

| Variabel | Default | Keterangan |
|---|---|---|
| `HANA_DB` | `/var/lib/ai-bot/reina.db` | Path SQLite bot (dibuka read-only) |
| `HANA_SERVICE` | `ai-discord-bot` | Nama unit systemd untuk `journalctl` |
| `HANA_ENV` | `/etc/ai-bot.env` | File berisi token Discord/Telegram untuk info server & notifikasi |
| `HANA_LOG_FILE` | kosong | Pakai file log langsung, bukan `journalctl` |
| `HANA_HOST` | `0.0.0.0` | Alamat bind |
| `HANA_PORT` | `8080` | Port (produksi: `80`) |
| `HANA_CERT`, `HANA_KEY` | kosong | Opsional; aktifkan HTTPS langsung di server |
| `HANA_DEMO` | kosong | `1` = data Discord contoh |
| `HANA_ADMIN_PASSWORD` | `hana666` | Sandi menu admin; ganti lewat env ini |
| `HANA_ADMIN_SECRET` | turunan sandi | Kunci tanda tangan cookie sesi admin |
| `TELEGRAM_BOT_TOKEN` | kosong | Token bot Telegram; notifikasi pengunjung (bisa juga lewat `HANA_ENV`) |
| `TELEGRAM_CHAT_ID` | kosong | Chat/tujuan notifikasi Telegram |

## API

| Endpoint | Isi |
|---|---|
| `GET /api/status` | Status layanan bot (systemd) dan uptime |
| `GET /api/overview` | Statistik, grafik aktivitas, server, pengaturan |
| `GET /api/session` | Cek apakah cookie admin masih valid |
| `POST /api/login` | Body `{"password": "..."}`; set cookie HttpOnly 12 jam |
| `POST /api/logout` | Hapus cookie admin |
| `GET /api/logs?lines=300` | Baris log terbaru — **butuh admin** |
| `GET /api/chat?limit=30&q=` | Riwayat percakapan — **butuh admin** |
| `POST /api/visit` | Dipanggil browser saat halaman dibuka; kirim notifikasi Telegram |

Semua respons JSON `{"ok": true, ...}`; error memakai status HTTP 400/404.

`POST /api/visit` menerima `{"path": "/", "referrer": "..."}` dari `app.js` (bukan dari halaman statis), lalu mengirim IP, perangkat, perkiraan lokasi (header Cloudflare), dan halaman ke Telegram. Bila token/chat kosong, fitur ini diam-diam nonaktif. Tidak ada dedup: setiap kunjungan dikirim, termasuk refresh berulang dari IP yang sama.

## Tes

```bash
python3 test_app.py
```

Tes membuat database dan file log sementara, menjalankan server di port acak, lalu memeriksa halaman, API, parsing log, filter percakapan, dan format pesan Telegram. Tidak menyentuh data produksi dan tidak mengirim pesan Telegram (token dikosongkan saat tes).

## Deploy

Produksi berjalan di VPS:

```bash
npm --prefix web ci
npm --prefix web run build

sudo install -d /opt/hana-web/static
sudo install -m 644 app.py /opt/hana-web/app.py
sudo rsync -a --delete static/ /opt/hana-web/static/
sudo install -m 644 hana-web.service /etc/systemd/system/hana-web.service
sudo systemctl daemon-reload
sudo systemctl enable --now hana-web
```

Cloudflare Tunnel (`cloudflared`) mengarahkan `hana.auraauvarose.my.id` ke `http://localhost:80`; konfigurasi tunnel dan kredensialnya tidak disimpan di repo ini.

> Catatan: halaman utama (`/`) sekarang situs statis 3D di `static/` (`index.html`, `app.js`, `site.css`, `still.css`, `i18n.js`, `visit.js`, `img/`, `fonts/`) — edit langsung file itu, tanpa build. Halaman `/admin` masih memakai build Vite lama (`static/log.html` + `static/assets/`); `web/` hanya sumber untuk admin tersebut.
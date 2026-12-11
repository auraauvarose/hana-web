# Hana Web

Situs profil dan dasbor log untuk **Hana**, bot AI Discord ([hana-bot](https://github.com/auraauvarose/hana-bot)).

- **Situs:** https://hana.auraauvarose.my.id
- **Log & aktivitas:** https://hana.auraauvarose.my.id/log

Halaman utama berisi penjelasan bot, kemampuan, daftar slash command, cara memasang, FAQ, statistik langsung, dan cuplikan percakapan terbaru. Halaman log menampilkan keluaran `journalctl` layanan bot dan riwayat pesan yang tersimpan.

## Isi

- Profil Hana + avatar dan status online dari Discord API.
- Statistik server, pengguna, pesan tercatat, dan lama online.
- Panduan pemasangan dan daftar perintah.
- Dasbor log: filter tingkat, pencarian baris, dan auto-refresh.
- Riwayat percakapan yang tersimpan di database bot.
- Tema light & gelap dengan toggle (pilihan tersimpan di browser), transisi warna yang halus, animasi scroll penuh; menghormati `prefers-reduced-motion`.
- Notifikasi Telegram setiap ada pengunjung baru (opsional, dedup per IP 6 jam).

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
- `static/` — halaman dan aset frontend; tidak ada proses build.
- Database dibuka **read-only** (`mode=ro`), jadi situs tidak pernah menulis ke DB bot.
- Log diambil dari `journalctl -u ai-discord-bot` (atau `HANA_LOG_FILE`).
- Produksi memakai Cloudflare Tunnel ke `http://localhost:80`; TLS ditangani Cloudflare.

## Struktur repo

```text
app.py              server HTTP + API + pembacaan SQLite/journalctl
static/
  index.html        halaman utama
  log.html          halaman log & aktivitas
  style.css         tema light/gelap + animasi
  app.js            data live, filter log, tema, animasi scroll, kunjungan
test_app.py         9 tes stdlib (unittest)
hana-web.service    unit systemd untuk VPS
```

## Menjalankan lokal

Prasyarat: Python 3.10+ (tanpa package tambahan).

```bash
git clone https://github.com/auraauvarose/hana-web.git
cd hana-web
HANA_DEMO=1 HANA_PORT=8080 python3 app.py
```

Buka http://localhost:8080. Mode `HANA_DEMO=1` memakai data Discord contoh; kalau database/log tidak ada, angka dan log tampil kosong tanpa error.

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
| `TELEGRAM_BOT_TOKEN` | kosong | Token bot Telegram; notifikasi pengunjung (bisa juga lewat `HANA_ENV`) |
| `TELEGRAM_CHAT_ID` | kosong | Chat/tujuan notifikasi Telegram |

## API

| Endpoint | Isi |
|---|---|
| `GET /api/status` | Status layanan bot (systemd) dan uptime |
| `GET /api/overview` | Statistik, grafik aktivitas, server, pengaturan |
| `GET /api/logs?lines=300` | Baris log terbaru |
| `GET /api/chat?limit=30&q=` | Riwayat percakapan (opsional cari) |
| `POST /api/visit` | Dipanggil browser saat halaman dibuka; kirim notifikasi Telegram |

Semua respons JSON `{"ok": true, ...}`; error memakai status HTTP 400/404.

`POST /api/visit` menerima `{"path": "/", "referrer": "..."}` dari `app.js` (bukan dari halaman statis), lalu mengirim IP, perangkat, perkiraan lokasi (header Cloudflare), dan halaman ke Telegram. Bila token/chat kosong, fitur ini diam-diam nonaktif. Satu IP hanya dikirim sekali per 6 jam.

## Tes

```bash
python3 test_app.py
```

Tes membuat database dan file log sementara, menjalankan server di port acak, lalu memeriksa halaman, API, parsing log, filter percakapan, dedup kunjungan, dan format pesan Telegram. Tidak menyentuh data produksi dan tidak mengirim pesan Telegram (token dikosongkan saat tes).

## Deploy

Produksi berjalan di VPS:

```bash
sudo install -d /opt/hana-web/static
sudo install -m 644 app.py /opt/hana-web/app.py
sudo cp -r static/. /opt/hana-web/static/
sudo install -m 644 hana-web.service /etc/systemd/system/hana-web.service
sudo systemctl daemon-reload
sudo systemctl enable --now hana-web
```

Cloudflare Tunnel (`cloudflared`) mengarahkan `hana.auraauvarose.my.id` ke `http://localhost:80`; konfigurasi tunnel dan kredensialnya tidak disimpan di repo ini.

> Catatan: `app.py` menyajikan aset statis dari root, jadi tautan stylesheet harus `/style.css` (bukan `/static/style.css`).

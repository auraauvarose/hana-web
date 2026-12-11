import { useEffect, useState } from "react";
import { api, fmt, INVITE_URL } from "../lib/api";
import type { ChatMessage, Overview, ServiceStatus } from "../lib/types";
import { Arrow, SectionHead, TickerNumber } from "./ui";

const FEATURES = [
  {
    key: "a",
    title: "Ngobrol bebas",
    desc: "Mention Hana atau pakai /tanya. Jawaban mengikuti konteks percakapan, bukan template.",
  },
  {
    key: "b",
    title: "Membaca gambar & dokumen",
    desc: "Kirim tangkapan layar, PDF, atau dokumen Word. Hana membacanya lalu menjawab atau merangkum.",
  },
  {
    key: "c",
    title: "Menggambar",
    desc: "/gambar membuat ilustrasi 1024² lewat model gambar di cloud, langsung dikirim ke channel.",
  },
  {
    key: "d",
    title: "Musik di voice channel",
    desc: "Hana masuk ke voice dan memutar lagu dari judul atau tautan YouTube, SoundCloud, Spotify, dan radio — lengkap dengan antrean, /skip, dan /stop.",
  },
  {
    key: "e",
    title: "Catatan suara",
    desc: "Balasan bisa diubah menjadi berkas mp3 bersuara Indonesia, lalu dimatikan per pengguna lewat /stop-voice.",
  },
  {
    key: "f",
    title: "Kepribadian per server",
    desc: "Tsundere, yandere, atau deredere. Satu server memilih satu gaya lewat /kepribadian.",
  },
  {
    key: "g",
    title: "Otak yang bisa diganti",
    desc: "/model memilih model bahasa untuk server. Cadangan otomatis kalau penyedia sedang sibuk.",
  },
];

const COMMANDS = [
  ["/tanya", "Bertanya apa saja tanpa menyebut nama Hana."],
  ["/gambar", "Meminta ilustrasi dari deskripsi teks."],
  ["/kepribadian", "Memilih gaya bicara Hana untuk seluruh server."],
  ["/model", "Memilih model bahasa yang dipakai server ini."],
  ["/type-voice", "Memilih mesin suara: Google Free, Google Pro, atau ElevenLabs."],
  ["/stop-voice", "Mematikan balasan suara untuk diri sendiri."],
  ["/join", "Memasukkan Hana ke voice channel tempat kamu berada."],
  ["/play", "Memutar lagu dari judul atau tautan; bisa menambah ke antrean."],
  ["/skip", "Melewati lagu yang sedang diputar."],
  ["/stop", "Menghentikan lagu dan membersihkan antrean."],
  ["/leave", "Mengeluarkan Hana dari voice channel."],
  ["/help", "Melihat daftar perintah dari dalam Discord."],
];

const STEPS = [
  {
    title: "Buka tautan undangan",
    body: "Klik tombol undang di halaman ini. Discord menampilkan daftar server tempat kamu boleh menambahkan bot.",
  },
  {
    title: "Pilih server & setujui izin",
    body: "Pilih server, lalu setujui izin dasar: lihat channel, kirim pesan, embed, lampiran, riwayat, reaksi, dan slash command. Tidak ada izin Administrator.",
  },
  {
    title: "Sapa Hana di channel",
    body: "Mention @Hana atau pakai /tanya. Atur gaya dengan /kepribadian, otak dengan /model, suara dengan /type-voice. Selesai.",
  },
];

const FAQ = [
  [
    "Apakah perlu daftar akun atau membayar?",
    "Tidak ada pendaftaran khusus: cukup server Discord dan izin memasang bot. Tidak ada langganan; pemakaian mengikuti kuota penyedia model yang dipasang di server bot, dan model cadangan disiapkan kalau penyedia utama sedang sibuk.",
  ],
  [
    "Bisa dipasang di lebih dari satu server?",
    "Bisa. Kepribadian, pilihan model, dan pengaturan suara disimpan per server, jadi perubahan di satu server tidak memengaruhi server lain.",
  ],
  [
    "Bahasa apa yang dipakai?",
    "Indonesia, dengan gaya yang mengikuti kepribadian server: tsundere, yandere, atau deredere. Istilah teknis dan nama perintah tetap apa adanya.",
  ],
  [
    "Bagaimana mengganti kepribadian?",
    "Lewat /kepribadian; pilihan berlaku untuk semua member di server itu sampai diganti lagi. Siapa pun yang bisa memakai slash command bisa mengubahnya, jadi sebaiknya diatur di channel staf.",
  ],
  [
    "Apakah percakapan disimpan?",
    "Pesan yang diproses Hana tercatat di basis data bot untuk menjaga konteks dan untuk halaman log. Halaman log bersifat baca-saja: tidak bisa membalas atau menghapus dari sana.",
  ],
  [
    "Apa batasannya?",
    "Kualitas dan kecepatan jawaban bergantung pada model cloud yang sedang dipakai; saat penyedia lambat, bot mencoba cadangan. Gambar dibuat 1024×1024 dan suara dikirim sebagai berkas mp3. Musik bergantung pada ketersediaan sumber: kalau YouTube sedang membatasi, Hana beralih ke SoundCloud.",
  ],
];

const WHO = [
  ["Server komunitas", "Teman ngobrol yang ikut suasana channel, bukan menjawab satu arah."],
  ["Grup belajar & kelas", "Membaca tangkapan layar, merangkum dokumen, dan menjelaskan ulang dengan bahasa sederhana."],
  ["Server gaming", "Menemani obrolan santai, membuat gambar, dan berganti kepribadian sesuai mood server."],
  ["Ruang kerja kecil", "Membantu membaca lampiran dan mencatat ringkasan tanpa keluar dari Discord."],
];

export function Home({ service }: { service: ServiceStatus | null }) {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    api
      .overview()
      .then((data) => {
        if (alive) setOverview(data);
      })
      .catch(() => {});
    api
      .chat(4)
      .then((data) => {
        if (alive) setChat(data.messages ?? []);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const avatar = overview?.discord?.avatar;
  const botName = overview?.discord?.name || "Hana";
  const botId = overview?.discord?.id || "1573994306413404190";

  return (
    <main className="page">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-side">
          <span className="section-no">01</span>
          <span className="vertical-label">PROFIL</span>
        </div>

        <div className="hero-copy">
          <p className="kicker" data-reveal>
            BOT AI DISCORD <span className="kicker-mark">/</span> EDISI 2026
          </p>
          <h1 className="hero-title" id="hero-title">
            <span className="hero-line"><span>Hana, yang</span></span>
            <span className="hero-line"><span>menemani</span></span>
            <span className="hero-line hero-line-accent"><span><em>percakapan</em></span></span>
            <span className="hero-line"><span>di servermu.</span></span>
          </h1>
          <p className="hero-deck" data-reveal>
            Bot buatan sendiri untuk ngobrol, membaca gambar dan dokumen, menggambar, membalas dengan catatan suara, dan memutar musik di voice channel — dengan tiga kepribadian yang bisa dipilih per server. Siap dipasang di server siapa pun.
          </p>
          <div className="hero-actions" data-reveal>
            <a className="button button-primary" href="#ajak">
              Tambahkan ke Discord <Arrow />
            </a>
            <a className="text-link" href="#pasang">Cara memasang <Arrow /></a>
            <a className="text-link" href="/admin">Lihat log (admin) <Arrow /></a>
          </div>
        </div>

        <figure className="portrait" data-reveal>
          <div className="portrait-media">
            <span className="portrait-fallback" aria-hidden="true">H</span>
            {avatar && !avatarFailed ? (
              <img src={avatar} alt={`Avatar ${botName}`} onError={() => setAvatarFailed(true)} />
            ) : null}
            <span className="portrait-tag">BOT / {botId.slice(-4)}</span>
          </div>
          <figcaption className="portrait-caption">
            <span>{botName}</span>
            <span>DISCORD · ONLINE</span>
          </figcaption>
        </figure>
      </section>

      <section className="stats" aria-label="Ringkasan Hana">
        <div className="stat">
          <span className="stat-number"><TickerNumber value={overview?.servers.length ?? null} /></span>
          <span className="stat-label">Server</span>
        </div>
        <div className="stat">
          <span className="stat-number"><TickerNumber value={overview?.users ?? null} /></span>
          <span className="stat-label">Pengguna</span>
        </div>
        <div className="stat">
          <span className="stat-number"><TickerNumber value={overview?.total ?? null} /></span>
          <span className="stat-label">Pesan tercatat</span>
        </div>
        <div className="stat">
          <span className="stat-number">{fmt.uptime(service?.uptime)}</span>
          <span className="stat-label">Sejak online</span>
        </div>
        <p className="stats-note">Data langsung dari bot / API · WIB</p>
      </section>

      <section id="tentang" className="chapter">
        <SectionHead
          no="02"
          label="KENALAN"
          title="Hana itu apa, dan buat siapa"
          deck="Hana bot AI yang tinggal di dalam Discord. Bukan aplikasi terpisah, bukan situs lain: mention namanya di channel, dan percakapan berjalan seperti biasa."
        />
        <div className="about-grid">
          <div className="about-copy" data-reveal>
            <p className="about-lead">Dibuat untuk server kecil yang ramai — tempat orang sudah saling kenal dan ingin teman ngobrol yang konsisten, bukan asisten robotik.</p>
            <p>Hana menjawab dalam bahasa Indonesia, mengikuti konteks percakapan di channel, dan membaca lampiran yang dikirim: gambar, PDF, sampai dokumen Word. Saat butuh informasi terbaru, Hana bisa mencari di web dulu sebelum menjawab.</p>
            <p>Kalau perlu gambar, minta lewat <code>/gambar</code>. Kalau malas membaca, balasan bisa diubah menjadi catatan suara mp3. Di voice channel, Hana bisa masuk dan memutar lagu lewat <code>/play</code>; sumbernya YouTube, SoundCloud, Spotify, atau tautan radio.</p>
            <p>Semua pengaturan — kepribadian, model, suara — ada di dalam Discord lewat slash command, dan disimpan per server.</p>
          </div>
          <aside className="who" data-reveal>
            <p className="kicker">PALING PAS UNTUK</p>
            <ul>
              {WHO.map(([title, body]) => (
                <li key={title}>
                  <strong>{title}</strong>
                  <span>{body}</span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </section>

      <section id="kemampuan" className="chapter">
        <SectionHead
          no="03"
          label="KEMAMPUAN"
          title="Yang bisa Hana lakukan"
          deck="Bukan cuma menjawab teks. Hana membaca lampiran, membuat gambar, bersuara, dan memutar musik — semuanya dari dalam Discord."
        />
        <div className="feature-list">
          {FEATURES.map((feature, index) => (
            <article className="feature-row" key={feature.key} data-reveal>
              <span className="feature-index">{feature.key}</span>
              <h3>{feature.title}</h3>
              <p>{feature.desc}</p>
              <span className="feature-mark" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            </article>
          ))}
        </div>
      </section>

      <section id="perintah" className="chapter">
        <SectionHead
          no="04"
          label="PERINTAH"
          title="Dua belas perintah. Sisanya cukup mention."
          deck="Tidak perlu menghafal menu. Perintah yang tersedia sesingkat percakapan di channel."
        />
        <table className="command-table" data-reveal>
          <thead>
            <tr><th scope="col">Perintah</th><th scope="col">Kegunaan</th><th scope="col" aria-label="Nomor" /></tr>
          </thead>
          <tbody>
            {COMMANDS.map(([command, desc], index) => (
              <tr key={command}>
                <td><code>{command}</code></td>
                <td>{desc}</td>
                <td className="command-index">{String(index + 1).padStart(2, "0")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section id="pasang" className="chapter">
        <SectionHead
          no="05"
          label="PASANG"
          title="Memasang di servermu"
          deck="Tiga langkah, tanpa daftar akun baru. Kamu perlu izin Kelola Server di server tujuan untuk menambahkan bot."
        />
        <ol className="step-list">
          {STEPS.map((step, index) => (
            <li key={step.title} data-reveal>
              <span className="step-number">{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="section-footnote" data-reveal>
          Slash command didaftarkan global oleh bot. Kalau belum muncul, tunggu beberapa detik lalu muat ulang Discord.
        </p>
      </section>

      <section id="faq" className="chapter">
        <SectionHead
          no="06"
          label="FAQ"
          title="Pertanyaan yang sering muncul"
          deck="Hal-hal yang biasanya ditanyakan sebelum memasang bot di server baru."
        />
        <div className="faq" data-reveal>
          {FAQ.map(([question, answer]) => (
            <details key={question}>
              <summary>
                <span>{question}</span>
                <span className="faq-plus" aria-hidden="true">+</span>
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section id="aktivitas" className="chapter">
        <SectionHead
          no="07"
          label="AKTIVITAS"
          title="Sedang terjadi di server"
          deck="Cuplikan percakapan yang tersimpan. Riwayat lengkap dan keluaran layanan ada di halaman log."
        />
        <div className="activity-grid">
          <div className="activity" data-reveal>
            <div className="activity-head">
              <span className="kicker">PERCAKAPAN TERBARU</span>
              <a className="text-link" href="/admin">Semua log (admin) <Arrow /></a>
            </div>
            {chat.length ? (
              <ol className="chat-list">
                {chat.map((message, index) => (
                  <li className="chat-row" key={`${message.uid}-${message.ts}-${index}`}>
                    <span className="chat-time">{fmt.timeShort(message.ts)}</span>
                    <span className="chat-name">{message.nama || "?"}</span>
                    <span className={`chat-role chat-role-${message.role === "model" ? "hana" : "user"}`}>
                      {message.role === "model" ? "Hana" : "User"}
                    </span>
                    <p>{message.isi}</p>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="muted-line">Memuat percakapan…</p>
            )}
          </div>
          <aside className="server-panel" data-reveal>
            <div className="activity-head">
              <span className="kicker">TEMPAT TINGGAL</span>
              <span className="server-count">{overview?.servers.length ?? "—"}</span>
            </div>
            {overview?.servers.length ? (
              <ul className="server-list">
                {overview.servers.map((server) => (
                  <li key={server.id}>
                    <strong>{server.name || "Tanpa nama"}</strong>
                    <span>{fmt.number(server.members)} anggota</span>
                    <span className="server-tags">
                      {server.model ? <em>{server.model.split("/").pop()}</em> : null}
                      {server.gaya ? <em>{server.gaya}</em> : null}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted-line">Belum ada server.</p>
            )}
            <p className="server-note">Kepribadian dan model disimpan per server, bukan per orang.</p>
          </aside>
        </div>
      </section>

      <section id="ajak" className="closing" data-reveal>
        <p className="kicker">BOT SIAP DIPAKAI</p>
        <h2>Siap ikut<br /><em>ngobrol?</em></h2>
        <p className="closing-copy">Bawa Hana ke servermu. Tidak perlu daftar, tidak perlu konfigurasi rumit — hanya izin Kelola Server untuk memasang, lalu sapa di channel.</p>
        <a className="button button-light" href={INVITE_URL} rel="noopener noreferrer">
          Tambahkan ke Discord <Arrow />
        </a>
      </section>
    </main>
  );
}

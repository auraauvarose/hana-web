import { useCallback, useEffect, useMemo, useState } from "react";
import { api, fmt } from "../lib/api";
import type { ChatMessage, LogLevel, LogLine, Overview, ServiceStatus } from "../lib/types";
import { Arrow, TickerNumber } from "./ui";

type Tab = "console" | "chat";
type Level = "all" | LogLevel;

const LEVELS: { value: Level; label: string }[] = [
  { value: "all", label: "Semua tingkat" },
  { value: "info", label: "INFO" },
  { value: "warn", label: "WARN" },
  { value: "error", label: "ERROR" },
];

function initialTab(): Tab {
  return new URLSearchParams(location.search).get("tab") === "chat" ? "chat" : "console";
}

export function Log({ service }: { service: ServiceStatus | null }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [level, setLevel] = useState<Level>("all");
  const [auto, setAuto] = useState(true);
  const [nonce, setNonce] = useState(0);
  const [updated, setUpdated] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    api
      .overview()
      .then((data) => {
        if (alive) setOverview(data);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setAppliedQuery(query.trim()), 320);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const url = new URL(location.href);
    if (tab === "chat") url.searchParams.set("tab", "chat");
    else url.searchParams.delete("tab");
    history.replaceState(null, "", url);
  }, [tab]);

  const load = useCallback(async () => {
    setError("");
    try {
      if (tab === "console") {
        const data = await api.logs(400);
        setLogs(Array.isArray(data.lines) ? data.lines : []);
      } else {
        const data = await api.chat(80, appliedQuery);
        setChat(Array.isArray(data.messages) ? data.messages : []);
      }
      setUpdated(fmt.stamp());
    } catch {
      setError("Gagal memuat data. Periksa koneksi lalu muat ulang.");
    } finally {
      setLoading(false);
    }
  }, [tab, appliedQuery]);

  useEffect(() => {
    setLoading(true);
    void load();
  }, [load, nonce]);

  useEffect(() => {
    if (!auto) return;
    const timer = window.setInterval(() => void load(), 5000);
    return () => window.clearInterval(timer);
  }, [auto, load]);

  const errors = useMemo(() => logs.filter((line) => line.lvl === "error").length, [logs]);

  const filteredLogs = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return logs.filter((line) => {
      if (level !== "all" && line.lvl !== level) return false;
      if (!needle) return true;
      return `${line.m} ${line.lvl} ${line.t}`.toLowerCase().includes(needle);
    });
  }, [logs, level, query]);

  return (
    <main className="page log-page">
      <section className="log-head" aria-labelledby="log-title">
        <div className="log-head-side">
          <span className="section-no">08</span>
          <span className="vertical-label">LOG</span>
        </div>
        <div className="log-head-copy">
          <p className="kicker" data-reveal>JENDELA / BELAKANG LAYAR</p>
          <h1 id="log-title" data-reveal>
            Log &amp;<br /><em>aktivitas.</em>
          </h1>
          <p className="log-deck" data-reveal>
            Keluaran layanan yang sedang berjalan dan percakapan yang tersimpan — apa adanya, tanpa hiasan.
          </p>
        </div>
        <aside className="log-head-aside" data-reveal>
          <span className="kicker">SUMBER</span>
          <p><code>journalctl</code><br /><code>ai-discord-bot</code></p>
          <span className="log-live"><i aria-hidden="true" />{auto ? "MEMANTAU TIAP 5 DETIK" : "AUTO MATI"}</span>
        </aside>
      </section>

      <section className="log-stats" aria-label="Ringkasan log">
        <div className="stat">
          <span className={`stat-number stat-state ${service?.online ? "is-live" : ""}`}>
            {service ? (service.online ? "Aktif" : "Mati") : "—"}
          </span>
          <span className="stat-label">Status layanan</span>
        </div>
        <div className="stat">
          <span className="stat-number">{fmt.uptime(service?.uptime)}</span>
          <span className="stat-label">Sejak online</span>
        </div>
        <div className="stat">
          <span className="stat-number"><TickerNumber value={overview?.total ?? null} /></span>
          <span className="stat-label">Pesan tercatat</span>
        </div>
        <div className="stat">
          <span className="stat-number"><TickerNumber value={errors} /></span>
          <span className="stat-label">Galat di buffer</span>
        </div>
      </section>

      <section className="log-shell" aria-label="Log dan percakapan">
        <div className="log-toolbar">
          <div className="tabs" role="tablist" aria-label="Jenis log">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "console"}
              className={`tab ${tab === "console" ? "is-active" : ""}`}
              onClick={() => setTab("console")}
            >
              Konsol <span>{logs.length || "—"}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "chat"}
              className={`tab ${tab === "chat" ? "is-active" : ""}`}
              onClick={() => setTab("chat")}
            >
              Percakapan <span>{overview?.total ? fmt.number(overview.total) : "—"}</span>
            </button>
          </div>

          <div className="log-controls">
            <label className="search">
              <span className="sr-only">Cari baris</span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari baris…"
                type="search"
                autoComplete="off"
              />
            </label>

            {tab === "console" ? (
              <label className="select">
                <span className="sr-only">Tingkat log</span>
                <select value={level} onChange={(event) => setLevel(event.target.value as Level)}>
                  {LEVELS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                </select>
              </label>
            ) : null}

            <button
              type="button"
              className={`switch ${auto ? "is-on" : ""}`}
              role="switch"
              aria-checked={auto}
              onClick={() => setAuto((value) => !value)}
            >
              <span className="switch-track"><span className="switch-dot" /></span>
              AUTO
            </button>

            <button type="button" className="refresh" onClick={() => setNonce((value) => value + 1)}>
              <span className={loading ? "spin" : ""} aria-hidden="true">↻</span> Muat ulang
            </button>
          </div>
        </div>

        <div className="log-meta">
          <span>journalctl — ai-discord-bot · {tab === "console" ? `${filteredLogs.length} baris` : `${chat.length} pesan`}</span>
          <span>{updated ? `diperbarui ${updated}` : "memuat…"}</span>
        </div>

        {error ? <p className="log-error" role="alert">{error}</p> : null}

        {tab === "console" ? (
          loading && !logs.length ? (
            <p className="log-empty">Memuat log…</p>
          ) : filteredLogs.length ? (
            <ol className="console">
              {filteredLogs.map((line, index) => (
                <li className={`console-row is-${line.lvl}`} key={`${line.t}-${index}`}>
                  <span className="console-time">{fmt.isoTime(line.t)}</span>
                  <span className={`console-level level-${line.lvl}`}>{line.lvl}</span>
                  <span className="console-message">{line.m}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="log-empty">Tidak ada baris yang cocok. Kosongkan pencarian atau ubah tingkat.</p>
          )
        ) : loading && !chat.length ? (
          <p className="log-empty">Memuat percakapan…</p>
        ) : chat.length ? (
          <ol className="chat-ledger">
            {chat.map((message, index) => (
              <li className={`log-chat-row ${message.role === "model" ? "is-hana" : "is-user"}`} key={`${message.uid}-${message.ts}-${index}`}>
                <span className="log-chat-time">{fmt.timeShort(message.ts)}</span>
                <div className="log-chat-body">
                  <div className="log-chat-head">
                    <strong>{message.nama || "?"}</strong>
                    <span className="log-chat-role">{message.role === "model" ? "HANA" : "USER"}</span>
                  </div>
                  <p>{message.isi}</p>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="log-empty">Belum ada percakapan yang cocok dengan pencarian.</p>
        )}

        <footer className="log-footnote">
          <span>Baca-saja. Tidak bisa membalas atau menghapus dari sini.</span>
          <a className="text-link" href="/">Kembali ke profil <Arrow /></a>
        </footer>
      </section>
    </main>
  );
}

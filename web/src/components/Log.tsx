import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { api, fmt } from "../lib/api";
import { useI18n } from "../lib/i18n";
import type { ChatMessage, LogLevel, LogLine, Overview, ServiceStatus } from "../lib/types";
import { Arrow, TickerNumber } from "./ui";

type Tab = "console" | "chat";
type Level = "all" | LogLevel;

function initialTab(): Tab {
  return new URLSearchParams(location.search).get("tab") === "chat" ? "chat" : "console";
}

export function Log({ service }: { service: ServiceStatus | null }) {
  const { lang, t } = useI18n();
  const L = t.log;
  const levels: { value: Level; label: string }[] = [
    { value: "all", label: L.levelAll },
    { value: "info", label: "INFO" },
    { value: "warn", label: "WARN" },
    { value: "error", label: "ERROR" },
  ];
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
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
      .session()
      .then((data) => {
        if (alive) setAdmin(Boolean(data.admin));
      })
      .catch(() => {
        if (alive) setAdmin(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!admin) return;
    const nodes = [...document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-in)")];
    const timer = window.setTimeout(() => nodes.forEach((node) => node.classList.add("is-in")), 80);
    return () => window.clearTimeout(timer);
  }, [admin]);

  useEffect(() => {
    if (!admin) return;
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
  }, [admin]);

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
    if (!admin) return;
    setError("");
    try {
      if (tab === "console") {
        const data = await api.logs(400);
        setLogs(Array.isArray(data.lines) ? data.lines : []);
      } else {
        const data = await api.chat(80, appliedQuery);
        setChat(Array.isArray(data.messages) ? data.messages : []);
      }
      setUpdated(fmt.stamp(lang));
    } catch (err) {
      if (err instanceof Error && err.message === "HTTP 401") {
        setAdmin(false);
        setAuthError(L.sessionExpired);
        return;
      }
      setError(L.loadFailed);
    } finally {
      setLoading(false);
    }
  }, [admin, tab, appliedQuery, lang, L.sessionExpired, L.loadFailed]);

  useEffect(() => {
    if (!admin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    void load();
  }, [admin, load, nonce]);

  useEffect(() => {
    if (!auto || !admin) return;
    const timer = window.setInterval(() => void load(), 5000);
    return () => window.clearInterval(timer);
  }, [admin, auto, load]);

  async function handleLogin(event: FormEvent) {
    event.preventDefault();
    setAuthBusy(true);
    setAuthError("");
    try {
      await api.login(password);
      setPassword("");
      setAdmin(true);
    } catch {
      setAuthError(L.wrongPassword);
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogout() {
    await api.logout().catch(() => {});
    setAdmin(false);
    setChat([]);
    setLogs([]);
    setAuthError("");
  }

  const errors = useMemo(() => logs.filter((line) => line.lvl === "error").length, [logs]);

  const filteredLogs = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return logs.filter((line) => {
      if (level !== "all" && line.lvl !== level) return false;
      if (!needle) return true;
      return `${line.m} ${line.lvl} ${line.t}`.toLowerCase().includes(needle);
    });
  }, [logs, level, query]);

  if (admin === null) {
    return (
      <main className="page log-page">
        <p className="log-empty">{L.checkingSession}</p>
      </main>
    );
  }

  if (!admin) {
    return (
      <AdminGate
        password={password}
        error={authError}
        busy={authBusy}
        onPassword={setPassword}
        onSubmit={handleLogin}
      />
    );
  }

  return (
    <main className="page log-page">
      <section className="log-head" aria-labelledby="log-title">
        <div className="log-head-side">
          <span className="section-no">08</span>
          <span className="vertical-label">LOG</span>
        </div>
        <div className="log-head-copy">
          <p className="kicker" data-reveal>{L.headKicker}</p>
          <h1 id="log-title" data-reveal>
            {L.titleA}<br /><em>{L.titleEm}</em>
          </h1>
          <p className="log-deck" data-reveal>
            {L.headDeck}
          </p>
        </div>
        <aside className="log-head-aside" data-reveal>
          <span className="kicker">{L.source}</span>
          <p><code>journalctl</code><br /><code>ai-discord-bot</code></p>
          <span className="log-live"><i aria-hidden="true" />{auto ? L.liveAuto : L.liveOff}</span>
          <button type="button" className="admin-out" onClick={handleLogout}>{L.logout}</button>
        </aside>
      </section>

      <section className="log-stats" aria-label={L.statsAria}>
        <div className="stat">
          <span className={`stat-number stat-state ${service?.online ? "is-live" : ""}`}>
            {service ? (service.online ? L.statActive : L.statDown) : "—"}
          </span>
          <span className="stat-label">{L.statService}</span>
        </div>
        <div className="stat">
          <span className="stat-number">{fmt.uptime(service?.uptime, lang)}</span>
          <span className="stat-label">{L.statOnline}</span>
        </div>
        <div className="stat">
          <span className="stat-number"><TickerNumber value={overview?.total ?? null} /></span>
          <span className="stat-label">{L.statMessages}</span>
        </div>
        <div className="stat">
          <span className="stat-number"><TickerNumber value={errors} /></span>
          <span className="stat-label">{L.statErrors}</span>
        </div>
      </section>

      <section className="log-shell" aria-label={L.shellAria}>
        <div className="log-toolbar">
          <div className="tabs" role="tablist" aria-label={L.tabsAria}>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "console"}
              className={`tab ${tab === "console" ? "is-active" : ""}`}
              onClick={() => setTab("console")}
            >
              {L.tabConsole} <span>{logs.length || "—"}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "chat"}
              className={`tab ${tab === "chat" ? "is-active" : ""}`}
              onClick={() => setTab("chat")}
            >
              {L.tabChat} <span>{overview?.total ? fmt.number(overview.total, lang) : "—"}</span>
            </button>
          </div>

          <div className="log-controls">
            <label className="search">
              <span className="sr-only">{L.searchAria}</span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={L.searchPlaceholder}
                type="search"
                autoComplete="off"
              />
            </label>

            {tab === "console" ? (
              <label className="select">
                <span className="sr-only">{L.levelAria}</span>
                <select value={level} onChange={(event) => setLevel(event.target.value as Level)}>
                  {levels.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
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
              <span className={loading ? "spin" : ""} aria-hidden="true">↻</span> {L.reload}
            </button>
          </div>
        </div>

        <div className="log-meta">
          <span>
            journalctl — ai-discord-bot ·{" "}
            {tab === "console" ? `${filteredLogs.length} ${L.linesUnit}` : `${chat.length} ${L.messagesUnit}`}
          </span>
          <span>{updated ? `${L.updatedPrefix} ${updated}` : L.loadingShort}</span>
        </div>

        {error ? <p className="log-error" role="alert">{error}</p> : null}

        {tab === "console" ? (
          loading && !logs.length ? (
            <p className="log-empty">{L.loadingLogs}</p>
          ) : filteredLogs.length ? (
            <ol className="console">
              {filteredLogs.map((line, index) => (
                <li className={`console-row is-${line.lvl}`} key={`${line.t}-${index}`}>
                  <span className="console-time">{fmt.isoTime(line.t, lang)}</span>
                  <span className={`console-level level-${line.lvl}`}>{line.lvl}</span>
                  <span className="console-message">{line.m}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="log-empty">{L.emptyLogs}</p>
          )
        ) : loading && !chat.length ? (
          <p className="log-empty">{L.loadingChat}</p>
        ) : chat.length ? (
          <ol className="chat-ledger">
            {chat.map((message, index) => (
              <li className={`log-chat-row ${message.role === "model" ? "is-hana" : "is-user"}`} key={`${message.uid}-${message.ts}-${index}`}>
                <span className="log-chat-time">{fmt.timeShort(message.ts, lang)}</span>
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
          <p className="log-empty">{L.emptyChat}</p>
        )}

        <footer className="log-footnote">
          <span>{L.footnote}</span>
          <a className="text-link" href="/">{L.backLink} <Arrow /></a>
        </footer>
      </section>
    </main>
  );
}


function AdminGate({
  password,
  error,
  busy,
  onPassword,
  onSubmit,
}: {
  password: string;
  error: string;
  busy: boolean;
  onPassword: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
}) {
  const { t } = useI18n();
  const L = t.log;
  return (
    <main className="page log-page admin-gate">
      <section className="admin-gate-inner" aria-labelledby="admin-title">
        <div className="admin-gate-meta" aria-hidden="true">
          <span className="section-no">08</span>
          <span className="vertical-label">{L.gateVertical}</span>
        </div>
        <div className="admin-gate-copy">
          <p className="kicker">{L.gateKicker}</p>
          <h1 id="admin-title">
            {L.titleA}<br /><em>{L.titleEm}</em>
          </h1>
          <p className="log-deck">
            {L.gateDeck}
          </p>
          <form className="admin-form" onSubmit={onSubmit}>
            <label htmlFor="admin-password">{L.passwordLabel}</label>
            <div className="admin-form-row">
              <input
                id="admin-password"
                type="password"
                value={password}
                onChange={(event) => onPassword(event.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                autoFocus
                required
              />
              <button className="button" type="submit" disabled={busy}>
                {busy ? L.checking : L.submit} <Arrow />
              </button>
            </div>
          </form>
          {error ? <p className="log-error" role="alert">{error}</p> : null}
          <p className="admin-hint">{L.gateHint}</p>
        </div>
        <aside className="admin-gate-aside">
          <span className="kicker">{L.gateAccess}</span>
          <p>{L.gateAside[0]}<br />{L.gateAside[1]}</p>
          <span className="log-live"><i aria-hidden="true" />{L.gatePrivate}</span>
        </aside>
      </section>
    </main>
  );
}

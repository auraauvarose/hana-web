import type {
  ChatMessage,
  LogLine,
  ModelsResponse,
  Overview,
  StatusResponse,
} from "./types";

const TIMEOUT = 9000;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), TIMEOUT);
  try {
    const res = await fetch(path, { cache: "no-store", signal: ctrl.signal, ...init });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

export const api = {
  status: () => request<StatusResponse>("/api/status"),
  overview: () => request<Overview & { ok: boolean }>("/api/overview"),
  models: () => request<ModelsResponse>("/api/models"),
  session: () => request<{ ok: boolean; admin: boolean }>("/api/session"),
  login: (password: string) =>
    request<{ ok: boolean }>("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    }),
  logout: () => request<{ ok: boolean }>("/api/logout", { method: "POST" }),
  logs: (lines = 400) => request<{ ok: boolean; lines: LogLine[] }>(`/api/logs?lines=${lines}`),
  chat: (limit = 80, q = "") =>
    request<{ ok: boolean; messages: ChatMessage[] }>(
      `/api/chat?limit=${limit}${q ? `&q=${encodeURIComponent(q)}` : ""}`,
    ),
  visit: (path: string, referrer: string) =>
    request<{ ok: boolean }>("/api/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path, referrer }),
      keepalive: true,
    }),
};

export const INVITE_URL =
  "https://discord.com/oauth2/authorize?client_id=1573994306413404190&permissions=2150747200&scope=bot%20applications.commands";

type Lang = "id" | "en";
const localeOf = (lang: Lang = "id") => (lang === "en" ? "en-GB" : "id-ID");

const WIB = "Asia/Jakarta";

export const fmt = {
  number: (value: number | null | undefined, lang: Lang = "id") =>
    typeof value === "number" && Number.isFinite(value) ? new Intl.NumberFormat(localeOf(lang)).format(value) : "…",

  uptime: (sec: number | null | undefined, lang: Lang = "id") => {
    if (!sec || sec < 0) return "…";
    const d = Math.floor(sec / 86400);
    const h = Math.floor((sec % 86400) / 3600);
    const m = Math.floor((sec % 3600) / 60);
    if (lang === "en") {
      if (d) return `${d}d`;
      if (h) return `${h}h ${m}m`;
      if (m) return `${m}m`;
      return "just now";
    }
    if (d) return `${d} hari`;
    if (h) return `${h} jam ${m} mnt`;
    if (m) return `${m} mnt`;
    return "baru saja";
  },

  timeShort: (ts: number, lang: Lang = "id") => {
    const date = new Date(ts * 1000);
    const same = date.toDateString() === new Date().toDateString();
    const locale = localeOf(lang);
    const clock = new Intl.DateTimeFormat(locale, {
      timeZone: WIB,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date).replace(":", ".");
    if (same) return clock;
    const day = new Intl.DateTimeFormat(locale, {
      timeZone: WIB,
      day: "numeric",
      month: "short",
    }).format(date);
    return `${day} · ${clock}`;
  },

  isoTime: (iso: string, lang: Lang = "id") => {
    if (!iso) return "…";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return new Intl.DateTimeFormat(localeOf(lang), {
      timeZone: WIB,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(date).replaceAll(":", ".");
  },

  stamp: (lang: Lang = "id") =>
    new Date().toLocaleTimeString(localeOf(lang), { hour12: false, hour: "2-digit", minute: "2-digit" }),
};
export type Page = "home" | "log";
export type Theme = "light" | "dark";

export interface ServiceStatus {
  online: boolean;
  state: string;
  sub: string;
  uptime: number;
  restarts: number;
  since: number | null;
}

export interface ServerInfo {
  id: string;
  name: string;
  members: number;
  model?: string;
  gaya?: string;
}

export interface DiscordInfo {
  ok: boolean;
  id?: string;
  name?: string;
  avatar?: string;
  guilds?: ServerInfo[];
}

export interface Overview {
  total: number;
  users: number;
  days: number;
  activity: number;
  last_ts: number | null;
  series: { d: string; n: number }[];
  servers: ServerInfo[];
  settings: { model: Record<string, string>; gaya: Record<string, string>; tts: number };
  discord: DiscordInfo;
}

export interface ChatMessage {
  uid: string;
  nama: string;
  role: "user" | "model" | string;
  isi: string;
  ts: number;
}

export type LogLevel = "info" | "warn" | "error";

export interface LogLine {
  t: string;
  lvl: LogLevel;
  m: string;
}

export interface ModelStatus {
  id: string;
  provider: string;
  online: boolean;
}

export interface ModelsResponse {
  ok: boolean;
  ready: boolean;
  checked_at: number;
  models: ModelStatus[];
}

export interface StatusResponse {
  ok: boolean;
  service: ServiceStatus;
}

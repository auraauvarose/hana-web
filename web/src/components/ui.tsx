import type { ReactNode } from "react";
import { useCountUp } from "../lib/hooks";
import { fmt } from "../lib/api";
import { useI18n } from "../lib/i18n";

export function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\{[^}]+\})/g).map((part, index) =>
        part.startsWith("{") && part.endsWith("}") ? <code key={index}>{part.slice(1, -1)}</code> : part,
      )}
    </>
  );
}

export function TickerNumber({ value }: { value: number | null | undefined }) {
  const shown = useCountUp(value);
  const { lang } = useI18n();
  return <>{value === null || value === undefined ? "…" : fmt.number(shown ?? 0, lang)}</>;
}

const ICONS: Record<string, ReactNode> = {
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.4 2.6 3.7 5.6 3.7 9s-1.3 6.4-3.7 9c-2.4-2.6-3.7-5.6-3.7-9S9.6 5.6 12 3Z" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  moon: <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />,
  chevron: <path d="m6 9 6 6 6-6" />,
  check: <path d="M4 12.5 9 17.5 20 6.5" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  refresh: <><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4" /></>,
  lock: <><rect x="4" y="10" width="16" height="11" rx="2.5" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
  hash: <path d="M9 4 7 20M17 4l-2 16M4 9h16M3 15h16" />,
  volume: <><path d="M4 9v6h4l5 4V5L8 9Z" /><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /></>,
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8" /></>,
};

export function Icon({ name, className = "" }: { name: keyof typeof ICONS | string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name] ?? null}
    </svg>
  );
}

export function SectionHead({ title, deck }: { title: string; deck: string }) {
  return (
    <header className="section-head">
      <h2>{title}</h2>
      <p className="section-deck">{deck}</p>
    </header>
  );
}
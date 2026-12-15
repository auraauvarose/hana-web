import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { Page, ServiceStatus, Theme } from "../lib/types";
import { useI18n, type Lang } from "../lib/i18n";
import { Arrow } from "./ui";

const LANGS: { code: Lang; name: string; label: string }[] = [
  { code: "id", name: "Bahasa Indonesia", label: "INDONESIA" },
  { code: "en", name: "English", label: "ENGLISH" },
];

function Status({ service }: { service: ServiceStatus | null }) {
  const { t } = useI18n();
  const label = !service ? t.layout.status.checking : service.online ? t.layout.status.online : t.layout.status.offline;
  const state = !service ? "checking" : service.online ? "online" : "offline";
  return (
    <span className={`status status-${state}`} aria-live="polite">
      <span className="status-dot" />
      <span>{label}</span>
    </span>
  );
}

function LangSelect() {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const current = LANGS.find((item) => item.code === lang) ?? LANGS[0];

  return (
    <div className="lang-select" ref={root}>
      <button
        type="button"
        className="lang-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t.langLabel}: ${current.name}`}
        onClick={() => setOpen((value) => !value)}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.4 2.6 3.7 5.6 3.7 9s-1.3 6.4-3.7 9c-2.4-2.6-3.7-5.6-3.7-9S9.6 5.6 12 3Z" />
        </svg>
        <span>{current.label}</span>
        <svg className="lang-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open ? (
        <div className="lang-menu" role="listbox" aria-label={t.langLabel}>
          <p className="lang-menu-title">{t.langLabel}</p>
          {LANGS.map((item) => {
            const active = item.code === lang;
            return (
              <button
                key={item.code}
                type="button"
                role="option"
                aria-selected={active}
                className={`lang-option${active ? " is-active" : ""}`}
                onClick={() => {
                  setLang(item.code);
                  setOpen(false);
                }}
              >
                <span className="lang-code">{item.code.toUpperCase()}</span>
                <span className="lang-name">{item.name}</span>
                {active ? (
                  <svg className="lang-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M4 12.5 9 17.5 20 6.5" />
                  </svg>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function ThemeButton({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  const { t } = useI18n();
  const dark = theme === "dark";
  return (
    <button
      className="theme-button"
      type="button"
      onClick={onToggle}
      aria-label={dark ? t.layout.theme.onLight : t.layout.theme.onDark}
      aria-pressed={dark}
      title={dark ? t.layout.theme.lightTitle : t.layout.theme.darkTitle}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        {dark ? (
          <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>
        ) : (
          <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
        )}
      </svg>
      <span>{dark ? t.layout.theme.light : t.layout.theme.dark}</span>
    </button>
  );
}

export function Layout({
  page,
  theme,
  onToggle,
  service,
  children,
}: {
  page: Page;
  theme: Theme;
  onToggle: () => void;
  service: ServiceStatus | null;
  children: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <>
      <div className="scroll-progress" aria-hidden="true" />

      <aside className="rail" aria-label={t.layout.identityAria}>
        <a className="rail-word" href="/" aria-label={t.layout.railHomeAria}>HANA</a>
        <span className="rail-caption">{t.layout.railCaption}</span>
        <span className="rail-line" aria-hidden="true" />
        <span className="rail-issue">{t.layout.railIssue}</span>
        <div className="rail-foot">
          <span>2026</span>
          <a href="/#ajak">{t.layout.railInvite} <Arrow /></a>
        </div>
      </aside>

      <div className="frame">
        <header className="site-header">
          <div className="header-inner">
            <div className="header-context">
              <a className="mobile-brand" href="/">HANA</a>
              <span className="header-crumb">{page === "home" ? t.layout.crumbHome : t.layout.crumbLog}</span>
            </div>

            <nav className="nav" aria-label={t.layout.navAria}>
              {t.layout.nav.map((item) => (
                <a key={item.href} href={item.href}>
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="header-tools">
              <Status service={service} />
              <LangSelect />
              <ThemeButton theme={theme} onToggle={onToggle} />
              <a className="invite-mini" href="/#ajak">{t.layout.inviteMini} <Arrow /></a>
            </div>
          </div>
        </header>

        <div className="ticker" aria-hidden="true">
          <div className="ticker-track">
            {[0, 1].map((group) => (
              <div className="ticker-group" key={group}>
                {t.layout.ticker.map((word) => (
                  <span className="ticker-item" key={`${group}-${word}`}>
                    {word}<span className="ticker-star">✳</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {children}

        <footer className="site-footer">
          <div className="footer-brand">
            <span className="footer-mark">HANA</span>
            <span>{t.layout.footerTagline}</span>
          </div>
          <div className="footer-links">
            <a href="/#tentang">{t.layout.footerAbout}</a>
            <a href="/#perintah">{t.layout.footerCommands}</a>
            <a href="https://github.com/auraauvarose/hana-web" rel="noopener noreferrer">GitHub</a>
          </div>
          <span className="footer-note">{t.layout.footerNote}</span>
        </footer>
      </div>
    </>
  );
}

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { ServiceStatus, Theme } from "../lib/types";
import { useI18n, type Lang } from "../lib/i18n";
import { INVITE_URL } from "../lib/api";
import { Icon } from "./ui";

const LANGS: { code: Lang; name: string; label: string }[] = [
  { code: "en", name: "English", label: "EN" },
  { code: "id", name: "Bahasa Indonesia", label: "ID" },
];

function Status({ service }: { service: ServiceStatus | null }) {
  const { t } = useI18n();
  const label = !service ? t.layout.status.checking : service.online ? t.layout.status.online : t.layout.status.offline;
  const state = !service ? "checking" : service.online ? "online" : "offline";
  return (
    <span className={`status status-${state}`} aria-live="polite">
      <span className="status-dot" aria-hidden="true" />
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
        className="text-button lang-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t.langLabel}: ${current.name}`}
        onClick={() => setOpen((value) => !value)}
      >
        <span>{current.label}</span>
        <Icon name="chevron" className="lang-chevron" />
      </button>

      {open ? (
        <div className="lang-menu" role="listbox" aria-label={t.langLabel}>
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
                {active ? <Icon name="check" className="lang-check" /> : null}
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
      className="text-button icon-only"
      type="button"
      onClick={onToggle}
      aria-label={dark ? t.layout.theme.onLight : t.layout.theme.onDark}
      aria-pressed={dark}
      title={dark ? t.layout.theme.lightTitle : t.layout.theme.darkTitle}
    >
      <Icon name={dark ? "sun" : "moon"} />
    </button>
  );
}

export function Layout({
  theme,
  onToggle,
  service,
  children,
}: {
  theme: Theme;
  onToggle: () => void;
  service: ServiceStatus | null;
  children: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <>
      <a className="skip-link" href="#main">
        {t.layout.skip}
      </a>

      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="/" aria-label={t.layout.homeAria}>
            Hana
          </a>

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
            <a className="btn btn-pink btn-sm" href={INVITE_URL} rel="noopener noreferrer">
              {t.layout.inviteMini}
            </a>
          </div>
        </div>
      </header>

      {children}

      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <span className="footer-mark">Hana</span>
            <span>{t.layout.footerTagline}</span>
          </div>
          <div className="footer-links">
            <a href="/#about">{t.layout.footerAbout}</a>
            <a href="/#commands">{t.layout.footerCommands}</a>
            <a href="https://github.com/auraauvarose/hana-web" rel="noopener noreferrer">
              GitHub
            </a>
          </div>
          <span className="footer-note">{t.layout.footerNote}</span>
        </div>
      </footer>
    </>
  );
}

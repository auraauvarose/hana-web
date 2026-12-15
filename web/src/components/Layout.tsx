import type { ReactNode } from "react";
import type { Page, ServiceStatus, Theme } from "../lib/types";
import { useI18n, type Lang } from "../lib/i18n";
import { Arrow } from "./ui";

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
  return (
    <label className="lang-select">
      <span className="sr-only">{t.langLabel}</span>
      <select value={lang} onChange={(event) => setLang(event.target.value as Lang)}>
        <option value="id">INDONESIA</option>
        <option value="en">ENGLISH</option>
      </select>
    </label>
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

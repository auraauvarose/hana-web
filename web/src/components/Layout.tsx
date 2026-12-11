import type { ReactNode } from "react";
import type { Page, ServiceStatus, Theme } from "../lib/types";
import { Arrow } from "./ui";

const NAV = [
  { href: "/#tentang", label: "Tentang" },
  { href: "/#kemampuan", label: "Kemampuan" },
  { href: "/#perintah", label: "Perintah" },
  { href: "/#pasang", label: "Pasang" },
  { href: "/#faq", label: "FAQ" },
  { href: "/admin", label: "Admin" },
];

const TICKER = ["HANA", "BOT AI DISCORD", "NGOBROL", "BACA GAMBAR", "GAMBAR", "CATATAN SUARA", "MUSIK", "KEPRIBADIAN"];

function Status({ service }: { service: ServiceStatus | null }) {
  const label = !service ? "memeriksa" : service.online ? "online" : "offline";
  const state = !service ? "checking" : service.online ? "online" : "offline";
  return (
    <span className={`status status-${state}`} aria-live="polite">
      <span className="status-dot" />
      <span>{label}</span>
    </span>
  );
}

function ThemeButton({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  const dark = theme === "dark";
  return (
    <button
      className="theme-button"
      type="button"
      onClick={onToggle}
      aria-label={dark ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
      aria-pressed={dark}
      title={dark ? "Mode terang" : "Mode gelap"}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        {dark ? (
          <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>
        ) : (
          <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
        )}
      </svg>
      <span>{dark ? "TERANG" : "GELAP"}</span>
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
  return (
    <>
      <div className="scroll-progress" aria-hidden="true" />

      <aside className="rail" aria-label="Identitas situs">
        <a className="rail-word" href="/" aria-label="Hana, beranda">HANA</a>
        <span className="rail-caption">DISCORD / BOT</span>
        <span className="rail-line" aria-hidden="true" />
        <span className="rail-issue">ISSUE 01</span>
        <div className="rail-foot">
          <span>2026</span>
          <a href="/#ajak">AJAK <Arrow /></a>
        </div>
      </aside>

      <div className="frame">
        <header className="site-header">
          <div className="header-inner">
            <div className="header-context">
              <a className="mobile-brand" href="/">HANA</a>
              <span className="header-crumb">HANA / {page === "home" ? "PROFIL" : "ADMIN"}</span>
            </div>

            <nav className="nav" aria-label="Navigasi utama">
              {NAV.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={item.href === "/admin" && page === "log" ? "page" : undefined}
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="header-tools">
              <Status service={service} />
              <ThemeButton theme={theme} onToggle={onToggle} />
              <a className="invite-mini" href="/#ajak">AJAK HANA <Arrow /></a>
            </div>
          </div>
        </header>

        <div className="ticker" aria-hidden="true">
          <div className="ticker-track">
            {[0, 1].map((group) => (
              <div className="ticker-group" key={group}>
                {TICKER.map((word) => (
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
            <span>Bot AI Discord untuk server kecil yang ramai.</span>
          </div>
          <div className="footer-links">
            <a href="/#tentang">Tentang</a>
            <a href="/#perintah">Perintah</a>
            <a href="/admin">Admin</a>
            <a href="https://github.com/auraauvarose/hana-web" rel="noopener noreferrer">GitHub</a>
          </div>
          <span className="footer-note">Dibuat sendiri, dijalankan sendiri. 2026.</span>
        </footer>
      </div>
    </>
  );
}

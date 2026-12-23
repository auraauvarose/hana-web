import { useEffect, useMemo, useState } from "react";
import { api, fmt, INVITE_URL } from "../lib/api";
import { useI18n } from "../lib/i18n";
import type { Overview, ServiceStatus } from "../lib/types";
import { Rich, TickerNumber } from "./ui";
import { ModelList } from "./ModelList";

export function Home({ service }: { service: ServiceStatus | null }) {
  const { lang, t } = useI18n();
  const [overview, setOverview] = useState<Overview | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [query, setQuery] = useState("");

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

  const avatar = overview?.discord?.avatar;
  const botName = overview?.discord?.name || "Hana";
  const h = t.home;
  const online = Boolean(service?.online);
  const statusText = !service
    ? t.layout.status.checking
    : online
      ? t.layout.status.online
      : t.layout.status.offline;

  const rows = h.commands.rows;
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter(([command, desc]) => `${command} ${desc}`.toLowerCase().includes(needle));
  }, [query, rows]);

  return (
    <main id="main" className="home">
      <section className="cover" aria-labelledby="cover-title">
        <span className="cover-dots" aria-hidden="true" data-parallax="0.22" />
        <div className="wrap cover-grid">
          <div className="cover-copy">
            <div className="masthead">
              <span className="masthead-name">{h.cover.masthead}</span>
              <span className="masthead-sub">{h.cover.mastheadSub}</span>
              <span className="masthead-issue">{h.cover.issue}</span>
            </div>
            <h1 id="cover-title" className="cover-title">
              <span>{h.cover.titleA}</span>{" "}
              <span className="cover-title-ink">{h.cover.titleB}</span>{" "}
              <span>{h.cover.titleC}</span>
            </h1>
            <p className="cover-deck">{h.cover.deck}</p>
            <div className="cover-actions">
              <a className="btn btn-pink" href={INVITE_URL} rel="noopener noreferrer">
                {h.cover.inviteCta}
              </a>
              <a className="btn btn-line" href="#install">
                {h.cover.installLink}
              </a>
            </div>
            <div className="cover-id">
              <span className="avatar-sticker" aria-hidden="true">
                {avatar && !avatarFailed ? (
                  <img
                    src={avatar}
                    alt=""
                    width={64}
                    height={64}
                    fetchPriority="high"
                    onError={() => setAvatarFailed(true)}
                  />
                ) : (
                  "H"
                )}
              </span>
              <span className="cover-id-text">
                <strong>{botName}</strong>
                <span className={`status status-${service ? (online ? "online" : "offline") : "checking"}`}>
                  <span className="status-dot" aria-hidden="true" />
                  {statusText}
                </span>
              </span>
            </div>
          </div>

          <aside className="bubble-board" aria-label={t.demo.previewAria} data-parallax="0.06">
            <span className="sticker-tag" aria-hidden="true">
              {h.cover.stickerTag}
            </span>

            <div className="bubble bubble-user">
              <span className="bubble-name">{t.demo.user}</span>
              <p>{t.demo.msg1}</p>
            </div>

            <div className="bubble bubble-bot">
              <span className="bubble-name">{botName}</span>
              <p>{t.demo.bot1}</p>
              <span className="voice-chip">
                <span className="voice-bars" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                {t.demo.voiceNote}
              </span>
            </div>

            <div className="bubble bubble-user bubble-user-2">
              <span className="bubble-name">{t.demo.user}</span>
              <p>{t.demo.msg2}</p>
            </div>

            <div className="bubble bubble-bot bubble-bot-2">
              <span className="bubble-name">{botName}</span>
              <p>{t.demo.bot2}</p>
            </div>

            <div className="slash-slip" aria-hidden="true">
              <p className="slash-slip-head">
                <span>{t.demo.slashTitle}</span>
                <span>{t.demo.slashHint}</span>
              </p>
              {t.demo.slashRows.map(([command, desc]) => (
                <p className="slash-slip-row" key={command}>
                  <code>{command}</code>
                  <span>{desc}</span>
                </p>
              ))}
            </div>
          </aside>
        </div>
      </section>

      <section className="stats" aria-label={h.stats.aria} data-reveal>
        <div className="wrap">
          <dl className="stats-row">
            <div className="stat-cell">
              <dt>{h.stats.servers}</dt>
              <dd>
                <TickerNumber value={overview?.servers.length ?? null} />
              </dd>
            </div>
            <div className="stat-cell">
              <dt>{h.stats.users}</dt>
              <dd>
                <TickerNumber value={overview?.users ?? null} />
              </dd>
            </div>
            <div className="stat-cell">
              <dt>{h.stats.messages}</dt>
              <dd>
                <TickerNumber value={overview?.total ?? null} />
              </dd>
            </div>
            <div className="stat-cell">
              <dt>{h.stats.uptime}</dt>
              <dd className="stat-text">{fmt.uptime(service?.uptime, lang)}</dd>
            </div>
          </dl>
          <p className="stats-note">{h.stats.note}</p>
        </div>
      </section>

      <section id="about" className="band band-paper" aria-labelledby="about-title">
        <div className="wrap about-grid">
          <div className="about-lead" data-reveal>
            <h2 id="about-title">{h.about.title}</h2>
            <p className="lead-deck">{h.about.deck}</p>
            {h.about.body.map((paragraph, index) => (
              <p className="about-paragraph" key={index}>
                <Rich text={paragraph} />
              </p>
            ))}
          </div>
          <aside className="about-fit" data-reveal>
            <h3>{h.about.fitTitle}</h3>
            <ul>
              {h.about.fit.map(([title, body]) => (
                <li key={title}>
                  <strong>{title}</strong>
                  <span>{body}</span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </section>

      <section id="features" className="band band-ink" aria-labelledby="features-title">
        <div className="wrap">
          <header className="band-head" data-reveal>
            <h2 id="features-title">{h.features.title}</h2>
            <p>{h.features.deck}</p>
          </header>
          <ul className="contents-list">
            {h.features.items.map(([title, desc], index) => (
              <li className={`contents-row${index % 2 ? " is-offset" : ""}`} key={title} data-reveal>
                <h3>{title}</h3>
                <p>
                  <Rich text={desc} />
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="commands" className="band band-paper" aria-labelledby="commands-title">
        <div className="wrap command-grid">
          <div className="command-side" data-reveal>
            <h2 id="commands-title">{h.commands.title}</h2>
            <p>{h.commands.deck}</p>
            <label className="command-search">
              <span className="sr-only">{h.commands.searchLabel}</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={h.commands.searchPlaceholder}
                autoComplete="off"
              />
            </label>
            <p className="command-count" role="status" aria-live="polite">
              {h.commands.countNote.replace("{n}", String(filtered.length)).replace("{total}", String(rows.length))}
            </p>
          </div>

          <div className="command-board" data-reveal>
            {filtered.length ? (
              <ul className="command-list">
                {filtered.map(([command, desc]) => (
                  <li className="command-row" key={command}>
                    <code>{command}</code>
                    <span>{desc}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="command-empty">{h.commands.noMatch}</p>
            )}
          </div>
        </div>
      </section>

      <section id="models" className="band band-tint" aria-label={h.models.aria} data-reveal>
        <ModelList />
      </section>

      <section id="install" className="band band-paper" aria-labelledby="install-title">
        <div className="wrap">
          <header className="band-head" data-reveal>
            <h2 id="install-title">{h.install.title}</h2>
            <p>{h.install.deck}</p>
          </header>
          <ol className="steps-list">
            {h.install.steps.map(([title, body], index) => (
              <li className="step" key={title} data-reveal>
                <span className="step-num" aria-hidden="true">
                  {index + 1}
                </span>
                <div>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="install-note">{h.install.footnote}</p>
        </div>
      </section>

      <section id="faq" className="band band-tint" aria-labelledby="faq-title">
        <div className="wrap faq-grid">
          <div className="faq-side" data-reveal>
            <h2 id="faq-title">{h.faq.title}</h2>
            <p>{h.faq.deck}</p>
          </div>
          <div className="faq-list" data-reveal>
            {h.faq.items.map(([question, answer]) => (
              <details key={question}>
                <summary>
                  <span>{question}</span>
                  <span className="faq-mark" aria-hidden="true" />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="closing" aria-labelledby="closing-title">
        <span className="closing-dots" aria-hidden="true" data-parallax="0.2" />
        <div className="wrap closing-inner" data-reveal>
          <h2 id="closing-title">{h.closing.title}</h2>
          <p>{h.closing.copy}</p>
          <a className="btn btn-ink" href={INVITE_URL} rel="noopener noreferrer">
            {h.closing.cta}
          </a>
        </div>
      </section>
    </main>
  );
}

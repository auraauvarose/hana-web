import { useEffect, useState } from "react";
import { api, fmt, INVITE_URL } from "../lib/api";
import { useI18n } from "../lib/i18n";
import type { Overview, ServiceStatus } from "../lib/types";
import { Arrow, Rich, SectionHead, TickerNumber } from "./ui";

export function Home({ service }: { service: ServiceStatus | null }) {
  const { lang, t } = useI18n();
  const [overview, setOverview] = useState<Overview | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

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
  const botId = overview?.discord?.id || "1573994306413404190";
  const h = t.home;

  return (
    <main className="page">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-side">
          <span className="section-no">01</span>
          <span className="vertical-label">{h.heroSideLabel}</span>
        </div>

        <div className="hero-copy">
          <p className="kicker" data-reveal>
            {h.kicker} <span className="kicker-mark">/</span> {h.kickerNote}
          </p>
          <h1 className="hero-title" id="hero-title">
            {h.titleLines.map((line, index) => (
              <span className={`hero-line${index === 2 ? " hero-line-accent" : ""}`} key={index}>
                <span>{index === 2 ? <em>{line}</em> : line}</span>
              </span>
            ))}
          </h1>
          <p className="hero-deck" data-reveal>
            {h.heroDeck}
          </p>
          <div className="hero-actions" data-reveal>
            <a className="button button-primary" href="#ajak">
              {h.inviteCta} <Arrow />
            </a>
            <a className="text-link" href="#pasang">{h.installLink} <Arrow /></a>
          </div>
        </div>

        <figure className="portrait" data-reveal>
          <div className="portrait-media">
            <span className="portrait-fallback" aria-hidden="true">H</span>
            {avatar && !avatarFailed ? (
              <img src={avatar} alt={`Avatar ${botName}`} onError={() => setAvatarFailed(true)} />
            ) : null}
            <span className="portrait-tag">{h.portraitTag} / {botId.slice(-4)}</span>
          </div>
          <figcaption className="portrait-caption">
            <span>{botName}</span>
            <span>{h.portraitCaption}</span>
          </figcaption>
        </figure>
      </section>

      <section className="stats" aria-label={h.statsAria}>
        <div className="stat">
          <span className="stat-number"><TickerNumber value={overview?.servers.length ?? null} /></span>
          <span className="stat-label">{h.statServers}</span>
        </div>
        <div className="stat">
          <span className="stat-number"><TickerNumber value={overview?.users ?? null} /></span>
          <span className="stat-label">{h.statUsers}</span>
        </div>
        <div className="stat">
          <span className="stat-number"><TickerNumber value={overview?.total ?? null} /></span>
          <span className="stat-label">{h.statMessages}</span>
        </div>
        <div className="stat">
          <span className="stat-number">{fmt.uptime(service?.uptime, lang)}</span>
          <span className="stat-label">{h.statOnline}</span>
        </div>
        <p className="stats-note">{h.statsNote}</p>
      </section>

      <section id="tentang" className="chapter">
        <SectionHead
          no={h.about.no}
          label={h.about.label}
          title={h.about.title}
          deck={h.about.deck}
        />
        <div className="about-grid">
          <div className="about-copy" data-reveal>
            <p className="about-lead">{h.about.lead}</p>
            {h.about.body.map((paragraph, index) => (
              <p key={index}><Rich text={paragraph} /></p>
            ))}
          </div>
          <aside className="who" data-reveal>
            <p className="kicker">{h.about.whoLabel}</p>
            <ul>
              {h.about.who.map(([title, body]) => (
                <li key={title}>
                  <strong>{title}</strong>
                  <span>{body}</span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </section>

      <section id="kemampuan" className="chapter">
        <SectionHead
          no={h.features.no}
          label={h.features.label}
          title={h.features.title}
          deck={h.features.deck}
        />
        <div className="feature-list">
          {h.features.items.map((feature, index) => (
            <article className="feature-row" key={feature.title} data-reveal>
              <span className="feature-index">{String.fromCharCode(97 + index)}</span>
              <h3>{feature.title}</h3>
              <p>{feature.desc}</p>
              <span className="feature-mark" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            </article>
          ))}
        </div>
      </section>

      <section id="perintah" className="chapter">
        <SectionHead
          no={h.commands.no}
          label={h.commands.label}
          title={h.commands.title}
          deck={h.commands.deck}
        />
        <table className="command-table" data-reveal>
          <thead>
            <tr><th scope="col">{h.commands.colCommand}</th><th scope="col">{h.commands.colUse}</th><th scope="col" aria-label="#" /></tr>
          </thead>
          <tbody>
            {h.commands.rows.map(([command, desc], index) => (
              <tr key={command}>
                <td><code>{command}</code></td>
                <td>{desc}</td>
                <td className="command-index">{String(index + 1).padStart(2, "0")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section id="pasang" className="chapter">
        <SectionHead
          no={h.install.no}
          label={h.install.label}
          title={h.install.title}
          deck={h.install.deck}
        />
        <ol className="step-list">
          {h.install.steps.map((step, index) => (
            <li key={step.title} data-reveal>
              <span className="step-number">{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="section-footnote" data-reveal>
          {h.install.footnote}
        </p>
      </section>

      <section id="faq" className="chapter">
        <SectionHead
          no={h.faq.no}
          label={h.faq.label}
          title={h.faq.title}
          deck={h.faq.deck}
        />
        <div className="faq" data-reveal>
          {h.faq.items.map(([question, answer]) => (
            <details key={question}>
              <summary>
                <span>{question}</span>
                <span className="faq-plus" aria-hidden="true">+</span>
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section id="ajak" className="closing" data-reveal>
        <p className="kicker">{h.closing.kicker}</p>
        <h2>{h.closing.titleA}<br /><em>{h.closing.titleEm}</em></h2>
        <p className="closing-copy">{h.closing.copy}</p>
        <a className="button button-light" href={INVITE_URL} rel="noopener noreferrer">
          {h.closing.cta} <Arrow />
        </a>
      </section>
    </main>
  );
}

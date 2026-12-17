import { useEffect, useState } from "react";
import { api, fmt, INVITE_URL } from "../lib/api";
import { useI18n, type Content } from "../lib/i18n";
import type { Overview, ServiceStatus } from "../lib/types";
import { Icon, Rich, SectionHead, TickerNumber } from "./ui";
import { ModelList } from "./ModelList";

function ChatMockup({
  avatar,
  name,
  d,
}: {
  avatar?: string;
  name: string;
  d: Content["demo"];
}) {
  return (
    <figure className="dc-window" aria-label={d.previewAria}>
      <div className="dc-rail" aria-hidden="true">
        <span className="dc-server is-active">H</span>
        <span className="dc-server">A</span>
        <span className="dc-server">M</span>
        <span className="dc-server dc-server-add">+</span>
      </div>

      <div className="dc-side" aria-hidden="true">
        <p className="dc-side-head">{d.serverName}<Icon name="chevron" /></p>
        <p className="dc-side-label">{d.channelsLabel}</p>
        <ul className="dc-channels">
          <li><Icon name="hash" />umum</li>
          <li className="is-active"><Icon name="hash" />ngobrol-ai</li>
          <li><Icon name="hash" />musik</li>
          <li><Icon name="hash" />gambar</li>
        </ul>
        <p className="dc-side-label">{d.voiceLabel}</p>
        <div className="dc-voice">
          <Icon name="volume" />
          <span>
            <strong>Lofi beats</strong>
            <em>{d.voiceTrack}</em>
          </span>
        </div>
        <p className="dc-side-online"><i />{d.online}</p>
      </div>

      <div className="dc-chat">
        <header className="dc-chat-head" aria-hidden="true">
          <span className="dc-chat-channel"><Icon name="hash" />ngobrol-ai</span>
          <span className="dc-chat-topic">{d.topic}</span>
        </header>

        <div className="dc-messages">
          <div className="dc-msg">
            <span className="dc-avatar dc-avatar-user" aria-hidden="true">R</span>
            <div className="dc-msg-body">
              <p className="dc-msg-head"><strong>Raka</strong><time>20:14</time></p>
              <p>{d.msg1}</p>
              <p>{d.msg2}</p>
            </div>
          </div>

          <div className="dc-msg">
            <span className="dc-avatar dc-avatar-bot" aria-hidden="true">
              {avatar ? <img src={avatar} alt="" /> : "H"}
            </span>
            <div className="dc-msg-body">
              <p className="dc-msg-head">
                <strong>{name}</strong>
                <span className="dc-bot-tag">BOT</span>
                <time>20:14</time>
              </p>
              <p>{d.reply1}</p>
              <p>{d.reply2}</p>
              <span className="dc-voice-note"><Icon name="mic" />{d.voiceNote}</span>
            </div>
          </div>

          <p className="dc-typing"><span className="dc-typing-dots" aria-hidden="true"><i /><i /><i /></span>{d.typing}</p>
        </div>

        <div className="dc-slash" aria-hidden="true">
          <p className="dc-slash-title">{d.slashTitle}<span>{d.slashHint}</span></p>
          <div className="dc-slash-row"><code>/play</code><span>{d.slashPlay}</span></div>
          <div className="dc-slash-row"><code>/gambar</code><span>{d.slashGambar}</span></div>
          <div className="dc-slash-row"><code>/tanya</code><span>{d.slashTanya}</span></div>
        </div>

        <div className="dc-input" aria-hidden="true">
          <span className="dc-input-plus">+</span>
          <span>{d.placeholder}</span>
        </div>
      </div>
    </figure>
  );
}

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
  const online = Boolean(service?.online);

  return (
    <main className="home">
      <section className="hero-band" aria-labelledby="hero-title">
        <div className="wrap hero-inner">
          <div className="hero-copy">
            <p className="hero-kicker">{h.kicker} · {h.kickerNote}</p>
            <h1 className="hero-title" id="hero-title">{h.titleLines.join(" ")}</h1>
            <p className="hero-deck">{h.heroDeck}</p>
            <div className="hero-actions">
              <a className="btn btn-blurple" href={INVITE_URL} rel="noopener noreferrer">{h.inviteCta}</a>
              <a className="btn btn-outline" href="#pasang">{h.installLink}</a>
            </div>
            <div className="hero-meta">
              <span className="hero-avatar" aria-hidden="true">
                {avatar && !avatarFailed ? (
                  <img src={avatar} alt="" onError={() => setAvatarFailed(true)} />
                ) : (
                  "H"
                )}
              </span>
              <span className="hero-meta-name">{botName}</span>
              <span className={`status status-${service ? (online ? "online" : "offline") : "checking"}`}>
                <span className="status-dot" />
                <span>{service ? (online ? t.layout.status.online : t.layout.status.offline) : t.layout.status.checking}</span>
              </span>
              <span className="hero-meta-id">#{botId.slice(-4)}</span>
            </div>
          </div>

          <div className="hero-visual">
            <ChatMockup avatar={avatar && !avatarFailed ? avatar : undefined} name={botName} d={t.demo} />
          </div>
        </div>
      </section>

      <section className="stats-band" aria-label={h.statsAria}>
        <div className="wrap">
          <div className="stats-strip">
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
          </div>
          <p className="stats-note">{h.statsNote}</p>
        </div>
      </section>

      <section id="tentang" className="band">
        <div className="wrap about-grid">
          <div className="about-intro">
            <h2>{h.about.title}</h2>
            <p className="section-deck">{h.about.deck}</p>
            <p className="about-lead">{h.about.lead}</p>
          </div>
          <div className="about-copy">
            {h.about.body.map((paragraph, index) => (
              <p key={index}><Rich text={paragraph} /></p>
            ))}
            <div className="who">
              <p className="who-label">{h.about.whoLabel}</p>
              <ul className="who-list">
                {h.about.who.map(([title, body]) => (
                  <li key={title}>
                    <strong>{title}</strong>
                    <span>{body}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section id="kemampuan" className="band band-light">
        <div className="wrap">
          <SectionHead title={h.features.title} deck={h.features.deck} />
          <ol className="feature-list">
            {h.features.items.map((feature, index) => (
              <li className="feature-row" key={feature.title}>
                <span className="feature-no">{String(index + 1).padStart(2, "0")}</span>
                <h3>{feature.title}</h3>
                <p>{feature.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="perintah" className="band">
        <div className="wrap cmd-layout">
          <div className="cmd-intro">
            <SectionHead title={h.commands.title} deck={h.commands.deck} />
          </div>
          <div className="slash-panel">
            <div className="slash-head">
              <span>{h.commands.colCommand}</span>
              <span>{h.commands.colUse}</span>
            </div>
            {h.commands.rows.map(([command, desc], index) => (
              <div className={`slash-row${index === 0 ? " is-selected" : ""}`} key={command}>
                <span className="slash-icon" aria-hidden="true">/</span>
                <code>{command}</code>
                <span className="slash-desc">{desc}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="model" className="band" aria-label={h.models.aria}>
        <ModelList />
      </section>

      <section id="pasang" className="band band-green">
        <div className="wrap">
          <SectionHead title={h.install.title} deck={h.install.deck} />
          <ol className="steps">
            {h.install.steps.map((step, index) => (
              <li className="step" key={step.title}>
                <span className="step-no">{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
          <p className="section-footnote">{h.install.footnote}</p>
        </div>
      </section>

      <section id="faq" className="band">
        <div className="wrap faq-layout">
          <div className="faq-intro">
            <SectionHead title={h.faq.title} deck={h.faq.deck} />
          </div>
          <div className="faq">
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
        </div>
      </section>

      <section id="ajak" className="band band-blurple">
        <div className="wrap cta-inner">
          <p className="cta-kicker">{h.closing.kicker}</p>
          <h2>{h.closing.titleA} <em>{h.closing.titleEm}</em></h2>
          <p className="cta-copy">{h.closing.copy}</p>
          <a className="btn btn-white" href={INVITE_URL} rel="noopener noreferrer">{h.closing.cta}</a>
        </div>
      </section>
    </main>
  );
}

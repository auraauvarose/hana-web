import { useEffect, useState } from "react";
import { api, fmt } from "../lib/api";
import { useI18n } from "../lib/i18n";
import type { ModelsResponse } from "../lib/types";
import { ModelLogo } from "./ModelLogo";
import { SectionHead } from "./ui";

export function ModelList() {
  const { lang, t } = useI18n();
  const m = t.home.models;
  const [data, setData] = useState<ModelsResponse | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = () => {
      api
        .models()
        .then((res) => {
          if (!alive) return;
          setData(res);
          if (res.ready) setFailed(false);
        })
        .catch(() => alive && setFailed(true));
    };
    load();
    const poll = window.setInterval(load, 3000);
    return () => {
      alive = false;
      window.clearInterval(poll);
    };
  }, []);

  const models = data?.models ?? [];
  const online = models.filter((item) => item.online).length;
  const waiting = !models.length && !failed;

  return (
    <div className="wrap">
      <SectionHead title={m.title} deck={m.deck} />
      <div className="model-summary">
        {models.length ? (
          <>
            <span className="model-count">
              <i className="model-dot is-on" aria-hidden="true" />
              {online} {m.online}
            </span>
            <span className="model-count">
              <i className="model-dot is-off" aria-hidden="true" />
              {models.length - online} {m.offline}
            </span>
          </>
        ) : null}
        {data?.checked_at ? (
          <span className="model-checked">
            {m.checked} {fmt.timeShort(data.checked_at, lang)}
          </span>
        ) : null}
      </div>

      {failed && !models.length ? (
        <p className="model-empty">{m.empty}</p>
      ) : waiting ? (
        <p className="model-empty" role="status">{m.checking}</p>
      ) : (
        <ul className="model-grid" aria-label={m.aria}>
          {models.map((item) => (
            <li
              key={item.id}
              className={`model-card${item.online ? " is-online" : " is-offline"}`}
              title={`${item.id} · ${item.online ? m.online : m.offline}`}
            >
              <span className="model-logo" data-provider={item.provider}>
                <ModelLogo provider={item.provider} />
              </span>
              <span className="model-body">
                <code className="model-id">{item.id}</code>
                <span className="model-state">
                  <i className="model-dot" aria-hidden="true" />
                  {item.online ? m.online : m.offline}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

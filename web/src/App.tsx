import { useEffect, useState } from "react";
import type { Page } from "./lib/types";
import { useParallax, useReveal, useScrollProgress, useService, useTheme, useVisit } from "./lib/hooks";
import { CONTENT, LangContext, type Lang } from "./lib/i18n";
import { Layout } from "./components/Layout";
import { Home } from "./components/Home";
import { Log } from "./components/Log";

function initialLang(): Lang {
  try {
    return localStorage.getItem("hana-lang") === "id" ? "id" : "en";
  } catch {
    return "en";
  }
}

export default function App({ page }: { page: Page }) {
  const { theme, toggle } = useTheme();
  const service = useService();
  const [lang, setLang] = useState<Lang>(initialLang);
  const t = CONTENT[lang];
  useReveal(lang);
  useParallax();
  useScrollProgress();
  useVisit();

  useEffect(() => {
    document.documentElement.dataset.page = page;
  }, [page]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = page === "log" ? t.meta.logTitle : t.meta.homeTitle;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (meta) meta.content = t.meta.description;
    try {
      localStorage.setItem("hana-lang", lang);
    } catch {
      /* private mode */
    }
  }, [lang, page, t]);

  return (
    <LangContext.Provider value={{ lang, setLang, t }}>
      <Layout theme={theme} onToggle={toggle} service={service}>
        {page === "log" ? <Log service={service} /> : <Home service={service} />}
      </Layout>
    </LangContext.Provider>
  );
}
import { useEffect } from "react";
import type { Page } from "./lib/types";
import { useReveal, useScrollProgress, useService, useTheme, useVisit } from "./lib/hooks";
import { Layout } from "./components/Layout";
import { Home } from "./components/Home";
import { Log } from "./components/Log";

export default function App({ page }: { page: Page }) {
  const { theme, toggle } = useTheme();
  const service = useService();
  useReveal();
  useScrollProgress();
  useVisit();

  useEffect(() => {
    document.documentElement.dataset.page = page;
  }, [page]);

  return (
    <Layout page={page} theme={theme} onToggle={toggle} service={service}>
      {page === "log" ? <Log service={service} /> : <Home service={service} />}
    </Layout>
  );
}

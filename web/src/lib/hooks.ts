import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";
import type { ServiceStatus, Theme } from "./types";

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === "dark" ? "dark" : "light",
  );

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;

    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) meta.content = theme === "dark" ? "#14162B" : "#F7F1E3";
    try {
      localStorage.setItem("hana-theme", theme);
    } catch {
      /* private mode */
    }
  }, [theme]);

  const toggle = useCallback(() => {
    const root = document.documentElement;
    root.classList.add("theme-changing");
    setTheme((current) => (current === "dark" ? "light" : "dark"));
    window.setTimeout(() => root.classList.remove("theme-changing"), 550);
  }, []);

  return { theme, toggle };
}

export function useService() {
  const [service, setService] = useState<ServiceStatus | null>(null);

  useEffect(() => {
    let alive = true;
    api
      .status()
      .then((data) => {
        if (alive) setService(data.service);
      })
      .catch(() => {
        if (alive) setService({ online: false, state: "unknown", sub: "", uptime: 0, restarts: 0, since: null });
      });
    return () => {
      alive = false;
    };
  }, []);

  return service;
}

export function useReveal(dep?: unknown) {
  useEffect(() => {
    const nodes = [...document.querySelectorAll<HTMLElement>("[data-reveal]")];
    if (!nodes.length) return;

    // Stagger sibling reveals so a list fades in as a wave, not all at once.
    for (const node of nodes) {
      const siblings = node.parentElement
        ? [...node.parentElement.children].filter((el) => el.hasAttribute("data-reveal"))
        : [];
      const index = siblings.indexOf(node);
      if (index > 0) node.style.transitionDelay = `${Math.min(index, 5) * 70}ms`;
    }

    const markVisible = () => {
      const limit = window.innerHeight * 0.94;
      for (const node of nodes) {
        if (node.classList.contains("is-in")) continue;
        if (node.getBoundingClientRect().top < limit) node.classList.add("is-in");
      }
    };
    const frame = requestAnimationFrame(markVisible);
    // Kalau observer/scroll-restore gagal, jangan biarkan konten tak terlihat.
    const fallback = window.setTimeout(() => {
      nodes.forEach((node) => node.classList.add("is-in"));
    }, 1600);

    if (!("IntersectionObserver" in window)) {
      nodes.forEach((node) => node.classList.add("is-in"));
      return () => {
        cancelAnimationFrame(frame);
        window.clearTimeout(fallback);
      };
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      },
      { threshold: 0.06, rootMargin: "0px 0px -6% 0px" },
    );

    nodes.forEach((node) => io.observe(node));
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(fallback);
      io.disconnect();
    };
  }, [dep]);
}

export function useScrollProgress() {
  useEffect(() => {
    let raf = 0;
    const paint = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, doc.scrollTop / max) : 0;
      doc.style.setProperty("--scroll", p.toFixed(4));
      doc.classList.toggle("is-scrolled", doc.scrollTop > 12);
      raf = 0;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
}

export function useParallax() {
  useEffect(() => {
    const nodes = [...document.querySelectorAll<HTMLElement>("[data-parallax]")];
    if (!nodes.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const paint = () => {
      const mid = window.innerHeight / 2;
      for (const node of nodes) {
        const host = node.parentElement;
        if (!host) continue;
        const rect = host.getBoundingClientRect();
        const drift = ((rect.top + rect.height / 2 - mid) / mid) * 36;
        const speed = Number(node.dataset.parallax || "0.08") || 0.08;
        const offset = Math.max(-90, Math.min(90, drift * speed * 6));
        node.style.setProperty("--py", `${offset.toFixed(1)}px`);
      }
    };
    const onScroll = () => paint();
    paint();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
}

export function useVisit() {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    const timer = window.setTimeout(() => {
      const referrer =
        document.referrer && !document.referrer.startsWith(location.origin) ? document.referrer : "";
      api.visit(location.pathname + location.search, referrer).catch(() => {});
    }, 450);
    return () => window.clearTimeout(timer);
  }, []);
}

export function useCountUp(value: number | null | undefined, duration = 800) {
  const [shown, setShown] = useState(0);
  const previous = useRef(value);

  useEffect(() => {
    if (typeof value !== "number" || !Number.isFinite(value)) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = previous.current ?? 0;
    previous.current = value;
    const start = performance.now();
    const total = reduced ? 300 : duration;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / total);
      setShown(Math.round(from + (value - from) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return typeof value === "number" ? shown : null;
}
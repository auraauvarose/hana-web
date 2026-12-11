/* Hana — logika halaman. Tanpa framework. */
(() => {
  "use strict";

  const page = document.body.dataset.page;
  const $ = (sel, root = document) => root.querySelector(sel);
  const num = new Intl.NumberFormat("id-ID");
  const WIB = "Asia/Jakarta";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const state = {
    tab: "console",
    logs: [],
    q: "",
    level: "all",
    auto: true,
    timer: null,
    busy: false,
  };

  async function api(path) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 9000);
    try {
      const res = await fetch(path, { cache: "no-store", signal: ctrl.signal });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  function uptime(sec) {
    if (!sec || sec < 0) return "—";
    const d = Math.floor(sec / 86400);
    const h = Math.floor((sec % 86400) / 3600);
    const m = Math.floor((sec % 3600) / 60);
    if (d) return `${d} hari`;
    if (h) return `${h} jam ${m} mnt`;
    if (m) return `${m} mnt`;
    return "baru saja";
  }

  function timeShort(ts) {
    const date = new Date(ts * 1000);
    const now = new Date();
    const same = date.toDateString() === now.toDateString();
    const fmt = new Intl.DateTimeFormat("id-ID", {
      timeZone: WIB, hour: "2-digit", minute: "2-digit", hour12: false,
    });
    if (same) return fmt.format(date).replace(":", ".");
    return new Intl.DateTimeFormat("id-ID", {
      timeZone: WIB, day: "numeric", month: "short",
    }).format(date) + " · " + fmt.format(date).replace(":", ".");
  }

  function isoTime(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso || "—";
    return new Intl.DateTimeFormat("id-ID", {
      timeZone: WIB, hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
    }).format(date).replaceAll(":", ".");
  }

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }


  function countTo(node, target) {
    if (!node) return;
    const value = Number(target);
    if (!Number.isFinite(value)) { node.textContent = "—"; return; }
    const start = performance.now();
    const dur = reduced ? 450 : 900;
    function tick(now) {
      const p = Math.min(1, (now - start) / dur);
      node.textContent = num.format(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function enterItems(box) {
    if (!box || box.dataset.entered) return;
    box.dataset.entered = "1";
    [...box.children].forEach((node, i) => {
      node.style.setProperty("--i", i);
      node.classList.add("enter");
    });
  }

  function initScrollUI() {
    const bar = $(".scroll-progress");
    const head = $(".site-head");
    let ticking = false;
    const paint = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - innerHeight;
      const p = max > 0 ? Math.min(1, doc.scrollTop / max) : 0;
      if (bar) bar.style.transform = `scaleX(${p})`;
      if (head) head.classList.toggle("is-scrolled", doc.scrollTop > 8);
      doc.style.setProperty("--scrollp", p.toFixed(4));
      ticking = false;
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(paint); } };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    paint();
  }

  function initReveal() {
    const items = [...document.querySelectorAll("[data-reveal]")];
    if (!items.length) return;
    if (!("IntersectionObserver" in window)) {
      items.forEach((node) => node.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      }
    }, { threshold: 0.08, rootMargin: "0px 0px -8% 0px" });
    items.forEach((node) => io.observe(node));
  }

  function initScrollSpy() {
    if (page !== "home") return;
    const links = [...document.querySelectorAll('.nav a[href*="#"]')];
    if (!links.length) return;
    const map = new Map();
    links.forEach((a) => {
      const sec = document.getElementById(a.hash.slice(1));
      if (sec) map.set(sec, a);
    });
    if (!map.size || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        links.forEach((a) => a.removeAttribute("aria-current"));
        const link = map.get(entry.target);
        if (link) link.setAttribute("aria-current", "page");
      }
    }, { rootMargin: "-42% 0px -52% 0px", threshold: 0 });
    map.forEach((_, sec) => io.observe(sec));
  }

  function initRipple() {
    document.querySelectorAll(".btn").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        if (reduced) return;
        const rect = btn.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const dot = document.createElement("span");
        dot.className = "ripple";
        dot.style.width = dot.style.height = size + "px";
        dot.style.left = (ev.clientX - rect.left - size / 2) + "px";
        dot.style.top = (ev.clientY - rect.top - size / 2) + "px";
        btn.append(dot);
        setTimeout(() => dot.remove(), 700);
      });
    });
  }

  function notifyVisit() {
    const ref = document.referrer && !document.referrer.startsWith(location.origin)
      ? document.referrer : "";
    const body = JSON.stringify({ path: location.pathname + location.search, referrer: ref });
    try {
      fetch("/api/visit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    } catch (_) {}
  }

  function initTheme() {
    const root = document.documentElement;
    const btn = $("#theme-toggle");
    const meta = $("#theme-color");
    const sync = () => {
      const dark = root.dataset.theme === "dark";
      if (btn) {
        btn.setAttribute("aria-pressed", dark ? "true" : "false");
        btn.setAttribute("aria-label", dark ? "Aktifkan mode terang" : "Aktifkan mode gelap");
        btn.title = dark ? "Mode terang" : "Mode gelap";
      }
      const label = btn ? btn.querySelector(".theme-label") : null;
      if (label) label.textContent = dark ? "Terang" : "Gelap";
      if (meta) meta.content = dark ? "#14110c" : "#f5f1e8";
    };
    sync();
    if (!btn) return;
    btn.addEventListener("click", () => {
      const dark = root.dataset.theme !== "dark";
      root.classList.add("theme-switching");
      if (dark) root.dataset.theme = "dark";
      else delete root.dataset.theme;
      try { localStorage.setItem("hana-theme", dark ? "dark" : "light"); } catch (_) {}
      sync();
      setTimeout(() => root.classList.remove("theme-switching"), 700);
    });
  }

  function setStatus(status) {
    const pill = $("#status-pill");
    if (!pill) return;
    const online = !!(status && status.online);
    pill.classList.toggle("is-online", online);
    pill.classList.toggle("is-offline", !online);
    pill.querySelector(".status-text").textContent = online ? "online" : "offline";
  }

  function renderServers(servers) {
    const list = $("#server-list");
    if (!list) return;
    list.replaceChildren();
    if (!servers.length) {
      list.append(el("li", "chat-empty", "Hana belum bergabung ke server mana pun."));
      return;
    }
    for (const s of servers) {
      const li = el("li", "server-item");
      li.append(el("span", "server-name", s.name || "Tanpa nama"));
      li.append(el("span", "server-meta", `${num.format(s.members || 0)} anggota`));
      const tags = el("div", "server-tags");
      if (s.model) tags.append(el("span", "tag", s.model.split("/").pop()));
      if (s.gaya) tags.append(el("span", "tag", s.gaya));
      if (tags.childElementCount) li.append(tags);
      list.append(li);
    }
    enterItems(list);
  }

  function renderRecent(messages) {
    const list = $("#recent-chat");
    if (!list) return;
    list.replaceChildren();
    if (!messages.length) {
      list.append(el("li", "chat-empty", "Belum ada percakapan yang tersimpan."));
      return;
    }
    for (const m of messages) {
      const li = el("li", "recent");
      const head = el("div", "recent-head");
      head.append(el("span", "recent-name", m.nama || "?"), el("span", "recent-role", m.role === "model" ? "Hana" : "User"), el("span", "recent-time", timeShort(m.ts)));
      li.append(head, el("p", "recent-text", m.isi || ""));
      list.append(li);
    }
    enterItems(list);
  }

  async function loadHome() {
    try {
      const data = await api("/api/overview");
      const known = data.discord && data.discord.ok !== false;
      if (known) countTo($("#stat-servers"), data.servers.length);
      else { const node = $("#stat-servers"); if (node) node.textContent = "—"; }
      countTo($("#stat-users"), data.users);
      countTo($("#stat-messages"), data.total);
      try {
        const status = await api("/api/status");
        setStatus(status.service);
        const up = $("#stat-uptime");
        if (up) up.textContent = uptime(status.service.uptime);
      } catch (err) { console.error(err); }

      const avatar = $("#avatar");
      if (avatar && data.discord && data.discord.avatar) {
        avatar.src = data.discord.avatar;
        avatar.hidden = false;
        avatar.addEventListener("error", () => { avatar.hidden = true; }, { once: true });
      }
      if (data.discord && data.discord.name) {
        const meta = $("#portrait-meta");
        if (meta) meta.textContent = `${data.discord.name} · bot Discord`;
      }
      renderServers(data.servers || []);
      const chat = await api("/api/chat?limit=4");
      renderRecent(chat.messages || []);
    } catch (err) {
      console.error(err);
    }
  }

  function renderConsole() {
    const box = $("#console");
    if (!box) return;
    const pos = box.scrollTop;
    const q = state.q.toLowerCase();
    const rows = state.logs.filter((line) => {
      if (state.level !== "all" && line.lvl !== state.level) return false;
      if (q && !line.m.toLowerCase().includes(q)) return false;
      return true;
    });
    box.replaceChildren();
    if (!rows.length) {
      box.append(el("p", "chat-empty", state.logs.length ? "Tidak ada baris yang cocok." : "Log masih kosong."));
    } else {
      for (const line of rows) {
        const row = el("div", "log-row" + (line.lvl === "error" ? " is-error" : ""));
        row.append(el("span", "log-time", line.t ? isoTime(line.t) : "—"));
        row.append(el("span", "log-level " + line.lvl, line.lvl));
        row.append(el("span", "log-msg", line.m));
        box.append(row);
      }
    }
    box.scrollTop = pos;
    enterItems(box);
    const title = $("#panel-title");
    if (title) {
      const shown = rows.length === state.logs.length ? `${state.logs.length} baris` : `${rows.length} dari ${state.logs.length} baris`;
      title.textContent = `journalctl — ai-discord-bot · ${shown}`;
    }
    const errors = state.logs.filter((l) => l.lvl === "error").length;
    const tile = $("#stat-errors");
    if (tile) tile.textContent = num.format(errors);
  }

  function renderChat(messages) {
    const box = $("#chat");
    if (!box) return;
    const pos = box.scrollTop;
    box.replaceChildren();
    if (!messages.length) {
      box.append(el("p", "chat-empty", "Belum ada percakapan yang tersimpan."));
      return;
    }
    for (const m of messages) {
      const row = el("div", "chat-row");
      row.append(el("span", "chat-time", timeShort(m.ts)));
      row.append(el("span", "chat-name", m.nama || "?"));
      row.append(el("span", "chat-role " + m.role, m.role === "model" ? "Hana" : "User"));
      row.append(el("span", "chat-text", m.isi || ""));
      box.append(row);
    }
    box.scrollTop = pos;
    enterItems(box);
    const title = $("#panel-title");
    if (title) title.textContent = `riwayat percakapan · ${messages.length} pesan`;
  }

  async function loadConsole() {
    const data = await api("/api/logs?lines=400");
    state.logs = (data.lines || []).slice().reverse();
    renderConsole();
    stamp();
  }

  async function loadChat() {
    const data = await api("/api/chat?limit=80" + (state.q ? `&q=${encodeURIComponent(state.q)}` : ""));
    renderChat(data.messages || []);
    stamp();
  }

  function stamp() {
    const node = $("#updated");
    if (node) node.textContent = "diperbarui " + new Date().toLocaleTimeString("id-ID", { hour12: false });
  }

  async function refreshCurrent() {
    if (state.busy) return;
    state.busy = true;
    try {
      if (state.tab === "console") await loadConsole();
      else await loadChat();
    } catch (err) {
      console.error(err);
    } finally {
      state.busy = false;
    }
  }

  async function loadLogPage() {
    try {
      const status = await api("/api/status");
      setStatus(status.service);
      const stateTile = $("#stat-state");
      if (stateTile) stateTile.textContent = status.service.online ? "Aktif" : "Mati";
      const up = $("#stat-uptime");
      if (up) up.textContent = uptime(status.service.uptime);
      const overview = await api("/api/overview");
      countTo($("#stat-messages"), overview.total);
    } catch (err) {
      console.error(err);
    }
    await refreshCurrent();
  }

  function bindTabs() {
    const tabs = document.querySelectorAll(".tab");
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        state.tab = tab.dataset.tab;
        tabs.forEach((other) => {
          other.classList.toggle("is-active", other === tab);
          other.setAttribute("aria-selected", other === tab ? "true" : "false");
        });
        $("#panel-console").hidden = state.tab !== "console";
        $("#panel-chat").hidden = state.tab !== "chat";
        const levelWrap = $("#level-wrap");
        if (levelWrap) levelWrap.hidden = state.tab !== "console";
        const search = $("#search");
        if (search) search.placeholder = state.tab === "console" ? "Cari baris…" : "Cari percakapan…";
        refreshCurrent();
      });
    });
  }

  function bindControls() {
    const search = $("#search");
    let debounce = null;
    if (search) {
      search.addEventListener("input", () => {
        state.q = search.value.trim();
        clearTimeout(debounce);
        debounce = setTimeout(() => {
          if (state.tab === "console") renderConsole();
          else refreshCurrent();
        }, 280);
      });
    }
    const level = $("#level");
    if (level) level.addEventListener("change", () => { state.level = level.value; renderConsole(); });

    const auto = $("#auto");
    if (auto) {
      auto.addEventListener("change", () => {
        state.auto = auto.checked;
        if (state.auto) state.timer = setInterval(() => {
          if (!document.hidden) refreshCurrent();
        }, 5000);
        else clearInterval(state.timer);
      });
      state.timer = setInterval(() => {
        if (!document.hidden) refreshCurrent();
      }, 5000);
    }
    const refresh = $("#refresh");
    if (refresh) refresh.addEventListener("click", refreshCurrent);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) refreshCurrent();
    });
  }

  initTheme();
  initScrollUI();
  initReveal();
  initRipple();
  initScrollSpy();
  setTimeout(notifyVisit, 400);

  if (page === "home") loadHome();
  if (page === "log") {
    bindTabs();
    bindControls();
    loadLogPage().then(() => {
      if (new URLSearchParams(location.search).get("tab") === "chat") $("#tab-chat").click();
    });
  }
})();

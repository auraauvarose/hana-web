/* Admin Hana: tanpa dependensi. Ambil data dari /api/* di app.py. */
(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); };
  var state = { admin: null, tab: "console", logs: [], level: "all", qLog: "", chat: [], qChat: "", auto: true, timer: 0, loadTimer: 0 };

  /* ---------- tema (kunci "lights" sama dengan situs utama) ---------- */
  function applyTheme(theme) {
    var root = document.documentElement;
    root.dataset.theme = theme;
    var b = $("#lights");
    if (b) b.textContent = theme === "dark" ? "Lights on" : "Lights off";
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.content = theme === "dark" ? "#14162b" : "#f6d8e2";
  }
  function currentTheme() {
    try { var q = new URLSearchParams(location.search).get("theme"); if (q) return q; var s = localStorage.getItem("lights"); if (s) return s; } catch (e) {}
    return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  applyTheme(currentTheme());
  requestAnimationFrame(function () { document.documentElement.classList.add("live"); });
  $("#lights").addEventListener("click", function () {
    var next = currentTheme() === "dark" ? "light" : "dark";
    try { localStorage.setItem("lights", next); } catch (e) {}
    applyTheme(next);
  });

  /* ---------- util ---------- */
  function api(path, opts) {
    return fetch(path, Object.assign({ credentials: "same-origin" }, opts || {})).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        return { status: r.status, data: data };
      });
    });
  }
  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function clock(iso) {
    if (!iso) return "--:--:--";
    var d = new Date(iso);
    if (isNaN(d)) return iso.slice(11, 19) || iso;
    return pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds());
  }
  function stampNow() {
    var d = new Date();
    return pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds());
  }
  function fmtDate(unix) {
    if (!unix) return "";
    var d = new Date(unix * 1000);
    if (isNaN(d)) return "";
    try {
      return d.toLocaleString("id-ID", { timeZone: "Asia/Jakarta", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
    } catch (e) { return d.toLocaleString(); }
  }
  function fmtUptime(sec) {
    sec = Number(sec) || 0;
    var d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60);
    if (d) return d + " hari" + (h ? " " + h + " jam" : "");
    if (h) return h + " jam" + (m ? " " + m + " mnt" : "");
    return m + " mnt";
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---------- tampilan masuk / dash ---------- */
  function showGate(msg) {
    $("#dash").hidden = true;
    $("#gate").hidden = false;
    $("#gate-err").textContent = msg || "";
    stopAuto();
    var pw = $("#pw"); if (pw) { pw.value = ""; pw.focus(); }
  }
  function showDash() {
    $("#gate").hidden = true;
    $("#dash").hidden = false;
    loadStatus();
    loadView();
    startAuto();
  }

  $("#login").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var btn = $("#signin");
    btn.disabled = true;
    $("#gate-err").textContent = "";
    api("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: $("#pw").value })
    }).then(function (r) {
      btn.disabled = false;
      if (r.data && r.data.ok) { state.admin = true; showDash(); }
      else $("#gate-err").textContent = "Sandi salah, coba lagi.";
    }).catch(function () { btn.disabled = false; $("#gate-err").textContent = "Gagal menghubungi server."; });
  });

  $("#signout").addEventListener("click", function () {
    api("/api/logout", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }).then(function () {
      state.admin = false;
      showGate("");
    });
  });

  /* ---------- status + statistik ---------- */
  function loadStatus() {
    api("/api/status").then(function (r) {
      var s = (r.data && r.data.service) || {};
      var dd = $("#s-service");
      dd.textContent = s.online ? "Aktif" : (s.state || "mati");
      dd.classList.toggle("ok", !!s.online);
      $("#s-uptime").textContent = s.uptime ? fmtUptime(s.uptime) : "—";
    }).catch(function () {});
    api("/api/overview").then(function (r) {
      var d = r.data || {};
      $("#s-total").textContent = d.ok ? d.total : "—";
      $("#s-users").textContent = d.ok ? d.users : "—";
    }).catch(function () {});
  }

  /* ---------- tabs ---------- */
  function setTab(tab) {
    state.tab = tab;
    var c = tab === "console";
    $("#tab-console").classList.toggle("on", c);
    $("#tab-chat").classList.toggle("on", !c);
    $("#tab-console").setAttribute("aria-selected", c ? "true" : "false");
    $("#tab-chat").setAttribute("aria-selected", c ? "false" : "true");
    $("#pane-console").hidden = !c;
    $("#pane-chat").hidden = c;
    try {
      var u = new URL(location.href);
      if (c) u.searchParams.delete("tab"); else u.searchParams.set("tab", "chat");
      history.replaceState(null, "", u);
    } catch (e) {}
    loadView();
  }
  $("#tab-console").addEventListener("click", function () { setTab("console"); });
  $("#tab-chat").addEventListener("click", function () { setTab("chat"); });

  /* ---------- konsol ---------- */
  function renderLogs() {
    var ol = $("#lines");
    ol.textContent = "";
    var q = state.qLog.toLowerCase();
    var rows = state.logs.filter(function (l) {
      if (state.level !== "all" && l.lvl !== state.level) return false;
      if (q && (l.m || "").toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    $("#log-meta").textContent = "journalctl · bot · " + rows.length + " baris" + (rows.length !== state.logs.length ? " (dari " + state.logs.length + ")" : "") + " · diperbarui " + stampNow();
    if (!rows.length) { ol.appendChild(el("li", "empty", "Tidak ada baris log yang cocok.")); return; }
    var frag = document.createDocumentFragment();
    rows.forEach(function (l) {
      var li = el("li");
      if (l.lvl === "error") li.className = "error";
      li.appendChild(el("span", "t", clock(l.t)));
      li.appendChild(el("span", "l " + (l.lvl || "info"), l.lvl || "info"));
      li.appendChild(el("span", "m", l.m || ""));
      frag.appendChild(li);
    });
    ol.appendChild(frag);
  }
  function loadLogs() {
    return api("/api/logs?lines=400").then(function (r) {
      if (r.status === 401) { state.admin = false; showGate("Sesi habis, masuk lagi."); return; }
      state.logs = (r.data && r.data.lines) || [];
      renderLogs();
    }).catch(function () { $("#log-meta").textContent = "Gagal memuat log."; });
  }
  $("#q-log").addEventListener("input", function (e) {
    clearTimeout(state.loadTimer);
    var v = e.target.value.trim();
    state.loadTimer = setTimeout(function () { state.qLog = v; renderLogs(); }, 200);
  });
  Array.prototype.forEach.call(document.querySelectorAll(".seg button"), function (b) {
    b.addEventListener("click", function () {
      Array.prototype.forEach.call(document.querySelectorAll(".seg button"), function (x) { x.classList.toggle("on", x === b); });
      state.level = b.dataset.lvl;
      renderLogs();
    });
  });
  $("#reload-log").addEventListener("click", loadLogs);

  /* ---------- percakapan ---------- */
  function renderChat() {
    var ol = $("#msgs");
    ol.textContent = "";
    var q = state.qChat.toLowerCase();
    var rows = state.chat.filter(function (m) {
      if (!q) return true;
      return (m.isi || "").toLowerCase().indexOf(q) >= 0 || (m.nama || "").toLowerCase().indexOf(q) >= 0;
    });
    $("#chat-meta").textContent = rows.length + " pesan" + (rows.length !== state.chat.length ? " (dari " + state.chat.length + ")" : "") + " · diperbarui " + stampNow();
    if (!rows.length) { ol.appendChild(el("li", "empty", "Belum ada percakapan tersimpan.")); return; }
    var frag = document.createDocumentFragment();
    rows.forEach(function (m) {
      var li = el("li", m.role === "model" ? "model" : "");
      var who = el("div", "who");
      who.appendChild(el("b", "", m.role === "model" ? (m.nama || "Hana") : (m.nama || "?")));
      var uid = String(m.uid || "");
      if (uid.length > 10) uid = "…" + uid.slice(-6);
      who.appendChild(el("span", "", m.role === "model" ? "bot" : "user " + uid));
      var tm = el("time", "", fmtDate(m.ts));
      who.appendChild(tm);
      li.appendChild(who);
      li.appendChild(el("div", "body", m.isi || ""));
      frag.appendChild(li);
    });
    ol.appendChild(frag);
  }
  function loadChat() {
    return api("/api/chat?limit=80" + (state.qChat ? "&q=" + encodeURIComponent(state.qChat) : "")).then(function (r) {
      if (r.status === 401) { state.admin = false; showGate("Sesi habis, masuk lagi."); return; }
      state.chat = (r.data && r.data.messages) || [];
      renderChat();
    }).catch(function () { $("#chat-meta").textContent = "Gagal memuat percakapan."; });
  }
  $("#q-chat").addEventListener("input", function (e) {
    clearTimeout(state.loadTimer);
    var v = e.target.value.trim();
    state.loadTimer = setTimeout(function () { state.qChat = v; loadChat(); }, 320);
  });
  $("#reload-chat").addEventListener("click", loadChat);

  /* ---------- muat & auto ---------- */
  function loadView() {
    if (!state.admin) return;
    if (state.tab === "console") loadLogs(); else loadChat();
  }
  function startAuto() {
    stopAuto();
    if (!state.auto) return;
    state.timer = setInterval(function () {
      if (!state.admin || document.hidden) return;
      loadStatus();
      loadView();
    }, 5000);
  }
  function stopAuto() { if (state.timer) { clearInterval(state.timer); state.timer = 0; } }
  $("#auto").addEventListener("change", function (e) {
    state.auto = e.target.checked;
    if (state.auto) startAuto(); else stopAuto();
  });
  document.addEventListener("visibilitychange", function () { if (!document.hidden && state.auto && state.admin) loadView(); });

  /* ---------- boot ---------- */
  var initTab = new URLSearchParams(location.search).get("tab") === "chat" ? "chat" : "console";
  state.tab = initTab;
  if (initTab === "chat") {
    $("#tab-console").classList.remove("on");
    $("#tab-chat").classList.add("on");
    $("#pane-console").hidden = true;
    $("#pane-chat").hidden = false;
  }
  api("/api/session").then(function (r) {
    state.admin = !!(r.data && r.data.admin);
    if (state.admin) showDash(); else showGate("");
  }).catch(function () { showGate(""); });
})();

/* Bahasa: HTML default = Indonesia; file ini menukar teks ke English (localStorage "lang" = "en").
   3D scene membaca bahasa yang sama saat boot (app.js), jadi tombol bahasa -> simpan + reload. */
(function () {
  var EN = {
    "meta.title": "Hana · The Discord AI bot for your server",
    "skip": "Skip to content",
    "nav.label": "Main",
    "nav.chat": "Chat",
    "nav.gambar": "Draw",
    "nav.perintah": "Commands",
    "nav.kemampuan": "Features",
    "hero.h1": "Hello, <span>I'm</span> <span>Hana.</span>",
    "hero.lead": "A Discord AI bot for small, lively servers.",
    "hero.cta": "View on GitHub",
    "hero.pet": "Pet Hana",
    "chat.p1": "Talk to Hana by mention or with /ask. She follows the channel context, reads images and documents, and searches the web before answering.",
    "chat.p2": "Reply language is per server: Indonesian or English with /chat-bahasa.",
    "chat.p3": "<b>3</b> personalities: tsundere, yandere, deredere.",
    "chat.p4": "Switched per server with /personality.",
    "chat.cta1": "hana-bot repo",
    "chat.cta2": "See commands",
    "draw.h": "Draw",
    "draw.p1": "Ask for a picture with /draw. Hana also makes short videos and writes or edits documents.",
    "draw.p2": "The image model is set per server with /model-image.",
    "draw.cta": "See commands",
    "draw.block": "Stack blocks",
    "cmd.h": "Commands",
    "cmd.s1": "Voice",
    "cmd.s2": "Image",
    "cmd.s3": "Music",
    "cmd.s4": "Chat",
    "cmd.s5": "Start",
    "cmd.read": "read images",
    "cmd.cta": "All commands",
    "feat.h": "Features",
    "feat.p": "One bot for four things: chat, music, images, and voice.",
    "feat.0": "chat, reads images and documents",
    "feat.1a": "Music",
    "feat.1": "plays music in voice channels",
    "feat.2a": "Draw",
    "feat.2": "makes pictures and short videos",
    "feat.3a": "Voice",
    "feat.3": "replies with voice notes",
    "feat.cta": "How to install",
    "news.h": "News",
    "news.1": "/setup panel: greeting channel, model, personality, voice",
    "news.2": "Music: YouTube, SoundCloud, Spotify, and radio links",
    "news.3": "Admin page for logs and chat history",
    "news.cta": "Open the repo",
    "foot.p": "Self-hosted Discord AI bot for small servers. Chat, draw, music, voice — all from one repo.",
    "foot.fine": "Runs on our own VPS",
    "foot.h1": "Explore",
    "foot.h2": "Bot",
    "foot.h3": "More",
    "foot.h4": "Contact",
    "foot.bug": "Report a bug",
    "foot.b1": "hana-bot on GitHub",
    "foot.b2": "hana-web on GitHub",
    "foot.b3": "hana-bot README",
    "foot.b4": "hana-web repo",
    "foot.admin": "Admin & logs",
    "foot.copy": "Hana. A personal Discord bot.",
    "foot.disc": "Not affiliated with Discord Inc.",
    "print.1": "Hana, a Discord bot for small servers: chat by mention or /ask, follow the channel context, read images and documents, and search the web before answering.",
    "print.2": "Images and short videos with /draw, plus writing or editing documents. Voice notes use a per-user voice engine with /type-voice and /stop-voice.",
    "print.3": "Music in voice channels: /join, /play, /skip, /stop, /leave. Sources include YouTube, SoundCloud, Spotify, and radio links, lockable per server with /music-source.",
    "print.4": "Everything sits in one /setup panel: greeting channel and times, AI model, personality, and voice engine. Reply language with /chat-bahasa. Self-hosted from the hana-bot repo."
  };
  var DESC_EN = "Hana, a self-hosted Discord AI bot for small, lively servers: chat, read images and docs, draw, play music in voice channels, and reply with voice notes. Run it from the hana-bot repo.";

  var lang = "id";
  try { lang = localStorage.getItem("lang") === "en" ? "en" : "id"; } catch (e) {}
  var root = document.documentElement;
  var btn = document.getElementById("lang");

  function tr(scope) {
    scope.querySelectorAll("[data-i18n]").forEach(function (el) {
      var v = EN[el.getAttribute("data-i18n")];
      if (v != null) el.textContent = v;
    });
    scope.querySelectorAll("[data-i18n-html]").forEach(function (el) {
      var v = EN[el.getAttribute("data-i18n-html")];
      if (v != null) el.innerHTML = v;
    });
    scope.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      var v = EN[el.getAttribute("data-i18n-aria")];
      if (v != null) el.setAttribute("aria-label", v);
    });
  }

  if (lang === "en") {
    root.lang = "en";
    document.title = EN["meta.title"];
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute("content", DESC_EN);
    tr(document);
    var tpl = document.querySelector("template[data-print]");
    if (tpl && tpl.content) tr(tpl.content);
  }

  if (btn) {
    btn.textContent = lang === "en" ? "ID" : "EN";
    btn.setAttribute("aria-label", lang === "en" ? "Ganti ke Bahasa Indonesia" : "Switch to English");
    btn.addEventListener("click", function () {
      var next = lang === "en" ? "id" : "en";
      try { localStorage.setItem("lang", next); } catch (e) {}
      location.reload();
    });
  }
})();

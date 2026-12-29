/* Kirim kunjungan ke /api/visit -> app.py meneruskan ke Telegram bot. */
(function () {
  setTimeout(function () {
    try {
      var ref = document.referrer && document.referrer.indexOf(location.origin) !== 0 ? document.referrer : "";
      fetch("/api/visit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: location.pathname + location.search, referrer: ref }),
        keepalive: true
      }).catch(function () {});
    } catch (e) {}
  }, 450);
})();

#!/usr/bin/env python3
"""Hana — situs profil + dasbor log. Hanya stdlib, tanpa dependensi."""
import json
import os
import re
import sqlite3
import ssl
import subprocess
import sys
import threading
import time
import urllib.request
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parent
STATIC = ROOT / "static"
DB = os.environ.get("HANA_DB", "/var/lib/ai-bot/reina.db")
SERVICE = os.environ.get("HANA_SERVICE", "ai-discord-bot")
ENV_FILE = os.environ.get("HANA_ENV", "/etc/ai-bot.env")
LOG_FILE = os.environ.get("HANA_LOG_FILE", "")
HOST = os.environ.get("HANA_HOST", "0.0.0.0")
CERT = os.environ.get("HANA_CERT", "")
KEY = os.environ.get("HANA_KEY", "")
PORT = int(os.environ.get("HANA_PORT", "8080"))
DEMO = os.environ.get("HANA_DEMO") == "1"
WIB = "+7 hours"
START = time.time()
VISIT_DEDUP = 6 * 60 * 60
_visit_seen = {}
_visit_lock = threading.Lock()

MIME = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".ico": "image/x-icon",
    ".woff2": "font/woff2",
}


def read_env(path):
    out = {}
    try:
        for line in Path(path).read_text().splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            out[key.strip()] = val.strip().strip('"').strip("'")
    except OSError:
        pass
    return out


def config(name):
    """Env proses dulu, lalu /etc/ai-bot.env. Nilai tidak pernah dicetak."""
    if name in os.environ:
        return os.environ[name].strip()
    return read_env(ENV_FILE).get(name, "").strip()


def client_ip(headers, fallback):
    for key in ("CF-Connecting-IP", "X-Forwarded-For", "X-Real-IP"):
        value = (headers.get(key) or "").split(",")[0].strip()
        if value:
            return value[:64]
    return (fallback or "unknown")[:64]


def ua_info(ua, model=""):
    low = (ua or "").lower()
    if "ipad" in low or "tablet" in low:
        device = "Tablet"
    elif "iphone" in low or "mobile" in low or "android" in low:
        device = "Mobile"
    else:
        device = "Desktop"

    brand = (model or "").strip().strip('"')
    probes = (
        ("iPhone", ("iphone",)), ("iPad", ("ipad",)), ("Samsung", ("samsung", "sm-")),
        ("Xiaomi", ("xiaomi", "redmi", "mi 1", "mi 9", "mi a")), ("POCO", ("poco",)),
        ("OPPO", ("oppo", "cph")), ("vivo", ("vivo",)), ("realme", ("realme",)),
        ("Huawei", ("huawei", "hmscore")), ("HONOR", ("honor",)), ("Pixel", ("pixel",)),
        ("OnePlus", ("oneplus",)), ("Asus", ("asus",)), ("Lenovo", ("lenovo",)),
        ("Motorola", ("motorola", "moto ")), ("Infinix", ("infinix",)),
    )
    if not brand:
        for label, needles in probes:
            if any(n in low for n in needles):
                brand = label
                break
    if not brand:
        brand = "Tidak terdeteksi"

    if "edg/" in low:
        browser = "Edge"
    elif "opr/" in low or "opera" in low:
        browser = "Opera"
    elif "firefox/" in low or "fxios" in low:
        browser = "Firefox"
    elif "chrome/" in low or "crios" in low:
        browser = "Chrome"
    elif "safari/" in low:
        browser = "Safari"
    else:
        browser = "Browser"
    return brand, device, browser


def visit_location(headers):
    country = (headers.get("CF-IPCountry") or "").strip().upper()
    region = (headers.get("CF-IPRegion") or "").strip()
    city = (headers.get("CF-IPCity") or "").strip()
    parts = [p for p in (country, region, city) if p]
    return " - ".join(parts) if parts else "Tidak terdeteksi"


MONTHS_ID = ("Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
             "Jul", "Agu", "Sep", "Okt", "Nov", "Des")


def short_ip(ip):
    """IPv6 Cloudflare panjang; ringkas untuk notifikasi Telegram."""
    try:
        import ipaddress
        addr = ipaddress.ip_address(ip)
        if addr.version == 6:
            parts = addr.compressed.split(":")
            if len(parts) > 5:
                return ":".join(parts[:3]) + ":…:" + ":".join(parts[-2:])
            return addr.compressed
        return addr.compressed
    except ValueError:
        return ip


def visit_message(ip, path, referrer, brand, device, browser, location):
    now = datetime.now(timezone(timedelta(hours=7)))
    when = f"{now.day:02d} {MONTHS_ID[now.month - 1]} {now.year}, {now:%H.%M} WIB"
    lines = [
        "👀 Ada yang membuka website Hana",
        "",
        f"Waktu     : {when}",
        f"IP        : {short_ip(ip)}",
        f"Merek     : {brand}",
        f"Perangkat : {device} · {browser}",
        f"Lokasi    : {location}",
        f"Halaman   : {path}",
    ]
    if referrer:
        lines.append(f"Referer   : {referrer}")
    return "\n".join(lines)


def should_notify(ip, now=None):
    now = time.time() if now is None else now
    with _visit_lock:
        last = _visit_seen.get(ip, 0)
        if last and now - last < VISIT_DEDUP:
            return False
        _visit_seen[ip] = now
        if len(_visit_seen) > 5000:
            cutoff = now - VISIT_DEDUP
            for key, stamp in list(_visit_seen.items()):
                if stamp < cutoff:
                    del _visit_seen[key]
        return True


def send_telegram(text):
    token = config("TELEGRAM_BOT_TOKEN")
    chat_id = config("TELEGRAM_CHAT_ID")
    if not token or not chat_id:
        return
    payload = json.dumps({
        "chat_id": chat_id,
        "text": text,
        "disable_web_page_preview": True,
    }).encode("utf-8")
    req = urllib.request.Request(
        f"https://api.telegram.org/bot{token}/sendMessage",
        data=payload,
        headers={"Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=5) as res:
            if res.status == 200:
                print("telegram: terkirim", file=sys.stderr)
            else:
                print(f"telegram: HTTP {res.status}", file=sys.stderr)
    except Exception as exc:
        # Nama kelas saja; URL berisi token jangan dicetak.
        print(f"telegram: {type(exc).__name__}", file=sys.stderr)


def notify_visit(ip, path, referrer, ua, model, headers):
    if not ip or ip == "unknown":
        return
    if not config("TELEGRAM_BOT_TOKEN") or not config("TELEGRAM_CHAT_ID"):
        return
    if not should_notify(ip):
        return
    brand, device, browser = ua_info(ua, model)
    send_telegram(visit_message(ip, path, referrer, brand, device, browser,
                                visit_location(headers)))


def query(sql, args=()):
    con = sqlite3.connect(f"file:{DB}?mode=ro", uri=True, timeout=3)
    try:
        return con.execute(sql, args).fetchall()
    finally:
        con.close()


_discord = {"at": 0.0, "data": None}


def discord_info():
    if DEMO:
        return {"ok": True, "id": "1573994306413404190", "name": "Hana", "avatar": "",
                "guilds": [{"id": "1521525475812442152", "name": "fa", "members": 12}]}
    if _discord["data"] and time.time() - _discord["at"] < 300:
        return _discord["data"]
    token = read_env(ENV_FILE).get("DISCORD_BOT_TOKEN", "")
    data = {"ok": False, "name": "Hana", "guilds": []}
    if token:
        def get(url):
            req = urllib.request.Request(url, headers={
                "Authorization": f"Bot {token}",
                "User-Agent": "HanaSite/1.0",
            })
            with urllib.request.urlopen(req, timeout=6) as res:
                return json.loads(res.read())

        try:
            me = get("https://discord.com/api/v10/users/@me")
            data.update(ok=True, id=me.get("id"), name=me.get("username") or "Hana")
            if me.get("avatar"):
                data["avatar"] = f"https://cdn.discordapp.com/avatars/{me['id']}/{me['avatar']}.png?size=512"
            guilds = get("https://discord.com/api/v10/users/@me/guilds?with_counts=true")
            data["guilds"] = [{
                "id": g.get("id"), "name": g.get("name"),
                "members": g.get("approximate_member_count") or 0,
            } for g in guilds if g.get("id")]
        except Exception:
            data["ok"] = bool(data.get("id")) or True
    _discord.update(at=time.time(), data=data)
    return data


def service_status():
    if DEMO:
        return {"online": True, "state": "active", "sub": "running",
                "uptime": int(time.time() - START) + 86400, "restarts": 0, "since": START - 86400}
    try:
        out = subprocess.run(
            ["systemctl", "show", SERVICE, "-p", "ActiveState", "-p", "SubState",
             "-p", "ActiveEnterTimestamp", "-p", "NRestarts"],
            capture_output=True, text=True, timeout=5).stdout
    except (OSError, subprocess.SubprocessError):
        return {"online": False, "state": "unknown", "sub": "", "uptime": 0, "restarts": 0, "since": None}
    props = dict(line.split("=", 1) for line in out.splitlines() if "=" in line)
    state = props.get("ActiveState", "unknown")
    since = None
    stamp = props.get("ActiveEnterTimestamp", "").strip()
    if stamp and state == "active":
        try:
            since = datetime.strptime(stamp, "%a %Y-%m-%d %H:%M:%S %Z").replace(tzinfo=timezone.utc).timestamp()
        except ValueError:
            since = None
    return {
        "online": state == "active",
        "state": state,
        "sub": props.get("SubState", ""),
        "uptime": int(time.time() - since) if since else 0,
        "restarts": int(props.get("NRestarts") or 0),
        "since": since,
    }


def overview():
    data = {"total": 0, "users": 0, "days": 0, "activity": 0, "last_ts": None,
            "series": [], "servers": [], "settings": {"model": {}, "gaya": {}, "tts": 0}}
    try:
        total = query("select count(*) from pesan")[0][0]
        users = query("select count(distinct user_id) from aktivitas")[0][0]
        days = query("select count(distinct date(ts,'unixepoch',?)) from pesan", (WIB,))[0][0]
        activity = query("select count(*) from aktivitas")[0][0]
        last_ts = query("select max(ts) from pesan")[0][0]
        rows = query(
            "select date(ts,'unixepoch',?) d, count(*) n from pesan "
            "where ts >= strftime('%s','now','-13 days') group by d order by d", (WIB,))
        gaya = dict(query("select user_id, gaya from pilihan_gaya"))
        model = dict(query("select user_id, model from pilihan_model"))
        tts_count = query("select count(*) from pilihan_tts")[0][0]
        data.update(total=total, users=users, days=days, activity=activity,
                    last_ts=last_ts, series=[{"d": d, "n": n} for d, n in rows],
                    settings={"model": model, "gaya": gaya, "tts": tts_count})
    except sqlite3.Error:
        pass
    info = discord_info()
    for g in info.get("guilds", []):
        key = f"guild:{g['id']}"
        g["model"] = data["settings"]["model"].get(key, "")
        g["gaya"] = data["settings"]["gaya"].get(key, "")
        data["servers"].append(g)
    data["discord"] = info
    return data


def chat(limit, q):
    limit = max(1, min(200, limit))
    sql = "select user_id, nama, role, isi, ts from pesan"
    args = []
    if q:
        sql += " where isi like ? or nama like ?"
        like = f"%{q[:100]}%"
        args = [like, like]
    sql += " order by id desc limit ?"
    args.append(limit)
    try:
        rows = query(sql, args)
    except sqlite3.Error:
        return []
    return [{"uid": r[0], "nama": r[1] or "?", "role": r[2], "isi": r[3], "ts": r[4]} for r in rows]


LOG_RE = re.compile(r"^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d)\s+\S+\s+\S+?:\s?(.*)$")
ERR_RE = re.compile(r"(Traceback|\bERROR\b|\bError\b|\bException\b|gagal|Gagal|failed|Fatal)")


def level_of(msg):
    if msg.startswith("[+]") or msg.startswith("[=]"):
        return "info"
    if msg.startswith("[!]") or "WARN" in msg or "Warning" in msg:
        return "warn"
    if ERR_RE.search(msg):
        return "error"
    return "info"


def logs(n):
    n = max(10, min(1000, n))
    if LOG_FILE:
        try:
            lines = Path(LOG_FILE).read_text(errors="replace").splitlines()[-n:]
        except OSError:
            lines = []
    else:
        try:
            proc = subprocess.run(
                ["journalctl", "-u", SERVICE, "-n", str(n), "--no-pager", "-o", "short-iso"],
                capture_output=True, text=True, timeout=8)
            lines = proc.stdout.splitlines()
        except (OSError, subprocess.SubprocessError):
            lines = []
    out = []
    hot = False
    for line in lines:
        match = LOG_RE.match(line)
        if match:
            ts, msg = match.group(1), match.group(2)
        else:
            ts, msg = "", line
        if not msg.strip():
            continue
        lvl = level_of(msg)
        if "Traceback (most recent call last)" in msg:
            hot = True
            lvl = "error"
        elif hot:
            if msg.startswith("["):
                hot = False
            else:
                lvl = "error"
        out.append({"t": ts, "lvl": lvl, "m": msg})
    return out


def json_bytes(payload):
    return json.dumps(payload, ensure_ascii=False).encode("utf-8")


class Handler(BaseHTTPRequestHandler):
    server_version = "HanaSite/1.0"

    def log_message(self, fmt, *args):
        pass

    def send_body(self, body, ctype, status=200, cache="no-store"):
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", cache)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)

    def send_json(self, payload, status=200):
        self.send_body(json_bytes(payload), "application/json; charset=utf-8", status)

    def do_POST(self):
        url = urlparse(self.path)
        if url.path.rstrip("/") != "/api/visit":
            return self.send_json({"ok": False, "error": "not found"}, 404)
        try:
            length = min(int(self.headers.get("Content-Length") or 0), 4096)
        except ValueError:
            length = 0
        raw = self.rfile.read(length) if length else b"{}"
        try:
            body = json.loads(raw.decode("utf-8") or "{}")
        except (UnicodeDecodeError, json.JSONDecodeError):
            body = {}
        if not isinstance(body, dict):
            body = {}

        path = str(body.get("path") or "/")[:200]
        if not path.startswith("/"):
            path = "/"
        referrer = " ".join(str(body.get("referrer") or "").split())[:200]
        ua = self.headers.get("User-Agent") or ""
        model = (body.get("model") or "").strip()[:80]
        ip = client_ip(self.headers, self.client_address[0])
        threading.Thread(
            target=notify_visit,
            args=(ip, path, referrer, ua, model, self.headers),
            daemon=True,
        ).start()
        return self.send_json({"ok": True})

    def do_GET(self):
        url = urlparse(self.path)
        qs = parse_qs(url.query)
        path = url.path
        try:
            if path == "/api/status":
                return self.send_json({"ok": True, "service": service_status()})
            if path == "/api/overview":
                return self.send_json({"ok": True, **overview()})
            if path == "/api/logs":
                n = int((qs.get("lines") or ["300"])[0])
                return self.send_json({"ok": True, "lines": logs(n)})
            if path == "/api/chat":
                n = int((qs.get("limit") or ["30"])[0])
                q = (qs.get("q") or [""])[0].strip()
                return self.send_json({"ok": True, "messages": chat(n, q)})
            if path.startswith("/api/"):
                return self.send_json({"ok": False, "error": "not found"}, 404)
            return self.serve_static(path)
        except (ValueError, BrokenPipeError):
            return self.send_json({"ok": False, "error": "bad request"}, 400)

    def serve_static(self, path):
        if path in ("/", "/index.html"):
            file = STATIC / "index.html"
        elif path in ("/log", "/log/"):
            file = STATIC / "log.html"
        else:
            rel = path.lstrip("/")
            file = (STATIC / rel).resolve()
            if STATIC.resolve() not in file.parents:
                return self.send_body(b"forbidden", "text/plain", 403)
        if not file.is_file():
            return self.send_body(b"not found", "text/plain; charset=utf-8", 404)
        ctype = MIME.get(file.suffix.lower(), "application/octet-stream")
        cache = "public, max-age=86400" if file.suffix in (".png", ".jpg", ".svg", ".ico", ".woff2") else "no-cache"
        self.send_body(file.read_bytes(), ctype, cache=cache)


if __name__ == "__main__":
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    server.daemon_threads = True
    scheme = "http"
    if CERT and KEY:
        ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        ctx.load_cert_chain(CERT, KEY)
        server.socket = ctx.wrap_socket(server.socket, server_side=True)
        scheme = "https"
    print(f"hana-web di {scheme}://{HOST}:{PORT} (db={DB})", flush=True)
    server.serve_forever()

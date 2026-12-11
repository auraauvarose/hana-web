#!/usr/bin/env python3
"""Satu check yang bisa dijalankan: python3 test_app.py"""
import importlib
import json
import os
import sqlite3
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from http.server import ThreadingHTTPServer
from pathlib import Path

TMP = Path(tempfile.mkdtemp(prefix="hana-test-"))
DB = TMP / "test.db"
LOG = TMP / "test.log"


def seed():
    con = sqlite3.connect(DB)
    con.executescript(
        "create table pesan (id integer primary key autoincrement, user_id text, nama text, role text, isi text, ts integer);"
        "create table aktivitas (user_id text, nama text, ts integer);"
        "create table pilihan_gaya (user_id text primary key, gaya text, ts integer);"
        "create table pilihan_model (user_id text primary key, model text, ts integer);"
        "create table pilihan_tts (user_id text primary key, engine text, ts integer);"
    )
    con.executemany("insert into pesan (user_id,nama,role,isi,ts) values (?,?,?,?,?)", [
        ("1", "YoHz", "user", "halo hana", 1796938200),
        ("2", "aq", "model", "halo juga~", 1796938260),
    ])
    con.executemany("insert into aktivitas values (?,?,?)", [("1", "YoHz", 1796938200), ("2", "aq", 1796938260)])
    con.execute("insert into pilihan_gaya values ('guild:123','yandere',0)")
    con.execute("insert into pilihan_model values ('guild:123','muse-spark-1.3-contributor',0)")
    con.execute("insert into pilihan_tts values ('1','google-pro',0)")
    con.commit()
    con.close()
    LOG.write_text(
        "2026-12-11T07:09:28+00:00 ip-1 python[1]: [+] login sebagai Hana\n"
        "2026-12-11T07:09:29+00:00 ip-1 python[1]: Traceback (most recent call last):\n"
        "2026-12-11T07:09:29+00:00 ip-1 python[1]:   File \"/opt/ai-bot/bot.py\", line 812, in on_message\n"
        "2026-12-11T07:09:30+00:00 ip-1 python[1]: [+] pulih\n"
        "baris tanpa timestamp\n")


class HanaSiteTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        seed()
        os.environ.update(HANA_DB=str(DB), HANA_LOG_FILE=str(LOG), HANA_DEMO="1",
                          HANA_ENV=str(TMP / "none.env"),
                          TELEGRAM_BOT_TOKEN="", TELEGRAM_CHAT_ID="")
        cls.mod = importlib.import_module("app")
        importlib.reload(cls.mod)
        cls.srv = ThreadingHTTPServer(("127.0.0.1", 0), cls.mod.Handler)
        cls.port = cls.srv.server_address[1]
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()
        cls.cookie = cls.login("hana666")

    @classmethod
    def tearDownClass(cls):
        cls.srv.shutdown()

    @classmethod
    def login(cls, password):
        req = urllib.request.Request(
            f"http://127.0.0.1:{cls.port}/api/login",
            data=json.dumps({"password": password}).encode(),
            headers={"Content-Type": "application/json"}, method="POST")
        with urllib.request.urlopen(req, timeout=5) as res:
            cookie = (res.headers.get("Set-Cookie") or "").split(";", 1)[0]
            if not cookie.startswith("hana_admin="):
                raise AssertionError(f"cookie admin tidak terbentuk: {cookie!r}")
            return cookie

    def get(self, path, cookie=True):
        headers = {"Cookie": self.cookie} if cookie and self.cookie else {}
        req = urllib.request.Request(f"http://127.0.0.1:{self.port}{path}", headers=headers)
        with urllib.request.urlopen(req, timeout=5) as res:
            return res.status, res.read().decode()

    def post(self, path, payload, cookie=""):
        headers = {"Content-Type": "application/json"}
        if cookie:
            headers["Cookie"] = cookie
        req = urllib.request.Request(
            f"http://127.0.0.1:{self.port}{path}", data=json.dumps(payload).encode(),
            headers=headers, method="POST")
        with urllib.request.urlopen(req, timeout=5) as res:
            return res.status, res.read().decode()

    def test_status_online(self):
        _, body = self.get("/api/status")
        data = json.loads(body)
        self.assertTrue(data["service"]["online"])

    def test_chat_rows(self):
        _, body = self.get("/api/chat?limit=5")
        msgs = json.loads(body)["messages"]
        self.assertEqual(len(msgs), 2)
        self.assertEqual(msgs[0]["nama"], "aq")

    def test_chat_search(self):
        _, body = self.get("/api/chat?q=halo")
        self.assertEqual(len(json.loads(body)["messages"]), 2)

    def test_log_parsed(self):
        _, body = self.get("/api/logs?lines=10")
        lines = json.loads(body)["lines"]
        self.assertEqual(lines[1]["lvl"], "error")
        self.assertEqual(lines[2]["lvl"], "error")
        self.assertEqual(lines[3]["lvl"], "info")
        self.assertEqual(lines[4]["m"], "baris tanpa timestamp")

    def test_overview(self):
        _, body = self.get("/api/overview")
        data = json.loads(body)
        self.assertEqual(data["total"], 2)
        self.assertEqual(data["users"], 2)
        self.assertEqual(data["settings"]["gaya"]["guild:123"], "yandere")

    def test_visit_message(self):
        text = self.mod.visit_message("1.2.3.4", "/log", "https://google.com",
                                      "Samsung", "Mobile", "Chrome", "ID - Jakarta")
        self.assertIn("👀 Ada yang membuka website Hana", text)
        self.assertIn("IP        : 1.2.3.4", text)
        self.assertIn("Halaman   : /log", text)
        self.assertIn("Lokasi    : ID - Jakarta", text)
        self.assertIn("Referer   : https://google.com", text)
        ipv6 = self.mod.visit_message("2404:c0:7420:6cc4:1:0:f986:4bf", "/", "", "?", "?", "?", "?")
        self.assertIn("IP        : 2404:c0:7420:…:f986:4bf", ipv6)

    def test_visit_dedup(self):
        self.assertTrue(self.mod.should_notify("9.9.9.9", 1000))
        self.assertFalse(self.mod.should_notify("9.9.9.9", 1001))
        self.assertTrue(self.mod.should_notify("9.9.9.9", 1000 + 6 * 3600 + 1))

    def test_visit_endpoint(self):
        req = urllib.request.Request(
            f"http://127.0.0.1:{self.port}/api/visit",
            data=json.dumps({"path": "/", "referrer": ""}).encode(),
            headers={"Content-Type": "application/json"}, method="POST")
        with urllib.request.urlopen(req, timeout=5) as res:
            self.assertEqual(res.status, 200)
            self.assertEqual(json.loads(res.read())["ok"], True)

    def test_admin_required(self):
        for path in ("/api/chat", "/api/logs"):
            with self.assertRaises(urllib.error.HTTPError) as ctx:
                self.get(path, cookie=False)
            self.assertEqual(ctx.exception.code, 401)

    def test_admin_login_and_session(self):
        _, body = self.get("/api/session")
        self.assertTrue(json.loads(body)["admin"])
        _, body = self.get("/api/session", cookie=False)
        self.assertFalse(json.loads(body)["admin"])

    def test_wrong_password(self):
        with self.assertRaises(urllib.error.HTTPError) as ctx:
            self.post("/api/login", {"password": "salah"})
        self.assertEqual(ctx.exception.code, 401)

    def test_pages(self):
        status, body = self.get("/")
        self.assertEqual(status, 200)
        self.assertIn("Hana", body)
        self.assertIn('id="root"', body)
        self.assertIn("/assets/", body)
        for path in ("/log", "/admin"):
            status, body = self.get(path)
            self.assertEqual(status, 200)
            self.assertIn('id="root"', body)


if __name__ == "__main__":
    unittest.main(verbosity=2)

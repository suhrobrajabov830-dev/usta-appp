"""Usta ilovasi serveri: Mini App dagi usta arizasini egasining Telegram ingizga yuboradi.

Faqat standart Python kutubxonalari ishlatiladi (qo'shimcha o'rnatish shart emas).
Muhit o'zgaruvchilari (Render da kiritiladi, kodda yozilmaydi):
  BOT_TOKEN       - @BotFather bergan bot tokeni (sir, hech kimga bermang)
  ADMIN_CHAT_ID   - arizalar yuboriladigan Telegram chat ID (sizning ID ingiz)
  ALLOWED_ORIGIN  - Mini App manzili (CORS uchun), masalan https://login.github.io
  PORT            - Render o'zi beradi
"""
import hashlib
import hmac
import json
import os
import time
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

BOT_TOKEN = os.environ.get("BOT_TOKEN", "")
ADMIN_CHAT_ID = os.environ.get("ADMIN_CHAT_ID", "")
ALLOWED_ORIGIN = os.environ.get("ALLOWED_ORIGIN", "https://suhrobrajabov830-dev.github.io")
TG_API = os.environ.get("TELEGRAM_API_BASE", "https://api.telegram.org")  # sinov uchun almashtiriladi
MAX_BODY = 8 * 1024
INITDATA_MAX_AGE = 24 * 3600
RATE_SECONDS = 60
_last_apply = {}  # user_id -> oxirgi ariza vaqti


def check_init_data(init_data):
    """Telegram initData imzosini tekshiradi. To'g'ri bo'lsa user lug'atini qaytaradi, aks holda None."""
    if not init_data or not BOT_TOKEN:
        return None
    pairs = dict(urllib.parse.parse_qsl(init_data, keep_blank_values=True))
    got_hash = pairs.pop("hash", None)
    if not got_hash:
        return None
    data_check = "\n".join(f"{k}={pairs[k]}" for k in sorted(pairs))
    secret = hmac.new(b"WebAppData", BOT_TOKEN.encode(), hashlib.sha256).digest()
    expected = hmac.new(secret, data_check.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, got_hash):
        return None
    try:
        if time.time() - int(pairs.get("auth_date", "0")) > INITDATA_MAX_AGE:
            return None
        return json.loads(pairs.get("user", "{}"))
    except (ValueError, TypeError):
        return None


def clean(value, limit):
    return " ".join(str(value or "").split())[:limit]


def build_message(user, form):
    lines = ["Yangi usta arizasi", ""]
    lines.append("Ism: " + clean(form.get("name"), 80))
    lines.append("Kasbi: " + clean(form.get("trade"), 40))
    lines.append("Shahar: " + clean(form.get("city"), 40))
    lines.append("Telefon: " + clean(form.get("phone"), 30))
    lines.append("Telegram: " + clean(form.get("telegram"), 40))
    lines.append("Tajriba (yil): " + clean(form.get("years"), 3))
    prices = form.get("prices") if isinstance(form.get("prices"), list) else []
    for p in prices[:3]:
        if isinstance(p, dict) and (p.get("name") or p.get("price")):
            lines.append("Narx: %s - %s" % (clean(p.get("name"), 60), clean(p.get("price"), 20)))
    uname = user.get("username")
    lines += ["", "Yuboruvchi: %s %s%s (id %s)" % (
        clean(user.get("first_name"), 40), clean(user.get("last_name"), 40),
        " @" + uname if uname else "", user.get("id"))]
    return "\n".join(lines)


def send_to_admin(text):
    url = "%s/bot%s/sendMessage" % (TG_API, BOT_TOKEN)
    body = json.dumps({"chat_id": ADMIN_CHAT_ID, "text": text}).encode()
    req = urllib.request.Request(url, body, {"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=15) as r:
        return r.status == 200


class Handler(BaseHTTPRequestHandler):
    def _send(self, code, payload, content_type="application/json"):
        body = payload if isinstance(payload, bytes) else json.dumps(payload).encode()
        self.send_response(code)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", ALLOWED_ORIGIN)
        self.send_header("Access-Control-Allow-Methods", "POST, GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self._send(204, b"", "text/plain")

    def do_GET(self):
        if self.path == "/health":
            self._send(200, b"ok", "text/plain")
        else:
            self._send(404, {"ok": False})

    def do_POST(self):
        if self.path != "/apply":
            return self._send(404, {"ok": False})
        try:
            size = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            size = 0
        if size <= 0 or size > MAX_BODY:
            return self._send(413, {"ok": False, "error": "hajm"})
        try:
            data = json.loads(self.rfile.read(size))
        except ValueError:
            return self._send(400, {"ok": False, "error": "json"})
        user = check_init_data(data.get("initData"))
        if not user or "id" not in user:
            return self._send(401, {"ok": False, "error": "auth"})
        form = data.get("form")
        if not isinstance(form, dict) or len(clean(form.get("name"), 80)) < 3 or not clean(form.get("phone"), 30):
            return self._send(400, {"ok": False, "error": "forma"})
        now = time.time()
        if now - _last_apply.get(user["id"], 0) < RATE_SECONDS:
            return self._send(429, {"ok": False, "error": "tez-tez"})
        try:
            send_to_admin(build_message(user, form))
        except Exception as exc:  # Telegram xatosi
            print("sendMessage xato:", exc, flush=True)
            return self._send(502, {"ok": False, "error": "telegram"})
        _last_apply[user["id"]] = now
        self._send(200, {"ok": True})

    def log_message(self, fmt, *args):  # shaxsiy ma'lumot logga tushmasin
        print("%s %s" % (self.command, self.path.split("?")[0]), flush=True)


if __name__ == "__main__":
    if not BOT_TOKEN or not ADMIN_CHAT_ID:
        print("Diqqat: BOT_TOKEN yoki ADMIN_CHAT_ID kiritilmagan", flush=True)
    port = int(os.environ.get("PORT", "8000"))
    print("Server ishga tushdi, port", port, flush=True)
    ThreadingHTTPServer(("0.0.0.0", port), Handler).serve_forever()

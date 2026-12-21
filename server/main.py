"""Usta ilovasi serveri.

Vazifalari:
  POST /apply   - usta arizasi: bazaga yoziladi (darrov ro'yxatda "Tekshirilmoqda" bilan chiqadi),
                  egasiga Telegram da "Tasdiqlash / Rad etish" tugmalari bilan xabar boradi.
  POST /tg      - Telegram webhook: egasi tugmani bossa, usta holati o'zgaradi.
  GET  /masters - ustalar ro'yxati (faqat Telegram ichidan, initData tekshiriladi).
  POST /review  - mijoz ustaga baho va sharh qoldiradi.
  GET  /health  - tirikligini tekshirish.

Faqat standart Python kutubxonalari ishlatiladi (qo'shimcha o'rnatish shart emas).
Muhit o'zgaruvchilari (Render da kiritiladi, kodda yozilmaydi):
  BOT_TOKEN             - @BotFather bergan bot tokeni (sir)
  ADMIN_CHAT_ID         - egasining Telegram chat ID si
  ALLOWED_ORIGIN        - Mini App manzili (CORS uchun)
  SUPABASE_URL          - https://<loyiha>.supabase.co
  SUPABASE_SERVICE_KEY  - Supabase "secret" (service_role) kaliti (sir)
  RENDER_EXTERNAL_URL   - Render o'zi beradi (webhook manzili uchun)
  PORT                  - Render o'zi beradi
Supabase kiritilmagan bo'lsa, server eski rejimda ishlaydi: ariza faqat egasiga xabar bo'lib boradi.
"""
import hashlib
import hmac
import json
import os
import re
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

BOT_TOKEN = os.environ.get("BOT_TOKEN", "")
ADMIN_CHAT_ID = os.environ.get("ADMIN_CHAT_ID", "")
ALLOWED_ORIGIN = os.environ.get("ALLOWED_ORIGIN", "https://suhrobrajabov830-dev.github.io")
TG_API = os.environ.get("TELEGRAM_API_BASE", "https://api.telegram.org")  # sinov uchun almashtiriladi
SB_URL = os.environ.get("SUPABASE_URL", "").rstrip("/")
SB_KEY = os.environ.get("SUPABASE_SERVICE_KEY", "")
PUBLIC_URL = (os.environ.get("RENDER_EXTERNAL_URL") or os.environ.get("PUBLIC_URL") or "").rstrip("/")
MAX_BODY = 8 * 1024
INITDATA_MAX_AGE = 24 * 3600
RATE_SECONDS = 60
REVIEW_RATE_SECONDS = 10
_last_apply = {}   # user_id -> oxirgi ariza vaqti
_last_review = {}  # user_id -> oxirgi baho vaqti
_cache = {"t": 0, "rows": None}
UUID_RE = re.compile(r"^[0-9a-fA-F-]{36}$")


def sb_on():
    return bool(SB_URL and SB_KEY)


def webhook_secret():
    return hmac.new(BOT_TOKEN.encode(), b"webhook", hashlib.sha256).hexdigest()[:40]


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


# ---- Supabase (REST) ----
def sb(method, path, body=None, prefer=None):
    headers = {"apikey": SB_KEY, "Content-Type": "application/json"}
    if SB_KEY.startswith("eyJ"):  # eski (JWT) kalit uchun Authorization ham kerak
        headers["Authorization"] = "Bearer " + SB_KEY
    if prefer:
        headers["Prefer"] = prefer
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(SB_URL + "/rest/v1/" + path, data, headers, method=method)
    with urllib.request.urlopen(req, timeout=15) as r:
        raw = r.read()
    return json.loads(raw) if raw else None


# ---- Telegram ----
def tg_call(method, payload):
    req = urllib.request.Request("%s/bot%s/%s" % (TG_API, BOT_TOKEN, method),
                                 json.dumps(payload).encode(), {"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=15) as r:
        return json.loads(r.read() or b"{}")


def send(chat_id, text, markup=None):
    p = {"chat_id": chat_id, "text": text}
    if markup:
        p["reply_markup"] = markup
    return tg_call("sendMessage", p)


def build_message(user, form, note="Yangi usta arizasi"):
    lines = [note, ""]
    lines.append("Ism: " + clean(form.get("name"), 80))
    lines.append("Kasbi: " + clean(form.get("trade"), 40))
    lines.append("Viloyat: " + clean(form.get("region"), 40))
    lines.append("Tuman/shahar: " + clean(form.get("city"), 40))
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


def admin_buttons(tg_id, status):
    if status == "verified":
        return {"inline_keyboard": [[{"text": "✅ Tasdiqlangan", "callback_data": "n"},
                                     {"text": "❌ Rad etish", "callback_data": "r:%s" % tg_id}]]}
    if status == "rejected":
        return {"inline_keyboard": [[{"text": "🚫 Rad etilgan", "callback_data": "n"},
                                     {"text": "✅ Tasdiqlash", "callback_data": "v:%s" % tg_id}]]}
    return {"inline_keyboard": [[{"text": "✅ Tasdiqlash", "callback_data": "v:%s" % tg_id},
                                 {"text": "❌ Rad etish", "callback_data": "r:%s" % tg_id}]]}


def set_webhook():
    if not (BOT_TOKEN and PUBLIC_URL and sb_on()):
        return
    for _ in range(3):
        try:
            tg_call("setWebhook", {"url": PUBLIC_URL + "/tg", "secret_token": webhook_secret(),
                                   "allowed_updates": ["callback_query"]})
            print("webhook o'rnatildi", flush=True)
            return
        except Exception as exc:
            print("setWebhook xato:", exc, flush=True)
            time.sleep(5)


# ---- Ustalar ro'yxati ----
def load_masters():
    now = time.time()
    if _cache["rows"] is not None and now - _cache["t"] < 15:
        return _cache["rows"]
    masters = sb("GET", "masters?status=neq.rejected&select=*&order=created_at.desc") or []
    reviews = sb("GET", "reviews?select=master_id,stars,author,text,created_at&order=created_at.desc") or []
    by = {}
    for r in reviews:
        by.setdefault(r["master_id"], []).append(r)
    rows = []
    for m in masters:
        rv = by.get(m["id"], [])
        avg = round(sum(x["stars"] for x in rv) / len(rv), 1) if rv else 0
        rows.append({
            "id": m["id"], "tg_id": m["tg_id"], "name": m["name"], "trade": m["trade"], "region": m.get("region", ""), "city": m["city"],
            "phone": m["phone"], "telegram": m["telegram"], "years": m["years"], "status": m["status"],
            "rating": avg, "review_count": len(rv),
            "reviews": [{"author": x["author"], "stars": x["stars"], "text": x["text"], "date": x["created_at"][:10]} for x in rv[:5]],
        })
    # tasdiqlanganlar va yuqori reytinglilar oldinda
    rows.sort(key=lambda r: (r["status"] != "verified", -r["rating"], -r["review_count"]))
    _cache["rows"], _cache["t"] = rows, now
    return rows


def drop_cache():
    _cache["rows"] = None


class Handler(BaseHTTPRequestHandler):
    def _send(self, code, payload, content_type="application/json"):
        body = payload if isinstance(payload, bytes) else json.dumps(payload).encode()
        self.send_response(code)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", ALLOWED_ORIGIN)
        self.send_header("Access-Control-Allow-Methods", "POST, GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Init-Data")
        self.end_headers()
        self.wfile.write(body)

    def _json(self):
        try:
            size = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            size = 0
        if size <= 0 or size > MAX_BODY:
            self._send(413, {"ok": False, "error": "hajm"})
            return None
        try:
            return json.loads(self.rfile.read(size))
        except ValueError:
            self._send(400, {"ok": False, "error": "json"})
            return None

    def do_OPTIONS(self):
        self._send(204, b"", "text/plain")

    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/health":
            return self._send(200, b"ok", "text/plain")
        if path == "/masters":
            if not sb_on():
                return self._send(503, {"ok": False, "error": "baza"})
            user = check_init_data(self.headers.get("X-Init-Data"))
            if not user or "id" not in user:
                return self._send(401, {"ok": False, "error": "auth"})
            try:
                rows = load_masters()
            except Exception as exc:
                print("masters xato:", exc, flush=True)
                return self._send(502, {"ok": False, "error": "baza"})
            out = []
            for r in rows:
                o = {k: v for k, v in r.items() if k != "tg_id"}
                o["mine"] = r["tg_id"] == user["id"]
                out.append(o)
            return self._send(200, {"ok": True, "masters": out})
        self._send(404, {"ok": False})

    def do_POST(self):
        path = self.path.split("?")[0]
        if path not in ("/apply", "/review", "/tg"):
            return self._send(404, {"ok": False})
        data = self._json()
        if data is None:
            return
        if path == "/tg":
            return self.on_telegram(data)
        user = check_init_data(data.get("initData"))
        if not user or "id" not in user:
            return self._send(401, {"ok": False, "error": "auth"})
        if path == "/apply":
            return self.on_apply(user, data)
        return self.on_review(user, data)

    # ---- ariza ----
    def on_apply(self, user, data):
        form = data.get("form")
        if not isinstance(form, dict) or len(clean(form.get("name"), 80)) < 3 or not clean(form.get("phone"), 30):
            return self._send(400, {"ok": False, "error": "forma"})
        now = time.time()
        if now - _last_apply.get(user["id"], 0) < RATE_SECONDS:
            return self._send(429, {"ok": False, "error": "tez-tez"})
        uid = user["id"]
        status = "pending"
        note = "Yangi usta arizasi"
        if sb_on():
            row = {"name": clean(form.get("name"), 80), "trade": clean(form.get("trade"), 40),
                   "region": clean(form.get("region"), 40), "city": clean(form.get("city"), 40), "phone": clean(form.get("phone"), 30),
                   "telegram": clean(form.get("telegram"), 40)}
            try:
                row["years"] = max(0, min(60, int(clean(form.get("years"), 3) or 0)))
            except ValueError:
                row["years"] = 0
            try:
                old = sb("GET", "masters?tg_id=eq.%d&select=id,status" % uid)
                if old:
                    status = old[0]["status"]
                    sb("PATCH", "masters?tg_id=eq.%d" % uid, row)
                    note = "Usta ma'lumotini yangiladi"
                else:
                    row["tg_id"] = uid
                    sb("POST", "masters", row, "return=minimal")
                drop_cache()
            except Exception as exc:
                print("baza xato:", exc, flush=True)
                return self._send(502, {"ok": False, "error": "baza"})
        try:
            send(ADMIN_CHAT_ID, build_message(user, form, note), admin_buttons(uid, status) if sb_on() else None)
        except Exception as exc:  # Telegram xatosi
            print("sendMessage xato:", exc, flush=True)
            if not sb_on():
                return self._send(502, {"ok": False, "error": "telegram"})
        if sb_on():
            try:
                send(uid, "Arizangiz qabul qilindi. Profilingiz ilovada ko‘rinyapti. Tez orada tekshirib, “Tasdiqlangan” belgisini qo‘yamiz.")
            except Exception as exc:
                print("ustaga xabar xato:", exc, flush=True)
        _last_apply[uid] = now
        self._send(200, {"ok": True})

    # ---- baho ----
    def on_review(self, user, data):
        if not sb_on():
            return self._send(503, {"ok": False, "error": "baza"})
        mid = str(data.get("master_id") or "")
        stars = data.get("stars")
        if not UUID_RE.match(mid) or not isinstance(stars, int) or isinstance(stars, bool) or not 1 <= stars <= 5:
            return self._send(400, {"ok": False, "error": "forma"})
        now = time.time()
        if now - _last_review.get(user["id"], 0) < REVIEW_RATE_SECONDS:
            return self._send(429, {"ok": False, "error": "tez-tez"})
        try:
            m = sb("GET", "masters?id=eq.%s&status=neq.rejected&select=id,tg_id" % mid)
            if not m:
                return self._send(404, {"ok": False, "error": "usta"})
            if m[0]["tg_id"] == user["id"]:
                return self._send(403, {"ok": False, "error": "ozi"})
            author = clean(user.get("first_name"), 30)
            if user.get("last_name"):
                author += " " + clean(user.get("last_name"), 1) + "."
            sb("POST", "reviews?on_conflict=master_id,tg_id", {
                "master_id": mid, "tg_id": user["id"], "author": author or "Mijoz",
                "stars": stars, "text": clean(data.get("text"), 300)}, "resolution=merge-duplicates,return=minimal")
            drop_cache()
        except Exception as exc:
            print("baho xato:", exc, flush=True)
            return self._send(502, {"ok": False, "error": "baza"})
        _last_review[user["id"]] = now
        self._send(200, {"ok": True})

    # ---- Telegram tugmalari ----
    def on_telegram(self, update):
        got = self.headers.get("X-Telegram-Bot-Api-Secret-Token") or ""
        if not BOT_TOKEN or not hmac.compare_digest(got, webhook_secret()):
            return self._send(401, {"ok": False})
        self._send(200, {"ok": True})  # Telegram ga darrov javob beramiz
        cq = update.get("callback_query") if isinstance(update, dict) else None
        if not cq:
            return
        try:
            if str((cq.get("from") or {}).get("id")) != str(ADMIN_CHAT_ID):
                return tg_call("answerCallbackQuery", {"callback_query_id": cq["id"], "text": "Ruxsat yo‘q"})
            act = str(cq.get("data") or "")
            if act == "n":
                return tg_call("answerCallbackQuery", {"callback_query_id": cq["id"]})
            kind, _, raw = act.partition(":")
            if kind not in ("v", "r") or not raw.isdigit() or not sb_on():
                return tg_call("answerCallbackQuery", {"callback_query_id": cq["id"], "text": "Xato"})
            status = "verified" if kind == "v" else "rejected"
            done = sb("PATCH", "masters?tg_id=eq.%s" % raw, {"status": status}, "return=representation")
            drop_cache()
            if not done:
                return tg_call("answerCallbackQuery", {"callback_query_id": cq["id"], "text": "Usta topilmadi"})
            tg_call("answerCallbackQuery", {"callback_query_id": cq["id"],
                                            "text": "Tasdiqlandi" if status == "verified" else "Rad etildi"})
            msg = cq.get("message") or {}
            if msg.get("message_id"):
                tg_call("editMessageReplyMarkup", {"chat_id": (msg.get("chat") or {}).get("id", ADMIN_CHAT_ID),
                                                   "message_id": msg["message_id"],
                                                   "reply_markup": admin_buttons(raw, status)})
            try:
                send(int(raw), "Profilingiz tasdiqlandi ✅ Endi mijozlar sizni “Tasdiqlangan” belgisi bilan ko‘radi."
                     if status == "verified" else
                     "Profilingiz hozircha ilovada ko‘rsatilmaydi. Savolingiz bo‘lsa, shu yerga yozing.")
            except Exception as exc:
                print("ustaga xabar xato:", exc, flush=True)
        except Exception as exc:
            print("tg tugma xato:", exc, flush=True)

    def log_message(self, fmt, *args):  # shaxsiy ma'lumot logga tushmasin
        print("%s %s" % (self.command, self.path.split("?")[0]), flush=True)


if __name__ == "__main__":
    if not BOT_TOKEN or not ADMIN_CHAT_ID:
        print("Diqqat: BOT_TOKEN yoki ADMIN_CHAT_ID kiritilmagan", flush=True)
    if not sb_on():
        print("Diqqat: SUPABASE_URL / SUPABASE_SERVICE_KEY kiritilmagan, baza o'chiq", flush=True)
    port = int(os.environ.get("PORT", "8000"))
    threading.Thread(target=set_webhook, daemon=True).start()
    print("Server ishga tushdi, port", port, flush=True)
    ThreadingHTTPServer(("0.0.0.0", port), Handler).serve_forever()

"""Usta ilovasi serveri.

Vazifalari:
  POST /apply   - usta arizasi: bazaga yoziladi (darrov ro'yxatda "Tekshirilmoqda" bilan chiqadi),
                  egasiga Telegram da "Tasdiqlash / Rad etish" tugmalari bilan xabar boradi.
  POST /tg      - Telegram webhook: egasi tugmani bossa, usta holati o'zgaradi.
  GET  /masters - ustalar ro'yxati (faqat Telegram ichidan, initData tekshiriladi).
  POST /order, /order/photo, /order/send - mijoz buyurtmasi mos ustalarga Telegramda boradi.
  POST /report  - shikoyat egasiga botda yuboriladi.
  POST /review  - mijoz ustaga baho va sharh qoldiradi.
  POST /profile - usta o'z narxlarini saqlaydi.
  POST /photo   - usta ish rasmini qo'shadi/o'chiradi (rasm bazada saqlanadi).
  GET  /photo/<usta_id>/<n> - ish rasmi (ochiq).
  GET  /jobs, POST /job, POST /job/delete - "Ishchi kerak" e'lonlari.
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
import base64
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
APP_URL = os.environ.get("APP_URL", "https://suhrobrajabov830-dev.github.io/usta-appp/")
PUBLIC_URL = (os.environ.get("RENDER_EXTERNAL_URL") or os.environ.get("PUBLIC_URL") or "").rstrip("/")
MAX_BODY = 8 * 1024
MAX_PHOTO_BODY = 420 * 1024  # siqilgan rasm (base64) uchun
MAX_PHOTO_DATA = 360 * 1024
JOB_RATE_SECONDS = 20
JOB_DAYS = 14
MAX_OPEN_JOBS = 5
INITDATA_MAX_AGE = 24 * 3600
RATE_SECONDS = 60
REVIEW_RATE_SECONDS = 10
_last_apply = {}   # user_id -> oxirgi ariza vaqti
_last_report = {}
_last_order = {}
_last_project = {}
_last_review = {}  # user_id -> oxirgi baho vaqti
_last_job = {}     # user_id -> oxirgi e'lon vaqti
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
                                   "allowed_updates": ["callback_query", "message"]})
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
    photos = sb("GET", "photos?select=master_id,idx,ts&order=idx.asc") or []
    by = {}
    for r in reviews:
        by.setdefault(r["master_id"], []).append(r)
    ph = {}
    for p in photos:
        ph.setdefault(p["master_id"], []).append({"idx": p["idx"], "v": re.sub(r"\D", "", str(p.get("ts", "")))[:14]})
    rows = []
    for m in masters:
        rv = by.get(m["id"], [])
        avg = round(sum(x["stars"] for x in rv) / len(rv), 1) if rv else 0
        rows.append({
            "id": m["id"], "tg_id": m["tg_id"], "name": m["name"], "trade": m["trade"], "region": m.get("region", ""), "city": m["city"],
            "phone": m["phone"], "telegram": m["telegram"], "years": m["years"], "status": m["status"],
            "rating": avg, "review_count": len(rv),
            "prices": m.get("prices") if isinstance(m.get("prices"), list) else [], "photos": ph.get(m["id"], []),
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

    def _json(self, limit=MAX_BODY):
        try:
            size = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            size = 0
        if size <= 0 or size > limit:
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
        if path.startswith("/photo/"):
            return self.get_photo(path)
        if path == "/jobs":
            return self.get_jobs()
        if path.startswith("/pphoto/"):
            return self.get_photo(path, "project")
        if path.startswith("/ophoto/"):
            return self.get_photo(path, "order")
        if path == "/projects":
            return self.get_projects()
        if path == "/stores":
            return self.get_stores()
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
        if path not in ("/apply", "/review", "/tg", "/profile", "/photo", "/job", "/job/delete", "/report", "/project", "/project/photo", "/project/delete", "/order", "/order/photo", "/order/send"):
            return self._send(404, {"ok": False})
        data = self._json(MAX_PHOTO_BODY if path in ("/photo", "/project/photo", "/order/photo") else MAX_BODY)
        if data is None:
            return
        if path == "/tg":
            return self.on_telegram(data)
        user = check_init_data(data.get("initData"))
        if not user or "id" not in user:
            return self._send(401, {"ok": False, "error": "auth"})
        if path == "/apply":
            return self.on_apply(user, data)
        if path in ("/profile", "/photo", "/job", "/job/delete", "/project", "/project/photo", "/project/delete",
                    "/order", "/order/photo", "/order/send"):
            if not sb_on():
                return self._send(503, {"ok": False, "error": "baza"})
            try:
                return {"/profile": self.on_profile, "/photo": self.on_photo, "/job": self.on_job,
                        "/job/delete": self.on_job_delete, "/project": self.on_project,
                        "/project/photo": self.on_project_photo, "/project/delete": self.on_project_delete,
                        "/order": self.on_order, "/order/photo": self.on_order_photo, "/order/send": self.on_order_send}[path](user, data)
            except Exception as exc:
                print("xato", path, exc, flush=True)
                return self._send(502, {"ok": False, "error": "baza"})
        if path == "/report":
            return self.on_report(user, data)
        return self.on_review(user, data)

    # ---- usta profili: narxlar va rasmlar ----
    def _my_master(self, uid):
        m = sb("GET", "masters?tg_id=eq.%d&select=id" % uid)
        return m[0]["id"] if m else None

    def on_profile(self, user, data):
        mid = self._my_master(user["id"])
        if not mid:
            return self._send(404, {"ok": False, "error": "usta"})
        raw = data.get("prices") if isinstance(data.get("prices"), list) else []
        prices = []
        for p in raw[:8]:
            if isinstance(p, dict) and clean(p.get("name"), 60):
                prices.append({"name": clean(p.get("name"), 60), "price": clean(p.get("price"), 20)})
        sb("PATCH", "masters?id=eq.%s" % mid, {"prices": prices})
        drop_cache()
        self._send(200, {"ok": True})

    def on_photo(self, user, data):
        mid = self._my_master(user["id"])
        if not mid:
            return self._send(404, {"ok": False, "error": "usta"})
        idx = data.get("idx")
        if not isinstance(idx, int) or isinstance(idx, bool) or not 0 <= idx <= 5:
            return self._send(400, {"ok": False, "error": "forma"})
        img = data.get("data")
        if img is None:  # o'chirish
            sb("DELETE", "photos?master_id=eq.%s&idx=eq.%d" % (mid, idx))
        else:
            prefix = "data:image/jpeg;base64,"
            if not isinstance(img, str) or not img.startswith(prefix) or len(img) > MAX_PHOTO_DATA:
                return self._send(400, {"ok": False, "error": "rasm"})
            try:
                raw = base64.b64decode(img[len(prefix):], validate=True)
            except ValueError:
                return self._send(400, {"ok": False, "error": "rasm"})
            if raw[:3] != b"\xff\xd8\xff":
                return self._send(400, {"ok": False, "error": "rasm"})
            sb("POST", "photos?on_conflict=master_id,idx", {"master_id": mid, "idx": idx, "data": img[len(prefix):],
                                                           "ts": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())},
               "resolution=merge-duplicates,return=minimal")
        drop_cache()
        self._send(200, {"ok": True})

    def get_photo(self, path, kind=None):
        parts = path.split("/")  # ["", "photo", id, idx]
        if len(parts) != 4 or not UUID_RE.match(parts[2]) or not parts[3].isdigit() or not sb_on():
            return self._send(404, {"ok": False})
        try:
            if kind == "order":
                rows = sb("GET", "order_photos?order_id=eq.%s&idx=eq.%d&select=data" % (parts[2], int(parts[3])))
            elif kind == "project":
                rows = sb("GET", "project_photos?project_id=eq.%s&idx=eq.%d&select=data" % (parts[2], int(parts[3])))
            else:
                rows = sb("GET", "photos?master_id=eq.%s&idx=eq.%d&select=data" % (parts[2], int(parts[3])))
        except Exception as exc:
            print("photo xato:", exc, flush=True)
            return self._send(502, {"ok": False})
        if not rows:
            return self._send(404, {"ok": False})
        body = base64.b64decode(rows[0]["data"])
        self.send_response(200)
        self.send_header("Content-Type", "image/jpeg")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "public, max-age=86400")
        self.end_headers()
        self.wfile.write(body)

    # ---- "Ishchi kerak" e'lonlari ----
    def get_jobs(self):
        if not sb_on():
            return self._send(503, {"ok": False, "error": "baza"})
        user = check_init_data(self.headers.get("X-Init-Data"))
        if not user or "id" not in user:
            return self._send(401, {"ok": False, "error": "auth"})
        since = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(time.time() - JOB_DAYS * 86400))
        try:
            rows = sb("GET", "jobs?created_at=gte.%s&select=*&order=created_at.desc&limit=100" % urllib.parse.quote(since)) or []
        except Exception as exc:
            print("jobs xato:", exc, flush=True)
            return self._send(502, {"ok": False, "error": "baza"})
        out = [{"id": j["id"], "trade": j["trade"], "qty": j["qty"], "region": j["region"], "city": j["city"],
                "when": j["when_text"], "note": j["note"], "phone": j["phone"], "telegram": j["telegram"],
                "author": j["author"], "date": str(j["created_at"])[:10], "mine": j["tg_id"] == user["id"]} for j in rows]
        self._send(200, {"ok": True, "jobs": out})

    def on_job(self, user, data):
        j = data.get("job")
        if not isinstance(j, dict) or not clean(j.get("trade"), 40) or not clean(j.get("phone"), 30):
            return self._send(400, {"ok": False, "error": "forma"})
        now = time.time()
        if now - _last_job.get(user["id"], 0) < JOB_RATE_SECONDS:
            return self._send(429, {"ok": False, "error": "tez-tez"})
        mine = sb("GET", "jobs?tg_id=eq.%d&select=id" % user["id"]) or []
        if len(mine) >= MAX_OPEN_JOBS:
            return self._send(409, {"ok": False, "error": "kop"})
        try:
            qty = max(1, min(50, int(clean(j.get("qty"), 3) or 1)))
        except ValueError:
            qty = 1
        author = clean(user.get("first_name"), 30)
        uname = user.get("username")
        sb("POST", "jobs", {"tg_id": user["id"], "author": author, "trade": clean(j.get("trade"), 40), "qty": qty,
                            "region": clean(j.get("region"), 40), "city": clean(j.get("city"), 40),
                            "when_text": clean(j.get("when"), 30), "note": clean(j.get("note"), 200),
                            "phone": clean(j.get("phone"), 30), "telegram": ("@" + uname) if uname else ""}, "return=minimal")
        _last_job[user["id"]] = now
        self._send(200, {"ok": True})

    def on_job_delete(self, user, data):
        jid = str(data.get("id") or "")
        if not UUID_RE.match(jid):
            return self._send(400, {"ok": False, "error": "forma"})
        sb("DELETE", "jobs?id=eq.%s&tg_id=eq.%d" % (jid, user["id"]))
        self._send(200, {"ok": True})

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

    # ---- Hamkor qurilish do'konlari (egasi Supabase'da qo'shadi) ----
    def get_stores(self):
        if not sb_on():
            return self._send(503, {"ok": False, "error": "baza"})
        user = check_init_data(self.headers.get("X-Init-Data"))
        if not user or "id" not in user:
            return self._send(401, {"ok": False, "error": "auth"})
        try:
            rows = sb("GET", "stores?select=*&order=sort.asc,name.asc&limit=100") or []
        except Exception as exc:
            print("stores xato:", exc, flush=True)
            return self._send(502, {"ok": False, "error": "baza"})
        out = [{"id": r["id"], "name": r["name"], "region": r.get("region", ""), "city": r.get("city", ""),
                "address": r.get("address", ""), "phone": r.get("phone", ""), "telegram": r.get("telegram", ""),
                "items": r.get("items") if isinstance(r.get("items"), list) else []} for r in rows]
        self._send(200, {"ok": True, "stores": out})

    # ---- Loyihalar (uy loyihalari, chizmalar, dizayn) ----
    def get_projects(self):
        if not sb_on():
            return self._send(503, {"ok": False, "error": "baza"})
        user = check_init_data(self.headers.get("X-Init-Data"))
        if not user or "id" not in user:
            return self._send(401, {"ok": False, "error": "auth"})
        try:
            rows = sb("GET", "projects?select=*&order=created_at.desc&limit=100") or []
            photos = sb("GET", "project_photos?select=project_id,idx,ts&order=idx.asc") or []
        except Exception as exc:
            print("projects xato:", exc, flush=True)
            return self._send(502, {"ok": False, "error": "baza"})
        ph = {}
        for x in photos:
            ph.setdefault(x["project_id"], []).append({"idx": x["idx"], "v": re.sub(r"\D", "", str(x.get("ts", "")))[:14]})
        out = [{"id": r["id"], "title": r["title"], "price": r["price"], "descr": r["descr"], "phone": r["phone"],
                "telegram": r["telegram"], "author": r["author"], "photos": ph.get(r["id"], []),
                "mine": r["tg_id"] == user["id"]} for r in rows]
        self._send(200, {"ok": True, "projects": out})

    def on_project(self, user, data):
        p = data.get("project")
        if not isinstance(p, dict) or not clean(p.get("title"), 60):
            return self._send(400, {"ok": False, "error": "forma"})
        # Telefon ixtiyoriy, lekin Telegram username bo'lmasa telefon shart
        if not clean(p.get("phone"), 30) and not user.get("username"):
            return self._send(400, {"ok": False, "error": "forma"})
        now = time.time()
        if now - _last_project.get(user["id"], 0) < 20:
            return self._send(429, {"ok": False, "error": "tez-tez"})
        mine = sb("GET", "projects?tg_id=eq.%d&select=id" % user["id"]) or []
        if len(mine) >= 10:
            return self._send(409, {"ok": False, "error": "kop"})
        uname = user.get("username")
        row = sb("POST", "projects", {"tg_id": user["id"], "author": clean(user.get("first_name"), 30),
                                      "title": clean(p.get("title"), 60), "price": clean(p.get("price"), 30),
                                      "descr": clean(p.get("descr"), 400), "phone": clean(p.get("phone"), 30),
                                      "telegram": ("@" + uname) if uname else ""}, "return=representation")
        _last_project[user["id"]] = now
        self._send(200, {"ok": True, "id": row[0]["id"] if row else None})

    def on_project_photo(self, user, data):
        pid = str(data.get("id") or "")
        idx = data.get("idx")
        img = data.get("data")
        if not UUID_RE.match(pid) or not isinstance(idx, int) or isinstance(idx, bool) or not 0 <= idx <= 5:
            return self._send(400, {"ok": False, "error": "forma"})
        if not sb("GET", "projects?id=eq.%s&tg_id=eq.%d&select=id" % (pid, user["id"])):
            return self._send(404, {"ok": False, "error": "yoq"})
        prefix = "data:image/jpeg;base64,"
        if not isinstance(img, str) or not img.startswith(prefix) or len(img) > MAX_PHOTO_DATA:
            return self._send(400, {"ok": False, "error": "rasm"})
        try:
            raw = base64.b64decode(img[len(prefix):], validate=True)
        except ValueError:
            return self._send(400, {"ok": False, "error": "rasm"})
        if raw[:3] != b"\xff\xd8\xff":
            return self._send(400, {"ok": False, "error": "rasm"})
        sb("POST", "project_photos?on_conflict=project_id,idx", {"project_id": pid, "idx": idx, "data": img[len(prefix):],
                                                               "ts": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())},
           "resolution=merge-duplicates,return=minimal")
        self._send(200, {"ok": True})

    def on_project_delete(self, user, data):
        pid = str(data.get("id") or "")
        if not UUID_RE.match(pid):
            return self._send(400, {"ok": False, "error": "forma"})
        sb("DELETE", "projects?id=eq.%s&tg_id=eq.%d" % (pid, user["id"]))
        self._send(200, {"ok": True})

    # ---- Usta chaqirish (mijoz buyurtmasi ustalarga Telegramda boradi) ----
    def on_order(self, user, data):
        o = data.get("order")
        if not isinstance(o, dict) or not clean(o.get("trade"), 40) or not clean(o.get("phone"), 30) or not clean(o.get("text"), 500):
            return self._send(400, {"ok": False, "error": "forma"})
        now = time.time()
        if now - _last_order.get(user["id"], 0) < 30:
            return self._send(429, {"ok": False, "error": "tez-tez"})
        uname = user.get("username")
        row = sb("POST", "orders", {"tg_id": user["id"], "author": clean(user.get("first_name"), 30),
                                    "trade": clean(o.get("trade"), 40), "region": clean(o.get("region"), 40),
                                    "city": clean(o.get("city"), 40), "text": clean(o.get("text"), 500),
                                    "when_text": clean(o.get("when"), 30), "phone": clean(o.get("phone"), 30),
                                    "telegram": ("@" + uname) if uname else ""}, "return=representation")
        _last_order[user["id"]] = now
        self._send(200, {"ok": True, "id": row[0]["id"] if row else None})

    def on_order_photo(self, user, data):
        oid = str(data.get("id") or "")
        idx = data.get("idx")
        img = data.get("data")
        if not UUID_RE.match(oid) or not isinstance(idx, int) or isinstance(idx, bool) or not 0 <= idx <= 2:
            return self._send(400, {"ok": False, "error": "forma"})
        if not sb("GET", "orders?id=eq.%s&tg_id=eq.%d&select=id" % (oid, user["id"])):
            return self._send(404, {"ok": False, "error": "yoq"})
        prefix = "data:image/jpeg;base64,"
        if not isinstance(img, str) or not img.startswith(prefix) or len(img) > MAX_PHOTO_DATA:
            return self._send(400, {"ok": False, "error": "rasm"})
        try:
            raw = base64.b64decode(img[len(prefix):], validate=True)
        except ValueError:
            return self._send(400, {"ok": False, "error": "rasm"})
        if raw[:3] != b"\xff\xd8\xff":
            return self._send(400, {"ok": False, "error": "rasm"})
        sb("POST", "order_photos?on_conflict=order_id,idx", {"order_id": oid, "idx": idx, "data": img[len(prefix):],
                                                           "ts": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())},
           "resolution=merge-duplicates,return=minimal")
        self._send(200, {"ok": True})

    def on_order_send(self, user, data):
        oid = str(data.get("id") or "")
        if not UUID_RE.match(oid):
            return self._send(400, {"ok": False, "error": "forma"})
        rows = sb("GET", "orders?id=eq.%s&tg_id=eq.%d&select=*" % (oid, user["id"]))
        if not rows:
            return self._send(404, {"ok": False, "error": "yoq"})
        o = rows[0]
        if o.get("sent"):
            return self._send(200, {"ok": True, "sent": 0})
        photos = sb("GET", "order_photos?order_id=eq.%s&select=idx,ts&order=idx.asc" % oid) or []
        urls = ["%s/ophoto/%s/%d?v=%s" % (PUBLIC_URL, oid, p["idx"], re.sub(r"\D", "", str(p.get("ts", "")))[:14]) for p in photos] if PUBLIC_URL else []
        ms = sb("GET", "masters?status=neq.rejected&trade=eq.%s&region=eq.%s&select=tg_id,city,status&limit=60" % (
            urllib.parse.quote(o["trade"]), urllib.parse.quote(o["region"]))) or []
        ms = [m for m in ms if m["tg_id"] != user["id"]]
        ms.sort(key=lambda m: (m["city"] != o["city"], m["status"] != "verified"))
        ms = ms[:10]
        text = "Yangi buyurtma\nKim kerak: %s\nJoy: %s, %s\nQachon: %s\n\n%s" % (
            o["trade"], o["city"], o["region"], o["when_text"] or "-", o["text"])
        markup = {"inline_keyboard": [[{"text": "✅ Qabul qilaman", "callback_data": "o:%s" % oid}]]}
        n = 0
        msgs = {}
        for m in ms:
            try:
                mid = self._push_order(m["tg_id"], text, urls, markup)
                if mid:
                    msgs[str(m["tg_id"])] = mid
                n += 1
            except Exception as exc:
                print("buyurtma yuborish xato:", exc, flush=True)
        try:
            send(ADMIN_CHAT_ID, "(Egaga nusxa, %d ta ustaga yuborildi)\n%s\nMijoz: %s %s %s" % (n, text, o["author"], o["phone"], o["telegram"]))
        except Exception as exc:
            print("nusxa xato:", exc, flush=True)
        sb("PATCH", "orders?id=eq.%s" % oid, {"sent": True, "msgs": msgs})
        self._send(200, {"ok": True, "sent": n})

    def _push_order(self, chat, text, urls, markup):
        if urls:
            p = {"chat_id": chat, "photo": urls[0], "caption": text[:1000], "reply_markup": markup}
            res = tg_call("sendPhoto", p)
            for u in urls[1:]:
                tg_call("sendPhoto", {"chat_id": chat, "photo": u})
        else:
            res = send(chat, text, markup)
        return ((res or {}).get("result") or {}).get("message_id")

    def on_bot_message(self, msg):
        """Botga /start yozgan odamga ilovani ochish tugmasi bilan salom."""
        chat = msg.get("chat") or {}
        text = str(msg.get("text") or "")
        if chat.get("type") != "private" or not text.startswith("/start"):
            return
        is_usta = text.strip().endswith("usta")
        hello = ("Assalomu alaykum! Bu uy ta‘miri ustalari va mijozlarni bog‘laydigan bepul ilova.\n\n"
                 + ("Usta bo‘lsangiz: ilovani oching, pastda «Profil» bo‘limiga kiring va «Siz ustamisiz? Ro‘yxatdan o‘ting» tugmasini bosing. Bu 1 daqiqa vaqt oladi, bepul va foizsiz.\n"
                    if is_usta else
                    "Usta kerakmi? Ilovani oching va «Usta chaqirish» tugmasini bosing.\nUstamisiz? «Profil» bo‘limida bepul ro‘yxatdan o‘ting.\n"))
        markup = {"inline_keyboard": [[{"text": "Ilovani ochish", "web_app": {"url": APP_URL}}]]}
        try:
            send(chat["id"], hello, markup)
        except Exception as exc:
            print("start javobi xato:", exc, flush=True)

    def accept_order(self, cq, oid):
        uid = (cq.get("from") or {}).get("id")
        m = sb("GET", "masters?tg_id=eq.%s&status=neq.rejected&select=name,phone,telegram,trade" % uid) if uid else []
        o = sb("GET", "orders?id=eq.%s&select=*" % oid) if UUID_RE.match(oid) else []
        if not m or not o:
            return tg_call("answerCallbackQuery", {"callback_query_id": cq["id"], "text": "Buyurtma topilmadi"})
        m, o = m[0], o[0]
        msg = cq.get("message") or {}
        chat = (msg.get("chat") or {}).get("id", uid)
        busy = {"inline_keyboard": [[{"text": "🚫 Buyurtma band qilindi", "callback_data": "n"}]]}
        # birinchi bosgan usta yutadi (bazada bitta so'rov bilan, poyga bo'lmaydi)
        won = sb("PATCH", "orders?id=eq.%s&accepted_by=is.null" % oid, {"accepted_by": uid}, "return=representation")
        if not won:
            tg_call("answerCallbackQuery", {"callback_query_id": cq["id"], "text": "Buyurtma band qilindi", "show_alert": True})
            if msg.get("message_id"):
                tg_call("editMessageReplyMarkup", {"chat_id": chat, "message_id": msg["message_id"], "reply_markup": busy})
            return
        tg_call("answerCallbackQuery", {"callback_query_id": cq["id"], "text": "Qabul qilindi"})
        send(uid, "Mijoz aloqasi:\n%s\nTelefon: %s %s\n\nTezroq qo‘ng‘iroq qiling." % (o["author"], o["phone"], o["telegram"]))
        try:
            send(o["tg_id"], "%s (%s) buyurtmangizni qabul qildi.\nTelefon: %s %s\nUsta sizga qo‘ng‘iroq qiladi." % (
                m["name"], m["trade"], m["phone"], m["telegram"]))
        except Exception as exc:
            print("mijozga xabar xato:", exc, flush=True)
        if msg.get("message_id"):
            tg_call("editMessageReplyMarkup", {"chat_id": chat, "message_id": msg["message_id"],
                                               "reply_markup": {"inline_keyboard": [[{"text": "✅ Qabul qildingiz", "callback_data": "n"}]]}})
        # qolgan ustalarda tugmani o'chiramiz
        for tid, mid in (won[0].get("msgs") or o.get("msgs") or {}).items():
            if str(tid) == str(uid):
                continue
            try:
                tg_call("editMessageReplyMarkup", {"chat_id": int(tid), "message_id": mid, "reply_markup": busy})
            except Exception as exc:
                print("band xabari xato:", exc, flush=True)

    # ---- Shikoyat: egasiga botda xabar ----
    def on_report(self, user, data):
        kind = data.get("kind")
        rid = str(data.get("id") or "")
        reason = clean(data.get("reason"), 40)
        if kind not in ("master", "job", "project") or not re.match(r"^[0-9a-zA-Z-]{1,40}$", rid) or not reason:
            return self._send(400, {"ok": False, "error": "forma"})
        if not (BOT_TOKEN and ADMIN_CHAT_ID):
            return self._send(503, {"ok": False, "error": "bot"})
        now = time.time()
        if now - _last_report.get(user["id"], 0) < 30:
            return self._send(429, {"ok": False, "error": "tez-tez"})
        try:
            markup = None
            if kind == "master":
                r = sb("GET", "masters?id=eq.%s&select=name,trade,city,phone,tg_id,status" % rid) if UUID_RE.match(rid) else []
                what = "Usta: %s, %s, %s, %s (tg id %s)" % (r[0]["name"], r[0]["trade"], r[0]["city"], r[0]["phone"], r[0]["tg_id"]) if r else ""
                if r:
                    markup = {"inline_keyboard": [[{"text": "❌ Ustani rad etish", "callback_data": "r:%s" % r[0]["tg_id"]}]]} if r[0]["status"] != "rejected" else None
            elif kind == "project":
                r = sb("GET", "projects?id=eq.%s&select=title,price,phone,tg_id" % rid) if UUID_RE.match(rid) else []
                what = "Loyiha: %s, %s, %s (tg id %s)" % (r[0]["title"], r[0]["price"], r[0]["phone"], r[0]["tg_id"]) if r else ""
            else:
                r = sb("GET", "jobs?id=eq.%s&select=trade,qty,city,phone,tg_id,note" % rid)
                what = "E'lon: %s x%s, %s, %s, \"%s\" (tg id %s)" % (r[0]["trade"], r[0]["qty"], r[0]["city"], r[0]["phone"], r[0]["note"] or "", r[0]["tg_id"]) if r else ""
            if not what:
                return self._send(404, {"ok": False, "error": "yoq"})
            uname = user.get("username")
            send(ADMIN_CHAT_ID, "Shikoyat\nSabab: %s\n%s\n\nShikoyatchi: %s%s (id %s)" % (
                reason, what, clean(user.get("first_name"), 40), " @" + uname if uname else "", user["id"]), markup)
        except Exception as exc:
            print("shikoyat xato:", exc, flush=True)
            return self._send(502, {"ok": False, "error": "baza"})
        _last_report[user["id"]] = now
        self._send(200, {"ok": True})

    # ---- Telegram tugmalari ----
    def on_telegram(self, update):
        got = self.headers.get("X-Telegram-Bot-Api-Secret-Token") or ""
        if not BOT_TOKEN or not hmac.compare_digest(got, webhook_secret()):
            return self._send(401, {"ok": False})
        self._send(200, {"ok": True})  # Telegram ga darrov javob beramiz
        cq = update.get("callback_query") if isinstance(update, dict) else None
        if not cq:
            msg = update.get("message") if isinstance(update, dict) else None
            if isinstance(msg, dict):
                self.on_bot_message(msg)
            return
        try:
            if str(cq.get("data") or "").startswith("o:") and sb_on():
                return self.accept_order(cq, str(cq["data"])[2:])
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

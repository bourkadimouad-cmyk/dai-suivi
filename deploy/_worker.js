// منصة تتبع الملفات — خادم Cloudflare Pages (advanced mode) مع قاعدة معطيات D1
// المعطيات تصل مشفرة من المتصفح (AES-GCM) ولا يمكن للخادم قراءتها.
const CHUNK = 900000;
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
let ready = false;
const SCHEMA = 1;
async function init(db) {
  if (ready) return;
  // التهيئة الكاملة (الجداول وحذف الأجهزة القديمة) مرة واحدة في اليوم، وليس عند كل تشغيل للخادم. غيّر SCHEMA عند تعديل الجداول
  const mark = SCHEMA + ":" + new Date().toISOString().slice(0, 10);
  try { const m = await db.prepare("SELECT v FROM tfacfg WHERE k='init'").first(); if (m && m.v === mark) { ready = true; return; } } catch (e) {}
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, ver INTEGER NOT NULL, parts INTEGER NOT NULL, t INTEGER)"),
    db.prepare("CREATE TABLE IF NOT EXISTS devices (id TEXT PRIMARY KEY, h TEXT UNIQUE NOT NULL, name TEXT, t INTEGER, last INTEGER)"),
    db.prepare("CREATE TABLE IF NOT EXISTS dcodes (h TEXT PRIMARY KEY, exp INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS dfail (ip TEXT PRIMARY KEY, n INTEGER, t INTEGER)"),
    db.prepare("CREATE TABLE IF NOT EXISTS bkm (k TEXT PRIMARY KEY, t INTEGER, ok INTEGER, err TEXT)"),
    db.prepare("CREATE TABLE IF NOT EXISTS chunks (k TEXT NOT NULL, i INTEGER NOT NULL, v TEXT NOT NULL, PRIMARY KEY (k, i))"),
    db.prepare("CREATE TABLE IF NOT EXISTS slog (t INTEGER, dev TEXT, ip TEXT, act TEXT)"),
    db.prepare("CREATE TABLE IF NOT EXISTS tfa (acc TEXT PRIMARY KEY, sec TEXT, pend TEXT, bk TEXT, last INTEGER, t INTEGER)"),
    db.prepare("CREATE TABLE IF NOT EXISTS tfas (dev TEXT PRIMARY KEY, acc TEXT, exp INTEGER)"),
    db.prepare("CREATE TABLE IF NOT EXISTS tfacfg (k TEXT PRIMARY KEY, v TEXT)"),
  ]);
  for (const q of ["ALTER TABLE devices ADD COLUMN adm INTEGER DEFAULT 0", "ALTER TABLE dcodes ADD COLUMN adm INTEGER DEFAULT 0", "ALTER TABLE tfa ADD COLUMN req INTEGER DEFAULT 0"]) { try { await db.prepare(q).run(); } catch (e) {} }
  // جهاز مسؤول واحد على الأقل: الأقدم إن لم يوجد
  await db.prepare("UPDATE devices SET adm=1 WHERE id=(SELECT id FROM devices ORDER BY t LIMIT 1) AND NOT EXISTS (SELECT 1 FROM devices WHERE adm=1)").run();
  // حذف الأجهزة غير المستعملة منذ 90 يوماً (ما عدا المسؤولة)
  { const old = Date.now() - 90 * 864e5; for (const t of ["tfas", "psubs"]) { try { await db.prepare("DELETE FROM " + t + " WHERE dev IN (SELECT id FROM devices WHERE COALESCE(last,t)<? AND id<>(SELECT id FROM devices ORDER BY COALESCE(last,t) DESC LIMIT 1))").bind(old).run(); } catch (e) {} }
    try { await db.prepare("DELETE FROM devices WHERE COALESCE(last,t)<? AND id<>(SELECT id FROM devices ORDER BY COALESCE(last,t) DESC LIMIT 1)").bind(old).run(); } catch (e) {} }
  await db.prepare("INSERT INTO tfacfg (k,v) VALUES ('init',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(mark).run();
  ready = true;
}
async function read(db, k) {
  const [mr, rows] = await db.batch([db.prepare("SELECT ver, parts FROM meta WHERE k=?").bind(k), db.prepare("SELECT v FROM chunks WHERE k=? ORDER BY i").bind(k)]);
  const m = (mr.results || [])[0];
  if (!m) return null;
  return { ver: m.ver, v: (rows.results || []).map(r => r.v).join("") };
}
async function write(db, k, text, base) {
  const m = await db.prepare("SELECT ver FROM meta WHERE k=?").bind(k).first();
  const cur = m ? m.ver : 0;
  if (base !== undefined && base !== null && base !== cur) return { conflict: true, ver: cur };
  const parts = [];
  for (let i = 0; i < text.length; i += CHUNK) parts.push(text.slice(i, i + CHUNK));
  if (!parts.length) parts.push("");
  const ver = cur + 1;
  const st = [db.prepare("DELETE FROM chunks WHERE k=?").bind(k)];
  parts.forEach((p, i) => st.push(db.prepare("INSERT INTO chunks (k,i,v) VALUES (?,?,?)").bind(k, i, p)));
  st.push(db.prepare("INSERT INTO meta (k,ver,parts,t) VALUES (?,?,?,?) ON CONFLICT(k) DO UPDATE SET ver=excluded.ver, parts=excluded.parts, t=excluded.t").bind(k, ver, parts.length, Date.now()));
  await db.batch(st);
  return { ver };
}
// سجل الخادم للعمليات الحساسة (لا يمكن للواجهة تعديله)
async function slog(db, dev, req, act) { try { await db.batch([db.prepare("INSERT INTO slog (t,dev,ip,act) VALUES (?,?,?,?)").bind(Date.now(), dev ? dev.id + " " + (dev.name || "") : "-", req.headers.get("cf-connecting-ip") || "", String(act).slice(0, 200)), db.prepare("DELETE FROM slog WHERE t<?").bind(Date.now() - 365 * 864e5)]); } catch (e) {} }
// لقطة يومية لكل مفتاح dt_* قبل الكتابة فوقه (حماية من المسح أو الكتابة الخاطئة) — تُحفظ آخر 14 لقطة
async function snap(db, k) {
  if (!/^dt_/.test(k)) return;
  const last = await db.prepare("SELECT MAX(t) t FROM meta WHERE k LIKE ?").bind("h:" + k + ":%").first();
  if (last && last.t && Date.now() - last.t < 864e5) return;
  const cur = await read(db, k); if (!cur || !cur.v) return;
  await write(db, "h:" + k + ":" + Date.now(), cur.v);
  const old = (await db.prepare("SELECT k FROM meta WHERE k LIKE ? ORDER BY t DESC LIMIT -1 OFFSET 14").bind("h:" + k + ":%").all()).results || [];
  for (const o of old) await db.batch([db.prepare("DELETE FROM chunks WHERE k=?").bind(o.k), db.prepare("DELETE FROM meta WHERE k=?").bind(o.k)]);
}
const SECH = { "strict-transport-security": "max-age=31536000; includeSubDomains", "x-frame-options": "DENY", "content-security-policy": "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; media-src 'self' data: blob:; frame-src 'self' blob:; manifest-src 'self'; frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'; script-src 'self' blob:; worker-src 'self' blob:; connect-src 'self' data: blob:", "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=()", "cross-origin-opener-policy": "same-origin", "x-content-type-options": "nosniff", "referrer-policy": "strict-origin-when-cross-origin" };
const dayOf = t => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Casablanca", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(t));
function accessIat(req) {
  const j = req.headers.get("cf-access-jwt-assertion"); if (!j) return null;
  try { const b = j.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"); return JSON.parse(atob(b + "===".slice((b.length + 3) % 4))).iat || null; } catch (e) { return null; }
}
const sha = async t => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, "0")).join("");
/* ---------- التحقق بخطوتين (TOTP) ---------- */
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const b32d = s => { let bits = "", o = []; for (const c of s.replace(/=+$/, "")) bits += B32.indexOf(c).toString(2).padStart(5, "0"); for (let i = 0; i + 8 <= bits.length; i += 8) o.push(parseInt(bits.slice(i, i + 8), 2)); return new Uint8Array(o); };
async function hotp(sec, ctr) { const k = await crypto.subtle.importKey("raw", b32d(sec), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]); const b = new ArrayBuffer(8), v = new DataView(b); v.setUint32(0, Math.floor(ctr / 2 ** 32)); v.setUint32(4, ctr >>> 0); const h = new Uint8Array(await crypto.subtle.sign("HMAC", k, b)), o = h[19] & 15; return String((((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1e6).padStart(6, "0"); }
async function totpOk(sec, code, last) { const st = Math.floor(Date.now() / 30000); for (const d of [0, -1, 1]) { if (st + d <= (last || 0)) continue; if (await hotp(sec, st + d) === code) return st + d; } return 0; }
async function tfaCfg(db) { const r = await db.prepare("SELECT v FROM tfacfg WHERE k='cfg'").first(); try { return r ? JSON.parse(r.v) : { on: 0, hours: 24 }; } catch (e) { return { on: 0, hours: 24 }; } }
async function tfaSess(db, dev) { if (!dev) return null; return await db.prepare("SELECT acc, exp FROM tfas WHERE dev=? AND exp>?").bind(dev.id, Date.now()).first(); }
const rnd = (n, A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789") => [...crypto.getRandomValues(new Uint8Array(n))].map(v => A[v % A.length]).join("");
async function devOf(db, req) { const t = req.headers.get("x-dev"); if (!t || t.length > 200) return null; return await db.prepare("SELECT id, name, adm FROM devices WHERE h=?").bind(await sha(t)).first(); }

// ---- Web Push (VAPID, بلا محتوى مشفر: المتصفح يجلب نص الإشعار من /api/push/msg) ----
const PB64 = u => { let s = ""; const a = new Uint8Array(u); for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
async function pushInit(db) {
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS vapid (id INTEGER PRIMARY KEY, pub TEXT, priv TEXT)"),
    db.prepare("CREATE TABLE IF NOT EXISTS psubs (ep TEXT PRIMARY KEY, sub TEXT, dev TEXT, msg TEXT, t INTEGER)"),
    db.prepare("CREATE TABLE IF NOT EXISTS pplan (id TEXT PRIMARY KEY, at INTEGER, title TEXT, body TEXT, sent INTEGER DEFAULT 0)"),
  ]);
  try { await db.prepare("ALTER TABLE pplan ADD COLUMN dev TEXT").run(); } catch (e) {}
}
async function vapidKeys(db) {
  let r = await db.prepare("SELECT pub, priv FROM vapid WHERE id=1").first();
  if (!r) {
    const k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const pub = PB64(await crypto.subtle.exportKey("raw", k.publicKey)), priv = JSON.stringify(await crypto.subtle.exportKey("jwk", k.privateKey));
    await db.prepare("INSERT OR IGNORE INTO vapid (id,pub,priv) VALUES (1,?,?)").bind(pub, priv).run();
    r = await db.prepare("SELECT pub, priv FROM vapid WHERE id=1").first();
  }
  return r;
}
async function pushOne(db, sub, msg) {
  const v = await vapidKeys(db), ep = sub.endpoint, aud = new URL(ep).origin;
  const key = await crypto.subtle.importKey("jwk", JSON.parse(v.priv), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const enc = o => PB64(new TextEncoder().encode(JSON.stringify(o)));
  const unsigned = enc({ typ: "JWT", alg: "ES256" }) + "." + enc({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: "mailto:" + ["bourkadimouad", "gmail.com"].join(String.fromCharCode(64)) });
  const sig = PB64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(unsigned)));
  await db.prepare("UPDATE psubs SET msg=?, t=? WHERE ep=?").bind(JSON.stringify(msg), Date.now(), ep).run();
  const r = await fetch(ep, { method: "POST", headers: { "authorization": `vapid t=${unsigned}.${sig}, k=${v.pub}`, "ttl": "86400", "urgency": "high", "content-length": "0" } });
  if (r.status === 404 || r.status === 410) await db.prepare("DELETE FROM psubs WHERE ep=?").bind(ep).run();
  return r.status;
}
// إنذار أمني: إشعار لكل الأجهزة
async function pushAdm(db, ctx, body) { const run = (async () => { try { await pushInit(db); const r = await db.prepare("SELECT sub FROM psubs").all(); for (const x of r.results || []) { try { await pushOne(db, JSON.parse(x.sub), { title: "تنبيه أمني – منصة تتبع الملفات", body, tag: "sec" + Date.now() }); } catch (e) {} } } catch (e) {} })(); if (ctx && ctx.waitUntil) ctx.waitUntil(run); else await run; }
async function pushAll(db, msg, dev) {
  const subs = (dev ? await db.prepare("SELECT sub FROM psubs WHERE dev=?").bind(dev).all() : await db.prepare("SELECT sub FROM psubs").all()).results || [];
  const out = []; for (const s of subs) { try { out.push(await pushOne(db, JSON.parse(s.sub), msg)) } catch (e) { out.push("err") } }
  return out;
}
async function pushDue(db) {
  await pushInit(db);
  const now = Date.now();
  const due = (await db.prepare("SELECT id, title, body, dev FROM pplan WHERE sent=0 AND at<=? AND at>? ORDER BY at").bind(now, now - 6 * 3600e3).all()).results || [];
  await db.prepare("UPDATE pplan SET sent=1 WHERE sent=0 AND at<=?").bind(now).run();
  if (!due.length) return { due: 0 };
  const by = {}; due.forEach(d => (by[d.dev || ""] = by[d.dev || ""] || []).push(d));
  const res = [];
  for (const [dev, L] of Object.entries(by)) {
    if (!dev) continue;
    const msg = L.length === 1 ? { title: L[0].title, body: L[0].body, tag: L[0].id } : { title: "منصة تتبع الملفات", body: L.map(d => d.body).join("\n"), tag: "multi" + now };
    res.push(...await pushAll(db, msg, dev));
  }
  return { due: due.length, res };
}

// ---- النسخة الاحتياطية الأسبوعية عبر البريد (Resend) — ترسل المعطيات كما هي مشفرة ----
const BK_DAYS = 7, BK_DEF = ["bourkadimouad", "gmail.com"].join(String.fromCharCode(64));
const b64u8 = u => { let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
async function bkState(db) { return await db.prepare("SELECT t, ok, err FROM bkm WHERE k='mail'").first(); }
async function bkSend(env, force) {
  const db = env.DB; if (!env.RESEND_KEY) return { error: "no-key" };
  const st = await bkState(db), now = Date.now();
  if (!force && st && st.t && now - st.t < BK_DAYS * 864e5) return { skipped: true };
  await db.prepare("INSERT INTO bkm (k,t,ok,err) VALUES ('mail',?,0,'sending') ON CONFLICT(k) DO UPDATE SET t=excluded.t, ok=0, err='sending'").bind(now).run();
  try {
    const keys = (await db.prepare("SELECT k FROM meta WHERE k LIKE 'dt_%'").all()).results || [];
    const rows = {}; for (const r of keys) { const v = await read(db, r.k); if (v) rows[r.k] = v.v; }
    const day = dayOf(now), body = JSON.stringify({ kind: "dai-suivi-server-backup", v: 1, t: new Date(now).toISOString(), rows });
    const res = await fetch("https://api.resend.com/emails", { method: "POST", headers: { "authorization": "Bearer " + env.RESEND_KEY, "content-type": "application/json" },
      body: JSON.stringify({ from: "منصة تتبع الملفات <onboarding@resend.dev>", to: [env.BK_TO || BK_DEF], subject: "النسخة الاحتياطية الأسبوعية - منصة تتبع الملفات - " + day,
        html: '<div dir="rtl" style="font-family:Arial;font-size:15px;line-height:1.8">السلام عليكم،<br>تجدون رفقته النسخة الاحتياطية الأسبوعية لمعطيات منصة تتبع الملفات بتاريخ ' + day + '.<br>النسخة مشفرة، ولا يمكن استرجاعها إلا من المنصة (الإعدادات ← استرجاع نسخة) بكلمة مرور الحساب.<br>احتفظوا بهذا البريد ولا تعيدوا توجيهه.</div>',
        attachments: [{ filename: "dai-suivi-backup-" + day + ".json", content: b64u8(new TextEncoder().encode(body)) }] }) });
    if (!res.ok) { const e = (await res.text()).slice(0, 300); await db.prepare("UPDATE bkm SET ok=0, err=?, t=? WHERE k='mail'").bind(e, (st && st.t) || 0).run(); return { error: "resend", status: res.status, detail: e }; }
    await db.prepare("UPDATE bkm SET ok=1, err=NULL WHERE k='mail'").run(); return { sent: true, size: body.length };
  } catch (e) { await db.prepare("UPDATE bkm SET ok=0, err=?, t=? WHERE k='mail'").bind(String(e).slice(0, 300), (st && st.t) || 0).run(); return { error: "fail" }; }
}
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) {const r=await env.ASSETS.fetch(req);const h=new Headers(r.headers);for(const [a,b] of Object.entries(SECH))h.set(a,b);h.delete("access-control-allow-origin");h.set("cross-origin-resource-policy","same-origin");if(url.pathname.startsWith("/a/")&&r.ok)h.set("cache-control","public, max-age=31536000, immutable");return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h})}
    if (!env.DB) return J({ error: "no-db" }, 503);
    // طبقة حماية إضافية: عند تفعيل Cloudflare Access يجب أن يمر الطلب عبره
    if (env.REQUIRE_ACCESS === "1" && !req.headers.get("cf-access-jwt-assertion")) return J({ error: "forbidden" }, 403);
    const same = req.headers.get("origin");
    if (same && same !== url.origin) return J({ error: "origin" }, 403);
    await init(env.DB);
    const p = url.pathname.slice(5).split("/").map(decodeURIComponent);
    try {
      const [dev, cfg] = await Promise.all([devOf(env.DB, req), tfaCfg(env.DB)]);
      const ses = await tfaSess(env.DB, dev);
      // عند تفعيل التحقق بخطوتين: لا معطيات بدون جلسة صالحة (باستثناء ما يلزم لشاشة الدخول)
      const open = p[0] === "ping" || p[0] === "tfa" || (p[0] === "dev" && p[1] === "activate") || (p[0] === "push" && p[1] === "msg") || (p[0] === "kv" && p[1] === "dt_sec" && req.method === "GET");
      if (cfg.on && dev && !ses && !open) return J({ error: "tfa" }, 401);
      if (p[0] === "tfa") {
        if (!dev) return J({ error: "device" }, 401);
        const ACC = /^[\w-]{1,40}$/;
        // إدارة: عند التفعيل يلزم جلسة حساب الكتابة أو صاحب الحساب؛ قبل التفعيل يكفي جهاز مسؤول أو صاحب الحساب
        // تفعيل ذاتي عند الدخول: حساب غير مفعّل، والتحقق مفروض على الجميع أو مطلوب لهذا الحساب
        const fresh = async acc => { const a = await env.DB.prepare("SELECT sec, req FROM tfa WHERE acc=?").bind(acc).first(); return (!a || !a.sec) && (!!cfg.on || !!(a && a.req)); };
        const may = acc => cfg.on ? !!ses && (ses.acc === "sec" || ses.acc === acc) : true;
        if (!p[1] && req.method === "GET") { const r = await env.DB.prepare("SELECT acc, sec, req FROM tfa").all(); const o = {}, rq = {}; (r.results || []).forEach(x => { o[x.acc] = !!x.sec; rq[x.acc] = !!x.req; }); return J({ on: !!cfg.on, hours: cfg.hours || 24, acc: o, req: rq, sess: ses || null, adm: !!dev.adm }); }
        if (p[1] === "verify" && req.method === "POST") {
          const ip = req.headers.get("cf-connecting-ip") || "x", now = Date.now();
          const f = await env.DB.prepare("SELECT n, t FROM dfail WHERE ip=?").bind("t:" + ip).first();
          if (f && f.n >= 6 && now - f.t < 15 * 60000) return J({ error: "locked" }, 429);
          const b = await req.json().catch(() => ({})), acc = String(b.acc || ""), code = String(b.code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
          const a = ACC.test(acc) ? await env.DB.prepare("SELECT sec, bk, last FROM tfa WHERE acc=?").bind(acc).first() : null;
          if (!a || !a.sec) return J({ error: "notset" }, 403);
          let ok = false, how = "";
          if (/^\d{6}$/.test(code)) { const st = await totpOk(a.sec, code, a.last); if (st) { ok = true; how = "تطبيق"; await env.DB.prepare("UPDATE tfa SET last=? WHERE acc=?").bind(st, acc).run(); } }
          else if (code.length === 10) { const L = JSON.parse(a.bk || "[]"), h = await sha(code), i = L.indexOf(h); if (i >= 0) { L.splice(i, 1); ok = true; how = "رمز احتياطي (متبقٍّ " + L.length + ")"; await env.DB.prepare("UPDATE tfa SET bk=? WHERE acc=?").bind(JSON.stringify(L), acc).run(); } }
          if (!ok) { await env.DB.prepare("INSERT INTO dfail (ip,n,t) VALUES (?,1,?) ON CONFLICT(ip) DO UPDATE SET n=CASE WHEN ?-t>900000 THEN 1 ELSE n+1 END, t=?").bind("t:" + ip, now, now, now).run(); await slog(env.DB, dev, req, "رمز تحقق خاطئ لحساب " + acc); if ((f && now - f.t < 900000 ? f.n + 1 : 1) === 3) await pushAdm(env.DB, ctx, "3 رموز تحقق خاطئة متتالية لحساب " + acc + " من الجهاز «" + (dev.name || dev.id) + "»."); return J({ error: "code" }, 403); }
          await env.DB.prepare("DELETE FROM dfail WHERE ip=?").bind("t:" + ip).run();
          const exp = now + Math.min(Math.max(+cfg.hours || 24, 1), 720) * 3600000;
          await env.DB.prepare("INSERT INTO tfas (dev,acc,exp) VALUES (?,?,?) ON CONFLICT(dev) DO UPDATE SET acc=excluded.acc, exp=excluded.exp").bind(dev.id, acc, exp).run();
          await slog(env.DB, dev, req, "دخول بالتحقق بخطوتين: " + acc + " (" + how + ")");
          return J({ ok: 1, exp });
        }
        if (p[1] === "out" && req.method === "POST") { await env.DB.prepare("DELETE FROM tfas WHERE dev=?").bind(dev.id).run(); return J({ ok: 1 }); }
        if (p[1] === "setup" && req.method === "POST") {
          const b = await req.json().catch(() => ({})), acc = String(b.acc || ""); if (!ACC.test(acc)) return J({ error: "acc" }, 400); if (!may(acc) && !(b.login && await fresh(acc))) return J({ error: "admin" }, 403);
          const sec = rnd(32, B32);
          await env.DB.prepare("INSERT INTO tfa (acc,pend,t) VALUES (?,?,?) ON CONFLICT(acc) DO UPDATE SET pend=excluded.pend").bind(acc, sec, Date.now()).run();
          return J({ secret: sec });
        }
        if (p[1] === "confirm" && req.method === "POST") {
          const b = await req.json().catch(() => ({})), acc = String(b.acc || ""); if (!ACC.test(acc)) return J({ error: "acc" }, 400); const first = b.login && await fresh(acc); if (!may(acc) && !first) return J({ error: "admin" }, 403);
          const a = await env.DB.prepare("SELECT pend FROM tfa WHERE acc=?").bind(acc).first(); if (!a || !a.pend) return J({ error: "pend" }, 400);
          const st = await totpOk(a.pend, String(b.code || "").replace(/\D/g, ""), 0); if (!st) return J({ error: "code" }, 403);
          const codes = Array.from({ length: 8 }, () => rnd(10)), hs = []; for (const c of codes) hs.push(await sha(c));
          await env.DB.prepare("UPDATE tfa SET sec=pend, pend=NULL, bk=?, last=?, t=? WHERE acc=?").bind(JSON.stringify(hs), st, Date.now(), acc).run();
          await env.DB.prepare("DELETE FROM tfas WHERE acc=? AND dev<>?").bind(acc, dev.id).run();
          if (first) await env.DB.prepare("INSERT INTO tfas (dev,acc,exp) VALUES (?,?,?) ON CONFLICT(dev) DO UPDATE SET acc=excluded.acc, exp=excluded.exp").bind(dev.id, acc, Date.now() + Math.min(Math.max(+cfg.hours || 24, 1), 720) * 3600000).run();
          await slog(env.DB, dev, req, (first ? "تفعيل ذاتي عند أول دخول: " : "تفعيل/إعادة تعيين التحقق بخطوتين لحساب ") + acc);
          return J({ ok: 1, backup: codes.map(c => c.slice(0, 5) + "-" + c.slice(5)) });
        }
        if (p[1] === "acc" && p[2] && req.method === "DELETE") {
          const acc = p[2]; if (!ACC.test(acc)) return J({ error: "acc" }, 400); if (!may(acc) || (cfg.on && ses.acc !== "sec")) return J({ error: "admin" }, 403);
          await env.DB.batch([env.DB.prepare("DELETE FROM tfa WHERE acc=?").bind(acc), env.DB.prepare("DELETE FROM tfas WHERE acc=?").bind(acc)]);
          await slog(env.DB, dev, req, "إلغاء التحقق بخطوتين لحساب " + acc); await pushAdm(env.DB, ctx, "تم إلغاء التحقق بخطوتين لحساب " + acc + " من الجهاز «" + (dev.name || dev.id) + "»."); return J({ ok: 1 });
        }
        if (p[1] === "req" && req.method === "POST") {
          if (cfg.on && !(ses && ses.acc === "sec")) return J({ error: "admin" }, 403);
          const b = await req.json().catch(() => ({})), acc = String(b.acc || ""), v = b.req ? 1 : 0; if (!ACC.test(acc)) return J({ error: "acc" }, 400);
          await env.DB.prepare("INSERT INTO tfa (acc,req,t) VALUES (?,?,?) ON CONFLICT(acc) DO UPDATE SET req=excluded.req").bind(acc, v, Date.now()).run();
          await slog(env.DB, dev, req, (v ? "طلب تفعيل" : "إلغاء طلب تفعيل") + " التحقق بخطوتين لحساب " + acc); return J({ ok: 1 });
        }
        if (p[1] === "cfg" && req.method === "PUT") {
          if (cfg.on && !(ses && ses.acc === "sec")) return J({ error: "admin" }, 403);
          const b = await req.json().catch(() => ({})), on = b.on ? 1 : 0, hours = Math.min(Math.max(Math.round(+b.hours || 24), 1), 720);
          if (on) { const s = await env.DB.prepare("SELECT sec FROM tfa WHERE acc='sec'").first(); if (!s || !s.sec) return J({ error: "secfirst" }, 400); }
          await env.DB.prepare("INSERT INTO tfacfg (k,v) VALUES ('cfg',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(JSON.stringify({ on, hours })).run();
          await slog(env.DB, dev, req, (on ? "تفعيل" : "إيقاف") + " التحقق بخطوتين (مدة الصلاحية " + hours + " ساعة)"); if (cfg.on && !on) await pushAdm(env.DB, ctx, "تم إيقاف فرض التحقق بخطوتين من الجهاز «" + (dev.name || dev.id) + "»."); return J({ ok: 1, on, hours });
        }
        return J({ error: "nf" }, 404);
      }
      if (p[0] === "push") {
        await pushInit(env.DB);
        if (p[1] === "msg") { const ep = url.searchParams.get("ep") || ""; const r = await env.DB.prepare("SELECT msg FROM psubs WHERE ep=?").bind(ep).first(); return J(r && r.msg ? JSON.parse(r.msg) : { title: "منصة تتبع الملفات", body: "لديك تنبيه جديد" }); }
        if (!dev) return J({ error: "device" }, 401);
        if (p[1] === "run" && req.method === "POST") return J(await pushDue(env.DB));
        if (p[1] === "key") return J({ pub: (await vapidKeys(env.DB)).pub });
        if (p[1] === "sub" && req.method === "POST") { const b = await req.json(); if (!b.sub || !b.sub.endpoint || String(b.sub.endpoint).length > 800) return J({ error: "sub" }, 400);
          await env.DB.prepare("INSERT INTO psubs (ep,sub,dev,t) VALUES (?,?,?,?) ON CONFLICT(ep) DO UPDATE SET sub=excluded.sub, dev=excluded.dev").bind(b.sub.endpoint, JSON.stringify(b.sub), dev.id, Date.now()).run(); return J({ ok: 1 }); }
        if (p[1] === "sub" && req.method === "DELETE") { const b = await req.json(); await env.DB.prepare("DELETE FROM psubs WHERE ep=?").bind(String(b.ep || "")).run(); return J({ ok: 1 }); }
        if (p[1] === "plan" && req.method === "PUT") { const b = await req.json(); const it = (b.items || []).filter(x => x && x.id && x.at).slice(0, 300);
          const st = [env.DB.prepare("DELETE FROM pplan WHERE sent=0 AND (dev=? OR dev IS NULL)").bind(dev.id)]; it.forEach(x => st.push(env.DB.prepare("INSERT OR IGNORE INTO pplan (id,at,title,body,sent,dev) VALUES (?,?,?,?,0,?)").bind(dev.id + ":" + String(x.id).slice(0, 80), +x.at, String(x.title || "").slice(0, 120), String(x.body || "").slice(0, 300), dev.id)));
          st.push(env.DB.prepare("DELETE FROM pplan WHERE sent=1 AND at<?").bind(Date.now() - 40 * 864e5)); await env.DB.batch(st); return J({ ok: it.length }); }
        if (p[1] === "test" && req.method === "POST") return J({ res: await pushAll(env.DB, { title: "منصة تتبع الملفات", body: "إشعار تجريبي من الخادم: الإشعارات تعمل حتى والمنصة مغلقة", tag: "test" + Date.now() }, dev.id) });
      }
      if (p[0] === "bk") {
        if (!dev) return J({ error: "device" }, 401);
        if (req.method === "GET") { const st = await bkState(env.DB); return J({ configured: !!env.RESEND_KEY, last: st && st.ok ? st.t : null, err: st && !st.ok ? st.err : null }); }
        if (req.method === "POST") { await slog(env.DB, dev, req, "إرسال نسخة احتياطية بالبريد"); return J(await bkSend(env, true)); }
      }
      if (p[0] === "ping") {
        if (dev && env.RESEND_KEY && ctx && ctx.waitUntil) ctx.waitUntil(bkSend(env, false).catch(() => {}));
        const n = await env.DB.prepare("SELECT COUNT(*) c FROM devices").first();
        if (dev) await env.DB.prepare("UPDATE devices SET last=? WHERE id=?").bind(Date.now(), dev.id).run();
        return J({ ok: 1, trusted: !!dev, first: !n.c });
      }
      if (p[0] === "dev" && p[1] === "activate" && req.method === "POST") {
        const ip = req.headers.get("cf-connecting-ip") || "x", now = Date.now();
        const f = await env.DB.prepare("SELECT n, t FROM dfail WHERE ip=?").bind(ip).first();
        if (f && f.n >= 8 && now - f.t < 30 * 60000) return J({ error: "locked" }, 429);
        const b = await req.json().catch(() => ({}));
        const name = String(b.name || "جهاز").slice(0, 60);
        const n = await env.DB.prepare("SELECT COUNT(*) c FROM devices").first();
        let ok = !n.c, adm = ok ? 1 : 0;
        if (!ok) {
          const ch = await sha(String(b.code || "").toUpperCase().replace(/[^A-Z0-9]/g, ""));
          const c = await env.DB.prepare("SELECT exp, adm FROM dcodes WHERE h=?").bind(ch).first();
          if (c && c.exp > now) { ok = true; adm = c.adm ? 1 : 0; await env.DB.prepare("DELETE FROM dcodes WHERE h=?").bind(ch).run(); }
        }
        if (!ok) { await env.DB.prepare("INSERT INTO dfail (ip,n,t) VALUES (?,1,?) ON CONFLICT(ip) DO UPDATE SET n=CASE WHEN ?-t>1800000 THEN 1 ELSE n+1 END, t=?").bind(ip, now, now, now).run(); return J({ error: "code" }, 403); }
        await env.DB.prepare("DELETE FROM dfail WHERE ip=?").bind(ip).run();
        const tok = rnd(40, "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"), id = rnd(10);
        await env.DB.prepare("INSERT INTO devices (id,h,name,t,last,adm) VALUES (?,?,?,?,?,?)").bind(id, await sha(tok), name, now, now, adm).run();
        await slog(env.DB, { id, name }, req, "تفعيل جهاز جديد");
        if (n.c) await pushAdm(env.DB, ctx, "تم تفعيل جهاز جديد: " + name + ". إذا لم تكن أنت، احذفه فوراً من الإعدادات.");
        return J({ token: tok, id });
      }
      if (!dev) return J({ error: "device" }, 401);
      if (p[0] === "dev") {
        // إدارة الأجهزة لحساب الكتابة فقط: يتحقق منها الخادم عند فرض التحقق بخطوتين
        const secOnly = cfg.on && !(ses && ses.acc === "sec");
        if (p[1] === "code" && req.method === "POST") {
          if (secOnly) return J({ error: "sec" }, 403);
          const ca = 0;
          const code = rnd(8), exp = Date.now() + 15 * 60000; await slog(env.DB, dev, req, "إنشاء رمز تفعيل جهاز");
          await env.DB.batch([env.DB.prepare("DELETE FROM dcodes WHERE exp<?").bind(Date.now()), env.DB.prepare("INSERT INTO dcodes (h,exp,adm) VALUES (?,?,?)").bind(await sha(code), exp, ca)]);
          return J({ code: code.slice(0, 4) + "-" + code.slice(4), exp });
        }
        if (!p[1] && req.method === "GET") { const r = await env.DB.prepare("SELECT id, name, t, last, adm FROM devices ORDER BY t").all(); return J({ me: dev.id, adm: true, list: r.results || [] }); }
        if (p[1] === "log" && req.method === "GET") { const r = await env.DB.prepare("SELECT t, dev, ip, act FROM slog ORDER BY t DESC LIMIT 200").all(); return J({ list: r.results || [] }); }
        if (p[1] && req.method === "DELETE") { if (secOnly) return J({ error: "sec" }, 403); if (p[1] === dev.id) return J({ error: "self" }, 400); await slog(env.DB, dev, req, "حذف جهاز " + p[1]); await pushAdm(env.DB, ctx, "تم حذف جهاز موثوق من الجهاز «" + (dev.name || dev.id) + "»."); await env.DB.prepare("DELETE FROM devices WHERE id=?").bind(p[1]).run(); return J({ ok: 1 }); }
      }
      if (p[0] === "ver" && req.method === "GET") {
        const r = await env.DB.prepare("SELECT k, ver FROM meta WHERE k NOT LIKE 'f:%' AND k NOT LIKE 'h:%'").all();
        const o = {}; (r.results || []).forEach(x => o[x.k] = x.ver); return J(o);
      }
      if (p[0] === "kv" && p[1]) {
        const k = p[1];
        if (!/^[\w:.\-]{1,120}$/.test(k)) return J({ error: "key" }, 400);
        if (req.method === "GET") { const r = await read(env.DB, k); return J(r || { ver: 0, v: null }); }
        if (req.method === "PUT") {
          const body = await req.json();
          if (typeof body.v !== "string" || body.v.length > 60000000) return J({ error: "body" }, 400);
          if (/^h:/.test(k)) return J({ error: "key" }, 403);
          if (k === "dt_sec") { let o; try { o = JSON.parse(body.v) } catch (e) {} if (!o || !o.acc || !Object.keys(o.acc).length) return J({ error: "sec" }, 400); }
          await snap(env.DB, k);
          const r = await write(env.DB, k, body.v, body.base);
          return r.conflict ? J(r, 409) : J(r);
        }
        if (req.method === "DELETE") { if (!/^f:/.test(k)) return J({ error: "key" }, 403); await env.DB.batch([env.DB.prepare("DELETE FROM chunks WHERE k=?").bind(k), env.DB.prepare("DELETE FROM meta WHERE k=?").bind(k)]); return J({ ok: 1 }); }
      }
      if (p[0] === "access") {
        const tok = env.CF_API_TOKEN; if (!tok) return J({ error: "no-token" }, 501);
        const acc = env.CF_ACCOUNT || "11abdb5c62444f3d2a33c97708efa1bd", pol = env.CF_POLICY || "a7f44ee6-bee9-46c1-8b5e-094a4dd18247";
        const api = `https://api.cloudflare.com/client/v4/accounts/${acc}/access/policies/${pol}`;
        const H = { authorization: "Bearer " + tok, "content-type": "application/json" };
        const g = await (await fetch(api, { headers: H })).json();
        if (!g.success) return J({ error: "cf", detail: g.errors }, 502);
        const P = g.result, list = (P.include || []).filter(x => x.email).map(x => x.email.email);
        if (req.method === "GET") return J({ emails: list });
        if (req.method === "PUT") {
          const b = await req.json(); const em = [...new Set((b.emails || []).map(x => String(x).trim().toLowerCase()))].filter(x => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x));
          if (!em.length || em.length > 50) return J({ error: "emails" }, 400);
          const body = { name: P.name, decision: P.decision, include: [...(P.include || []).filter(x => !x.email), ...em.map(e => ({ email: { email: e } }))], exclude: P.exclude || [], require: P.require || [] };
          if (P.session_duration) body.session_duration = P.session_duration;
          const u = await (await fetch(api, { method: "PUT", headers: H, body: JSON.stringify(body) })).json();
          if (u.success) await slog(env.DB, dev, req, "تعديل لائحة Cloudflare Access (" + em.length + ")");
          return u.success ? J({ emails: em }) : J({ error: "cf", detail: u.errors }, 502);
        }
      }
      return J({ error: "not-found" }, 404);
    } catch (e) { return J({ error: String(e && e.message || e) }, 500); }
  }
};

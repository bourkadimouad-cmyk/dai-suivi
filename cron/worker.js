// خدمة مجدولة: كل 15 دقيقة ترسل إشعارات المواعيد والآجال لمنصة تتبع الملفات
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
export default {
  async scheduled(ev, env, ctx) { ctx.waitUntil(pushDue(env.DB)); },
  async fetch() { return new Response("dai-suivi cron: ok"); }
};

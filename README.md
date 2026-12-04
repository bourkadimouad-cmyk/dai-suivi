# منصة تتبع الملفات – مديرية الشؤون الإسلامية (dai-suivi)

Handoff document for continuing development with another assistant.

## What it is
Single-page web app (Arabic RTL) for tracking incoming files (parliamentary questions, correspondence), the director's agenda, a contact directory, reports, and the Direction's annual work programme (برنامج العمل / مشروع المديرية).
Live: https://dai-suivi.pages.dev — Cloudflare Pages project `dai-suivi`, D1 database bound as `DB`.

## Accounts / roles
- `sec` (الكتابة): full edit on files, agenda, directory, bank of answers, reports, audit. Does NOT see the work programme. Can activate/reset passwords of `mgr` and `ctrl` (temp password, forced change at first login).
- `mgr` (السيد المدير): read-only on everything, including the work programme.
- `ctrl` (المكلف بمراقبة التدبير): sees ONLY the work programme (`prog`, `pdir`) + settings; only role that can edit/update it (`canProg()`). No file/agenda notifications.
Role lists: `VIEWS=` in `build/core.js`.

## Security model (keep it)
- All data encrypted client-side (AES-GCM). A data key (DK) is wrapped per account with its password (`dt_sec`). Server only stores ciphertext (KV-style rows in D1 via `_worker.js`).
- Device trust via `x-dev` header. No secrets in the front-end bundle. Never embed ministry data in the JS; data is imported (encrypted) through the UI.
- Secrets live in Cloudflare env: `RESEND_KEY` (weekly email backup). VAPID keys generated and stored in D1.

## Source layout
- `build/index_src.html` – base HTML shell.
- `build/*.js`, `build/extra.css` – chunks inlined by `build/build.py` → `suivi.html` (single file):
  - `core.js` main app (accounts, views, sync `RS`, settings, backup/restore, notifications, reports)
  - `prog.js` work programme module (dashboard, cards, `pBud` budget breakdown dialog, `progUpdate` bulk update, Excel/print)
  - `forms.js`, `date.js`, `pdf.js`, `save.js`, `shell.js`, `idle.js`, `tips.js`, `icons.js`
  - `tpl/` docx template for answers; `abs.uri` embedded asset.
- `deploy/` – `_worker.js` (Pages Functions: `/api/kv…`, `/api/bk` backup email, `/api/push/*` Web Push), `sw.js` service worker, manifest, icons, `split.py` (splits suivi.html into index.html + `a/` assets).
- `cron/` – separate Worker `dai-suivi-cron` (every 15 min, D1 binding `DB`) that sends scheduled pushes (a Worker can't fetch pages.dev on same account, so it has its own push code).

## Build & deploy
```
python3 build/build.py                      # -> suivi.html
cd deploy && python3 split.py ../suivi.html .   # -> index.html + a/
zip -r dep.zip index.html _worker.js a manifest.webmanifest sw.js icon-*.png
```
Upload `dep.zip` in Cloudflare dashboard → Workers & Pages → dai-suivi → Create deployment → Save and deploy. (Or `wrangler pages deploy`.)
Note: `split.py` may contain hard-coded paths; adjust if needed.

## Data notes
- Sync keys: dt_files, dt_bank, dt_agenda, dt_aud, dt_dir, dt_prog, dt_pdir, dt_pref.
- Programme project: `{rt, project, indicator, expMid, achMid, expEnd, budget, committed, disbursed, status, budgetStatus, dept, note, detail{midNum/midDen = EXPECTED mid-year, achMidNum = achieved mid-year, endNum/endDen, achEndNum,...}, q3{num,den,pct,lab}}`.
- Status = green if best achieved (q3 or mid) ≥ expMid; yellow if >0; else red.
- Latest data update: «إلى غاية متم شتنبر 2026» (147 projects), applied with `progUpdate(obj, label)` from the logged-in ctrl session.

## Conventions
- UI text: Modern Standard Arabic. The owner communicates in Moroccan Darija; prefers step-by-step guidance and batching notes then "طبق".
- Mobile + PWA installable; Brave Android needs "Use Google services for push messaging".

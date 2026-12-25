# منصة تتبع الملفات – مديرية الشؤون الإسلامية (dai-suivi)

Handoff document for continuing development with another assistant.

## What it is
Single-page web app (Arabic RTL) for tracking incoming files (parliamentary questions, correspondence), the director's agenda, a contact directory, reports, and the Direction's annual work programme (برنامج العمل / مشروع المديرية).
Live: https://dai-suivi.pages.dev — Cloudflare Pages project `dai-suivi`, D1 database bound as `DB`.

## Accounts / roles
- `sec` (الكتابة): full edit on files, agenda, directory, bank of answers, reports, audit. Does NOT see the work programme. Can activate/reset passwords of `mgr` and `ctrl` (temp password, forced change at first login).
- `mgr` (السيد المدير): read-only on everything, including the work programme.
- `ctrl` (المكلف بمراقبة التدبير): home = welcome + full dashboard + «مواعيدي»; sees ONLY the work programme (`progresults` dashboard, `prog` setup), own agenda, read-only `base` (bank of answers) and `dir` (contact directory) + settings; `pdir` is hidden from the menu; only role that can edit/update it (`canProg()`). No file/agenda notifications.
Role lists: `VIEWS=` in `build/core.js`.

## Security model (keep it)
- All data encrypted client-side (AES-GCM). A data key (DK) is wrapped per account with its password (`dt_sec`). Server only stores ciphertext (KV-style rows in D1 via `_worker.js`).
- Device trust via `x-dev` header. No secrets in the front-end bundle. Never embed ministry data in the JS; data is imported (encrypted) through the UI.
- No default password: only a fresh install accepts `1234` for the first `sec` login. `sec` activates/resets `mgr`/`ctrl` with a random one-time temp password (`genTmp`/`showTmp`). Legacy accounts still openable with `1234` are removed at `sec` login (`purgeDefault`).
- "Remember me" (off by default in browsers; ON by default in the installed phone app, `APPM`, where it lasts until end of day and replaces the idle logout, `DAYS`) stores a NON-extractable copy of DK in IndexedDB (`_sess`), never in localStorage.
- `dt_sec` is written with `base` version; conflicts are merged (`secPush`). Server refuses an empty `dt_sec`.
- Server (`_worker.js`): DELETE only on `f:*` attachments; daily snapshot of every `dt_*` key before overwrite (`h:<key>:<t>`, last 14 kept); server log `slog` (devices, access, backups) shown in settings; security headers (HSTS, X-Frame-Options, CSP frame-ancestors); `/api/push/*` requires a trusted device.
- 2FA (TOTP, Google Authenticator): per account, server-verified (`/api/tfa/*`, tables `tfa`, `tfas`, `tfacfg`). When enforced (settings, sec only; requires sec enrolled), every data API needs a device session valid N hours (default 24). 8 one-time backup codes per account. sec can enroll/reset/cancel any account; each user can enroll/reset own. QR lib: build/qr.js (MIT).
- Hardening: pdf.js 4.10.38 legacy (module, embedded in index_src.html; split.py moves it to /a/*.js), getDocument with isEvalSupported:false. CSP: script-src 'self' blob: (no unsafe-inline/unsafe-eval): split.py moves every inline script to /a/; never add inline scripts or on*= attributes (use JS handlers; print popups are triggered from the opener). Security push alerts to all devices (`pushAdm`): new device, 3 wrong 2FA codes, 2FA cancelled/stopped, device deleted. Devices unused 90 days are removed (the most recently used one is always kept). All devices are equal (no admin device). Device codes/deletion: UI for sec only; server enforces sec session when 2FA is enforced.
- Known limit: all accounts share one DK, so role separation is enforced by the UI, not cryptographically/server-side.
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
Push to `main` → GitHub Actions (`.github/workflows/deploy.yml`) runs `build/build.py` + `deploy/split.py` and deploys to Cloudflare Pages `dai-suivi`.
Local test: build, split into `dist/`, copy `deploy/` files, then `npx wrangler@3 pages dev dist --d1 DB=local-db`.

## Fast open
- `loadData` first reads the encrypted copy kept on the device (IndexedDB `c:<key>`, ciphertext only, same as the server's), then `RS.poll(1)` fetches only changed keys. No copy: essential keys first, the rest in the background (`RS.rest`; a key still in `RS.ld` is never pushed). The copy is used only after the server answered the 2FA check (`RS.cok`) and is wiped when the device is no longer trusted (`rsWipe`). Backup/restore wait for `rsAll()`.
- `mrg` merges per key; the audit log has no ids and is merged line by line.
- Opening screen: `#boot` stays until data is ready (`bootOut`). `build/boot.css` is inlined in `<head>` and `split.py` puts the big stylesheets after `#boot`, so the logo paints first. Always light (#F3F6FB), like the Android splash, which is a plain colour (no still logo).

## Offline mode (`build/off.js`, read-only)
- Off by default; each user turns it on per device in Settings («التصفح بدون إنترنت على هذا الجهاز»). It stores in IndexedDB `_off` only the password-wrapped data key of the accounts that enabled it (never the recovery code), and the app shell in Cache Storage `dai-shell`, served by `sw.js` when the network fails (network first; `/api/` is never cached).
- When `/api/ping` fails at start: `OFFM=true`, data comes from `c:<key>`, password login works without 2FA (the server cannot check it), no time limit. `canEdit`/`canProg` are false, `RS.queue`/`RS.push`/`secPush` refuse writes, and the fetch wrapper blocks every `/api/` call except ping. Any new edit button that ignores `canEdit`/`canProg` must be added to the `body.offm` list in `extra.css`.
- Attachments are not available offline. A revoked device is wiped at its next connection, not before.

## Android app (`android/`)
- TWA (Trusted Web Activity), package `ma.daisuivi.app`: opens the live site full screen in the phone's browser engine, so site changes need no new APK. Notifications go through `DelegationService`.
- `deploy/.well-known/assetlinks.json` holds the signing certificate fingerprint; if it does not match the APK, the browser address bar appears.
- Build: `DAI_KEYSTORE=/path/keystore.properties gradle assembleRelease` in `android/`. Raise `versionCode` for each new APK. The signing key is kept by the owner, never in this (public) repo; without it, updates cannot install over the old app.
- iPhone: no APK; Safari > Add to Home Screen.

## Data notes
- Sync keys: dt_files, dt_bank, dt_agenda, dt_cag (ctrl private agenda), dt_aud, dt_dir, dt_prog, dt_pdir, dt_pref.
- Programme project: `{rt, project, indicator, expMid, achMid, expEnd, budget, committed, disbursed, status, budgetStatus, dept, note, detail{midNum/midDen = EXPECTED mid-year, achMidNum = achieved mid-year, endNum/endDen, achEndNum,...}, q3{num,den,pct,lab}}`.
- Status = green if best achieved (q3 or mid) ≥ expMid; yellow if >0; else red.
- Latest data update: «إلى غاية متم شتنبر 2026» (147 projects), applied with `progUpdate(obj, label)` from the logged-in ctrl session.

## Conventions
- UI text: Modern Standard Arabic. The owner communicates in Moroccan Darija; prefers step-by-step guidance and batching notes then "طبق".
- Mobile + PWA installable; Brave Android needs "Use Google services for push messaging".

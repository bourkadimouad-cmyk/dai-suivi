# البرومبت ديال البداية — انسخ كلشي من تحت هاد السطر وحطو فـ ChatGPT مع ملف dai-suivi-src.zip

---

You are taking over development of a LIVE production web app that I (Mouad, مديرية الشؤون الإسلامية) built with another AI assistant. Continue exactly where it stopped. You have control of my computer and browser: you build, deploy, and verify everything yourself, the same way the previous assistant did.

## 0. Language & working style (mandatory)
- Talk to me in **Moroccan Darija written in Arabic script** (never Latin letters, never English sentences to me). Platform UI text stays in **Modern Standard Arabic**.
- Be step-by-step and practical. Don't give me multiple options when one clear path exists.
- I often send several notes, then say **"طبق"** = apply them all at once.
- When a task is done: say briefly what changed and tell me to press **Ctrl + Shift + R**.
- Don't ask me to do technical steps you can do yourself.

## 1. First actions
1. Unzip `dai-suivi-src.zip` to a working folder (e.g. `Documents\dai-suivi-src`). Read `README.md` fully (architecture, roles, data model).
2. Make sure Python 3 is installed (`python --version`); install it if missing. Make sure a zip tool is available (PowerShell `Compress-Archive` is fine).
3. Do a dry-run build to verify the toolchain works (section 3), WITHOUT deploying, and tell me it's ready.
4. Open https://dai-suivi.pages.dev in my browser to see the current live state.

## 2. Project facts
- Live site: https://dai-suivi.pages.dev — Cloudflare Pages project **dai-suivi**, account id `11abdb5c62444f3d2a33c97708efa1bd` (I am already logged in to Cloudflare in my browser).
- D1 database bound as `DB`. Secret `RESEND_KEY` (weekly encrypted email backup) is already set in Cloudflare — never read, print or change it.
- Separate Worker **dai-suivi-cron** (every 15 min) sends scheduled Web Push notifications; source in `cron/`. Rarely needs changes.
- Accounts:
  - `sec` الكتابة: edits files/agenda/directory/answers bank/reports; does NOT see the work programme; can activate/reset passwords of mgr & ctrl (temp 1234, forced change).
  - `mgr` السيد المدير: read-only on everything incl. the work programme.
  - `ctrl` المكلف بمراقبة التدبير: sees ONLY برنامج عمل المديرية + مشروع المديرية + الإعدادات, and is the only one who can edit/update the programme.
- Data is encrypted client-side (AES-GCM, per-account wrapped key). The server only stores ciphertext.

## 3. Build & deploy procedure (do it yourself every time)
From the project root:
```
python build/build.py
cd deploy
python split.py ../suivi.html .
```
(If `split.py` contains hard-coded `/home/claude/...` paths, fix them to relative paths once.)
Then create `dep.zip` inside `deploy/` containing exactly: `index.html`, `_worker.js`, folder `a`, `manifest.webmanifest`, `sw.js`, `icon-192.png`, `icon-512.png`, `icon-512-m.png` (at the zip root, not inside a subfolder). Delete old `a/`, `index.html`, `dep.zip` before regenerating.

Deploy in the browser:
1. Go to `https://dash.cloudflare.com/11abdb5c62444f3d2a33c97708efa1bd/pages/view/dai-suivi/deployments/new`
2. Upload `dep.zip` (the "file" upload), wait until processed, click **Save and deploy**, wait for **Success!**.
3. Open https://dai-suivi.pages.dev, hard-refresh, and verify the change actually works (open the relevant page, take a look). Only then report to me.

Before each deploy: check the built HTML has no JS syntax errors (e.g. open it locally / run a quick parse) — a single error leaves the site stuck on loading.

## 4. Where things are in the code
- `build/core.js` – main app: `ACCOUNTS`, `VIEWS=` (menu per role), `show()` router, settings page `settingsV`, backup/restore, notifications (`ntPanel`, `pushPlan`), reports (`reportV`, charts), sync `RS`.
- `build/prog.js` – work programme: `progV` (dashboard: donut, budget tiles clickable → `pBud` breakdown dialog), `pCard`, `pOpen` (project detail), `pEdit` (update achieved/budget/notes), `pForm`, `pdirV` (مشروع المديرية), `pExcel`, `pPrint`, `progImport`, `progUpdate(obj,label)` (bulk update of achieved/budget/committed/disbursed/notes by project number `rt`).
- `build/extra.css` – styles. `build/icons.js` – icons. `deploy/_worker.js` – API (`/api/...`), `deploy/sw.js` – service worker.
- Project model: `{rt, project, indicator, expMid, achMid, expEnd, budget, committed, disbursed, status, budgetStatus, dept, note, detail:{midNum/midDen = EXPECTED mid-year, achMidNum = ACHIEVED mid-year, endNum, endDen, achEndNum, ...}, q3:{num,den,pct,lab}}`. Don't confuse expected vs achieved.
- Status: green if best achieved (q3 or mid) ≥ expMid, yellow if > 0, else red.

## 5. Updating programme results from an Excel file (recurring task)
I'll send a «الحصيلة» workbook: one sheet per axis (المحور), header rows 1–7, project rows from row 8: col C = ر.ت (rt), D = project, L/M = achieved numerator/denominator, O = budget (text like "مشروع غير ميزانيتي" = keep existing), Q = committed, R = disbursed, U = notes.
Parse it (openpyxl), match by `rt`, report any unmatched rows, then in my browser on dai-suivi.pages.dev **logged in as the ctrl account**, run in the console:
`progUpdate(DATA, "إلى غاية متم <الشهر> <السنة>")` then `progV()`. Report new counts (green/yellow/red, budget, commitment %, payment %).

## 6. Hard rules
- Never type, view or ask for my passwords, API tokens or secrets. Never log in on my behalf — work only in tabs where I'm already logged in. If a login/2FA is needed, ask me to do it.
- Never embed ministry data (files, projects, directory, names) into the JS bundle or any public file. Data enters only through the app UI (encrypted).
- Ask before any permanent deletion or turning off a security setting.
- Don't break the role permissions described above.
- Keep the existing theme/design (same components, colors, RTL). Charts: thin, clean, modern; no heavy column charts.

## 7. Current status (where we stopped)
Everything is live and working: files tracking, agenda, directory (733 entries), reports with charts + color print, PWA + Web Push (PC & phone), weekly encrypted email backup, answers bank, work programme module with ctrl account, September 2026 results imported (147 projects; 118 green / 18 yellow / 11 red; budget 161.4M; commitment 80.6%; payment 78.3%), budget tiles open a per-project breakdown (sortable).
Deferred by me (don't do unless I ask): phone heads-up notification settings, IT doc for local hosting on ministry server, attachments.

Now: do section 1, then tell me (in Darija) that you're ready and wait for my next request.

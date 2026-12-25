#!/usr/bin/env python3
"""Move big inline <script>/<style> blocks out of index.html into cacheable /a/<hash>.* files."""
import hashlib, os, re, shutil, sys
SRC = sys.argv[1]; OUT = sys.argv[2]
s = open(SRC, encoding="utf8").read()
adir = os.path.join(OUT, "a"); shutil.rmtree(adir, ignore_errors=True); os.makedirs(adir)
def put(body, ext):
    h = hashlib.sha256(body.encode("utf8")).hexdigest()[:16]
    open(os.path.join(adir, h + ext), "w", encoding="utf8").write(body)
    return "/a/" + h + ext
out = []; i = 0; pdfw = None; moved = 0
tag = re.compile(r"<(script|style)\b([^>]*)>", re.I)
while True:
    m = tag.search(s, i)
    if not m:
        out.append(s[i:]); break
    out.append(s[i:m.start()])
    kind, attrs = m.group(1).lower(), m.group(2)
    end = s.find("</" + kind + ">", m.end())
    body = s[m.end():end]; close = end + len(kind) + 3
    if kind == "script" and 'id="pdfw"' in attrs:
        pdfw = put(body, ".js"); moved += 1
    elif kind == "script" and pdfw and 'getElementById("pdfw")' in body:
        out.append('<script type="module" src="%s"></script>' % put('try{pdfjsLib.GlobalWorkerOptions.workerSrc="%s"}catch(e){}' % pdfw, ".js")); moved += 1
    elif kind == "script" and "type=" not in attrs and "src=" not in attrs and body.strip():
        # كل سكريبت داخلي يُنقل إلى ملف: يسمح بـ CSP بدون 'unsafe-inline' 
        out.append('<script src="%s"></script>' % put(body, ".js")); moved += 1
    elif kind == "script" and 'type="module"' in attrs and "src=" not in attrs and body.strip():
        out.append('<script type="module" src="%s"></script>' % put(body, ".js")); moved += 1
    elif kind == "style" and len(body) > 40000:
        out.append('<link rel="stylesheet" href="%s">' % put(body, ".css")); moved += 1
    else:
        out.append(s[m.start():close])
    i = close
html = "".join(out)
# ملفات التنسيق الكبيرة بعد شاشة الفتح: لا تؤخر ظهور اللوغو (وما بعدها لا يُعرض قبل تحميلها)
links = re.findall(r'<link rel="stylesheet" href="/a/[^"]+">\n?', html)
b = html.index('id="boot"'); b = html.index("\n", b)
assert links and all(html.index(l) < b for l in links)
html = html[:b] + "\n" + "".join(l.strip() + "\n" for l in links) + html[b:]
for l in links: html = html.replace(l, "", 1)
open(os.path.join(OUT, "index.html"), "w", encoding="utf8").write(html)
tot = sum(os.path.getsize(os.path.join(adir, f)) for f in os.listdir(adir))
print("moved", moved, "index", len(html), "assets", tot)

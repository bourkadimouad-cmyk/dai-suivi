"""Render a director voice-over script (.md) to a styled RTL A4 PDF.
Usage: python3 render_pdf.py script.md out.pdf
Needs: pip install markdown ; node + playwright (chromium)."""
import sys, subprocess, tempfile, os, json, markdown
src, out = sys.argv[1], sys.argv[2]
h = markdown.markdown(open(src, encoding="utf-8").read(), extensions=["tables"])
css = '''<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;900&family=Amiri:wght@400;700&family=Noto+Color+Emoji&display=block" rel="stylesheet"><style>
@page{size:A4;margin:16mm}body{font-family:Cairo,'Noto Color Emoji';direction:rtl;color:#13233A;font-size:13.5px;line-height:1.75}
h1{color:#0D2F57;font-size:26px;margin:0}h2{color:#1A56A0;border-bottom:2px solid #E3EEFB;padding-bottom:4px}
h3{color:#fff;background:#1A56A0;padding:6px 14px;border-radius:10px;font-size:16px;page-break-after:avoid;margin-top:22px}
blockquote{font-family:Amiri,Cairo;font-size:24px;line-height:2.1;background:#F2F7FD;border-right:5px solid #3F8FD8;margin:10px 0;padding:10px 20px;border-radius:8px;page-break-inside:avoid}
blockquote strong{color:#B23A2C}table{border-collapse:collapse;width:100%}td,th{border:1px solid #E1E8F0;padding:6px 10px}th{background:#E3EEFB}
hr{border:0;border-top:1px dashed #cbd6e4}code{background:#E3EEFB;padding:1px 6px;border-radius:4px}</style>'''
tmp = tempfile.mkdtemp(); html = os.path.join(tmp, "vo.html")
open(html, "w", encoding="utf-8").write('<meta charset="utf-8">' + css + h)
js = ("const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();"
      f"await p.goto('file://{html}',{{waitUntil:'networkidle'}});await p.evaluate(()=>document.fonts.ready);"
      f"await p.pdf({{path:{json.dumps(os.path.abspath(out))},format:'A4',printBackground:true}});await b.close()}})()")
subprocess.run(["node", "-e", js], check=True)
print("PDF:", out)

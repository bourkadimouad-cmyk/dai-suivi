import os
H=os.path.dirname(os.path.abspath(__file__))
s=open(H+'/index_src.html',encoding='utf8').read()
import base64 as _b64,json as _js
TPL=_b64.b64encode(open(H+'/tpl/النموذج_المعتمد_للأجوبة_البرلمانية.docx','rb').read()).decode()
k=s.rindex('<script>\nconst IC={')
s=s[:k]+'<script type="application/json" id="tplF">'+_js.dumps(TPL)+'</script>\n'+s[k:]
k=s.rindex('<script>\nconst IC={');e=s.index('</script>',k)
B=lambda f:open(H+'/'+f,encoding='utf8').read()
js='\n'.join(B(f) for f in ['qr.js','icons.js','forms.js','idle.js','tips.js','shell.js','save.js','pdf.js','core.js','prog.js','todo.js','note.js','date.js','off.js'])
s=s[:k]+'<script>\n'+js+'\n'+s[e:]
h=s.index('</head>');kk=s.rindex('</style>',0,h);s=s[:kk]+'/*EXTRA*/'+B('extra.css')+s[kk:]
s=s.replace('منصة الأسئلة البرلمانية','منصة تتبع الملفات')
s=s.replace('<span>ابحث بالرقم المرجعي للسؤال، أو موضوعه</span>','<span>ابحث بالمرجع أو بكلمات الموضوع</span>')
s=s.replace('placeholder="ابحث بالرقم المرجعي للسؤال، أو موضوعه"','placeholder="ابحث بالمرجع أو بكلمات الموضوع"')
s=s.replace('aria-label="بحث في الأسئلة"','aria-label="بحث في الملفات"').replace('aria-label="البحث في الأسئلة"','aria-label="البحث في الملفات"')
import re as _re
ABS=open(H+'/abs.uri').read()
i=s.index('--ph:url(data:image/jpeg');j=s.index(')',i)+1;PARLURL=s[i+5:j];s=s[:i]+'--ph:'+ABS+';--parl:'+PARLURL+s[j:]
# GREENFIX
import re as _r
_xi=s.index('/*EXTRA*/');_xe=s.index('</style>',_xi);_ex=s[_xi:_xe];s=s[:_xi]+'@@EX@@'+s[_xe:]
for a,c in [('2A7A67','2A6FC0'),('145045','1A56A0'),('0F3D35','123F73'),('1B6353','2A6FC0'),('0A2E28','0D2F57'),('6CC3AA','7FB6EE')]:
  s=_r.sub('#'+a,'#'+c,s,flags=_r.I)
s=s.replace('rgba(15,61,53,','rgba(18,63,115,').replace('rgba(42,122,103,','rgba(63,143,216,').replace('rgba(82,175,150,','rgba(110,170,235,').replace('rgba(108,195,170,','rgba(127,182,238,').replace('rgba(10,46,40,','rgba(13,47,87,').replace('rgba(12,52,45,','rgba(18,63,115,').replace('rgba(8,32,28,','rgba(10,30,60,');s=s.replace('@@EX@@',_ex)
# شاشة الفتح أول ما يُرسم: تنسيقها في <head> وعنصرها أول عناصر الصفحة
i=s.index('<div class="boot" id="boot">');j=s.index('\n',i);BT=s[i:j];s=s[:i]+s[j:]
assert BT.count('<div')==BT.count('</div>')
k=s.index('</svg>',s.index('id="lgGlow"'))+6;s=s[:k]+'\n'+BT+s[k:]
k=s.index('<meta name="theme-color"');s=s[:k]+'<style id="bootC">'+B('boot.css')+'</style>'+s[k:]
open(H+'/../suivi.html','w',encoding='utf8').write(s)

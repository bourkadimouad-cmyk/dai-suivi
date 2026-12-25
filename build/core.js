/* ================= منصة تتبع الملفات — مديرية الشؤون الإسلامية ================= */
IC.files=IC.list;IC.add=IC.plus;IC.units=IC.users;IC.archive=IC.import;IC.track=IC.clock;IC.agenda=IC.calendar;IC.week=IC.report||IC.chart||IC.list;
const HELP={
agenda:"مواعيد السيد المدير: يضيفها حساب الكتابة أو حساب السيد المدير، وتظهر للحسابين معاً.",
week:"ملخص أسبوع كامل: الملفات الواردة والمجاب عنها، والمتأخرة حسب الوحدة، ومواعيد الأسبوع، قابل للطباعة.",
home:"نظرة سريعة على وضعية الملفات: المتأخرة، والتي يقترب أجلها، والجارية.",
list:"جميع الملفات الواردة على المديرية، مع البحث برقم الوارد أو بكلمات الموضوع، والتصفية حسب الوحدة والمرحلة.",
add:"تسجيل ملف وارد جديد وإحالته على وحدة إدارية أو أكثر، مع تحديد الأجل.",
units:"بطاقة تتبع خاصة بكل وحدة إدارية: الملفات المحالة عليها ووضعيتها، قابلة للطباعة والتصدير.",
base:"الأجوبة المعتمدة عن الأسئلة البرلمانية، للبحث فيها بالكلمات المفتاحية أو الموضوع أو عبارة من الجواب.",
report:"حصيلة الملفات خلال فترة محددة حسب الوحدة الإدارية والجهة المرسل منها، ونسبة الالتزام بالآجال.",
import:"إدراج الملفات السابقة دفعة واحدة من ملف Excel الخاص بجدول التتبع.",
audit:"سجل جميع العمليات المنجزة على المنصة.",
dir:"دليل الاتصال بمصالح الوزارة: البحث بالاسم أو الهيئة أو المدينة أو الرقم، والتصفية حسب نوع الهيئة.",
settings:"المظهر، ولوحة الألوان، والخروج التلقائي، وكلمة المرور، ولوائح الوحدات والجهات والتعليمات.",
look:"اختيار الوضع العادي أو الليلي وحجم الخط.",account:"تغيير كلمة المرور الخاصة بهذا الحساب.",
lists:"اللوائح التي تظهر في الاستمارات. تُضاف الجهات المرسلة الجديدة تلقائياً عند تسجيل ملف.",
data:"حفظ نسخة احتياطية من جميع المعطيات أو استرجاعها.",
log:"سجل التتبع: كل إجراء أو مستجد في الملف مع تاريخه (رفع مذكرة، مراسلة، توصل بجواب…)."};
const hp=k=>`<span class="hlp" role="button" tabindex="0" aria-label="${HELP[k]?"شرح: "+HELP[k]:"مساعدة"}" data-h="${k}">?</span>`;
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fmt=d=>d?String(d).slice(0,10).split("-").reverse().join("/"):"";
const fmtT=t=>{if(!t||t.length<16)return fmt(t);const d=new Date(t);const p=n=>String(n).padStart(2,"0");return `${p(d.getDate())}/${p(d.getMonth()+1)}/${d.getFullYear()} · ${p(d.getHours())}:${p(d.getMinutes())}`};
const now=()=>new Date().toISOString();
const today=(()=>{try{return new Intl.DateTimeFormat("en-CA",{timeZone:"UTC"}).format(new Date())}catch(e){return new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)}})();
const addD=(d,n)=>{const t=new Date(d);t.setDate(t.getDate()+n);return t.toISOString().slice(0,10)};
const daysTo=d=>Math.round((new Date(d)-new Date(today))/864e5);
const dN=n=>n==1?"يوم واحد":n==2?"يومان":n<=10?n+" أيام":n+" يوماً";
const nz=t=>String(t||"").replace(/[أإآٱ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/ؤ/g,"و").replace(/ئ/g,"ي").replace(/[ً-ْـ]/g,"").toLowerCase();
const uid=()=>"f"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){toast("تعذر الحفظ في المتصفح");return false}}};

/* ---------- lists ---------- */
const DEF_UNITS=["قسم الحج","قسم الدراسات الإسلامية","قسم التوعية الدينية","قسم الأنشطة الثقافية","وحدة التدبير الإداري والمالي","وحدة التواصل الرقمي","السيد المكلف بمراقبة التدبير بالمديرية","السيدة أمينة هموري"];
const DEF_SRC=["ديوان السيد الوزير","الكتابة العامة","السيد المدير","الأمانة العامة للمجلس العلمي الأعلى","مكتب الضبط","مديرية الأوقاف","مديرية المساجد","مديرية التعليم العتيق ومحو الأمية بالمساجد","مديرية تدبير شؤون القيمين الدينيين","مديرية الشؤون الإدارية والتعاون","مديرية الشؤون القانونية"];
const DEF_INS=["للتتبع والقيام بما يلزم","مراجعتي بعد الدراسة","إعداد الجواب","إعداد مذكرة","الموافقة","للاطلاع","للتنسيق"];
let UNITS=LS.get("dt_units",null)||DEF_UNITS.slice(),SRC=LS.get("dt_src",null)||DEF_SRC.slice(),INS=LS.get("dt_ins",null)||DEF_INS.slice();
const UREN={"برنامج التواصل الرقمي":"وحدة التواصل الرقمي","الأستاذة هموري":"السيدة أمينة هموري","المكلف بمراقبة التدبير":"السيد المكلف بمراقبة التدبير بالمديرية"};
if(!localStorage.getItem("dt_lists_v2")){UNITS=DEF_UNITS.slice();SRC=DEF_SRC.slice();try{localStorage.setItem("dt_units",JSON.stringify(UNITS));localStorage.setItem("dt_src",JSON.stringify(SRC));localStorage.setItem("dt_lists_v2","1")}catch(e){}}
const saveLists=()=>{LS.set("dt_units",UNITS);LS.set("dt_src",SRC);LS.set("dt_ins",INS)};
const PALS=[["sky","الأزرق السماوي","#1A56A0","#7FB6EE"],["emerald","الأخضر الزمردي","#155146","#5FB39B"],["violet","البنفسجي","#4C3389","#A893E0"],["graphite","الرمادي الفحمي","#343C46","#98A3AF"],["burgundy","العنابي","#6E1C2D","#C9A46B"],["rose","الوردي","#9C3766","#F2A7C3"]];
const STATUSES=["تمت إحالته","قيد المعالجة","تم الجواب"];
const URG=["عادي","مستعجل","مستعجل جداً"];
const TYPES=["ملف","سؤال برلماني"];

/* ---------- accounts ---------- */
const ACCOUNTS=[{id:"mgr",name:"السيد مدير الشؤون الإسلامية",role:"mgr"},{id:"sec",name:"كتابة مديرية الشؤون الإسلامية",role:"sec"},{id:"ctrl",name:"السيد المكلف بمراقبة التدبير بالمديرية",role:"ctrl"}];
let OFFM=false;/* وضع عدم الاتصال: للاطلاع فقط (off.js) */
const canEdit=()=>ME&&ME.role=="sec"&&!OFFM;

/* ---------- data ---------- */
let D=[],BANK=[],AG=[],AUD=[],DIR=[],AGD=[],CAG=[];const isC=()=>ME&&ME.role=="ctrl",agOwn=()=>isC()?"السيد المكلف بمراقبة التدبير":"السيد المدير";
/* data store: IndexedDB (large, survives growth) with one-time migration from localStorage */
/* ---------- security: password-derived encryption (AES-GCM, PBKDF2) ---------- */
const enc=new TextEncoder(),dec=new TextDecoder();
const b64=u=>{let s="";const a=new Uint8Array(u);for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode.apply(null,a.subarray(i,i+8192));return btoa(s)};
const ub64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
let DK=null;
async function pwKey(pw,salt){const base=await crypto.subtle.importKey("raw",enc.encode(pw),"PBKDF2",false,["deriveKey"]);return crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:250000,hash:"SHA-256"},base,{name:"AES-GCM",length:256},false,["encrypt","decrypt"])}
async function aesEnc(key,bytes){const iv=crypto.getRandomValues(new Uint8Array(12));const ct=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,bytes);return {iv:b64(iv),ct:b64(ct)}}
async function aesDec(key,o){return new Uint8Array(await crypto.subtle.decrypt({name:"AES-GCM",iv:ub64(o.iv)},key,ub64(o.ct)))}
let REMOTE=false,SECC=null,SECV=0;const SECDEL=new Set();
const SEC={get(){return REMOTE?(SECC||{acc:{}}):LS.get("dt_sec",{acc:{}})},put(s){if(REMOTE){SECC=s;secPush(s)}else LS.set("dt_sec",s)},
 async wrap(id,pw,must){if(!DK.extractable){toast("لإتمام هذه العملية، يُرجى تسجيل الخروج ثم الدخول بكلمة المرور");throw new Error("nx")}const s=SEC.get(),salt=crypto.getRandomValues(new Uint8Array(16)),k=await pwKey(pw,salt),raw=await crypto.subtle.exportKey("raw",DK);s.acc[id]={salt:b64(salt),...(await aesEnc(k,raw)),must:!!must};SEC.put(s)},
 async wrapRec(code){if(!DK.extractable){toast("لإتمام هذه العملية، يُرجى تسجيل الخروج ثم الدخول بكلمة المرور");throw new Error("nx")}const s=SEC.get(),salt=crypto.getRandomValues(new Uint8Array(16)),k=await pwKey(code.replace(/-/g,"").toUpperCase(),salt),raw=await crypto.subtle.exportKey("raw",DK);s.rec={salt:b64(salt),...(await aesEnc(k,raw))};SEC.put(s)},
 async unlockRec(code){const a=SEC.get().rec;if(!a)return false;try{const k=await pwKey(code.replace(/[\s-]/g,"").toUpperCase(),ub64(a.salt));DK=await crypto.subtle.importKey("raw",await aesDec(k,a),"AES-GCM",true,["encrypt","decrypt"]);return true}catch(e){return false}},
 async unlock(id,pw){const a=SEC.get().acc[id];if(!a)return pw==="1234"?"default":false;try{const k=await pwKey(pw,ub64(a.salt));const raw=await aesDec(k,a);DK=await crypto.subtle.importKey("raw",raw,"AES-GCM",true,["encrypt","decrypt"]);return a.must?"must":"ok"}catch(e){return false}}};
/* حفظ dt_sec مع رقم النسخة: عند التعارض تُدمج التعديلات بدل الكتابة فوق تعديل جهاز آخر */
async function secPush(s,n=0){if(OFFM){toast(OFFNO);return}try{const r=await fetch("/api/kv/dt_sec",{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify({v:JSON.stringify(s),base:SECV})});const j=await r.json().catch(()=>({}));
 if(r.ok){SECV=j.ver;return}
 if(r.status==409&&n<3){const g=await (await fetch("/api/kv/dt_sec",{cache:"no-store"})).json();const rem=g.v?JSON.parse(g.v):{acc:{}};const m={...rem,...s,acc:{...rem.acc,...s.acc}};SECDEL.forEach(k=>delete m.acc[k]);SECC=m;SECV=g.ver;return secPush(m,n+1)}
 toast("تعذر حفظ إعدادات الحسابات على الخادم")}catch(e){toast("تعذر الاتصال بالخادم")}}
const LOCK={get(){return LS.get("dt_lock",{n:0,until:0})},fail(){const l=LOCK.get();l.n++;if(l.n>=5){l.until=Date.now()+15*60000;l.n=0}LS.set("dt_lock",l);return l},reset(){LS.set("dt_lock",{n:0,until:0})}};
const KV={db:null,open(){return new Promise(res=>{try{const r=indexedDB.open("dtdata",1);r.onupgradeneeded=()=>r.result.createObjectStore("kv");r.onsuccess=()=>{KV.db=r.result;res()};r.onerror=()=>res()}catch(e){res()}})},
 raw(k){return new Promise(res=>{if(!KV.db)return res(undefined);try{const q=KV.db.transaction("kv").objectStore("kv").get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>res(undefined)}catch(e){res(undefined)}})},
 put(k,v){try{KV.db&&KV.db.transaction("kv","readwrite").objectStore("kv").put(v,k)}catch(e){}},
 async get(k){if(REMOTE&&k.startsWith("dt_")){const r=await RS.get(k);if(!r||r.v==null){RS.ver[k]=r?r.ver:0;RS.base[k]=[];return undefined}RS.ver[k]=r.ver;let o;try{o=JSON.parse(r.v)}catch(e){return undefined}if(!DK)return undefined;try{const val=JSON.parse(dec.decode(await aesDec(DK,o)));RS.base[k]=JSON.parse(JSON.stringify(val));return val}catch(e){return undefined}}
  const v=await KV.raw(k);if(v&&v.enc&&DK){try{return JSON.parse(dec.decode(await aesDec(DK,v)))}catch(e){return undefined}}return v},
 async set(k,v){if(REMOTE&&k.startsWith("dt_")){RS.queue(k);return}if(!DK||!KV.db)return;KV.put(k,{enc:1,...(await aesEnc(DK,enc.encode(JSON.stringify(v))))})}};
/* ---------- remote sync (Cloudflare D1) — encrypted, zero-knowledge ---------- */
const RS={ver:{},base:{},pend:{},busy:{},ld:{},miss:{},gen:0,rest:Promise.resolve(),cok:false,
 vars:{dt_files:[()=>D,v=>D=v],dt_bank:[()=>BANK,v=>BANK=v],dt_agenda:[()=>AGD,v=>{AGD=v;if(!isC())AG=v}],dt_cag:[()=>CAG,v=>{CAG=v;if(isC())AG=v}],dt_aud:[()=>AUD,v=>AUD=v],dt_dir:[()=>DIR,v=>DIR=v],dt_prog:[()=>PRG,v=>PRG=v],dt_pdir:[()=>PDIR,v=>PDIR=v],dt_pref:[()=>PREF,v=>PREF=v],dt_cfg:[()=>CFG,v=>{CFG=v;try{ME&&applyPrefs()}catch(e){}}]},
 async get(k){if(OFFM){const c=await KV.raw("c:"+k);return c&&c.v?{ver:c.ver,v:c.v}:CK.includes(k)?{ver:0,v:null}:null}for(let i=0;i<2;i++){try{const r=await fetch("/api/kv/"+encodeURIComponent(k),{cache:"no-store"});if(r.ok){const j=await r.json();if(CK.includes(k)&&j&&j.v!=null)KV.put("c:"+k,{ver:j.ver,v:j.v});return j}if(r.status<500)return null}catch(e){}if(!i)await new Promise(z=>setTimeout(z,600))}return null},
 queue(k){if(OFFM){offDeny(k);return}clearTimeout(RS.pend[k]);RS.pend[k]=setTimeout(()=>RS.push(k),350)},
 async push(k,tries){if(OFFM||!DK||!RS.vars[k])return;if(RS.busy[k]||RS.ld[k]){RS.queue(k);return}RS.busy[k]=1;delete RS.pend[k];
  try{const g=RS.gen,val=RS.vars[k][0](),ev=JSON.stringify(await aesEnc(DK,enc.encode(JSON.stringify(val)))),body=JSON.stringify({v:ev,base:RS.ver[k]||0});
   const r=await fetch("/api/kv/"+encodeURIComponent(k),{method:"PUT",headers:{"content-type":"application/json"},body});
   if(r.status==409){const srv=await RS.pull(k,true);if(srv!==undefined){RS.vars[k][1](mrg(k,RS.base[k]||[],RS.vars[k][0](),srv));RS.base[k]=rsCopy(srv);RS.busy[k]=0;if((tries||0)<4)return RS.push(k,(tries||0)+1)}}
   else if(r.ok){const j=await r.json();if(CK.includes(k))KV.put("c:"+k,{ver:j.ver,v:ev});if(g!==RS.gen){RS.busy[k]=0;return}RS.ver[k]=j.ver;RS.base[k]=JSON.parse(JSON.stringify(val));syncBadge(1)}else syncBadge(0)}catch(e){syncBadge(0);setTimeout(()=>RS.queue(k),5000)}RS.busy[k]=0},
 async pull(k,raw){const r=await RS.get(k);if(!r||r.v==null||!DK)return undefined;try{const val=JSON.parse(dec.decode(await aesDec(DK,JSON.parse(r.v))));if(!raw){}RS.ver[k]=r.ver;return val}catch(e){return undefined}},
 async poll(first){if(OFFM||!REMOTE||!DK||!ME)return;if(RS.pl&&Date.now()-RS.pl<120000){if(!first)return;for(let i=0;i<600&&RS.pl;i++)await new Promise(z=>setTimeout(z,200));if(!DK||!ME)return}const g=RS.gen,tk=RS.pl=Date.now();try{const r=await fetch("/api/ver",{cache:"no-store"});if(!r.ok){syncBadge(0);return}const V=await r.json();syncBadge(1);let ch=0;
  for(const k in RS.vars){if(((V[k]||0)>(RS.ver[k]||0)||(first&&V[k]&&V[k]!=RS.ver[k]))&&!RS.pend[k]&&!RS.busy[k]&&!RS.ld[k]){const srv=await RS.pull(k);if(g!==RS.gen)return;if(srv===undefined)continue;delete RS.miss[k];const loc=RS.vars[k][0]();RS.vars[k][1](mrg(k,RS.base[k]||[],loc,srv));RS.base[k]=JSON.parse(JSON.stringify(srv));ch=1;
    if(JSON.stringify(RS.vars[k][0]())!==JSON.stringify(srv))RS.queue(k)}}
  const s=await RS.get("dt_sec");if(s&&s.v)SECC=JSON.parse(s.v);
  offSync(first).catch(()=>{});
  if(ch&&first)rsShow();else if(ch&&!$("dlg").classList.contains("open")&&!document.querySelector(".cfm")&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){try{refresh();if(CUR=="agenda"){agendaV();afterRender("agenda")}else if(CUR=="week"){weekV();afterRender("week")}else if(CUR=="base"){baseV();afterRender("base")}}catch(e){}}else if(ch)navR()}catch(e){syncBadge(0)}finally{if(RS.pl===tk)RS.pl=0}}};
/* دمج حسب المفتاح: بلا تعديل محلي تُعتمد نسخة الخادم؛ وسجل العمليات (بلا id) يُجمع سطراً بسطر */
function mrg(k,base,loc,srv){const J=JSON.stringify;if(J(loc)===J(base))return srv;if(k=="dt_aud"){const S=new Set([...base,...srv].map(J));return loc.filter(x=>!S.has(J(x))).concat(srv).slice(0,3000)}return mergeById(base,loc,srv)}
function mergeById(base,loc,srv){const B=new Map(base.map(x=>[x.id,JSON.stringify(x)])),L=new Map(loc.map(x=>[x.id,x])),S=new Map(srv.map(x=>[x.id,x]));const out=[];
 srv.forEach(x=>{const l=L.get(x.id);if(l){out.push(B.has(x.id)&&JSON.stringify(l)!==B.get(x.id)?l:x)}else if(!B.has(x.id))out.push(x)});
 loc.forEach(x=>{if(!S.has(x.id)&&(!B.has(x.id)||JSON.stringify(x)!==B.get(x.id)))out.unshift(x)});
 if(!base.length&&!srv.length)return loc;return out}
async function rsFresh(k){if(!REMOTE||!DK||!RS.vars[k]||RS.pend[k]||RS.busy[k]||RS.ld[k])return;const srv=await RS.pull(k);if(srv===undefined)return;const loc=RS.vars[k][0]();RS.vars[k][1](mrg(k,RS.base[k]||[],loc,srv));RS.base[k]=JSON.parse(JSON.stringify(srv));if(JSON.stringify(RS.vars[k][0]())!==JSON.stringify(srv))RS.queue(k)}
async function rsFlush(k){if(OFFM||!REMOTE||!RS.vars[k])return true;clearTimeout(RS.pend[k]);delete RS.pend[k];for(let i=0;i<40&&RS.busy[k];i++)await new Promise(r=>setTimeout(r,100));await RS.push(k);return !RS.pend[k]&&JSON.stringify(RS.base[k])===JSON.stringify(RS.vars[k][0]())}
document.addEventListener("visibilitychange",()=>{if(!document.hidden){dayEnd();try{RS.poll()}catch(e){}}else{["dt_nt","dt_td"].forEach(k=>{if(RS.pend[k])rsFlush(k)})}});
function syncBadge(ok){const b=$("syncB");if(b){b.className="syncb "+(ok?"on":"off");b.title=ok?"متصل بالخادم — المعطيات محفوظة":"تعذر الاتصال بالخادم، سيعاد المحاولة تلقائياً"}}
setInterval(()=>RS.poll(),15000);
/* ---------- trusted devices ---------- */
const DEVK="dt_dev";
/* شاشة الفتح: لوغو متحرك يبقى ظاهراً إلى أن تجهز المنصة (لا شاشة فارغة)، ثم يتلاشى بهدوء */
const thC=c=>{const m=document.querySelector('meta[name="theme-color"]');if(m)m.content=c};
function bootOut(){const b=document.getElementById("boot");if(!b||b.dataset.o)return;b.dataset.o=1;let left=0;try{const a=b.querySelector(".chk").getAnimations()[0];if(a)left=1650-(a.currentTime||0)}catch(e){}setTimeout(()=>{thC("#123F73");if(!ME)try{lgPlay()}catch(e){}b.classList.add("out");setTimeout(()=>b.remove(),520)},Math.max(0,left))}
/* التطبيق المثبّت على الهاتف: الدخول مرة واحدة في اليوم. DAYS = نهاية جلسة اليوم (0: يُطبَّق الخروج عند عدم النشاط) */
const APPM=(matchMedia("(display-mode: standalone)").matches||navigator.standalone===true)&&/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);let DAYS=0;
function dayEnd(){if(!ME||!DAYS||Date.now()<DAYS)return;$("logout").onclick(null,true);$("lerr").textContent="انتهت جلسة اليوم، يُرجى تسجيل الدخول من جديد."}
setInterval(dayEnd,60000);
(function(){const of=window.fetch.bind(window);window.fetch=(u,o={})=>{if(typeof u=="string"&&u.startsWith("/api/")){if(OFFM&&u!="/api/ping")return Promise.reject(new TypeError("offline"));const t=localStorage.getItem(DEVK);if(t){o=Object.assign({},o);o.headers=Object.assign({},o.headers||{},{"x-dev":t})}
 return of(u,o).then(r=>{if(r.status==401&&!u.startsWith("/api/dev/activate"))r.clone().json().then(j=>{if(j&&j.error=="device")devBlock(false);if(j&&j.error=="tfa")tfaExpired()}).catch(()=>{});return r})}return of(u,o)}})();
function devName(){const ua=navigator.userAgent,m=/Mobi|Android|iPhone/i.test(ua)?"هاتف":/iPad|Tablet/i.test(ua)?"لوحة إلكترونية":"حاسوب",b=/Edg\//.test(ua)?"Edge":/Chrome\//.test(ua)?"Chrome":/Firefox\//.test(ua)?"Firefox":/Safari\//.test(ua)?"Safari":"متصفح";return m+" – "+b}
function devBlock(first){if(document.getElementById("devB"))return;try{rsWipe()}catch(e){}bootOut();document.body.classList.add("devlock");const m=document.createElement("div");m.id="devB";m.className="cfm";
 m.innerHTML=`<form class="cfb" id="devF"><h3>${ic("lock",18)} تفعيل هذا الجهاز</h3>${first?`<p>لم يُفعَّل أي جهاز بعد. سيُعتمد هذا الجهاز أولَ جهاز موثوق، ثم لا يمكن فتح المنصة من أي جهاز آخر إلا برمز تفعيل يُنشأ من الإعدادات.</p><label class="fld">الاسم الكامل<input id="devN" maxlength="40" required minlength="3" placeholder="الاسم والنسب" autocomplete="name"></label>`:`<p>يُرجى إدخال الاسم الكامل ورمز التفعيل.</p><label class="fld">الاسم الكامل<input id="devN" maxlength="40" required minlength="3" placeholder="الاسم والنسب" autocomplete="name"></label><label class="fld">رمز التفعيل<input id="devC" dir="ltr" placeholder="XXXX-XXXX" autocomplete="off" required style="text-align:center;letter-spacing:3px;font-size:18px"></label>`}<div class="lerr" id="devE" style="color:var(--err);font-size:13px;min-height:18px"></div><div class="cfa"><button class="btn" type="submit">تفعيل</button></div></form>`;
 document.body.appendChild(m);
 $("devF").onsubmit=async e=>{e.preventDefault();$("devE").textContent="";try{const r=await fetch("/api/dev/activate",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({code:first?"":$("devC").value,name:$("devN").value.trim().replace(/\s+/g," ")+" – "+devName()})});const j=await r.json().catch(()=>({}));
  if(r.ok&&j.token){localStorage.setItem(DEVK,j.token);location.reload();return}
  $("devE").textContent=r.status==429?"محاولات كثيرة خاطئة. يُرجى الانتظار 30 دقيقة.":"رمز التفعيل غير صحيح أو منتهي الصلاحية."}catch(x){$("devE").textContent="تعذر الاتصال بالخادم"}}}
const HOSTED=/^https?:/.test(location.protocol)&&!/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
function netFail(){let m=document.getElementById("netF");if(m)return;bootOut();m=document.createElement("div");m.id="netF";m.className="cfm";m.innerHTML=`<div class="cfb"><h3>تعذر الاتصال بالخادم</h3><p>لا يمكن فتح المنصة دون اتصال بالخادم، حتى لا تُنشأ نسخة منفصلة على هذا الجهاز. يُرجى التحقق من الاتصال بالإنترنت ثم إعادة المحاولة.</p><div class="cfa"><button type="button" class="btn" id="nfR">إعادة المحاولة</button></div></div>`;document.body.appendChild(m);document.getElementById("nfR").onclick=()=>location.reload()}
async function tryJ(u){for(let i=0;i<4;i++){try{const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);const r=await fetch(u,{cache:"no-store",signal:c.signal});clearTimeout(t);if(r.ok)return await r.json();if(r.status<500&&r.status!=408&&r.status!=429)return null}catch(e){}await new Promise(z=>setTimeout(z,1500*(i+1)))}return null}
const DBREADY=(async()=>{await KV.open();if(!/^https?:/.test(location.protocol))return;
 const sp=localStorage.getItem(DEVK)?tryJ("/api/kv/dt_sec"):null,off=await offGet(),j=await (off?offPing():tryJ("/api/ping"));if(off&&!j){offStart(off);return}
 if(!(j&&j.ok)){if(HOSTED){netFail();await new Promise(()=>{})}return}
 if(j.trusted===false){devBlock(!!j.first);await new Promise(()=>{})}
 const s=await (sp||tryJ("/api/kv/dt_sec"));
 if(!s&&off){offStart(off);return}if(!s){netFail();await new Promise(()=>{})}
 REMOTE=true;SECC=s.v?JSON.parse(s.v):{acc:{}};SECV=s.ver||0;
 const h=document.querySelector(".login .hint");if(h&&Object.keys(SECC.acc).length)h.remove()})();
/* لا يظهر شيء قبل التأكد من أن الجهاز موثوق */
DBREADY.finally(()=>document.body.classList.remove("boot"));
(function(){const lf=$("lf"),btn=lf.querySelector("button[type=submit]");const rm=document.createElement("label");rm.className="remb";rm.innerHTML='<input type="checkbox" id="lrem"><span>البقاء متصلاً طيلة اليوم '+(APPM?"(على هاتفي الشخصي)":"(على حاسوب المكتب فقط)")+'</span>';lf.insertBefore(rm,btn);
 if(APPM){$("lrem").checked=localStorage.getItem("dt_rem")!="0";$("lrem").onchange=()=>{try{localStorage.setItem("dt_rem",$("lrem").checked?"1":"0")}catch(e){}}}
 {const cw=document.createElement("div");cw.className="capsw";cw.hidden=true;cw.textContent="تنبيه: زر الأحرف الكبيرة (Caps Lock) مفعّل";$("lerr").before(cw);const ck=e=>{if(e.getModifierState)cw.hidden=!e.getModifierState("CapsLock")};$("lp").addEventListener("keyup",ck);$("lp").addEventListener("keydown",ck)}
 const fg=document.createElement("button");fg.type="button";fg.className="lnk forgot";fg.textContent="نسيت كلمة المرور؟";btn.after(fg);fg.onclick=forgotPw})();
(function(){const h=document.querySelector(".login .hint");if(!h)return;const n=Object.keys(SEC.get().acc).length;if(n)h.remove();else h.remove()})();
/* فتح سريع: تُقرأ أولاً النسخة المشفرة المحفوظة على الجهاز (c:<key>) ثم يُجلب ما تغير فقط (RS.poll).
   بدون نسخة محلية: تُحمَّل المفاتيح الأساسية أولاً، والباقي في الخلفية (RS.rest)؛ لا يُرسل أي مفتاح قبل اكتمال تحميله (RS.ld). */
const RSK=["dt_files","dt_bank","dt_agenda","dt_cag","dt_aud","dt_dir","dt_prog","dt_pdir","dt_pref","dt_cfg"];
const OFFK=["dt_td","dt_nt"],CK=[...RSK,...OFFK];
const rsCopy=v=>JSON.parse(JSON.stringify(v));
const rsSet=(k,v)=>{RS.vars[k][1](v);if(k=="dt_agenda"&&!ME)AG=v};
async function rsCached(k){const c=await KV.raw("c:"+k);if(!c||!c.v||!(c.ver>0))return false;try{const v=JSON.parse(dec.decode(await aesDec(DK,JSON.parse(c.v))));if(!Array.isArray(v))return false;RS.ver[k]=c.ver;RS.base[k]=rsCopy(v);rsSet(k,v);return true}catch(e){return false}}
function rsWipe(){CK.forEach(k=>KV.put("c:"+k,null));KV.put("_sess",null);KV.put("_off",null);try{caches.delete("dai-shell")}catch(e){}}
function rsPill(on){let p=$("rsP");if(!on){p&&p.remove();return}if(p)return;p=document.createElement("div");p.id="rsP";p.setAttribute("role","status");p.style.cssText="position:fixed;bottom:76px;left:50%;transform:translateX(-50%);z-index:60;background:#123F73;color:#fff;font-size:12.5px;padding:7px 14px;border-radius:99px;box-shadow:0 4px 14px rgba(0,0,0,.25);pointer-events:none;white-space:nowrap";p.textContent="جارٍ تحميل باقي المعطيات…";document.body.appendChild(p)}
const rsBusyUI=()=>$("dlg").classList.contains("open")||document.querySelector(".cfm")||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)||document.activeElement.isContentEditable;
function rsShow(){if(!ME)return;try{if(rsBusyUI())navR();else if(["base","dir","audit","progresults","prog","pdir","week","agenda","report"].includes(CUR))show(CUR);else refresh()}catch(e){}}
/* قبل النسخ الاحتياطي أو الاسترجاع: التأكد من اكتمال كل المعطيات */
async function rsAll(){if(!REMOTE)return true;await RS.rest;await RS.poll(1);if(RSK.some(k=>RS.ld[k]||RS.miss[k])){toast("تعذر تحميل كل المعطيات، يُرجى إعادة المحاولة بعد قليل");return false}return true}
async function loadData(id){const g=++RS.gen,late=[],must=["dt_files","dt_agenda","dt_cag","dt_pref","dt_cfg"].concat(id=="ctrl"?"dt_prog":[]);RS.miss={};
 RSK.forEach(k=>{RS.ld[k]=1;RS.ver[k]=0;RS.base[k]=[];rsSet(k,[])});
 await Promise.all(RSK.map(async k=>{if(REMOTE&&RS.cok&&await rsCached(k)){delete RS.ld[k];return}if(REMOTE&&!must.includes(k)){late.push(k);return}
  let v=await KV.get(k);if(v===undefined||(v&&v.enc))v=LS.get(k,null)||[];v=Array.isArray(v)?v:[];rsSet(k,v);delete RS.ld[k];if(!REMOTE||(!(RS.ver[k]>0)&&v.length))await KV.set(k,v);try{localStorage.removeItem(k)}catch(e){}}));
 RS.rest=late.length?(async()=>{rsPill(1);try{await Promise.all(late.map(async k=>{const r=await RS.get(k);if(g!==RS.gen||!DK)return;let srv=[];if(!r)RS.miss[k]=1;else if(r.v!=null){try{srv=JSON.parse(dec.decode(await aesDec(DK,JSON.parse(r.v))));RS.ver[k]=r.ver}catch(e){RS.miss[k]=1;srv=[]}}else srv=LS.get(k,null)||[];
   if(g!==RS.gen)return;if(!Array.isArray(srv))srv=[];const loc=RS.vars[k][0]();RS.base[k]=RS.ver[k]>0?rsCopy(srv):[];rsSet(k,mrg(k,[],loc,srv));delete RS.ld[k];if(loc.length||(!RS.ver[k]&&srv.length))RS.queue(k)}))}finally{if(g===RS.gen){rsPill(0);rsShow()}}})():Promise.resolve();
 D.forEach(x=>{if(x.units)x.units=x.units.map(u=>UREN[u]||u)});
 /* encrypt any plain files left from before */
 if(idb){try{const st=idb.transaction("f").objectStore("f"),req=st.getAllKeys();req.onsuccess=async()=>{for(const k of req.result){const v=await new Promise(r=>{const q=idb.transaction("f").objectStore("f").get(k);q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)});if(v instanceof Blob)putFile(k,v)}}}catch(e){}}}
function save(){KV.set("dt_files",D);try{bellR()}catch(e){}}
function saveBank(){BANK.forEach(x=>delete x.__try);KV.set("dt_bank",BANK)}
const MEM={};let idb=null;
try{const r=indexedDB.open("dtfiles",1);r.onupgradeneeded=()=>r.result.createObjectStore("f");r.onsuccess=()=>idb=r.result}catch(e){}
function putFile(k,blob){MEM[k]=blob;(async()=>{try{if(REMOTE&&DK){const o={enc:1,type:blob.type,...(await aesEnc(DK,new Uint8Array(await blob.arrayBuffer())))};await fetch("/api/kv/"+encodeURIComponent("f:"+k),{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify({v:JSON.stringify(o)})});return}const o=DK?{enc:1,type:blob.type,...(await aesEnc(DK,new Uint8Array(await blob.arrayBuffer())))}:blob;idb&&idb.transaction("f","readwrite").objectStore("f").put(o,k)}catch(e){}})()}
function delFile(k){delete MEM[k];if(REMOTE)fetch("/api/kv/"+encodeURIComponent("f:"+k),{method:"DELETE"}).catch(()=>{});try{idb&&idb.transaction("f","readwrite").objectStore("f").delete(k)}catch(e){}}
function getFile(k){return new Promise(async res=>{if(MEM[k])return res(MEM[k]);if(REMOTE&&DK){try{const r=await RS.get("f:"+k);if(r&&r.v){const v=JSON.parse(r.v);const b=new Blob([await aesDec(DK,v)],{type:v.type||""});MEM[k]=b;return res(b)}}catch(e){}return res(null)}if(!idb)return res(null);try{const r=idb.transaction("f").objectStore("f").get(k);r.onsuccess=async()=>{const v=r.result;if(v&&v.enc){if(!DK)return res(null);try{const b=new Blob([await aesDec(DK,v)],{type:v.type||""});MEM[k]=b;res(b)}catch(e){res(null)}}else res(v||null)};r.onerror=()=>res(null)}catch(e){res(null)}})}
async function dlKey(k,name){const b=await getFile(k);if(!b){toast(OFFM?"تعذر فتح المرفق: المرفقات غير متاحة بدون اتصال بالإنترنت":"الملف غير متوفر في هذا المتصفح");return}saveBlob(b,name)}

/* deadlines */
const isOpen=x=>x.status<2;
const dueCls=x=>{if(!isOpen(x)||!x.due)return "";const n=daysTo(x.due);return n<0?"dr":n<=5?"do":"dg"};
const isLate=x=>dueCls(x)=="dr";
function dueChip(x){if(!x.due)return '<span class="dch dn">—</span>';const c=dueCls(x);if(!c)return `<span class="dch dn">${fmt(x.due)}</span>`;const n=daysTo(x.due);
 return `<span class="dch ${c}" title="${n<0?"تجاوز الأجل منذ "+dN(-n):n==0?"ينتهي الأجل اليوم":"يتبقى "+dN(n)}">${fmt(x.due)}</span>`}
const isArch=x=>x.status==2&&fDate(x).slice(0,4)<today.slice(0,4);
const dLeft=x=>{if(!x.due||!isOpen(x))return "";const n=daysTo(x.due);return `<small class="dleft ${n<0?"r":n<=3?"o":""}">${n<0?"متأخر بـ "+dN(-n):n==0?"ينتهي اليوم":"باقي "+dN(n)}</small>`};
const st=x=>`<span class="st s${[1,2,3][x.status]||1}">${STATUSES[x.status]||STATUSES[0]}</span>`;
const urgB=x=>x.urg?`<span class="urg u${x.urg}">${URG[x.urg]}</span>`:"";
const typB=x=>x.type==1?`<span class="typb">${ic("building",12)}سؤال برلماني</span>`:"";
const unitsTxt=x=>{const u=x.units||[];return u.length>=UNITS.length&&UNITS.every(v=>u.includes(v))?"جميع الوحدات (تعمم)":u.join("، ")||"—"};

/* ---------- audit ---------- */
function aud(a,r){if(OFFM)return;AUD.unshift({t:now(),u:ME?ME.id:"",a,r:r||""});if(AUD.length>3000)AUD.length=3000;KV.set("dt_aud",AUD)}

function toast(t){const el=$("toast");el.textContent=t;el.classList.toggle("bad",/تعذر|يُرجى|غير صحيحة|يجب|مكرر|غير متطابق|غير متوفر/.test(t));el.classList.add("show");clearTimeout(toast.h);toast.h=setTimeout(()=>el.classList.remove("show"),2800)}
function closeD(){$("dlg").classList.remove("open");closeD.guard=null}
/* إغلاق من طرف المستخدم: ينبه عند وجود تعديلات غير محفوظة */
function tryCloseD(){const g=closeD.guard;if(g&&$("dlg").classList.contains("open")&&g()){if(document.querySelector(".cfm"))return;confirmBox("لقد أجريت تعديلات على هذا الملف لم يتم حفظها بعد. هل تريد الخروج دون حفظ؟","الخروج دون حفظ",closeD);return}closeD()}
$("dlg").onclick=e=>{if(e.target.id=="dlg")tryCloseD()};
document.addEventListener("keydown",e=>{if(e.key=="Escape"&&!document.querySelector(".cfm"))tryCloseD()});
function openDlg(html){closeD.guard=null;$("dIn").innerHTML=html;$("dlg").classList.add("open");$("dIn").querySelectorAll("[data-close]").forEach(b=>b.onclick=tryCloseD);$("dIn").scrollTop=0}
function confirmBox(msg,yes,cb){const m=document.createElement("div");m.className="cfm";m.innerHTML=`<div class="cfb" role="dialog" aria-modal="true"><h3>تأكيد</h3><p>${msg}</p><div class="cfa"><button type="button" class="btn ${/حذف/.test(yes)?"danger-s":""}" id="cfY">${yes}</button><button type="button" class="btn o" id="cfN">إلغاء</button></div></div>`;
 document.body.appendChild(m);m.onclick=e=>{if(e.target==m)m.remove()};m.querySelector("#cfN").onclick=()=>m.remove();m.querySelector("#cfY").onclick=()=>{m.remove();cb()};m.querySelector("#cfY").focus()}

/* ---------- session & preferences ---------- */
let ME=null,VIEWS=[],CUR="";
const NTD={ag:true,ag1:true,ag1t:"15:00",ag0:true,ag0t:"08:00",agh:true,aghm:60,fl:true,f3:false,f1:true,f0:true,ft:"09:00",fl8:true};
const DEF={nt:null,pal:"sky",ringH:3,idle:60,theme:"light",font:"m",glass:true,zel:true,dueDays:5,sidec:true};
/* إعدادات موحدة بين الأجهزة (dt_cfg، لكل حساب) — ما عدا المظهر فهو خاص بكل جهاز */
var CFG=[];const SHK=["nt","ringH","idle","dueDays","sound"];
const cfgOf=id=>(Array.isArray(CFG)?CFG:[]).find(c=>c&&c.id==id);
function P(){const k="dt_p_"+(ME?ME.id:"_"),s=LS.get(k,{});if(ME&&s.idleV!==2){s.idle=60;s.idleV=2;LS.set(k,s)}if(ME&&s.sidecV!==1){s.sidec=true;s.sidecV=1;LS.set(k,s)}const c=ME?cfgOf(ME.id):null,sh={};if(c)SHK.forEach(x=>{if(x in c)sh[x]=c[x]});return {...DEF,...s,...sh}}
function cfgPush(){if(!ME)return;const p=P(),o={id:ME.id,t:now()};SHK.forEach(x=>{if(x in p)o[x]=p[x]});CFG=(Array.isArray(CFG)?CFG:[]).filter(c=>c&&c.id!=ME.id).concat(o);KV.set("dt_cfg",CFG)}
function setP(k,v){const p=P();p[k]=v;LS.set("dt_p_"+ME.id,p);if(SHK.includes(k)){const c=cfgOf(ME.id);if(c){c[k]=v;c.t=now();KV.set("dt_cfg",CFG)}else cfgPush()}applyPrefs();if(k=="idle")idleReset()}
const SETDEF={"المظهر":["theme","pal","font"],"الإشعارات":["sound","nt","ringH","dueDays"],"حسابي":["idle"]};
const mq=window.matchMedia?matchMedia("(prefers-color-scheme: dark)"):null;
function isDark(){const t=P().theme,h=new Date().getHours();return t=="dark"||(t=="auto"&&mq&&mq.matches)||(t=="time"&&(h>=19||h<7))}
function applyPrefs(){const p=P(),b=document.body;b.classList.toggle("glass",!!p.glass);b.classList.toggle("sidec",!!p.sidec&&innerWidth>760);
 b.classList.toggle("dark",isDark());b.classList.toggle("noglass",!p.glass);b.classList.toggle("nozel",!p.zel);b.dataset.font=p.font;b.dataset.pal=p.pal||"sky";
 $("thm").innerHTML=ic(isDark()?"sun":"moon",19);$("thm").title=isDark()?"الوضع العادي":"الوضع الليلي";try{bellR()}catch(e){}}
mq&&mq.addEventListener&&mq.addEventListener("change",()=>ME&&applyPrefs());
$("thm").onclick=()=>setP("theme",isDark()?"light":"dark");

$("lu").innerHTML=ACCOUNTS.map(a=>`<option value="${a.id}">${a.name}</option>`).join("");$("lu").value="sec";
function ldOn(m){let o=$("ldOv");if(!o){o=document.createElement("div");o.id="ldOv";o.setAttribute("role","status");o.innerHTML='<div class="ldbx"><div class="lgL">'+(document.querySelector("#boot .lgI,.llogo .lgI")||{outerHTML:""}).outerHTML+'</div><b id="ldM"></b><small>يرجى الانتظار، قد يستغرق ذلك بضع ثوانٍ</small></div>';document.body.appendChild(o)}$("ldM").textContent=m}
function ldOff(){const o=$("ldOv");if(o)o.remove()}
$("lf").onsubmit=async e=>{e.preventDefault();try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(_){}
 const L=LOCK.get();if(L.until>Date.now()){$("lerr").textContent="تم إيقاف الدخول مؤقتاً بعد محاولات خاطئة متكررة. أعد المحاولة بعد "+Math.ceil((L.until-Date.now())/60000)+" دقيقة";return}
 ldOn("جارٍ تسجيل الدخول…");try{await DBREADY}catch(_){}const id=$("lu").value,pw=$("lp").value;$("lerr").textContent="";const btn=$("lf").querySelector("button[type=submit]");btn&&(btn.disabled=true);
 ldOn("جارٍ التحقق من كلمة المرور…");const tp=REMOTE?tfaInfo():null;let r;try{r=await SEC.unlock(id,pw)}finally{btn&&(btn.disabled=false)}if(!r||r=="default"||r=="must")ldOff();
 if(!r){const l=LOCK.fail();$("lerr").textContent=l.until>Date.now()?"تم إيقاف الدخول لمدة 15 دقيقة بعد 5 محاولات خاطئة":"كلمة المرور غير صحيحة (المحاولات المتبقية: "+(5-l.n)+")";return}
 LOCK.reset();$("lp").value="";
 if(REMOTE&&r!="default"){ldOff();if(!(await tfaGate(id,0,tp))){DK=null;return}}
 if(r=="default"){if(!DK){const others=Object.keys(SEC.get().acc);if(others.length){$("lerr").textContent="كلمة المرور غير صحيحة";return}DK=await crypto.subtle.generateKey({name:"AES-GCM",length:256},true,["encrypt","decrypt"])}}
 if(r=="default"||r=="must"){ldOff();forcePw(id);return}ldOn("جارٍ تحميل المعطيات…");try{await loadData(id);login(id);saveSess(id)}finally{ldOff()}};
const endOfDay=()=>{const d=new Date();d.setHours(23,59,59,999);return d.getTime()};
async function saveSess(id){try{localStorage.removeItem("dt_sess");if(!$("lrem")||!$("lrem").checked){KV.put("_sess",null);return}const raw=await crypto.subtle.exportKey("raw",DK);const k=await crypto.subtle.importKey("raw",raw,"AES-GCM",false,["encrypt","decrypt"]);const exp=endOfDay();KV.put("_sess",{id,k,exp});if(APPM){DAYS=exp;idleReset()}}catch(e){}}
/* ---------- التحقق بخطوتين ---------- */
async function tfaInfo(){try{const r=await fetch("/api/tfa",{cache:"no-store"});return r.ok?await r.json():null}catch(e){return null}}
async function tfaGate(id,quiet,pre){if(OFFM){RS.cok=true;return true}const j=await (pre||tfaInfo());RS.cok=!!j;/* النسخة المحلية لا تُفتح إلا بعد جواب الخادم عن التحقق بخطوتين */if(!j)return true;const need=j.on||j.acc[id]||(j.req&&j.req[id]);if(!need)return true;if(j.sess&&j.sess.acc==id&&(quiet||j.hours<24||j.sess.exp>=endOfDay()))return true;/* رمز ستنتهي صلاحيته خلال اليوم: يُطلب الآن مع كلمة المرور بدل مقاطعة العمل لاحقاً */
 if(!j.acc[id]){if(quiet)return false;return await tfaSetup(id,1)}return await tfaAsk(id)}
function tfaAsk(id){return new Promise(res=>{const m=document.createElement("div");m.className="cfm";const a=ACCOUNTS.find(x=>x.id==id);
 m.innerHTML=`<form class="cfb" role="dialog" aria-modal="true" id="tfF"><h3>التحقق بخطوتين</h3><p>أدخل الرمز المكون من 6 أرقام الظاهر في تطبيق المصادقة (Google Authenticator) لحساب «${esc(a?a.name:id)}».</p><input id="tfC" inputmode="numeric" autocomplete="one-time-code" dir="ltr" maxlength="11" style="font-size:22px;text-align:center;letter-spacing:4px;width:100%" placeholder="000000"><small class="fh" style="display:block;margin-top:6px">إذا فقدت الهاتف، أدخل أحد الرموز الاحتياطية.</small><p id="tfE" class="err" style="color:#b42318;min-height:1em"></p><div class="cfa"><button class="btn" type="submit">تأكيد</button><button class="btn o" type="button" id="tfX">إلغاء</button></div></form>`;
 document.body.appendChild(m);$("tfC").focus();$("tfX").onclick=()=>{m.remove();res(false)};
 $("tfF").onsubmit=async e=>{e.preventDefault();const c=$("tfC").value.trim();if(!c)return;$("tfE").textContent="";try{const r=await fetch("/api/tfa/verify",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({acc:id,code:c})});
  if(r.ok){m.remove();res(true);return}const j=await r.json().catch(()=>({}));$("tfE").textContent=j.error=="locked"?"تم إيقاف المحاولة 15 دقيقة بعد رموز خاطئة متكررة":j.error=="notset"?"هذا الحساب غير مفعّل للتحقق بخطوتين":"الرمز غير صحيح أو انتهت صلاحيته";$("tfC").select()}catch(err){$("tfE").textContent="تعذر الاتصال بالخادم"}}})}
let TFX=0;async function tfaExpired(){if(TFX||!ME)return;TFX=1;const ok=await tfaAsk(ME.id);TFX=0;if(ok)location.reload();else{clearSess();location.reload()}}
/* ---------- دليل الطوارئ (للطباعة) ---------- */
function emgPrint(){const S=(t,L)=>`<h3 style="margin:16px 0 6px;font-size:16px;border-bottom:1px solid #999;padding-bottom:3px">${t}</h3><ol style="margin:0;padding-inline-start:20px;line-height:1.9;font-size:14px">${L.map(x=>`<li>${x}</li>`).join("")}</ol>`;
 printDoc("دليل الطوارئ",`<h1 style="text-align:center;font-size:20px;margin:0 0 4px">دليل الطوارئ</h1><p style="font-size:13px;text-align:center">يُحفظ هذا الدليل مطبوعاً لدى الكتابة. لا يتضمن أي كلمة مرور أو رمز.</p>`+
 S("1. ضياع الهاتف أو حذف تطبيق المصادقة (Google Authenticator)",["الدخول بكلمة المرور ثم بأحد <b>الرموز الاحتياطية</b> المطبوعة بدل رمز التطبيق (كل رمز يُستعمل مرة واحدة).","من حساب الكتابة: الإعدادات ← الحسابات والأمان ← التحقق بخطوتين ← <b>إعادة التعيين (هاتف جديد)</b> للحساب المعني.","مسح رمز QR الجديد بالهاتف الجديد، وحفظ الرموز الاحتياطية الجديدة (تُلغى القديمة).","بالنسبة لحساب الكتابة المشترك: يمسح جميع المستعملين رمز QR الجديد في نفس الوقت."])+
 S("2. نسيان كلمة المرور",["في صفحة الدخول: <b>نسيت كلمة المرور؟</b> ثم إدخال <b>رمز الاسترجاع</b> المحفوظ (مطبوعاً أو في البريد الإلكتروني).","تعيين كلمة مرور جديدة قوية، ثم حفظ رمز الاسترجاع الجديد الذي يظهر.","حسابات السيد المدير والمكلف بمراقبة التدبير: يمكن لحساب الكتابة إعادة تعيين كلمة المرور من الإعدادات ← الحسابات والأمان."])+
 S("3. سرقة أو ضياع حاسوب أو هاتف مفعَّل",["من جهاز آخر مفعَّل (حساب الكتابة): الإعدادات ← الحسابات والأمان ← الأجهزة الموثوقة ← <b>حذف</b> الجهاز المعني فوراً.","تغيير كلمة مرور الحساب الذي كان مفتوحاً على ذلك الجهاز.","إذا كان الهاتف يحمل تطبيق المصادقة: تطبيق الخطوات الواردة في الحالة 1."])+
 S("4. وصول تنبيه أمني غير متوقع",["تنبيه «تفعيل جهاز جديد» لم تقوموا به: حذف ذلك الجهاز فوراً من الأجهزة الموثوقة.","تنبيه «رموز تحقق خاطئة متتالية»: التأكد من الشخص المعني، وتغيير كلمة مرور الحساب إذا لزم.","مراجعة <b>سجل الخادم</b> في الإعدادات ← الحسابات والأمان لمعرفة الجهاز والعملية."])+
 S("5. المنصة لا تُفتح أو رسالة «تعذر الاتصال بالخادم»",["التأكد من الاتصال بالإنترنت ثم الضغط على «إعادة المحاولة».","تحديث الصفحة (Ctrl + F5 على الحاسوب، أو إغلاق المتصفح وإعادة فتحه على الهاتف).","إذا ظهر طلب «تفعيل هذا الجهاز» على جهاز كان مفعَّلاً: طلب رمز تفعيل جديد من حساب الكتابة (قد يكون الجهاز حُذف بعد 90 يوماً دون استعمال)."])+
 S("6. حذف أو تعديل معطيات بالخطأ",["عدم إدخال تعديلات أخرى على نفس المعطيات.","الخادم يحتفظ بنسخة يومية لآخر 14 يوماً، والنسخة الأسبوعية تصل إلى البريد الإلكتروني.","التواصل مع مسؤول المنصة لاسترجاع النسخة المناسبة."])+
 S("7. مغادرة موظف(ة)",["حذف أجهزته من الأجهزة الموثوقة.","إذا كان يستعمل حساباً مشتركاً: تغيير كلمة المرور، وإعادة تعيين التحقق بخطوتين ومسح رمز QR الجديد من طرف باقي المستعملين."])+
 `<h3 style="margin:16px 0 6px;font-size:16px;border-bottom:1px solid #999;padding-bottom:3px">ما يجب حفظه في مكان آمن (ظرف مغلق)</h3><ul style="line-height:1.9;font-size:14px;margin:0"><li>رمز الاسترجاع لكل حساب.</li><li>الرموز الاحتياطية للتحقق بخطوتين لكل حساب.</li><li>لا تُحفظ كلمات المرور ولا صور رمز QR في الهاتف أو على الورق.</li></ul>`,{raw:1});aud("طباعة دليل الطوارئ")}
function tfaQR(sec,acc){const a=ACCOUNTS.find(x=>x.id==acc),lab=encodeURIComponent("منصة التتبع:"+(a?a.name:acc)),u=`otpauth://totp/${lab}?secret=${sec}&issuer=${encodeURIComponent("منصة التتبع")}&digits=6&period=30`;
 const q=qrcode(0,"M");q.addData(unescape(encodeURIComponent(u)));q.make();return q.createSvgTag({cellSize:5,margin:4,scalable:true})}
function tfaSetup(acc,login){return new Promise(async res=>{const r=await fetch("/api/tfa/setup",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({acc,login:login?1:0})});if(!r.ok){toast(r.status==403?"غير مسموح: هذه العملية من حساب الكتابة أو صاحب الحساب":"تعذر الإعداد");return res(false)}const {secret}=await r.json();
 const a=ACCOUNTS.find(x=>x.id==acc),m=document.createElement("div");m.className="cfm";
 m.innerHTML=`<form class="cfb" role="dialog" aria-modal="true" id="tsF" style="max-width:420px"><h3>تفعيل التحقق بخطوتين: ${esc(a?a.name:acc)}</h3>${login?`<p style="font-size:13px">التحقق بخطوتين مفروض على جميع الحسابات. فعّله الآن على هاتفك مرة واحدة، ثم ستدخل بالرمز الظاهر في التطبيق.</p>`:""}<ol style="margin:0 0 8px;padding-inline-start:18px;font-size:13px;line-height:1.7"><li>ثبّت تطبيق Google Authenticator على هاتف المستخدم (يمكن استعماله دون حساب).</li><li>اضغط «+» ثم «مسح رمز QR» وامسح الرمز أسفله.</li><li>أدخل الرمز المكون من 6 أرقام الظاهر في التطبيق.</li></ol><div style="width:220px;margin:0 auto;background:#fff;padding:4px;border-radius:8px">${tfaQR(secret,acc)}</div><details style="margin:6px 0;font-size:12px"><summary>تعذر المسح؟ أدخل المفتاح يدوياً</summary><code dir="ltr" style="display:block;word-break:break-all;user-select:all">${secret.replace(/(.{4})/g,"$1 ").trim()}</code></details><input id="tsC" inputmode="numeric" dir="ltr" maxlength="6" style="font-size:20px;text-align:center;letter-spacing:4px;width:100%" placeholder="000000"><p id="tsE" style="color:#b42318;min-height:1em"></p><div class="cfa"><button class="btn" type="submit">تأكيد التفعيل</button><button class="btn o" type="button" id="tsX">إلغاء</button></div></form>`;
 document.body.appendChild(m);$("tsC").focus();$("tsX").onclick=()=>{m.remove();res(false)};
 $("tsF").onsubmit=async e=>{e.preventDefault();const r=await fetch("/api/tfa/confirm",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({acc,code:$("tsC").value,login:login?1:0})});if(!r.ok){$("tsE").textContent="الرمز غير صحيح، تأكد من ساعة الهاتف ثم أعد المحاولة";return}
  const d=await r.json();aud("تفعيل التحقق بخطوتين لحساب "+(a?a.name:acc));
  m.innerHTML=`<div class="cfb" style="max-width:420px"><h3>تم التفعيل ✔</h3><p>الرموز الاحتياطية: يُستعمل كل رمز مرة واحدة فقط عند فقدان الهاتف. اطبعها واحفظها في مكان آمن، ولن تظهر مرة أخرى.</p><div dir="ltr" style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font:600 15px monospace;text-align:center;margin:8px 0">${d.backup.map(c=>`<span style="border:1px dashed #999;padding:6px;border-radius:6px">${c}</span>`).join("")}</div><div class="cfa"><button class="btn o" type="button" id="tsM">${ic("mail",15)}إرسال إلى بريدي</button><button class="btn o" type="button" id="tsP">طباعة</button><button class="btn" type="button" id="tsD">تم</button></div></div>`;
  $("tsM").onclick=()=>{const to=SEC.get().email||DEF_MAIL,dt=new Date().toLocaleDateString("ar-MA"),nm=a?a.name:acc,su="الرموز الاحتياطية للتحقق بخطوتين – "+nm,bo=`السلام عليكم،\n\nهذه الرموز الاحتياطية للتحقق بخطوتين لحساب «${nm}» بمنصة تتبع الملفات – مديرية الشؤون الإسلامية، أُنشئت بتاريخ ${dt}:\n\n${d.backup.join("\n")}\n\nيُستعمل كل رمز مرة واحدة فقط بدل رمز تطبيق المصادقة عند فقدان الهاتف أو حذف التطبيق.\nكل إعادة تعيين للتحقق بخطوتين تُبطل هذه الرموز.\nيُرجى الاحتفاظ بهذه الرسالة وعدم إعادة توجيهها لأي شخص.\n\nرابط المنصة: ${location.origin}`;
   window.open("https://mail.google.com/mail/?view=cm&fs=1&to="+encodeURIComponent(to.replace(/\s+/g,""))+"&su="+encodeURIComponent(su)+"&body="+encodeURIComponent(bo),"_blank","noopener")};
  $("tsP").onclick=()=>{const w=window.open("","_blank");if(!w)return;w.document.write(`<html dir="rtl"><body style="font-family:sans-serif"><h3>الرموز الاحتياطية للتحقق بخطوتين – ${esc(a?a.name:acc)}</h3><p>${new Date().toLocaleDateString("ar-MA")}</p><pre style="font-size:18px" dir="ltr">${d.backup.join("\n")}</pre></body></html>`);w.document.close();w.print()};
  $("tsD").onclick=()=>{m.remove();if(!login)tfaLoad();res(true)}}})}
async function tfaLoad(){const box=$("tfL");if(!box)return;const j=await tfaInfo();if(!j){box.innerHTML='<span class="sub">تعذر جلب الإعدادات</span>';return}const S=ME.role=="sec",L=S?ACCOUNTS:ACCOUNTS.filter(a=>a.id==ME.id);
 box.innerHTML=`${S?`<div class="axi" style="flex-wrap:wrap;gap:8px"><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="tfOn" ${j.on?"checked":""}> <b>فرض التحقق بخطوتين على جميع الحسابات</b></label><label style="display:flex;gap:6px;align-items:center">صلاحية الرمز على الجهاز: <select id="tfH">${[[1,"ساعة"],[8,"8 ساعات"],[24,"24 ساعة"],[168,"7 أيام"],[720,"30 يوماً"]].map(([v,t])=>`<option value="${v}" ${+j.hours==v?"selected":""}>${t}</option>`).join("")}</select></label></div>`:`<div class="sub" style="margin-bottom:6px">${j.on?"التحقق بخطوتين مفروض على جميع الحسابات (صلاحية "+j.hours+" ساعة)":"التحقق بخطوتين غير مفروض حالياً"}</div>`}
 <div class="axl">${L.map(a=>`<div class="axi"><span><b>${esc(a.name)}</b><small class="fh" style="display:block">${j.acc[a.id]?"✔ مفعّل":j.req&&j.req[a.id]?"في انتظار التفعيل من صاحب الحساب":"غير مفعّل"}</small></span><span style="display:flex;gap:6px">${!j.acc[a.id]&&a.id!=ME.id?(S?`${j.req&&j.req[a.id]?`<small class="fh">سيُطلب منه عند دخوله القادم</small><button class="btn o sm" type="button" data-tfq="${a.id}" data-v="0">إلغاء الطلب</button>`:`<button class="btn o sm" type="button" data-tfq="${a.id}" data-v="1">طلب التفعيل</button>`}`:`<small class="fh">يُفعِّله صاحب الحساب عند دخوله</small>`):`<button class="btn o sm" type="button" data-tfs="${a.id}">${j.acc[a.id]?"إعادة التعيين (هاتف جديد)":"تفعيل"}</button>`}${S&&j.acc[a.id]&&a.id!="sec"?`<button class="btn o sm" type="button" data-tfd="${a.id}">إلغاء</button>`:""}</span></div>`).join("")}</div>`;
 box.querySelectorAll("[data-tfs]").forEach(b=>b.onclick=()=>{const id=b.dataset.tfs;if(j.acc[id])confirmBox("إعادة التعيين تُبطل رمز QR القديم والرموز الاحتياطية السابقة. متابعة؟","متابعة",()=>tfaSetup(id));else tfaSetup(id)});
 box.querySelectorAll("[data-tfq]").forEach(b=>b.onclick=async()=>{const v=b.dataset.v=="1",r=await fetch("/api/tfa/req",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({acc:b.dataset.tfq,req:v})});if(r.ok){aud((v?"طلب تفعيل":"إلغاء طلب تفعيل")+" التحقق بخطوتين لحساب "+b.dataset.tfq);toast(v?"سيُطلب من صاحب الحساب تفعيل التحقق بخطوتين عند دخوله القادم":"تم إلغاء الطلب");tfaLoad()}else toast("غير مسموح")});
 box.querySelectorAll("[data-tfd]").forEach(b=>b.onclick=()=>confirmBox("إلغاء التحقق بخطوتين لهذا الحساب؟ إذا كان التحقق مفروضاً فلن يتمكن صاحبه من الدخول حتى يُعاد تفعيله.","إلغاء التفعيل",async()=>{const r=await fetch("/api/tfa/acc/"+b.dataset.tfd,{method:"DELETE"});if(r.ok){aud("إلغاء التحقق بخطوتين لحساب "+b.dataset.tfd);tfaLoad()}else toast("غير مسموح")}));
 const save=async()=>{const on=$("tfOn").checked,hours=+$("tfH").value;if(on&&!j.acc.sec){$("tfOn").checked=false;return toast("فعّل أولاً التحقق بخطوتين لحساب الكتابة")}
  const go=async()=>{const r=await fetch("/api/tfa/cfg",{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify({on,hours})});if(r.ok){aud((on?"فرض":"إيقاف")+" التحقق بخطوتين");toast("تم الحفظ");if(on&&!(j.sess&&j.sess.acc==ME.id)){await tfaAsk(ME.id)}tfaLoad()}else{toast(r.status==403?"هذه العملية من حساب الكتابة فقط":"تعذر الحفظ");tfaLoad()}};
  const miss=ACCOUNTS.filter(a=>!j.acc[a.id]).map(a=>a.name);if(on&&!j.on&&miss.length){$("tfOn").checked=false;confirmBox("الحسابات التالية غير مفعّلة بعد: "+miss.join("، ")+". سيُطلب من كل صاحب حساب تفعيل التحقق بخطوتين على هاتفه عند أول دخول. متابعة؟","متابعة",go)}else go()};
 if(S){$("tfOn").onchange=save;$("tfH").onchange=save}}
const clearSess=()=>{try{localStorage.removeItem("dt_sess");KV.put("_sess",null)}catch(e){}};
async function resumeSess(){try{localStorage.removeItem("dt_sess")}catch(e){}await KV.open();const s=await KV.raw("_sess");if(!s||!s.k||!s.exp||s.exp<Date.now()||!ACCOUNTS.some(a=>a.id==s.id)){clearSess();return}
 const tp=localStorage.getItem(DEVK)?tfaInfo():null;await DBREADY;if(OFFM&&!SEC.get().acc[s.id])return;if(REMOTE&&!(await tfaGate(s.id,1,tp))){clearSess();return}document.body.classList.remove("boot");if(!$("boot"))ldOn("جارٍ تحميل المعطيات…");try{await DBREADY;DK=s.k;await loadData(s.id);if(APPM)DAYS=s.exp;login(s.id,true);const v=sessionStorage.getItem("dt_view");if(v&&!OFFM){sessionStorage.removeItem("dt_view");show(v)}}catch(e){clearSess();DK=null}finally{ldOff()}}
function genTmp(){const A="ABCDEFGHJKMNPQRSTUVWXYZ23456789",r=crypto.getRandomValues(new Uint8Array(10));return [...r].map(v=>A[v%A.length]).join("")}
function showTmp(on,tp){const m=document.createElement("div");m.className="cfm";
 m.innerHTML=`<div class="cfb"><h3>كلمة المرور المؤقتة</h3><p>كلمة المرور المؤقتة لحساب ${esc(on)}. سلّموها للمعني بالأمر يداً بيد؛ لن تظهر مرة أخرى، وسيُطلب منه تعيين كلمة مرور جديدة عند أول دخول.</p><div class="reccode" dir="ltr">${tp}</div><div class="cfa"><button type="button" class="btn o" id="tpC">${ic("save",15)}نسخ</button><button type="button" class="btn" id="tpX">إغلاق</button></div></div>`;
 document.body.appendChild(m);$("tpC").onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(tp).then(()=>toast("تم النسخ"))};$("tpX").onclick=()=>m.remove()}
/* إزالة أي حساب ما زال مفتوحاً بكلمة المرور القديمة 1234 (يُعاد تفعيله من الإعدادات بكلمة مؤقتة) */
async function purgeDefault(){if(OFFM||!ME||ME.role!="sec"||!REMOTE)return;const s=SEC.get(),bad=[];for(const [id,a] of Object.entries(s.acc)){if(id==ME.id||!a.must)continue;try{const k=await pwKey("1234",ub64(a.salt));await aesDec(k,a);bad.push(id)}catch(e){}}
 if(!bad.length)return;const n=SEC.get();bad.forEach(id=>{delete n.acc[id];SECDEL.add(id)});SEC.put(n);aud("إلغاء كلمة المرور الافتراضية لحسابات غير مفعّلة",bad.join("، "));
 confirmBox(`لأسباب أمنية، أُلغيت كلمة المرور الافتراضية للحسابات التالية: <b>${bad.map(id=>esc((ACCOUNTS.find(a=>a.id==id)||{}).name||id)).join("، ")}</b>. فعّلوها من جديد من الإعدادات ← الحسابات، بكلمة مرور مؤقتة.`,"الذهاب إلى الإعدادات",()=>show("settings"))}
function genRec(){const A="ABCDEFGHJKLMNPQRSTUVWXYZ23456789",r=crypto.getRandomValues(new Uint8Array(20));let s="";r.forEach((v,i)=>{s+=A[v%A.length];if(i%4==3&&i<19)s+="-"});return s}
async function showRec(after){const code=genRec();await SEC.wrapRec(code);const m=document.createElement("div");m.className="cfm";
 m.innerHTML=`<div class="cfb"><h3>رمز الاسترجاع</h3><p>احتفظوا بهذا الرمز في مكان آمن (مطبوعاً في ظرف مغلق مثلاً). يُستعمل لاسترجاع الدخول إذا نُسيت كلمة المرور. لن يظهر مرة أخرى.</p>
 <div class="reccode" dir="ltr">${code}</div><div class="cfa"><button type="button" class="btn o" id="rcC">${ic("save",15)}نسخ</button><button type="button" class="btn o" id="rcP">${ic("print",15)}طباعة</button><button type="button" class="btn o" id="rcM">${ic("mail",15)}إرسال الرمز إلى بريدي</button></div><p class="sub" id="rcMh" style="font-size:12px;margin:6px 0 0">تُفتح رسالة جاهزة في Gmail موجّهة إلى ${esc(SEC.get().email||DEF_MAIL)}؛ يكفي الضغط على «إرسال».</p>
 <label class="remb" style="margin-top:12px"><input type="checkbox" id="rcOk"><span>احتفظت بالرمز في مكان آمن</span></label><div class="cfa"><button type="button" class="btn" id="rcD" disabled>متابعة</button></div></div>`;
 document.body.appendChild(m);
 $("rcM").onclick=()=>{const to=SEC.get().email||DEF_MAIL,d=new Date().toLocaleDateString("ar-MA"),su="رمز الاسترجاع – منصة تتبع الملفات",bo=`السلام عليكم،\n\nهذا رمز الاسترجاع الخاص بمنصة تتبع الملفات – مديرية الشؤون الإسلامية، أُنشئ بتاريخ ${d}:\n\n${code}\n\nيُستعمل هذا الرمز لاسترجاع الدخول عند نسيان كلمة المرور، عبر رابط «نسيت كلمة المرور؟» في صفحة تسجيل الدخول.\nيُرجى الاحتفاظ بهذه الرسالة وعدم إعادة توجيهها لأي شخص.\n\nرابط المنصة: https://dai-suivi.pages.dev`;
  window.open("https://mail.google.com/mail/?view=cm&fs=1&to="+encodeURIComponent(to.replace(/\s+/g,""))+"&su="+encodeURIComponent(su)+"&body="+encodeURIComponent(bo),"_blank","noopener")};
 $("rcOk").onchange=()=>$("rcD").disabled=!$("rcOk").checked;
 $("rcC").onclick=()=>{(navigator.clipboard?navigator.clipboard.writeText(code):Promise.reject()).then(()=>toast("تم نسخ الرمز")).catch(()=>toast("انسخ الرمز يدوياً"))};
 $("rcP").onclick=()=>printDoc("رمز استرجاع الدخول — منصة تتبع الملفات",`<p style="text-align:center;font-size:13px">يُحفظ في ظرف مغلق لدى المسؤول. أُنشئ بتاريخ ${fmt(today)}.</p><p style="text-align:center;font:700 26px monospace;letter-spacing:2px;direction:ltr;margin:30px 0">${code}</p>`);
 $("rcD").onclick=()=>{m.remove();aud("إنشاء رمز استرجاع");after&&after()}}
function forgotPw(){const m=document.createElement("div");m.className="cfm";
 m.innerHTML=`<form class="cfb" id="fgF"><h3>استرجاع الدخول</h3><p>أدخل رمز الاسترجاع الذي سُلّم عند إعداد المنصة، ثم عيّن كلمة مرور جديدة.</p>
 <label class="fld">الحساب<select id="fgU">${ACCOUNTS.map(a=>`<option value="${a.id}" ${a.id==$("lu").value?"selected":""}>${a.name}</option>`).join("")}</select></label>
 <label class="fld">رمز الاسترجاع<input id="fgC" dir="ltr" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" autocomplete="off" required></label>
 <div id="fgE" style="color:var(--err);font-size:13px;min-height:18px"></div><p class="sub" style="font-size:12.5px;margin:0 0 8px">يمكن أيضاً لحساب السيد المدير أو حساب الكتابة إعادة تعيين كلمة مرور الحساب الآخر من الإعدادات.</p>
 <div class="cfa"><button class="btn" type="submit">متابعة</button><button class="btn o" type="button" id="fgX">إلغاء</button></div></form>`;
 document.body.appendChild(m);$("fgC").focus();$("fgX").onclick=()=>m.remove();
 $("fgF").onsubmit=async e=>{e.preventDefault();const L=LOCK.get();if(L.until>Date.now()){$("fgE").textContent="الدخول موقوف مؤقتاً، أعد المحاولة لاحقاً";return}
  await DBREADY;const ok=await SEC.unlockRec($("fgC").value);if(!ok){LOCK.fail();$("fgE").textContent="رمز الاسترجاع غير صحيح";return}LOCK.reset();const id=$("fgU").value;m.remove();forcePw(id,true)}}
function forcePw(id,viaRec){const acc=ACCOUNTS.find(a=>a.id==id);const m=document.createElement("div");m.className="cfm";
 m.innerHTML=`<form class="cfb" id="fpF"><h3>تعيين كلمة مرور جديدة</h3><p>${esc(acc.name)}: لحماية المعطيات، يجب تعيين كلمة مرور قوية قبل الدخول. لا تقل عن 10 أحرف، وتتضمن حروفاً وأرقاماً.</p>
 <label class="fld">كلمة المرور الجديدة<input type="password" id="fp1" required autocomplete="new-password"></label><label class="fld">تأكيد كلمة المرور<input type="password" id="fp2" required autocomplete="new-password"></label><div class="lerr" id="fpE" style="color:var(--err);font-size:13px;min-height:18px"></div>
 <div class="cfa"><button class="btn" type="submit">حفظ والدخول</button><button class="btn o" type="button" id="fpX">إلغاء</button></div></form>`;
 document.body.appendChild(m);$("fp1").focus();$("fpX").onclick=()=>{m.remove();DK=null;D=[];BANK=[];AG=[];AUD=[]};
 $("fpF").onsubmit=async e=>{e.preventDefault();const p=$("fp1").value;const err=pwWeak(p);if(err){$("fpE").textContent=err;return}if(p!==$("fp2").value){$("fpE").textContent="كلمتا المرور غير متطابقتين";return}
  await SEC.wrap(id,p,false);m.remove();await loadData(id);const go=()=>{login(id);saveSess(id);aud(viaRec?"استرجاع الدخول برمز الاسترجاع":"تعيين كلمة مرور جديدة");toast("تم تعيين كلمة المرور")};if(!SEC.get().rec||viaRec)showRec(go);else go()}}
function pwWeak(p){if(p.length<10)return "يجب ألا تقل كلمة المرور عن 10 أحرف";if(!/[0-9]/.test(p)||!/[^0-9]/.test(p))return "يجب أن تتضمن كلمة المرور حروفاً وأرقاماً";if(/^(.)\1+$/.test(p)||p=="1234567890")return "كلمة المرور سهلة التخمين";return ""}
function login(id,silent){ME=ACCOUNTS.find(a=>a.id==id);if(!ME)return;try{ntOff();tdOff()}catch(e){}setTimeout(lgFit,30);AG=isC()?CAG:AGD;setTimeout(()=>{try{tdLoad()}catch(e){}},50);applyPrefs();if(!silent)aud("تسجيل الدخول");idleReset();setTimeout(()=>RS.poll(1),50);
 $("loginV").hidden=true;$("appV").hidden=false;$("userName").textContent=ME.name;{let t=$("acctTag");if(!t){t=document.createElement("div");t.id="acctTag";const sd=$("side");sd.insertBefore(t,sd.firstChild)}t.className="acct "+ME.role;t.innerHTML=ic(ME.role=="sec"?"users":"user",15)+"<span>"+({mgr:"حساب السيد مدير الشؤون الإسلامية",sec:"حساب كتابة مديرية الشؤون الإسلامية",ctrl:"حساب السيد المكلف بمراقبة التدبير"})[ME.role]+"</span>"}$("uAv").textContent=({mgr:"م",sec:"ك",ctrl:"ر"})[ME.role];{const st=document.querySelector("#brandB .subT");if(st)st.textContent=({mgr:"السيد مدير الشؤون الإسلامية",sec:"كتابة المديرية",ctrl:"السيد المكلف بمراقبة التدبير"})[ME.role]}
 VIEWS=ME.role=="sec"?[["home","الرئيسية"],["list","جميع الملفات"],["add","تسجيل ملف وارد"],["agenda","مواعيد السيد المدير"],["units","بطاقات الوحدات"],["week","الملخص الأسبوعي"],["base","بنك الأجوبة البرلمانية"],["dir","دليل الاتصال"],["report","ملخص تتبع الملفات الإدارية"],["audit","سجل العمليات"],["settings","الإعدادات"]]
  :ME.role=="ctrl"?[["home","الرئيسية"],["progresults","لوحة قيادة المديرية"],["agenda","مواعيد السيد المكلف بمراقبة التدبير"],["prog","إعداد وتحيين برنامج عمل المديرية"],["base","بنك الأجوبة البرلمانية"],["dir","دليل الاتصال"],["settings","الإعدادات"]]:[["home","الرئيسية"],["week","الملخص الأسبوعي"],["list","جميع الملفات"],["agenda","مواعيد السيد المدير"],["units","بطاقات الوحدات"],["progresults","لوحة قيادة المديرية"],["base","بنك الأجوبة البرلمانية"],["dir","دليل الاتصال"],["report","ملخص تتبع الملفات الإدارية"],["settings","الإعدادات"]];
 if(OFFM){VIEWS=VIEWS.filter(x=>!["add","prog","settings"].includes(x[0]));offBar()}
 $("gsB").hidden=false;{const t=ME.role=="ctrl"?"ابحث في مشاريع برنامج العمل":"ابحث بالمرجع أو بكلمات الموضوع",sp=$("gsB").querySelector("span");$("gsI").placeholder=t;if(sp)sp.textContent=t}show("home");setTimeout(agRing,600);setTimeout(()=>purgeDefault().catch(()=>{}),1500);if(REMOTE&&ME.role=="sec")fetch("/api/bk",{cache:"no-store"}).then(r=>r.json()).then(j=>{BKSRV=j.last||0;if(BKSRV&&CUR=="home"&&document.querySelector(".bkb #bkNow"))document.querySelector("#bkNow").closest(".bkb").remove()}).catch(()=>{})}
$("logout").onclick=(e,auto)=>{clearSess();DAYS=0;if(ME)aud(auto?"تسجيل خروج تلقائي بسبب عدم النشاط":"تسجيل الخروج");RS.gen++;RS.cok=false;RS.pl=0;rsPill(0);ME=null;try{ntOff();tdOff()}catch(e){}clearTimeout(idleT);setTimeout(()=>{DK=null;D=[];BANK=[];AG=[];AUD=[];for(const k in MEM)delete MEM[k]},50);$("appV").hidden=true;$("loginV").hidden=false;lgPlay();closeD()};
const NAVHIDE=new Set(["week"]);
const NAVORD=["home","list","add","units","agenda","progresults","prog","pdir","base","dir","report","audit","settings"];
const NAVGRP={home:"الملفات",progresults:"برنامج العمل",agenda:"السيد المدير",base:"المراجع والإدارة"};
function navR(){bellR();const late=D.filter(isLate).length;const NV=VIEWS.filter(x=>!NAVHIDE.has(x[0])).sort((a,b)=>NAVORD.indexOf(a[0])-NAVORD.indexOf(b[0]));let gi=0;const G=isC()?{agenda:"المواعيد",progresults:"برنامج العمل",base:"المراجع"}:NAVGRP;$("nav").innerHTML=NV.map(([v,t])=>`${G[v]&&NV.length>5?`<div class="navgrp${gi++?"":" first"}">${G[v]}</div>`:""}<button data-v="${v}" class="${v==CUR?'on':''}"><span class="nl">${ic(v)}<span class="lb">${t}</span>${hp(v)}</span>${v=="list"&&late?`<span class="badge" title="ملفات تجاوزت الأجل">${late}</span>`:""}${v=="agenda"&&agAlert()?`<span class="badge agb" title="${ME&&ME.role=="mgr"?"مواعيد اليوم":agSoon().length?"موعد قريب خلال 24 ساعة":"مواعيد جديدة"}">${agAlert()}</span>`:""}</button>`).join("")+(isC()?`<div class="navgrp">أدواتي</div><button type="button" data-x="td"><span class="nl">${MTDIC}<span class="lb">مهامي</span></span></button><button type="button" data-x="nt"><span class="nl">${MNTIC}<span class="lb">مذكرتي</span></span></button>`:"")+`<button data-out class="mout" aria-label="خروج">${ic("out")}</button>`;$("navL")&&($("navL").hidden=NV.length>5);
 $("nav").querySelectorAll("[data-v]").forEach(b=>{b.onclick=()=>show(b.dataset.v);b.title=b.querySelector(".lb").textContent});
 $("nav").querySelectorAll("[data-x]").forEach(b=>b.onclick=()=>{const sa=document.querySelector("aside");sa&&sa.classList.remove("open");if(b.dataset.x=="nt")ntOpen();else{tdShell();const w=$("tdW");if(w&&!w.classList.contains("open"))$("tdT").click()}});$("nav").querySelector("[data-out]").onclick=()=>$("logout").click()}
const homeV=()=>VIEWS.some(x=>x[0]=="home")?"home":(VIEWS[0]||["home"])[0];
function show(v,arg){if(!VIEWS.some(x=>x[0]==v))v=homeV();CUR=v;navR();if(v=="week"){const b=$("nav").querySelector('[data-v="report"]');b&&b.classList.add("on")}window.scrollTo({top:0,behavior:"instant"});const sa=document.querySelector("aside");sa&&sa.classList.remove("open");
 ({home,week:weekV,agenda:agendaV,list:()=>listV(arg),add:()=>formV(),units:unitsV,base:baseV,dir:dirV,report:reportV,prog:progV,progresults:progResultsV,pdir:pdirV,import:importV,audit:auditV,settings:settingsV})[v]();afterRender(v)}
function head(t,s,btn,k){return `<div class="head"><div><h2>${t}${k?hp(k):""}</h2><div class="sub">${s}</div></div>${btn||""}</div>`}
const VT=v=>(VIEWS.find(x=>x[0]==v)||[0,""])[1];
function afterRender(v){const m=$("main");m.style.zoom="";if(v=="home")requestAnimationFrame(fitHome);
 if(v!=homeV()){const c=document.createElement("nav");c.className="crumbs";c.setAttribute("aria-label","مسار التنقل");c.innerHTML=`<a>${ic("home",15)}${homeV()=="home"?"الرئيسية":esc(VT(homeV()))}</a><span class="sep">‹</span><b>${esc(VT(v))}</b>`;m.prepend(c);c.querySelector("a").onclick=()=>show(homeV())}
 [...m.querySelectorAll(".hero,.stats,.kpis,.panel,.tools,.tbl,.cards,.bitem,.setg>section,.legend")].forEach((el,i)=>{el.classList.add("reveal");el.style.transitionDelay=Math.min(i,8)*45+"ms"});
 if(false){const t=document.createElement("div");t.className="seg rtabs";t.setAttribute("role","tablist");t.innerHTML=`<button type="button" data-rt="week" class="${v=="week"?"on":""}">${ic("calendar",15)}الملخص الأسبوعي</button><button type="button" data-rt="report" class="${v=="report"?"on":""}">${ic("report",15)}تقرير حسب المدة</button>`;const h=m.querySelector(".head");(h||m.firstChild).after(t);t.querySelectorAll("[data-rt]").forEach(b=>b.onclick=()=>show(b.dataset.rt))}
 revealObs();countUp(m)}
$("menuB").onclick=e=>{e.stopPropagation();if(innerWidth>760){setP("sidec",!P().sidec);return}const a=document.querySelector("aside"),o=!a.classList.contains("open");a.classList.toggle("open",o);$("menuB").setAttribute("aria-expanded",o)};
document.addEventListener("click",e=>{const a=document.querySelector("aside");if(a&&a.classList.contains("open")&&(e.target.closest("nav [data-v],nav [data-out]")||!e.target.closest("aside"))){a.classList.remove("open");$("menuB").setAttribute("aria-expanded","false")}});
addEventListener("scroll",()=>{const t=$("topbar");t&&t.classList.toggle("scrolled",scrollY>8)},{passive:true});
$("sideC").onclick=()=>setP("sidec",!P().sidec);
$("sideOv").onclick=()=>{document.querySelector("aside").classList.remove("open");$("menuB").setAttribute("aria-expanded","false")};
$("brandB").onclick=()=>ME&&show(homeV());
/* ---------- logo ---------- */
function lgFit(){document.querySelectorAll(".lg2").forEach(w=>{const t=w.querySelector(".lkT"),m=w.querySelector(".lkB"),v=w.querySelector(".lgI");if(!t||!m||!t.offsetParent)return;m.style.removeProperty("font-size");const R=e=>{const r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect().width};const a=R(t),b=R(m);if(a&&b)m.style.setProperty("font-size",parseFloat(getComputedStyle(m).fontSize)*a/b+"px","important");const h=w.querySelector(".lk").getBoundingClientRect().height;if(v&&h){v.setAttribute("width",Math.round(h*.85));v.setAttribute("height",Math.round(h*.85))}})}
function lgPlay(){const l=document.querySelector(".llogo");if(!l)return;lgFit();l.classList.remove("play");void l.offsetWidth;l.classList.add("play")}
addEventListener("resize",lgFit);document.fonts&&document.fonts.ready.then(lgFit);
(function(){const a=document.querySelector("img.arms");if(a)document.querySelectorAll("img.armsI").forEach(i=>i.src=a.src)})();

/* ---------- notifications ---------- */
function bellR(){if(!ME||!$("bell"))return;if(ME.role=="ctrl")return pBell();const dd=P().dueDays;const late=D.filter(isLate),soon=D.filter(x=>isOpen(x)&&x.due&&daysTo(x.due)>=0&&daysTo(x.due)<=dd);
 const as=agSoon().sort(agSort);const n=late.length+soon.length+as.length;if(REMOTE&&!$("syncB")){const s=document.createElement("span");s.id="syncB";s.className="syncb on";s.title="متصل بالخادم";$("bell").before(s)}
 $("bell").innerHTML=ic("bell",19)+(n?`<span class="bdot">${n>99?"99+":n}</span>`:"");
 $("bell").onclick=e=>{e.stopPropagation();const p=$("npop");if(!p.hidden){p.hidden=true;return}
  const it=(x,t,c)=>`<button type="button" class="nit" data-f="${x.id}"><span class="ndot ${c}"></span><span><b>${esc(x.subject)}</b><small>${esc(x.ref||"")} · ${t}</small></span></button>`;
  p.innerHTML=`<div class="nhd"><b>التنبيهات</b><button type="button" class="sndb" id="sndB" aria-pressed="${P().sound!==false}" title="${P().sound!==false?"كتم صوت التنبيهات":"تفعيل صوت التنبيهات"}">${P().sound!==false?SND_ON:SND_OFF}</button></div>${n?as.map(a=>`<button type="button" class="nit" data-agn="1"><span class="ndot b"></span><span><b>${esc(a.subject)}</b><small>موعد ${a.date==today?"اليوم":"غداً"} على الساعة ${esc(a.time||"")}${a.place?" · "+esc(a.place):""}</small></span></button>`).join("")+late.map(x=>it(x,"تجاوز الأجل منذ "+dN(-daysTo(x.due)),"r")).join("")+soon.map(x=>it(x,daysTo(x.due)==0?"ينتهي الأجل اليوم":"يتبقى "+dN(daysTo(x.due)),"o")).join(""):'<div class="gs-empty">لا توجد تنبيهات</div>'}`;
  p.hidden=false;p.querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>{p.hidden=true;openF(b.dataset.f)});p.querySelectorAll("[data-agn]").forEach(b=>b.onclick=()=>{p.hidden=true;show("agenda")});$("sndB").onclick=e=>{e.stopPropagation();const on=P().sound===false;setP("sound",on);const b=$("sndB");b.innerHTML=on?SND_ON:SND_OFF;b.setAttribute("aria-pressed",on);b.title=on?"كتم صوت التنبيهات":"تفعيل صوت التنبيهات";if(on)chime();toast(on?"تم تفعيل صوت التنبيهات":"تم كتم صوت التنبيهات")}}}
document.addEventListener("click",e=>{const p=$("npop");if(p&&!p.hidden&&!e.target.closest("#npop"))p.hidden=true});

/* ---------- global search ---------- */
let gsSel=0;
function gsOpen(){if(!ME)return;$("gs").classList.add("open");$("gsI").value="";gsR();setTimeout(()=>$("gsI").focus(),50)}
function gsClose(){$("gs").classList.remove("open")}
const match=(x,q)=>{const w=nz(q).split(/\s+/).filter(Boolean);const h=nz([x.ref,x.subject,x.source,x.kw].join(" "));return w.every(t=>h.includes(t))};
function gsR(){const q=$("gsI").value.trim();if(ME&&ME.role=="ctrl"){const w=nz(q).split(/\s+/).filter(Boolean),P=PRG.filter(d=>{const h=nz([d.rt,d.project,d.dept,d.indicator,d.program].join(" "));return w.every(t=>h.includes(t))}).slice(0,8);gsSel=0;$("gsR").innerHTML=P.length?P.map((d,i)=>`<button type="button" class="gs-it${i==0?" on":""}" data-gp="${d.id}"><span class="si">${esc(String(d.rt||"—"))}</span><span><b>${esc(d.project||"")}</b><small>${esc(d.dept||"")}</small></span></button>`).join(""):'<div class="gs-empty">لا توجد نتائج مطابقة</div>';$("gsR").querySelectorAll("[data-gp]").forEach(b=>b.onclick=()=>{gsClose();pOpen(b.dataset.gp)});return}const L=(q?D.filter(x=>match(x,q)):D.slice().sort((a,b)=>fDate(b).localeCompare(fDate(a)))).slice(0,8);gsSel=0;
 $("gsR").innerHTML=L.length?(q?"":'<div class="navlbl" style="padding:6px 12px">أحدث الملفات</div>')+L.map((x,i)=>`<button type="button" class="gs-it${i==0?" on":""}" data-gf="${x.id}"><span class="si">${esc(x.ref||"—")}</span><span><b>${esc(x.subject)}</b><small>${esc(unitsTxt(x))} · ${fmt(x.recv)}</small></span>${st(x)}</button>`).join(""):'<div class="gs-empty">لا توجد نتائج مطابقة</div>';
 $("gsR").querySelectorAll("[data-gf]").forEach(b=>b.onclick=()=>{gsClose();openF(b.dataset.gf)})}
$("gsB").onclick=gsOpen;$("gsI").addEventListener("input",gsR);$("gs").onclick=e=>{if(e.target.id=="gs")gsClose()};
$("gsI").addEventListener("keydown",e=>{const it=[...$("gsR").querySelectorAll(".gs-it")];if(e.key=="ArrowDown"||e.key=="ArrowUp"){e.preventDefault();if(!it.length)return;it[gsSel].classList.remove("on");gsSel=(gsSel+(e.key=="ArrowDown"?1:-1)+it.length)%it.length;it[gsSel].classList.add("on");it[gsSel].scrollIntoView({block:"nearest"})}if(e.key=="Enter"&&it[gsSel]){e.preventDefault();e.stopPropagation();it[gsSel].click()}if(e.key=="Escape")gsClose()});
document.addEventListener("keydown",e=>{if(!ME)return;const typing=/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);if((e.key=="/"&&!typing)||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()=="k")){e.preventDefault();gsOpen()}if(e.key=="Escape")gsClose()});

/* ---------- home ---------- */
function home(){const late=D.filter(isLate),dd=P().dueDays,soon=D.filter(x=>isOpen(x)&&x.due&&daysTo(x.due)>=0&&daysTo(x.due)<=dd),open=D.filter(isOpen),
 m=today.slice(0,7),doneM=D.filter(x=>x.status==2&&String(x.ansDate||"").startsWith(m)),urgent=open.filter(x=>x.urg>0);
 const hr=new Date().getHours(),greet=hr<12?"صباح الخير":hr<18?"مرحباً":"مساء الخير";
 const stats=[["ملفات جارية",open,"clock","g"],["تجاوزت الأجل",late,"alert","w"],["يقترب أجلها",soon,"calendar",""],["مستعجلة",urgent,"bell",""],["أُجيب عنها هذا الشهر",doneM,"done",""]];
 window.__SL=stats;
 const mini=(t,L,empty)=>`<section class="panel"><h3>${t} <span class="cntb">${L.length}</span></h3>${L.length?`<div class="sml">${L.slice(0,8).map(x=>`<button type="button" class="smi" data-f="${x.id}"><span class="smn">${esc(x.ref||"—")}</span><span class="smb"><b>${esc(x.subject)}</b><small>${esc(unitsTxt(x))}</small></span><span class="smr">${dueChip(x)}</span></button>`).join("")}</div>${L.length>8?`<div class="actions" style="margin-top:10px"><button class="btn o sm" type="button" data-more="${t}">عرض الكل (${L.length})</button></div>`:""}`:`<div class="empty">${empty}</div>`}</section>`;
 $("main").innerHTML=`${isC()?"":`<section class="hero big hcomp hmgr"><div class="eyebrow">${new Intl.DateTimeFormat("ar-MA-u-nu-latn",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date())}</div><h2>${greet}، ${esc(ME.name)}</h2>
 <div class="cta">${isC()?`<button class="btn gold" type="button" data-hv="prog">${ic("edit",17)}إعداد وتحيين برنامج عمل المديرية</button><button class="btn ghost" type="button" data-hv="progresults">${ic("progresults",17)}لوحة قيادة المديرية</button><button class="btn ghost" type="button" data-hv="agenda">${ic("calendar",17)}مواعيدي</button>${hvBtns()}`:`${canEdit()?`<button class="btn gold" type="button" data-hv="add">${ic("add",17)}تسجيل ملف وارد</button>`:""}<button class="btn ghost" type="button" data-hv="list">${ic("list",17)}جميع الملفات</button><button class="btn ghost agbtn" type="button" data-hv="agenda">${ic("calendar",17)}مواعيد السيد المدير${(()=>{const s=agSoon().length,n=agAlert();return n?`<span class="hbadge blinkb" title="${ME&&ME.role=="mgr"?"مواعيد اليوم":s?"موعد قريب":"مواعيد جديدة"}">${n}</span>`:""})()}</button>${hvBtns()}`}</div></section>`}
 ${bkBanner()}${"Notification" in window&&Notification.permission=="default"?`<div class="bkb" role="status">${ic("bell",18)}<span><b>فعّل الإشعارات</b><small>ليصلك تنبيه على الهاتف أو الحاسوب عند اقتراب المواعيد والآجال</small></span><button class="btn sm" type="button" id="ntNow">تفعيل</button></div>`:""}${isC()?"":`<div class="stats st5">${stats.map(([t,L,i,k],j)=>`<button type="button" class="stat ${k}${k=="w"&&L.length?" blink":""} clk" data-si="${j}" title="عرض الملفات"><div class="si">${ic(i,20)}</div><b data-count="${L.length}">0</b><small>${t}</small></button>`).join("")}</div>`}
 ${isC()?"":1?progHome()+agToday():todayHome()+progHome()+agHome()+`<div class="hgrid">${mini("تجاوزت الأجل",late.sort((a,b)=>a.due.localeCompare(b.due)),"لا توجد ملفات متأخرة")}${mini("يقترب أجلها",soon.sort((a,b)=>a.due.localeCompare(b.due)),"لا توجد ملفات يقترب أجلها")}</div>`}`;
 if(isC()){progResultsV(true);$("main").insertAdjacentHTML("beforeend",pWatch());pWatchWire()}try{hvWire()}catch(e){}$("main").querySelectorAll("[data-hv]").forEach(b=>b.onclick=()=>{if(b.dataset.hv=="agenda")AGACK.add(ME.id+agNear().map(a=>a.id).join(","));show(b.dataset.hv)});$("ntNow")&&($("ntNow").onclick=async()=>{await ntAsk();home();afterRender("home")});$("bkNow")&&($("bkNow").onclick=async()=>{if(await doBackup()){home();afterRender("home")}});
 $("main").querySelectorAll("[data-si]").forEach(b=>b.onclick=()=>{const s=stats[+b.dataset.si];listModal(s[0],s[1])});
 $("main").querySelectorAll("[data-more]").forEach(b=>b.onclick=()=>listModal(b.dataset.more,b.dataset.more=="تجاوزت الأجل"?late:soon));
 $("main").querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>openF(b.dataset.f));$("agAll")&&($("agAll").onclick=()=>show("agenda"));$("agTd")&&($("agTd").onclick=()=>show("agenda"),$("agTd").onkeydown=e=>{if(e.key=="Enter"||e.key==" "){e.preventDefault();show("agenda")}});$("phGo")&&($("phGo").onclick=()=>show("progresults"),$("phGo").onkeydown=e=>{if(e.key=="Enter"||e.key==" "){e.preventDefault();show("progresults")}})}
function todayHome(){if(!canEdit())return "";const dT=D.filter(x=>isOpen(x)&&x.due==today),soon=D.filter(x=>isOpen(x)&&x.due&&daysTo(x.due)>0&&daysTo(x.due)<=3),aT=(AG||[]).filter(a=>a.date==today);if(!dT.length&&!soon.length&&!aT.length)return "";
 const li=(x,t)=>`<button type="button" class="smi" data-f="${x.id}"><span class="smn">${esc(x.ref||"—")}</span><span class="smb"><b>${esc(x.subject)}</b><small>${esc(unitsTxt(x))} · ${t}</small></span></button>`;
 return `<section class="panel tday"><h3>${ic("calendar",16)}أعمال اليوم</h3><div class="tdg">${aT.length?`<div><h4>مواعيد اليوم</h4>${aT.map(a=>`<div class="tda">${esc(a.time||"")} · ${esc(a.subject)}</div>`).join("")}</div>`:""}${dT.length?`<div><h4>آجال تنتهي اليوم</h4><div class="sml">${dT.map(x=>li(x,"ينتهي اليوم")).join("")}</div></div>`:""}${soon.length?`<div><h4>تحتاج تذكيراً (أقل من 3 أيام)</h4><div class="sml">${soon.slice(0,5).map(x=>li(x,"باقي "+dN(daysTo(x.due)))).join("")}</div></div>`:""}</div></section>`}
function agToday(){const up=isC(),L=AG.filter(a=>up?a.date>=today:a.date==today).sort(agSort),nowM=nowMA().slice(11,16);
 return `<section class="panel agtd" id="agTd" role="button" tabindex="0" title="عرض جميع المواعيد"><div class="phh"><h3>${ic("calendar",16)}${up?"مواعيدي":"مواعيد اليوم"} <span class="cntb">${L.length}</span></h3><span class="phgo">جميع المواعيد ${ic("arrow",14)}</span></div>${L.length?`<ul class="agtl">${L.slice(0,3).map(a=>`<li class="${a.date==today&&(a.time||"99")<nowM?"past":""}"><time>${up&&a.date!=today?`<small>${esc(a.date.slice(8,10)+"/"+a.date.slice(5,7))}</small>`:""}${esc(a.time||"—")}</time><span><b>${esc(a.subject||"")}</b>${a.place?`<small>${esc(a.place)}</small>`:""}</span></li>`).join("")}</ul>${L.length>3?`<div class="agtm"><span class="btn o sm">عرض المزيد (+${L.length-3})</span></div>`:""}`:`<p class="agte">${up?"لا توجد مواعيد قادمة":"لا توجد مواعيد مبرمجة لهذا اليوم"}</p>`}</section>`}
function progHome(){if(!ME||ME.role=="sec"||!PRG.length)return "";const c={green:0,yellow:0,red:0};PRG.forEach(p=>{c[p.status]=(c[p.status]||0)+1});const B=PRG.reduce((a,p)=>a+(+p.budget||0),0),Dd=PRG.reduce((a,p)=>a+(+p.disbursed||0),0),Cm=PRG.reduce((a,p)=>a+(+p.committed||0),0),pc=x=>B?Math.round(x*100/B):0,n=PRG.length;
 return `<section class="panel phome" id="phGo" role="button" tabindex="0" title="عرض تفاصيل لوحة القيادة"><div class="phh"><h3>${ic("progresults",16)}برنامج عمل المديرية <span class="cntb">${n} مشروعاً</span></h3><span class="phgo">التفاصيل ${ic("arrow",14)}</span></div>
 <div class="phbar" role="img" aria-label="وضعية الإنجاز">${[["green","بلغت الهدف"],["yellow","قيد الإنجاز"],["red","لم تنجز بعد"]].map(([k,t])=>c[k]?`<span class="pb-${k}" style="flex:${c[k]}" title="${t}: ${c[k]}"></span>`:"").join("")}</div>
 <div class="phl">${[["green","بلغت الهدف"],["yellow","قيد الإنجاز"],["red","لم تنجز بعد"]].map(([k,t])=>`<span><i class="pd-${k}"></i>${t} <b>${c[k]||0}</b></span>`).join("")}<span class="phm">الالتزام <b>${pc(Cm)}%</b> · الأداء <b>${pc(Dd)}%</b></span></div></section>`}
function listModal(t,L){L=L.slice().sort((a,b)=>String(a.due||"9").localeCompare(String(b.due||"9")));
 openDlg(`<div class="ttl">${esc(t)} <span class="cntb">${L.length}</span></div>${L.length?`<div class="sml">${L.map(x=>`<button type="button" class="smi" data-f="${x.id}"><span class="smn">${esc(x.ref||"—")}</span><span class="smb"><b>${esc(x.subject)}</b><small>${esc(unitsTxt(x))} · ${esc(x.source||"")}</small></span><span class="smr">${dueChip(x)}${st(x)}</span></button>`).join("")}</div>`:'<div class="empty">لا توجد ملفات</div>'}<div class="actions"><button class="btn o" type="button" data-close>${ic("x",16)}إغلاق</button></div>`);
 $("dIn").querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>openF(b.dataset.f))}

/* ---------- list ---------- */
let FL={q:"",u:"",s:"open",y:"",o:"new"},LAST=[];
const SORTS=[["new","الأحدث"],["due","الأجل الأقرب"]];
const fDate=x=>String(x.recv||x.refDate||(x.created||"").slice(0,10)||"");
const SORTF={new:(a,b)=>fDate(b).localeCompare(fDate(a)),old:(a,b)=>fDate(a).localeCompare(fDate(b)),due:(a,b)=>!isOpen(a)-!isOpen(b)||String(a.due||"9").localeCompare(String(b.due||"9")),late:(a,b)=>isLate(b)-isLate(a)||String(a.due||"9").localeCompare(String(b.due||"9"))};
function listV(pre){if(pre)Object.assign(FL,pre);if(!SORTS.some(s=>s[0]==FL.o))FL.o="new";
 const years=[...new Set(D.map(x=>fDate(x).slice(0,4)).filter(Boolean))].sort().reverse();
 $("main").innerHTML=head("جميع الملفات",`<span id="fcnt">${D.length} ملف مسجل</span>`,canEdit()?`<button class="btn" data-go="add">${ic("add",16)}تسجيل ملف وارد</button>`:"","list")+
 `<div class="tools"><input id="fq" type="search" placeholder="ابحث برقم الوارد أو بكلمات الموضوع" value="${esc(FL.q)}" aria-label="بحث">
 <select id="fs" aria-label="المرحلة"><option value="">كل المراحل</option><option value="open" ${FL.s=="open"?"selected":""}>الملفات الجارية</option><option value="late" ${FL.s=="late"?"selected":""}>المتأخرة</option><option value="arch" ${FL.s=="arch"?"selected":""}>الأرشيف (سنوات سابقة مجاب عنها)</option>${STATUSES.map((s,i)=>`<option value="${i}" ${FL.s===String(i)?"selected":""}>${s}</option>`).join("")}</select>
 <select id="fu" aria-label="الوحدة"><option value="">كل وحدات المديرية</option>${UNITS.map(u=>`<option ${FL.u==u?"selected":""}>${esc(u)}</option>`).join("")}</select>
 <select id="fy" aria-label="السنة"><option value="">كل السنوات</option>${years.map(y=>`<option ${FL.y==y?"selected":""}>${y}</option>`).join("")}</select>
 <button type="button" class="btn o sm ftog" id="ftog" aria-expanded="false">${ic("settings",15)}تصفية وترتيب</button><div class="seg" id="fo" role="radiogroup" aria-label="الترتيب">${SORTS.map(([v,t])=>`<button type="button" data-v="${v}" class="${FL.o==v?"on":""}">${t}</button>`).join("")}</div></div><div id="res"></div>`;
 const go=$("main").querySelector("[data-go]");if(go)go.onclick=()=>show("add");
 const r=()=>{FL={q:$("fq").value.trim(),s:$("fs").value,u:$("fu").value,y:$("fy").value,o:FL.o};
  const L=D.filter(x=>(!FL.q||match(x,FL.q))&&(FL.s===""?!isArch(x):FL.s=="open"?isOpen(x):FL.s=="late"?isLate(x):FL.s=="arch"?isArch(x):x.status==+FL.s)&&(!FL.u||(x.units||[]).includes(FL.u))&&(!FL.y||fDate(x).startsWith(FL.y))).sort(SORTF[FL.o]||SORTF.new);
  LAST=L;$("fcnt").textContent=L.length==D.length?D.length+" ملف مسجل":L.length+" ملف من أصل "+D.length;
  const show1=L.slice(0,300);
  $("res").innerHTML=L.length?`<div class="tbl"><table><thead><tr><th>رقم الوارد</th><th>تاريخ الوارد</th><th>متوصل به من طرف</th><th>الموضوع</th><th>الوحدة الإدارية المعنية</th><th>الأجل</th><th>المرحلة</th>${canEdit()?"<th></th>":""}</tr></thead><tbody>${show1.map(x=>`<tr class="row ${dueCls(x)}" data-f="${x.id}"><td class="num">${esc(x.ref||"—")}</td><td>${fmt(x.recv)}</td><td>${esc(x.source||"—")}</td><td>${esc(x.subject)} ${urgB(x)}</td><td>${esc(unitsTxt(x))}</td><td>${dueChip(x)}${dLeft(x)}</td><td>${st(x)}</td>${canEdit()?`<td class="qac"><button type="button" class="qab" data-q="${x.id}" title="تحديث سريع" aria-label="تحديث سريع">${ic("edit",15)}</button><button type="button" class="qab qdel" data-x="${x.id}" title="حذف الملف" aria-label="حذف الملف">${ic("trash",15)}</button></td>`:""}</tr>`).join("")}</tbody></table></div>
  <div class="cards">${show1.map(x=>`<div class="qcard ${dueCls(x)}" data-f="${x.id}"><div class="top"><span>${esc(x.ref||"—")} · ${fmt(x.recv)}</span>${st(x)}</div><p>${esc(x.subject)} ${urgB(x)}</p><div class="top"><span>${esc(unitsTxt(x))}</span><span>الأجل ${dueChip(x)}</span></div>${canEdit()?`<button type="button" class="btn o sm qabm" data-q="${x.id}">${ic("edit",14)}تحديث سريع</button><button type="button" class="btn o sm qabm qdel" data-x="${x.id}">${ic("trash",14)}حذف</button>`:""}</div>`).join("")}</div>${L.length>300?`<p class="sub" style="text-align:center">تُعرض أول 300 نتيجة. استعمل البحث أو التصفية لتضييق النتائج.</p>`:""}`
  :'<div class="panel empty">لا توجد ملفات مطابقة</div>';
  $("res").querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>openF(b.dataset.f));$("res").querySelectorAll("[data-q]").forEach(b=>b.onclick=e=>{e.stopPropagation();quickF(b.dataset.q,r)});
  $("res").querySelectorAll("[data-x]").forEach(b=>b.onclick=e=>{e.stopPropagation();const x=D.find(y=>y.id==b.dataset.x);if(!x)return;confirmBox(`سيتم حذف الملف <b>${esc(x.ref||x.subject)}</b> نهائياً. هل تؤكد؟`,"حذف الملف",()=>{D=D.filter(y=>y!==x);delFile(x.id+"_q");delFile(x.id+"_a");save();aud("حذف ملف",x.ref);toast("تم حذف الملف");refresh();r()})})};
 ["fq","fs","fu","fy"].forEach(i=>$(i).addEventListener("input",r));$("ftog").onclick=()=>{const t=$("main").querySelector(".tools"),o=!t.classList.contains("fopen");t.classList.toggle("fopen",o);$("ftog").setAttribute("aria-expanded",o)};
 $("fo").querySelectorAll("button").forEach(b=>b.onclick=()=>{FL.o=b.dataset.v;$("fo").querySelectorAll("button").forEach(z=>z.classList.toggle("on",z==b));r()});r()}

/* ---------- form: add / edit ---------- */
let upQ=null,upA=null;
function unitPick(sel){return `<div class="fld ufw"><span>الوحدة الإدارية المعنية</span><button type="button" class="utog" id="utog"><span class="usel" id="usel"></span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg></button>
 <div class="uchips" id="uchips" hidden><label class="uall"><input type="checkbox" id="uAll"><span>تعمم على جميع الوحدات</span></label>${UNITS.map(u=>`<label><input type="checkbox" value="${esc(u)}" ${sel.includes(u)?"checked":""}><span>${esc(u)}</span></label>`).join("")}</div></div>`}
function bindUnitPick(){const uc=$("uchips"),ut=$("utog"),us=$("usel");const boxes=()=>[...uc.querySelectorAll("input[value]")];
 const upd=()=>{const n=boxes().filter(c=>c.checked).map(c=>c.value);$("uAll").checked=n.length==boxes().length;us.textContent=n.length==boxes().length?"جميع الوحدات":n.length?n.join("، "):"اختر الوحدة الإدارية المعنية";us.classList.toggle("ph",!n.length)};
 ut.onclick=()=>{uc.hidden=!uc.hidden;ut.classList.toggle("open",!uc.hidden)};$("uAll").onchange=()=>{boxes().forEach(c=>c.checked=$("uAll").checked);upd()};uc.addEventListener("change",e=>{if(e.target.id!="uAll")upd()});
 document.addEventListener("click",function h(ev){if(!document.body.contains(uc)){document.removeEventListener("click",h);return}if(!uc.hidden&&!ev.target.closest(".ufw")){uc.hidden=true;ut.classList.remove("open")}});upd();
 return ()=>boxes().filter(c=>c.checked).map(c=>c.value)}
function mPick(id,label,items,sel,ph){return `<div class="fld ufw" id="${id}W"><span>${label}</span><button type="button" class="utog" id="${id}T"><span class="usel" id="${id}S"></span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg></button>
 <div class="uchips" id="${id}C" hidden>${items.map(u=>`<label><input type="checkbox" value="${esc(u)}" ${sel.includes(u)?"checked":""}><span>${esc(u)}</span></label>`).join("")}</div></div>`}
function bindMPick(id,ph,onCh){const uc=$(id+"C"),ut=$(id+"T"),us=$(id+"S");const boxes=()=>[...uc.querySelectorAll(":scope>label>input[type=checkbox]")];const get=()=>boxes().filter(c=>c.checked).map(c=>c.value);
 const upd=()=>{const n=get().map(v=>v=="__o"?"أخرى":isCoord(v)?coTxt(v,window._coL?_coL():[]):v);us.textContent=n.length?n.join("، "):ph;us.classList.toggle("ph",!n.length);onCh&&onCh(get())};
 ut.onclick=()=>{uc.hidden=!uc.hidden;ut.classList.toggle("open",!uc.hidden)};uc.addEventListener("change",upd);
 document.addEventListener("click",function h(ev){if(!document.body.contains(uc)){document.removeEventListener("click",h);return}if(!uc.hidden&&!ev.target.closest("#"+id+"W")){uc.hidden=true;ut.classList.remove("open")}});upd();return get}
const isCoord=v=>/تنسيق/.test(nz(v));
const oLab=(nm,val,ph)=>`<label class="olab"><input type="checkbox" value="__o" ${val?"checked":""}><span ${val?"hidden":""}>أخرى</span><input type="text" class="oin" name="${nm}" value="${esc(val)}" placeholder="${ph}" ${val?"":"hidden"}></label>`;
const coTxt=(v,L)=>(L=L.map(z=>z=="__o"?(($("frm")&&$("frm").querySelector("[name=coordO]")||{}).value||"أخرى"):z),L.length)?v.replace(/^لل?تنسيق$/,"للتنسيق")+" مع "+L.join("، "):v;
function coSub(h,sel,oth){const ci=INS.find(isCoord);if(!ci)return h;const k='<label><input type="checkbox" value="'+esc(ci)+'"';const i=h.indexOf(k);if(i<0)return h;const j=h.indexOf('</label>',i)+8;
 return h.slice(0,i)+`<label class="cohd" id="coH"><input type="checkbox" value="${esc(ci)}" ${sel.length?"checked":""}><span>${esc(ci)}</span><button type="button" class="cox" id="coX" title="إلغاء التنسيق" ${sel.length?"":"hidden"}>×</button><svg class="coar" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 9l6 6 6-6"/></svg></label><div class="cosl" id="coC" hidden>${UNITS.map(u=>`<label><input type="checkbox" value="${esc(u)}" ${sel.includes(u)?"checked":""}><span>${esc(u)}</span></label>`).join("")}${oLab("coordO",oth,"اكتب الجهة المعنية بالتنسيق")}</div>`+h.slice(j)}
function formV(x){if(!canEdit())return show("home");const ed=!!x;x=x||{type:0,urg:0,units:[],recv:today,status:0};
 const iP=(x.instr||"").split(/\s*،\s*/).filter(Boolean),iSel=iP.filter(v=>INS.includes(v)),iOth=iP.filter(v=>!INS.includes(v)).join("، "),other=!!iOth;if(other)iSel.push("__o");const cOth=(x.coord||[]).filter(u=>!UNITS.includes(u)).join("، ");
 $("main").innerHTML=head(ed?"تعديل ملف":"تسجيل ملف وارد",ed?esc(x.ref||""):"تسجيل المراسلة الواردة وإحالتها على الوحدة الإدارية المعنية","","add")+
 `<form class="panel" id="frm"><div class="f">
 <label class="fld">رقم الوارد<input name="ref" required value="${esc(x.ref||"")}" dir="auto"></label>
 <label class="fld">تاريخ الوارد<input name="recv" type="date" required value="${esc(x.recv||"")}"></label>
 <label class="fld full">متوصل به من طرف<select name="source" required><option value="">—</option>${SRC.map(s=>`<option ${x.source==s?"selected":""}>${esc(s)}</option>`).join("")}<option value="__o" ${x.source&&!SRC.includes(x.source)?"selected":""}>أخرى</option></select></label>
 <label class="fld full" id="srcO" ${x.source&&!SRC.includes(x.source)?"":"hidden"}>جهة أخرى<input name="sourceO" value="${esc(x.source&&!SRC.includes(x.source)?x.source:"")}" placeholder="اكتب الجهة المرسلة"></label>
 <label class="fld full">الموضوع<input name="subject" required value="${esc(x.subject||"")}"></label><div class="full" id="simB" hidden></div>
 <div class="sec full">الإحالة</div>
 <div class="full">${coSub(mPick("ins","تعليمات السيد المدير",INS,iSel).replace('</div></div>',oLab("instrO",iOth,"اكتب تعليمات السيد المدير")+'</div></div>'),x.coord||[],cOth)}</div>
 <label class="fld">درجة الاستعجال<select name="urg">${URG.map((u,i)=>`<option value="${i}" ${x.urg==i?"selected":""}>${u}</option>`).join("")}</select></label>
 <div class="full">${unitPick(x.units||[])}</div>
 
 <label class="fld">الأجل<input name="due" type="date" value="${esc(x.due||"")}"><small class="fh">اتركه فارغاً إذا لم يُحدد أجل</small></label>
 </div><div class="actions"><button class="btn" type="submit">${ic("save",16)}${ed?"حفظ التعديلات":"تسجيل وإحالة"}</button>${ed?`<button class="btn o" type="button" id="cancelE">إلغاء</button>`:""}</div></form>`;
 {const ss=$("frm").querySelector("[name=source]");ss.onchange=()=>{const o=ss.value=="__o";$("srcO").hidden=!o;const i=$("srcO").querySelector("input");i.required=o;if(o)i.focus()};$("srcO").querySelector("input").required=ss.value=="__o"}
 {const si=$("frm").querySelector("[name=subject]");let tm;const go=()=>{const L=bkSimilar(si.value);const b=$("simB");b.hidden=!L.length;b.innerHTML=L.length?`<div class="simb"><b>${ic("base",15)}أجوبة مشابهة في بنك الأجوبة البرلمانية</b>${L.map(y=>`<button type="button" class="simi" data-sb="${y.id}"><span>${esc(y.subject||"")}</span><small>${esc(y.ref||"—")} · ${esc(y.house||"")} · ${fmt(y.date)}</small></button>`).join("")}</div>`:"";b.querySelectorAll("[data-sb]").forEach(z=>z.onclick=()=>openB(z.dataset.sb))};si.addEventListener("input",()=>{clearTimeout(tm);tm=setTimeout(go,300)});if(si.value)go()}
 const coC=$("coC"),coH=$("coH"),coB=()=>coC?[...coC.querySelectorAll("input")]:[];const getC=window._coL=()=>coB().filter(c=>c.type=="checkbox").filter(c=>c.checked).map(c=>c.value);
 if(coC){const coT=op=>{coC.hidden=!op;coH.classList.toggle("open",op);$("insC").classList.toggle("cobig",op);if(op)setTimeout(()=>{const b=$("insC");b.scrollTo({top:coH.offsetTop-6,behavior:"smooth"});b.getBoundingClientRect().bottom>innerHeight&&b.scrollIntoView({block:"end",behavior:"smooth"})},60)};
  const coK=coH.querySelector("input");coK.addEventListener("change",()=>{if(coK.checked)coT(true);else $("coX").click()});
  coH.addEventListener("click",e=>{if(e.target==coK)return;e.preventDefault();coC.hidden=!coC.hidden;coH.classList.toggle("open",!coC.hidden);$("insC").classList.toggle("cobig",!coC.hidden);if(!coC.hidden)setTimeout(()=>{const b=$("insC");b.scrollTo({top:coH.offsetTop-6,behavior:"smooth"});b.getBoundingClientRect().bottom>innerHeight&&b.scrollIntoView({block:"end",behavior:"smooth"})},60)});const coS=()=>{const n=getC().length>0;if(n)coK.checked=true;$("coX").hidden=!n&&!coK.checked};coK.addEventListener("change",coS);coC.addEventListener("change",coS);coC.addEventListener("change",()=>{const S=$("insS"),n=getI().map(v=>v=="__o"?"أخرى":isCoord(v)?coTxt(v,getC()):v);if(n.length)S.textContent=n.join("، ")});
  $("coX").addEventListener("click",e=>{e.preventDefault();e.stopPropagation();coB().forEach(c=>{if(c.type=="checkbox")c.checked=false});coC.querySelectorAll(".olab").forEach(oSync);coK.checked=false;coS();coC.hidden=true;coH.classList.remove("open");$("insC").dispatchEvent(new Event("change"))})}
 const oSync=l=>{const c=l.querySelector("input[type=checkbox]"),t=l.querySelector(".oin");t.hidden=!c.checked;l.querySelector("span").hidden=c.checked;return t};
 $("frm").querySelectorAll(".olab").forEach(l=>{l.querySelector("input[type=checkbox]").addEventListener("change",()=>{const t=oSync(l);if(!t.hidden){t.focus({preventScroll:true});t.scrollIntoView({block:"nearest",behavior:"smooth"})}});l.querySelector(".oin").addEventListener("click",e=>e.stopPropagation())});
 const getI=bindMPick("ins","اختر تعليمات السيد المدير",null);
 const getU=bindUnitPick();
 $("cancelE")&&($("cancelE").onclick=()=>{show("list");openF(x.id)});
 {const si=$("frm").querySelector('[name="subject"]'),ri=$("frm").querySelector('[name="ref"]');if(si&&!ed){const w=document.createElement("div");w.className="dupw";w.hidden=true;si.closest("label,.fld").after(w);
 const chk=()=>{const q=nz(si.value).replace(/\s+/g," ").trim(),rf=nz(ri?ri.value:"").trim();const ws=q.split(" ").filter(t=>t.length>2);const hit=D.filter(y=>(rf&&nz(y.ref||"").trim()==rf)||(ws.length>=3&&ws.filter(t=>nz(y.subject).includes(t)).length/ws.length>=.8)).slice(0,3);
  w.hidden=!hit.length;w.innerHTML=hit.length?`${ic("alert",15)}<span>ملفات مشابهة مسجلة: ${hit.map(y=>`<a data-f="${y.id}">${esc(y.ref||"—")} · ${esc(y.subject.slice(0,50))}</a>`).join("، ")}</span>`:"";w.querySelectorAll("[data-f]").forEach(a=>a.onclick=()=>openF(a.dataset.f))};
 si.addEventListener("input",chk);ri&&ri.addEventListener("input",chk)}}
 $("frm").onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target));const units=getU();
  if(!units.length){$("utog").closest(".fld").classList.add("invalid");toast("يُرجى اختيار الوحدة الإدارية المعنية");return}
  const iv=getI(),instr=iv.map(z=>z=="__o"?(v.instrO||"").trim():z).filter(Boolean).join("، ");const coord=iv.some(isCoord)?getC().map(z=>z=="__o"?(v.coordO||"").trim():z).filter(Boolean):[];
  if(v.source=="__o"){v.source=(v.sourceO||"").trim();if(!v.source){toast("يُرجى كتابة الجهة المرسلة");return}}
  const dup=D.find(y=>y.id!=x.id&&y.ref&&nz(y.ref).trim()==nz(v.ref).trim());
  const doSave=()=>{const y=ed?x:{id:uid(),status:0,log:[],created:now(),refDate:today,type:0};
   Object.assign(y,{ref:v.ref.trim(),recv:v.recv,source:v.source,subject:v.subject.trim(),instr,instr2:ed?(x.instr2||""):"",urg:+v.urg,units,coord,due:v.due});
   if(!ed){y.log.push({t:now(),a:"تسجيل الملف وإحالته على "+units.join("، ")});D.unshift(y)}else y.log.push({t:now(),a:"تعديل معطيات الملف"});
   save();aud(ed?"تعديل ملف":"تسجيل ملف وإحالته",y.ref);toast(ed?"تم حفظ التعديلات":"تم تسجيل الملف "+y.ref);show("list");if(ed)openF(y.id)};
  dup?confirmBox(`يوجد ملف مسجل بنفس رقم الوارد <b>${esc(v.ref)}</b>: ${esc(dup.subject)}. هل تريد المتابعة؟`,"متابعة التسجيل",doSave):doSave()}}

/* ---------- file detail ---------- */
function unitContacts(x){const out=[];(x.units||[]).forEach(u=>{const k=nz(u).trim();if(!k)return;const strip=t=>nz(t||"").replace(/^(رئيس|رئيسه|رييس)\s*/,"").trim();
  let L=DIR.filter(d=>/الشؤون الاسلاميه|الشوون الاسلاميه/.test(nz(d.org))&&(strip(d.role)==k||nz(d.name).includes(k)));
  if(!L.length)L=DIR.filter(d=>/الشؤون الاسلاميه|الشوون الاسلاميه/.test(nz(d.org))&&nz(d.role).includes(k)&&!d.sec);
  L.slice(0,2).forEach(d=>out.push({u,d}))});
 if(!out.length)return "";
 return `<div class="sec">${ic("dir",15)} التواصل مع الوحدة المعنية</div><div class="ucts">${out.map(({u,d})=>`<div class="ucc"><div><b>${esc(d.name)}</b><small>${esc(d.role||u)}</small></div><div class="ucl">${(d.phones||[]).slice(0,2).map(p=>`<a href="tel:${esc(p)}" dir="ltr">${fmtFx(p)}</a>`).join("")}${(d.ext||[]).length?`<span>داخلي: <b dir="ltr">${d.ext.map(esc).join(" / ")}</b></span>`:""}${(d.emails||[]).slice(0,1).map(e=>`<a href="mailto:${esc(e)}" dir="ltr">${esc(e)}</a>`).join("")}</div></div>`).join("")}</div>`}
function remindTxt(x){return `الموضوع: ${x.subject}\nالمرجع: الوارد رقم ${x.ref||"—"} بتاريخ ${fmt(x.recv)}${x.source?" ("+x.source+")":""}\n\nالسلام عليكم ورحمة الله تعالى وبركاته،\nوبعد، يشرفني أن أذكركم بالملف المشار إليه في الموضوع أعلاه، المحال عليكم بتاريخ ${fmt(x.refDate)}${x.due?"، والمحدد أجل الإجابة عنه في "+fmt(x.due):""}، وأرجو منكم موافاتنا بالعناصر المطلوبة في أقرب الآجال.\n\nوالسلام.`}
function tline(x){const st=[["التوصل",x.recv],["الإحالة",x.refDate],["الجواب",x.status==2?x.ansDate:""]];const dd=(a,b)=>Math.max(0,Math.round((new Date(b)-new Date(a))/864e5));let prev=null;
 return `<div class="tline">${st.map(([t,d],i)=>{const k=d?`<span class="tdot on"></span>`:`<span class="tdot"></span>`;const gap=prev&&d?`<em>${dd(prev,d)} يوم</em>`:"";if(d)prev=d;return `${i?`<span class="tlbar${d?" on":""}">${gap}</span>`:""}<div class="tst">${k}<b>${t}</b><small>${d?fmt(d):x.due&&i==2?"الأجل "+fmt(x.due):"—"}</small></div>`}).join("")}</div>`}
/* طباعة النافذة المنبثقة كما هي في ورقة A4 عمودية */
function printDlg(t){const w=open("","_blank");if(!w)return toast("تعذر فتح نافذة الطباعة");const css=[...document.querySelectorAll("style,link[rel=stylesheet]")].map(e=>e.outerHTML).join("");
 const c=$("dIn").cloneNode(true);c.querySelectorAll("button,.addlog,#ansF,.seg,.actions,input,select,textarea,#stSeg,.sec:has(+ #stSeg),.qcp,.hlp,#pv").forEach(e=>e.remove());
 w.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><base href="${location.origin}/"><title>${esc(t||"")} - ${(d=>[d.getDate(),d.getMonth()+1].map(x=>String(x).padStart(2,"0")).join("-")+"-"+d.getFullYear())(new Date())}</title>${css}<style>.lh{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:14px}.lhr{display:grid;text-align:center;line-height:1.25}.lhr b{font-size:17px}.lhr small{font-size:14px;font-weight:700}.lhc img{height:72px}.lhl{display:grid;text-align:center;font-size:11px;line-height:1.6;color:#333;direction:ltr}@page{size:A4 portrait;margin:12mm}html,body{background:#fff!important}body{padding:0!important;margin:0}#dlg.pdl{position:static!important;inset:auto!important;display:block!important;background:none!important;backdrop-filter:none!important;padding:0!important;opacity:1!important;visibility:visible!important}#dlg.pdl .box{position:static!important;max-width:none!important;width:auto!important;max-height:none!important;overflow:visible!important;box-shadow:none!important;transform:none!important;border:0!important;margin:0!important;animation:none!important}#dlg.pdl .in{max-height:none!important;overflow:visible!important;padding:8px 0!important}.pdl *{animation:none!important;transition:none!important}.pdl .tlog{max-height:none!important;overflow:visible!important}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body class="${document.body.className.replace(/\bdark\b/,"")}">${LETTERHEAD()}<div id="dlg" class="open pdl"><div class="box"><div class="in">${c.innerHTML}</div></div></div></body></html>`);w.document.close();setTimeout(()=>{try{w.focus();w.print()}catch(e){}},400);aud("طباعة بطاقة ملف",t)}
function openF(id){const x=D.find(y=>y.id==id);if(!x)return;const E=canEdit();
 const rowI=(k,v)=>v?`<div class="kv"><span>${k}</span><b>${v}</b></div>`:"";
 openDlg(`<div class="dhd"><div><div class="ttl" id="dT">${esc(x.subject)}</div><div class="dsub">${urgB(x)} ${st(x)} ${dueChip(x)}</div></div><button class="btn o sm" type="button" data-close aria-label="إغلاق">${ic("x",16)}</button></div>
 <div class="kvg">${rowI("رقم الوارد",`<span class="refc">${esc(x.ref||"—")}</span><button type="button" class="qcp" id="cpR" title="نسخ المرجع" aria-label="نسخ المرجع"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg></button>`)}
 ${rowI("تاريخ الوارد",fmt(x.recv))}${rowI("متوصل به من طرف",esc(x.source))}
 ${rowI("تعليمات السيد المدير",esc([(x.instr||"").split(/\s*،\s*/).map(v=>isCoord(v)?coTxt(v,x.coord||[]):v).join("، "),x.instr2].filter(Boolean).join(" — ")))}${rowI("الوحدة الإدارية المعنية",esc(unitsTxt(x)))}${(x.coord||[]).length?rowI("التنسيق مع",esc(x.coord.join("، "))):""}${rowI("تاريخ الإحالة",fmt(x.refDate))}
 ${rowI("الأجل",x.due?fmt(x.due)+" "+dLeft(x):"")}</div>
 ${x.qfile?`<div class="frow"><span class="dlic">${ic("file",18)}</span><span><b>${esc(x.qfile)}</b><small>${x.qsize?sz(x.qsize):""}</small></span><button class="btn o sm" type="button" id="vQ">${ic("search",15)}عرض</button><button class="btn o sm" type="button" id="dQ">${ic("save",15)}تحميل</button></div><div id="pv"></div>`:""}
 ${x.status==2?`<div class="ansb"><b>${ic("done",16)}تم الجواب</b><span>${x.ansDate?"بتاريخ "+fmt(x.ansDate):""}${x.ansRef?" · المرجع: "+esc(x.ansRef):""}</span>${x.afile?`<button class="btn o sm" type="button" id="dA">${ic("save",15)}${esc(x.afile)}</button>`:""}</div>`:""}
 <div class="sec">سجل التتبع${hp("log")}</div>
 ${tline(x)}<ol class="tlog">${(x.log||[]).slice().reverse().map(l=>`<li><span>${fmtT(l.t)}</span>${esc(l.a)}</li>`).join("")||'<li class="empty">لا توجد إجراءات</li>'}</ol>
 ${E?`<div class="addlog"><input id="lgI" placeholder="إضافة إجراء: مثال تم رفع مذكرة 143، تمت مراسلة الأوقاف 1243/33…" aria-label="إضافة إجراء"><button class="btn sm" type="button" id="lgB">${ic("plus",15)}إضافة</button></div>
 <div class="sec">المرحلة</div><div class="seg" id="stSeg">${STATUSES.map((s,i)=>`<button type="button" data-v="${i}" class="${x.status==i?"on":""}">${s}</button>`).join("")}</div>
 <div id="ansF" ${x.status==2?"":"hidden"} class="f" style="margin-top:12px"><label class="fld">تاريخ الجواب<input type="date" id="aD" value="${esc(x.ansDate||today)}"></label><label class="fld">مرجع الجواب<input id="aR" value="${esc(x.ansRef||"")}"></label>
 </div>
 <div class="actions" style="margin:10px 0 0"><button class="btn" type="button" id="aSv">${ic("save",16)}حفظ المرحلة</button><span id="stDty" class="sub" style="color:var(--err);font-size:13px" hidden>تعديلات غير محفوظة</span></div>
 <div class="actions" style="margin-top:18px"><button class="btn o" type="button" id="prDlg">${ic("print",16)}طباعة البطاقة</button><button class="btn o" type="button" id="prRef">${ic("print",16)}ورقة الإحالة</button>${isOpen(x)?`<button class="btn o" type="button" id="rmdB">${ic("mail",16)}نسخ رسالة تذكير للوحدة</button>`:""}<button class="btn o" type="button" id="edB">${ic("edit",16)}تعديل المعطيات</button><button class="btn o danger" type="button" id="delB">${ic("trash",16)}حذف الملف</button></div>`:""}`);
 $("prDlg")&&($("prDlg").onclick=()=>printDlg(x.subject));$("rmdB")&&($("rmdB").onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(remindTxt(x)).then(()=>{toast("تم نسخ رسالة التذكير");aud("نسخ رسالة تذكير",x.ref)})});const cp=$("cpR");cp&&(cp.onclick=()=>copyT(x.ref));
 $("vQ")&&($("vQ").onclick=()=>viewPdf(x.id+"_q"));$("dQ")&&($("dQ").onclick=()=>dlKey(x.id+"_q",x.qfile));$("dA")&&($("dA").onclick=()=>dlKey(x.id+"_a",x.afile));
 if(!E)return;
 const addLog=a=>{x.log=x.log||[];x.log.push({t:now(),a});save();aud(a,x.ref)};
 $("lgB").onclick=()=>{const v=$("lgI").value.trim();if(!v)return;addLog(v);if(x.status==0){x.status=1;save()}openF(x.id);navR()};$("lgI").addEventListener("keydown",e=>{if(e.key=="Enter"){e.preventDefault();$("lgB").click()}});
 let ns=x.status;const ansV=()=>[$("aD").value,$("aR").value.trim()].join("|"),ans0=[x.ansDate||today,x.ansRef||""].join("|");
 const dirty=()=>ns!=x.status||(ns==2&&ansV()!=ans0);const mark=()=>{$("stDty").hidden=!dirty()};closeD.guard=dirty;
 $("stSeg").querySelectorAll("button").forEach(b=>b.onclick=()=>{ns=+b.dataset.v;$("stSeg").querySelectorAll("button").forEach(z=>z.classList.toggle("on",z==b));$("ansF").hidden=ns!=2;mark()});
 ["aD","aR"].forEach(k=>$(k).addEventListener("input",mark));
 $("aSv").onclick=()=>{if(!dirty())return toast("لا توجد تعديلات للحفظ");const was=x.status;
  if(ns==2){x.ansDate=$("aD").value||today;x.ansRef=$("aR").value.trim();x.status=2;addLog((was==2?"تحيين معطيات الجواب":"تم الجواب")+(x.ansRef?" — المرجع "+x.ansRef:""))}
  else{x.status=ns;addLog("تغيير المرحلة: "+STATUSES[ns])}
  save();toast("تم حفظ المرحلة: "+STATUSES[x.status]);refresh();openF(x.id)};
 $("toBank")&&($("toBank").onclick=()=>{closeD();bankForm({subject:x.subject,ref:x.ref,house:x.house,date:x.ansDate||today,unit:(x.units||[])[0],kw:x.kw,fileId:x.afile?x.id+"_a":"",fileName:x.afile||""})});
 $("prRef").onclick=()=>printRef(x);$("remB")&&($("remB").onclick=()=>remindF(x));
 $("edB").onclick=()=>{closeD();CUR="add";navR();formV(x);afterRender("add")};
 $("delB").onclick=()=>confirmBox(`سيتم حذف الملف <b>${esc(x.ref||x.subject)}</b> نهائياً. هل تؤكد؟`,"حذف الملف",()=>{D=D.filter(y=>y!==x);delFile(x.id+"_q");delFile(x.id+"_a");save();aud("حذف ملف",x.ref);closeD();toast("تم حذف الملف");refresh()})}
function quickF(id,after){const x=D.find(y=>y.id==id);if(!x)return;const last=(x.log||[]).slice(-1)[0];
 openDlg(`<div class="dhd"><div><div class="ttl" style="font-size:16px">${esc(x.subject)}</div><div class="dsub">${esc(x.ref||"")} · ${esc(unitsTxt(x))} ${dueChip(x)}</div></div><button class="btn o sm" type="button" data-close aria-label="إغلاق">${ic("x",16)}</button></div>
 <div class="sec">المرحلة</div><div class="seg" id="qS">${STATUSES.map((s,i)=>`<button type="button" data-v="${i}" class="${x.status==i?"on":""}">${s}</button>`).join("")}</div>
 <div class="sec">إضافة إجراء</div>${last?`<p class="sub" style="margin:0 0 6px">آخر إجراء: ${esc(last.a)} <small>(${fmtT(last.t)})</small></p>`:""}
 <div class="addlog"><input id="qL" placeholder="مثال: تم رفع مذكرة 143" aria-label="إجراء جديد"><button class="btn sm" type="button" id="qB">${ic("plus",15)}إضافة</button></div>
 <div class="actions"><button class="btn o" type="button" id="qO">${ic("file",16)}فتح بطاقة الملف</button><button class="btn o" type="button" data-close>إغلاق</button></div>`);
 const addLog=a=>{x.log=x.log||[];x.log.push({t:now(),a});aud(a,x.ref)};
 $("qS").querySelectorAll("button").forEach(b=>b.onclick=()=>{const v=+b.dataset.v;if(v==x.status)return;x.status=v;if(v==2&&!x.ansDate)x.ansDate=today;addLog("تغيير المرحلة: "+STATUSES[v]);save();toast("تم تحديث المرحلة: "+STATUSES[v]);closeD();after&&after();navR()});
 $("qB").onclick=()=>{const v=$("qL").value.trim();if(!v)return;addLog(v);if(x.status==0)x.status=1;save();toast("تمت إضافة الإجراء");closeD();after&&after();navR()};
 $("qL").addEventListener("keydown",e=>{if(e.key=="Enter"){e.preventDefault();$("qB").click()}});$("qO").onclick=()=>openF(x.id);setTimeout(()=>$("qL").focus(),60)}
function printRef(x){const row=(k,v)=>`<tr><th>${k}</th><td>${v||"—"}</td></tr>`;
 const one=u=>`<div class="pb">${LETTERHEAD()}<h1>ورقة إحالة</h1><div class="s">الرباط في ${fmt(x.refDate||today)}</div>
 <table class="kvt">${row("إلى",esc(u))}${row("رقم الوارد",`<bdi dir="ltr">${esc(x.ref)}</bdi>`)}${row("تاريخ الوارد",fmt(x.recv))}${row("متوصل به من طرف",esc(x.source))}${row("الموضوع",esc(x.subject))}${row("تعليمات السيد المدير",esc([x.instr,x.instr2].filter(Boolean).join(" — ")))}${x.urg?row("درجة الاستعجال",`<b>${URG[x.urg]}</b>`):""}${(()=>{const c=[...new Set([...(x.units||[]),...(x.coord||[])])].filter(v=>v!=u);return c.length?row("بتنسيق مع",esc(c.join("، "))):""})()}${row("الأجل",x.due?`<b>${fmt(x.due)}</b>`:"")}</table>
 <div class="sig"><div>كتابة مديرية الشؤون الإسلامية</div></div></div>`;
 printDoc("ورقة إحالة "+(x.ref||""),(x.units||[]).map(one).join("")||one("—"),{portrait:true,raw:true});x.log=x.log||[];if(!x.refPrinted&&!OFFM){x.refPrinted=1;save()}}
function remindF(x){const U=x.units||[];const n=isLate(x)?-daysTo(x.due):0;
 const one=u=>`<div class="pb">${LETTERHEAD()}<div class="s" style="text-align:left">الرباط في ${fmt(today)}</div>
 <div class="ltr"><p style="text-align:center;font-weight:700;font-size:17px">إلى ${esc(u)}</p><p><b>الموضوع:</b> تذكير بشأن الملف رقم <bdi dir="ltr">${esc(x.ref||"")}</bdi></p>
 <p>سلام تام بوجود مولانا الإمام أيده الله،</p><p>وبعد، فإشارة إلى الملف الوارد على المديرية تحت رقم <bdi dir="ltr">${esc(x.ref||"")}</bdi> بتاريخ ${fmt(x.recv)}${x.source?"، من طرف "+esc(x.source):""}، في موضوع: «${esc(x.subject)}»، والمحال عليكم بتاريخ ${fmt(x.refDate||x.recv)}، مع تحديد أجل الجواب في ${fmt(x.due)}${n?"، والذي انصرم منذ "+dN(n):""}؛</p>
 <p>يشرفني أن أطلب منكم التفضل بموافاة كتابة المديرية بالجواب في أقرب الآجال.</p><p>وتقبلوا فائق التقدير والاحترام.</p></div>
 <div class="sig"><div>عن مدير الشؤون الإسلامية</div></div></div>`;
 openDlg(`<div class="dhd"><div class="ttl">رسالة تذكير</div><button class="btn o sm" type="button" data-close aria-label="إغلاق">${ic("x",16)}</button></div>
 <p class="sub" style="margin:0 0 12px">ستُعدّ رسالة تذكير ${U.length>1?"لكل وحدة":""} بخصوص الملف <b>${esc(x.ref||"")}</b>، وتُسجّل في سجل التتبع.</p>
 <div class="uchips" style="position:static;box-shadow:none" id="rmU">${U.map(u=>`<label><input type="checkbox" value="${esc(u)}" checked><span>${esc(u)}</span></label>`).join("")}</div>
 <div class="actions"><button class="btn" type="button" id="rmP">${ic("print",16)}طباعة الرسالة</button><button class="btn o" type="button" id="rmW">${ic("file",16)}تحميل Word</button><button class="btn o" type="button" data-close>إلغاء</button></div>`);
 const sel=()=>[...$("rmU").querySelectorAll("input:checked")].map(i=>i.value);
 const logIt=L=>{x.log=x.log||[];x.log.push({t:now(),a:"تم توجيه تذكير إلى "+L.join("، ")});x.reminded=(x.reminded||0)+1;save();aud("توجيه تذكير",x.ref)};
 $("rmP").onclick=()=>{const L=sel();if(!L.length)return toast("يُرجى اختيار وحدة");printDoc("تذكير "+(x.ref||""),L.map(one).join(""),{portrait:true,raw:true});logIt(L);closeD();openF(x.id)};
 $("rmW").onclick=()=>{const L=sel();if(!L.length)return toast("يُرجى اختيار وحدة");const h=`<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><style>body{font-family:'Sakkal Majalla',Arial;font-size:15pt;direction:rtl}.lh{display:none}p{line-height:1.8}.pb{page-break-after:always}</style></head><body dir="rtl">${L.map(one).join("")}</body></html>`;
  saveBlob(new Blob(["﻿"+h],{type:"application/msword"}),"تذكير_"+String(x.ref||"ملف").replace(/[\\/:*?"<>|]/g,"-")+".doc");logIt(L);closeD();openF(x.id)}}
function refresh(){navR();if(CUR=="list")listV();else if(CUR=="home")home();else if(CUR=="units")unitsV()}
function copyT(v){(navigator.clipboard?navigator.clipboard.writeText(v):Promise.reject()).then(()=>toast("تم نسخ المرجع")).catch(()=>{const t=document.createElement("textarea");t.value=v;document.body.appendChild(t);t.select();document.execCommand("copy");t.remove();toast("تم نسخ المرجع")})}
async function viewPdf(k){const pv=$("pv");pv.innerHTML='<div class="pdfv"><div class="empty">جارٍ التحميل…</div></div>';
 const b=await getFile(k);if(!b){pv.innerHTML='<div class="pdfv empty">الملف غير متوفر في هذا المتصفح</div>';return}
 try{const doc=await pdfjsLib.getDocument({verbosity:0,isEvalSupported:false,data:new Uint8Array(await b.arrayBuffer())}).promise;const box=pv.firstChild;box.innerHTML="";
  for(let i=1;i<=Math.min(doc.numPages,10);i++){const p=await doc.getPage(i),vp=p.getViewport({scale:1.6}),c=document.createElement("canvas");c.width=vp.width;c.height=vp.height;box.appendChild(c);await p.render({canvasContext:c.getContext("2d"),viewport:vp}).promise}
 }catch(e){pv.innerHTML='<div class="pdfv empty">تعذر عرض الملف</div>'}}

/* ---------- unit cards ---------- */
let UC={u:"",s:"open"};
function unitsV(){if(!UC.u||(UC.u!="*"&&!UNITS.includes(UC.u)))UC.u="*";const inU=x=>UC.u=="*"||(x.units||[]).includes(UC.u);const fS=(x,s)=>s==""||(s=="open"?isOpen(x):s=="late"?isLate(x):x.status==+s);const nS=s=>D.filter(x=>inU(x)&&fS(x,s)).length;
 const cnt=u=>D.filter(x=>(x.units||[]).includes(u)&&isOpen(x)).length,lt=u=>D.filter(x=>(x.units||[]).includes(u)&&isLate(x)).length;
 $("main").innerHTML=head("بطاقات الوحدات","بطاقة تتبع خاصة بكل وحدة إدارية",`<div class="actions" style="margin:0"><button class="btn o" id="ucX" type="button">${ic("excel",16)}تصدير Excel</button><button class="btn o" id="ucP" type="button">${ic("print",16)}طباعة البطاقة</button></div>`,"units")+
 `<div class="ugrid"><button type="button" class="ucard uall ${UC.u=="*"?"on":""}" data-u="*"><b>كل الوحدات</b><span>${D.filter(isOpen).length} جارٍ${D.filter(isLate).length?` · <em>${D.filter(isLate).length} متأخر</em>`:""}</span></button>${UNITS.map(u=>`<button type="button" class="ucard ${UC.u==u?"on":""}" data-u="${esc(u)}"><b>${esc(u)}</b><span>${cnt(u)} جارٍ${lt(u)?` · <em>${lt(u)} متأخر</em>`:""}</span></button>`).join("")}</div>
 <div class="tools"><div class="seg" id="ucS">${[["open","الجارية"],["late","المتأخرة"],["2","تم الجواب"],["","الكل"]].map(([v,t])=>`<button type="button" data-v="${v}" class="${UC.s==v?"on":""}">${t} <small class="segn">${nS(v)}</small></button>`).join("")}</div><span id="ucN" class="ucn"></span></div><div id="ucR"></div>`;
 const L=()=>D.filter(x=>inU(x)&&fS(x,UC.s)).sort(SORTF.due);
 const r=()=>{const l=L();$("ucN").textContent=(UC.u=="*"?"كل الوحدات":UC.u)+" · "+l.length+" ملف";$("ucR").innerHTML=l.length?`<div class="tbl"><table><thead><tr><th>المرجع</th><th>الموضوع</th><th>تعليمات السيد المدير</th><th>تاريخ الإحالة</th><th>الأجل</th><th>آخر إجراء</th><th>المرحلة</th></tr></thead><tbody>${l.map(x=>`<tr class="row ${dueCls(x)}" data-f="${x.id}"><td class="num">${esc(x.ref||"—")}</td><td>${esc(x.subject)} ${urgB(x)}</td><td>${esc([x.instr,x.instr2].filter(Boolean).join(" — "))}</td><td>${fmt(x.refDate)}</td><td>${dueChip(x)}</td><td>${esc(((x.log||[]).slice(-1)[0]||{}).a||"")}</td><td>${st(x)}</td></tr>`).join("")}</tbody></table></div>
  <div class="cards">${l.map(x=>`<div class="qcard ${dueCls(x)}" data-f="${x.id}"><div class="top"><span>${esc(x.ref||"—")}</span>${st(x)}</div><p>${esc(x.subject)}</p><div class="top"><span>${fmt(x.refDate)}</span><span>الأجل ${dueChip(x)}</span></div></div>`).join("")}</div>`:'<div class="panel empty">لا توجد ملفات</div>';
  $("ucR").querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>openF(b.dataset.f))};
 $("main").querySelectorAll("[data-u]").forEach(b=>b.onclick=()=>{UC.u=b.dataset.u;unitsV();afterRender("units")});
 $("ucS").querySelectorAll("button").forEach(b=>b.onclick=()=>{UC.s=b.dataset.v;$("ucS").querySelectorAll("button").forEach(z=>z.classList.toggle("on",z==b));r()});
 $("ucX").onclick=()=>exportXlsx(L(),"بطاقة_تتبع_"+(UC.u=="*"?"كل_الوحدات":UC.u).replace(/\s+/g,"_"));
 $("ucP").onclick=()=>printDoc(UC.u=="*"?"بطاقة تتبع - كل الوحدات":"بطاقة تتبع خاصة بـ"+UC.u,tableHtml(L(),["ref","subject","instr","refDate","due","last","status"]));r()}

/* ---------- export / print ---------- */
const COLS={ref:["رقم الوارد",x=>x.ref],recv:["تاريخ الوارد",x=>fmt(x.recv)],source:["متوصل به من طرف",x=>x.source],type:["النوع",x=>TYPES[x.type]],subject:["الموضوع",x=>x.subject],instr:["تعليمات السيد المدير",x=>[x.instr,x.instr2].filter(Boolean).join(" — ")],urg:["الاستعجال",x=>x.urg?URG[x.urg]:""],refDate:["تاريخ الإحالة",x=>fmt(x.refDate)],units:["الوحدة الإدارية المعنية",x=>unitsTxt(x)],due:["الأجل",x=>fmt(x.due)],status:["المرحلة",x=>STATUSES[x.status]],late:["وضعية الأجل",x=>({dr:"تجاوز الأجل",do:"قريب",dg:"داخل الأجل"})[dueCls(x)]||""],ansDate:["تاريخ الجواب",x=>fmt(x.ansDate)],ansRef:["مرجع الجواب",x=>x.ansRef],last:["آخر إجراء",x=>((x.log||[]).slice(-1)[0]||{}).a||""],log:["سجل التتبع",x=>(x.log||[]).map(l=>fmt(l.t)+": "+l.a).join("\n")]};
function exportXlsx(L,name){if(!window.XLSX){toast("تعذر إنشاء ملف Excel");return}const keys=["ref","recv","source","type","subject","instr","urg","refDate","units","due","status","late","ansDate","ansRef","log"];
 const rows=L.map(x=>Object.fromEntries(keys.map(k=>[COLS[k][0],COLS[k][1](x)||""])));const wb=XLSX.utils.book_new();const ws=XLSX.utils.json_to_sheet(rows);
 ws["!cols"]=[16,12,24,10,50,30,10,12,30,12,12,12,12,14,50].map(w=>({wch:w}));ws["!views"]=[{RTL:true}];wb.Workbook={Views:[{RTL:true}]};XLSX.utils.book_append_sheet(wb,ws,"الملفات");
 const out=XLSX.write(wb,{bookType:"xlsx",type:"array"});saveBlob(new Blob([out],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}),name+"_"+today+".xlsx")}
const tableHtml=(L,keys)=>`<table><thead><tr>${keys.map(k=>`<th>${COLS[k][0]}</th>`).join("")}</tr></thead><tbody>${L.map(x=>`<tr>${keys.map(k=>`<td>${esc(COLS[k][1](x)||"")}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
function LETTERHEAD(){return `<div class="lh" style="justify-content:center"><div class="lhr" style="text-align:center"><b>مديرية الشؤون الإسلامية</b><small>منصة تتبع الملفات</small></div></div>`}
function printDoc(title,body,opt){opt=opt||{};const w=open("","_blank");if(!w){toast("تعذر فتح نافذة الطباعة");return}
 w.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc(title)} - ${(d=>[d.getDate(),d.getMonth()+1].map(x=>String(x).padStart(2,"0")).join("-")+"-"+d.getFullYear())(new Date())}</title><style>*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;color-adjust:exact!important}body{font-family:Arial,sans-serif;margin:20px;color:#111}h1{font-size:18px;text-align:center;margin:0 0 4px}.s{text-align:center;color:#555;font-size:12px;margin-bottom:14px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #999;padding:5px 6px;vertical-align:top;text-align:right}th{background:#eee}h2{font-size:14px;margin:16px 0 6px}@page{size:A4 ${opt.portrait?"portrait":"landscape"};margin:${opt.portrait?"18mm 18mm":"12mm"}}.pb{page-break-after:always}.ltr{font-size:15px;line-height:2.1;font-family:"Sakkal Majalla","Traditional Arabic",Arial,sans-serif}.ltr p{margin:0 0 10px}.kvt th{width:32%;background:#f2f2f2}.kvt td,.kvt th{font-size:13px;padding:8px 10px}.sig{margin-top:50px;display:flex;justify-content:flex-start}.sig div{text-align:center;min-width:240px}.lh{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:14px;font-family:"Sakkal Majalla","Traditional Arabic",Arial,sans-serif}.lhr{display:grid;text-align:center;line-height:1.25}.lhr b{font-size:17px}.lhr small{font-size:14px;font-weight:700}.lhc img{height:72px}.lhl{display:grid;text-align:center;font-family:Ebrima,"Noto Sans Tifinagh",sans-serif;font-size:11px;line-height:1.6;color:#333;direction:ltr}</style></head><body>${opt.raw?body:`${LETTERHEAD()}<h1>${esc(title)}</h1><div class="s">بتاريخ ${fmt(today)}</div>${body}`}</body></html>`);w.document.close();setTimeout(()=>{try{w.focus();w.print()}catch(e){}},300)}

/* ---------- weekly summary ---------- */
let WK=0;
function wkRange(o){const d=new Date(today+"T12:00:00");const dow=(d.getDay()+6)%7;d.setDate(d.getDate()-dow+o*7);const a=d.toISOString().slice(0,10);return [a,addD(a,6)]}
function weekData(){const [a,b]=wkRange(WK);const inW=v=>v&&String(v).slice(0,10)>=a&&String(v).slice(0,10)<=b;
 const recv=D.filter(x=>inW(x.recv)),done=D.filter(x=>x.status==2&&inW(x.ansDate)),late=D.filter(isLate).sort((p,q)=>String(p.due).localeCompare(String(q.due))),open=D.filter(isOpen);
 const dueW=D.filter(x=>isOpen(x)&&inW(x.due)).sort((p,q)=>String(p.due).localeCompare(String(q.due)));
 const byU=UNITS.map(u=>({u,open:open.filter(x=>(x.units||[]).includes(u)).length,late:late.filter(x=>(x.units||[]).includes(u)).length,recv:recv.filter(x=>(x.units||[]).includes(u)).length,done:done.filter(x=>(x.units||[]).includes(u)).length}));
 const [na,nb]=[addD(b,1),addD(b,7)];const nextAg=AG.filter(x=>x.date>=na&&x.date<=nb).sort(agSort),weekAg=AG.filter(x=>inW(x.date)).sort(agSort);
 return {a,b,recv,done,late,open,dueW,byU,nextAg,weekAg}}
function weekV(){const W=weekData();
 const fl=(L,empty,cols)=>L.length?`<div class="tbl" style="display:block"><table><thead><tr><th>رقم الوارد</th><th>الموضوع</th><th>الوحدة الإدارية المعنية</th><th>${cols||"الأجل"}</th></tr></thead><tbody>${L.slice(0,30).map(x=>`<tr class="row ${dueCls(x)}" data-f="${x.id}"><td class="num">${esc(x.ref||"—")}</td><td>${esc(x.subject)} ${urgB(x)}</td><td>${esc(unitsTxt(x))}</td><td>${cols=="تاريخ الجواب"?fmt(x.ansDate):dueChip(x)}</td></tr>`).join("")}</tbody></table></div>${L.length>30?`<p class="sub">+ ${L.length-30} ملفات أخرى</p>`:""}`:`<div class="empty">${empty}</div>`;
 const agl=(L,empty)=>L.length?`<div class="agl">${L.map(a=>`<div class="agi${agPast(a)?" past":""}"><div class="agd"><b>${new Date(a.date+"T12:00").getDate()}</b><span>${AGM[new Date(a.date+"T12:00").getMonth()]}</span></div><div class="agb"><b>${esc(a.subject)}</b><small>${AGW[new Date(a.date+"T12:00").getDay()]} · ${esc(a.time||"")}${a.place?" · "+esc(a.place):""}${(a.out||[]).length?` · ${(a.out||[]).length} نقاط في المخرجات`:""}</small></div></div>`).join("")}</div>`:`<div class="empty">${empty}</div>`;
 $("main").innerHTML=head("الملخص الأسبوعي",`من ${agDay(W.a)} إلى ${agDay(W.b)}`,`<div class="actions" style="margin:0"><button class="btn o" type="button" id="wP">الأسبوع السابق</button>${WK<0?`<button class="btn o" type="button" id="wN">الأسبوع الموالي</button>`:""}<button class="btn" type="button" id="wPr">${ic("print",16)}طباعة</button></div>`,"week")+
 `<div class="stats st5">${[["وردت هذا الأسبوع",W.recv.length,"new",""],["أُجيب عنها",W.done.length,"done",""],["ينتهي أجلها هذا الأسبوع",W.dueW.length,"calendar",""],["تجاوزت الأجل",W.late.length,"alert","w"],["مجموع الجارية",W.open.length,"clock","g"]].map(([t,v,i,k])=>`<div class="stat ${k}"><div class="si">${ic(i,20)}</div><b>${v}</b><small>${t}</small></div>`).join("")}</div>
 <section class="panel"><h3>حسب الوحدة الإدارية</h3><div class="tbl" style="display:block"><table><thead><tr><th>الوحدة</th><th>وردت هذا الأسبوع</th><th>أُجيب عنها</th><th>جارية</th><th>متأخرة</th></tr></thead><tbody>${W.byU.map(b=>`<tr><td>${esc(b.u)}</td><td>${b.recv}</td><td>${b.done}</td><td>${b.open}</td><td>${b.late?`<b style="color:var(--err)">${b.late}</b>`:0}</td></tr>`).join("")}</tbody></table></div></section>
 <section class="panel"><h3>الملفات المتأخرة</h3>${fl(W.late,"لا توجد ملفات متأخرة")}</section>
 <section class="panel"><h3>ملفات ينتهي أجلها هذا الأسبوع</h3>${fl(W.dueW,"لا توجد ملفات")}</section>
 <div class="hgrid"><section class="panel"><h3>مواعيد هذا الأسبوع</h3>${agl(W.weekAg,"لا توجد مواعيد")}</section><section class="panel"><h3>مواعيد الأسبوع الموالي</h3>${agl(W.nextAg,"لا توجد مواعيد")}</section></div>
 <section class="panel"><h3>الملفات الواردة هذا الأسبوع</h3>${fl(W.recv,"لم ترد ملفات هذا الأسبوع")}</section>`;
 $("main").querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>openF(b.dataset.f));
 $("wP").onclick=()=>{WK--;weekV();afterRender("week")};$("wN")&&($("wN").onclick=()=>{WK++;weekV();afterRender("week")});
 $("wPr").onclick=()=>{const t=(L,c2)=>L.length?`<table><tr><th>رقم الوارد</th><th>الموضوع</th><th>الوحدة الإدارية المعنية</th><th>${c2||"الأجل"}</th></tr>${L.map(x=>`<tr><td>${esc(x.ref||"")}</td><td>${esc(x.subject)}</td><td>${esc(unitsTxt(x))}</td><td>${c2?fmt(x.ansDate):fmt(x.due)}</td></tr>`).join("")}</table>`:"<p>لا شيء.</p>";
  const ag=L=>L.length?`<table><tr><th>التاريخ</th><th>الوقت</th><th>الموضوع</th><th>المكان</th></tr>${L.map(a=>`<tr><td>${agDay(a.date)}</td><td>${esc(a.time||"")}</td><td>${esc(a.subject)}</td><td>${esc(a.place||"")}</td></tr>`).join("")}</table>`:"<p>لا توجد مواعيد.</p>";
  printDoc(`الملخص الأسبوعي من ${fmt(W.a)} إلى ${fmt(W.b)}`,`<h2>المؤشرات</h2><table><tr><th>وردت</th><th>أُجيب عنها</th><th>ينتهي أجلها هذا الأسبوع</th><th>تجاوزت الأجل</th><th>مجموع الجارية</th></tr><tr><td>${W.recv.length}</td><td>${W.done.length}</td><td>${W.dueW.length}</td><td>${W.late.length}</td><td>${W.open.length}</td></tr></table>
  <h2>حسب الوحدة الإدارية</h2><table><tr><th>الوحدة</th><th>وردت</th><th>أُجيب عنها</th><th>جارية</th><th>متأخرة</th></tr>${W.byU.map(b=>`<tr><td>${esc(b.u)}</td><td>${b.recv}</td><td>${b.done}</td><td>${b.open}</td><td>${b.late}</td></tr>`).join("")}</table>
  <h2>الملفات المتأخرة</h2>${t(W.late)}<h2>ملفات ينتهي أجلها هذا الأسبوع</h2>${t(W.dueW)}<h2>مواعيد الأسبوع الموالي</h2>${ag(W.nextAg)}<h2>الملفات الواردة هذا الأسبوع</h2>${t(W.recv)}`)}}

/* ---------- reports ---------- */
let RP={from:"",to:""};
/* ---------- report dashboard (modern charts) ---------- */
function rpData(L,byU){const dd=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
 const resp=L.filter(x=>x.status==2&&x.ansDate&&fDate(x)).map(x=>dd(fDate(x),x.ansDate)).filter(n=>n>=0);
 const done=L.filter(x=>x.status==2).length,late=L.filter(isLate).length,open=L.filter(isOpen).length-late;
 const ms={};L.forEach(x=>{const m=fDate(x).slice(0,7);if(m)(ms[m]=ms[m]||{r:0,a:0}).r++});L.forEach(x=>{const m=String(x.ansDate||"").slice(0,7);if(x.status==2&&m)(ms[m]=ms[m]||{r:0,a:0}).a++});
 const mk=Object.keys(ms).sort().slice(-12);
 return {n:L.length,done,late,open,avg:resp.length?Math.round(resp.reduce((a,b)=>a+b,0)/resp.length):null,nresp:resp.length,rate:L.length?Math.round(done*100/L.length):0,
  units:byU.filter(b=>b.n).sort((a,b)=>b.n-a.n).map(b=>({u:b.u,n:b.n,done:b.done,late:b.late,open:b.open-b.late})),months:mk.map(k=>({k,r:ms[k].r,a:ms[k].a}))}}
const MNs=["يناير","فبراير","مارس","أبريل","ماي","يونيو","يوليوز","غشت","شتنبر","أكتوبر","نونبر","دجنبر"];
function rpColors(){const cs=getComputedStyle(document.body),v=(n,d)=>(cs.getPropertyValue(n)||"").trim()||d;return {open:v("--p-500","#3F8FD8"),done:"#2E9D7A",late:"#D64545",ink:v("--ink","#13233A"),mut:v("--muted","#5B6B80"),line:v("--line","#E1E8F0"),track:v("--p-100","#E3EEFB"),surf:v("--surface","#fff")}}
function rpDonut(d,C,sz){sz=sz||150;const r=sz/2-12,c=2*Math.PI*r,tot=d.n||1;let off=0;
 const seg=[[d.done,C.done,"تم الجواب"],[d.open,C.open,"جارية"],[d.late,C.late,"متأخرة"]].filter(x=>x[0]>0);
 const arcs=seg.map(([v,col,t])=>{const len=v/tot*c,gap=seg.length>1?3:0,o=`<circle cx="${sz/2}" cy="${sz/2}" r="${r}" fill="none" stroke="${col}" stroke-width="14" stroke-linecap="butt" stroke-dasharray="${Math.max(0,len-gap)} ${c}" stroke-dashoffset="${-off}" transform="rotate(-90 ${sz/2} ${sz/2})"><title>${t}: ${v}</title></circle>`;off+=len;return o}).join("");
 return `<svg viewBox="0 0 ${sz} ${sz}" width="${sz}" height="${sz}" role="img" aria-label="توزيع الملفات حسب المرحلة"><circle cx="${sz/2}" cy="${sz/2}" r="${r}" fill="none" stroke="${C.track}" stroke-width="14"/>${arcs}<text x="${sz/2}" y="${sz/2-2}" text-anchor="middle" font-size="30" font-weight="800" fill="${C.ink}">${d.n}</text><text x="${sz/2}" y="${sz/2+20}" text-anchor="middle" font-size="12" fill="${C.mut}">ملف</text></svg>`}
function rpUnits(d,C){const mx=Math.max(1,...d.units.map(u=>u.n));
 return d.units.map(u=>{const seg=(v,col,t)=>v>0?`<i style="flex:${v};background:${col}" data-tt="${t}: ${v}"></i>`:"";
  return `<div class="urow"><div class="uhd"><span>${esc(u.u)}</span><b>${u.n}<small> ملف</small></b></div><div class="utrack"><div class="ufill" style="width:${u.n*100/mx}%">${seg(u.done,C.done,"تم الجواب")}${seg(u.open,C.open,"جارية")}${seg(u.late,C.late,"متأخرة")}</div></div><div class="usub">${u.done?`<span><em style="background:${C.done}"></em>${u.done} تم الجواب</span>`:""}${u.open?`<span><em style="background:${C.open}"></em>${u.open} جارية</span>`:""}${u.late?`<span><em style="background:${C.late}"></em>${u.late} متأخرة</span>`:""}</div></div>`}).join("")||'<div class="empty">لا توجد ملفات في هذه الفترة</div>'}
function rpCharts(L,byU){const d=rpData(L,byU),C=rpColors();
 const key=(c,t)=>`<span class="lk"><em style="background:${c}"></em>${t}</span>`;
 return `<div class="dash">
 <section class="panel dcard2 dn"><h3>المرحلة</h3><div class="dnw">${rpDonut(d,C)}<div class="dnl">${[[d.done,C.done,"تم الجواب"],[d.open,C.open,"جارية"],[d.late,C.late,"متأخرة"]].map(([v,c,t])=>`<div><em style="background:${c}"></em><span>${t}</span><b>${v}</b><small>${d.n?Math.round(v*100/d.n):0}%</small></div>`).join("")}</div></div></section>
 <section class="panel dcard2 hk"><h3>متوسط مدة الجواب</h3><div class="hero-n">${d.avg==null?"—":d.avg}<small>${d.avg==null?"":" يوم"}</small></div><p>${d.nresp?`محسوب على ${d.nresp} ملف أُجيب عنه بتاريخ محدد`:"لا توجد ملفات أُجيب عنها بتاريخ محدد"}</p></section>
 <section class="panel dcard2 hk"><h3>نسبة الإنجاز</h3><div class="hero-n">${d.rate}<small>%</small></div><div class="pbar"><i style="width:${d.rate}%;background:${C.done}"></i></div><p>${d.done} من أصل ${d.n} ملف تم الجواب عنه</p></section>
 <section class="panel dwide"><h3>توزيع الملفات حسب الوحدة<span class="lks">${key(C.done,"تم الجواب")}${key(C.open,"جارية")}${key(C.late,"متأخرة")}</span></h3><div class="urows">${rpUnits(d,C)}</div></section>
 </div>`}
function rpBind(){const w=document.querySelector(".lwrap");document.querySelectorAll(".ufill i[data-tt]").forEach(i=>i.title=i.dataset.tt);if(!w)return;const M=JSON.parse(w.dataset.m),tt=w.querySelector(".ltt"),lx=w.querySelector(".lx"),svg=w.querySelector("svg");
 const hide=()=>{tt.hidden=true;lx.setAttribute("opacity",0);w.querySelectorAll(".ldot").forEach(c=>c.setAttribute("opacity",0))};
 w.querySelectorAll(".lhit").forEach(r=>{r.onmouseenter=r.ontouchstart=()=>{const i=r.dataset.i,m=M[+i],x=+r.getAttribute("x")+ +r.getAttribute("width")/2;lx.setAttribute("x1",x);lx.setAttribute("x2",x);lx.setAttribute("opacity",1);
  w.querySelectorAll(".ldot").forEach(c=>c.setAttribute("opacity",c.dataset.i==i?1:0));
  tt.innerHTML=`<b>${MNs[+m.k.slice(5)-1]} ${m.k.slice(0,4)}</b><span><em class="o"></em>واردة <b>${m.r}</b></span><span><em class="d"></em>أُجيب عنها <b>${m.a}</b></span>`;tt.hidden=false;
  const sc=svg.getBoundingClientRect().width/svg.viewBox.baseVal.width;tt.style.left=Math.min(Math.max(8,x*sc-75),w.clientWidth-160)+"px"}});
 svg.onmouseleave=hide}
function rpChartsPrint(L,byU){const d=rpData(L,byU),C={open:"#3F7FC8",done:"#2E9D7A",late:"#D64545",ink:"#111",mut:"#666",line:"#ddd",track:"#EEF2F7",surf:"#fff"},ex="-webkit-print-color-adjust:exact;print-color-adjust:exact;";
 const key=(c,t)=>`<span style="display:inline-flex;align-items:center;gap:4px;margin-inline-start:12px;font-size:11px"><span style="width:9px;height:9px;border-radius:3px;background:${c};display:inline-block;${ex}"></span>${t}</span>`;
 const units=d.units.map(u=>{const seg=(v,c)=>v>0?`<span style="flex:${v};background:${c};${ex}"></span>`:"";return `<div style="margin:7px 0"><div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:3px"><span>${esc(u.u)}</span><b>${u.n}</b></div><div style="background:${C.track};border-radius:5px;height:9px;${ex}"><div style="display:flex;gap:2px;height:9px;width:${u.n*100/Math.max(1,...d.units.map(z=>z.n))}%;border-radius:5px;overflow:hidden">${seg(u.done,C.done)}${seg(u.open,C.open)}${seg(u.late,C.late)}</div></div></div>`}).join("");
 return `<div style="display:flex;gap:18px;align-items:center;border:1px solid #ddd;border-radius:10px;padding:12px 16px;margin:10px 0;page-break-inside:avoid">${rpDonut(d,C,130)}<div style="flex:1;display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;text-align:center"><div><div style="font-size:26px;font-weight:800">${d.rate}%</div><div style="font-size:11px;color:#666">نسبة الإنجاز</div></div><div><div style="font-size:26px;font-weight:800">${d.avg==null?"—":d.avg+" يوم"}</div><div style="font-size:11px;color:#666">متوسط مدة الجواب</div></div><div><div style="font-size:26px;font-weight:800;color:${C.late}">${d.late}</div><div style="font-size:11px;color:#666">ملفات متأخرة</div></div></div></div>
 <div style="font-size:11px;margin-bottom:4px">${key(C.done,"تم الجواب")}${key(C.open,"جارية")}${key(C.late,"متأخرة")}</div>
 <div style="border:1px solid #ddd;border-radius:10px;padding:10px 16px;page-break-inside:avoid"><h2 style="margin:4px 0 6px">توزيع الملفات حسب الوحدة</h2>${units}</div>`}
function monthReport(){const d=new Date(),y=d.getMonth()?d.getFullYear():d.getFullYear()-1,m=d.getMonth()?d.getMonth():12,ms=`${y}-${String(m).padStart(2,"0")}`,MN=["يناير","فبراير","مارس","أبريل","ماي","يونيو","يوليوز","غشت","شتنبر","أكتوبر","نونبر","دجنبر"][m-1];
 const inM=v=>String(v||"").startsWith(ms),R0=D.filter(x=>inM(x.recv||x.refDate)),A=D.filter(x=>x.status==2&&inM(x.ansDate)),O=D.filter(isOpen),Lt=D.filter(isLate);
 const okA=A.filter(x=>x.due),ok=okA.filter(x=>x.ansDate<=x.due).length,rate=okA.length?Math.round(ok*100/okA.length)+"%":"—";
 const U=UNITS.map(u=>{const r=R0.filter(x=>(x.units||[]).includes(u)).length,a=A.filter(x=>(x.units||[]).includes(u)).length,o=O.filter(x=>(x.units||[]).includes(u)).length,l=Lt.filter(x=>(x.units||[]).includes(u)).length;return {u,r,a,o,l}}).filter(z=>z.r||z.a||z.o);
 const agM=(typeof AG!="undefined"?AG:[]).filter(a=>inM(a.date)).length;
 printDoc(`التقرير الشهري لتتبع الملفات — شهر ${MN} ${y}`,`<h2>أولاً: المؤشرات العامة</h2><table><tr><th>الملفات الواردة خلال الشهر</th><th>الملفات المجاب عنها خلال الشهر</th><th>الالتزام بالأجل</th><th>الملفات الجارية</th><th>الملفات المتأخرة</th><th>مواعيد السيد المدير</th></tr><tr><td>${R0.length}</td><td>${A.length}</td><td>${rate}</td><td>${O.length}</td><td>${Lt.length}</td><td>${agM}</td></tr></table>
 <h2>ثانياً: الحصيلة حسب الوحدات الإدارية</h2><table><tr><th>الوحدة</th><th>الواردة</th><th>المجاب عنها</th><th>الجارية</th><th>المتأخرة</th></tr>${U.map(z=>`<tr><td>${esc(z.u)}</td><td>${z.r}</td><td>${z.a}</td><td>${z.o}</td><td>${z.l}</td></tr>`).join("")||'<tr><td colspan="5">لا توجد معطيات</td></tr>'}</table>
 <h2>ثالثاً: الملفات المتأخرة</h2><table><tr><th>المرجع</th><th>الموضوع</th><th>الوحدة</th><th>الأجل</th><th>التأخر</th></tr>${Lt.sort((a,b)=>a.due.localeCompare(b.due)).map(x=>`<tr><td>${esc(x.ref||"—")}</td><td>${esc(x.subject)}</td><td>${esc(unitsTxt(x))}</td><td>${fmt(x.due)}</td><td>${dN(-daysTo(x.due))}</td></tr>`).join("")||'<tr><td colspan="5">لا توجد ملفات متأخرة</td></tr>'}</table>
 <div class="sig"><div>توقيع السيد مدير الشؤون الإسلامية<br><br><br>..............................</div></div>`,{portrait:true});aud("طباعة التقرير الشهري الرسمي",MN+" "+y)}
function reportV(){if(!RP.from){RP.from=today.slice(0,4)+"-01-01";RP.to=today}
 $("main").innerHTML=head("ملخص تتبع الملفات الإدارية","حصيلة الملفات خلال الفترة المختارة",`<div class="actions" style="margin:0"><button class="btn o" id="rpX" type="button">${ic("excel",16)}Excel</button><button class="btn o" id="rpP" type="button">${ic("print",16)}طباعة</button></div>`,"report")+
 `<div class="seg rpre" id="rpre">${[["w","هذا الأسبوع"],["pw","الأسبوع السابق"],["m","هذا الشهر"],["pm","الشهر السابق"],["y","هذه السنة"]].map(([k,t])=>`<button type="button" data-p="${k}">${t}</button>`).join("")}</div><div class="tools"><label class="fld" style="margin:0">من<input type="date" id="rf" value="${RP.from}"></label><label class="fld" style="margin:0">إلى<input type="date" id="rt" value="${RP.to}"></label></div><div id="rpR"></div>`;
 const calc=()=>{RP.from=$("rf").value;RP.to=$("rt").value;const L=D.filter(x=>(!RP.from||fDate(x)>=RP.from)&&(!RP.to||fDate(x)<=RP.to));
  const byU=UNITS.map(u=>{const l=L.filter(x=>(x.units||[]).includes(u));const done=l.filter(x=>x.status==2),wd=done.filter(x=>x.due),ok=wd.filter(x=>!x.ansDate||x.ansDate<=x.due);
   return {u,n:l.length,open:l.filter(isOpen).length,late:l.filter(isLate).length,done:done.length,rate:wd.length?Math.round(ok.length*100/wd.length)+"%":"—",avg:(()=>{const v=done.filter(x=>x.ansDate&&(x.refDate||x.recv)).map(x=>(new Date(x.ansDate)-new Date(x.refDate||x.recv))/864e5).filter(n=>n>=0);return v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length)+" يوماً":"—"})()}});
  const srcs={};L.forEach(x=>{const s=x.source||"غير محددة";srcs[s]=(srcs[s]||0)+1});const bs=Object.entries(srcs).sort((a,b)=>b[1]-a[1]);
  return {L,byU,bs}};
 const r=()=>{setTimeout(rpBind,0);const {L,byU,bs}=calc();
  $("rpR").innerHTML=`<div class="stats">${[["مجموع الملفات",L.length,"total",""],["جارية",L.filter(isOpen).length,"clock","g"],["تجاوزت الأجل",L.filter(isLate).length,"alert","w"],["تم الجواب",L.filter(x=>x.status==2).length,"done",""]].map(([t,v,i,k])=>`<div class="stat ${k}"><div class="si">${ic(i,20)}</div><b>${v}</b><small>${t}</small></div>`).join("")}</div>
  ${rpCharts(L,byU)}<section class="panel"><h3>حسب الوحدة الإدارية</h3><div class="tbl" style="display:block"><table><thead><tr><th>الوحدة</th><th>المحالة</th><th>الجارية</th><th>المتأخرة</th><th>تم الجواب</th><th>الالتزام بالأجل</th><th>متوسط مدة الجواب</th></tr></thead><tbody>${byU.map(b=>`<tr><td>${esc(b.u)}</td><td>${b.n}</td><td>${b.open}</td><td>${b.late?`<b style="color:var(--err)">${b.late}</b>`:0}</td><td>${b.done}</td><td>${b.rate}</td><td>${b.avg}</td></tr>`).join("")}</tbody></table></div></section>
  <section class="panel"><h3>حسب الجهة المرسل منها</h3><div class="tbl" style="display:block"><table><thead><tr><th>متوصل به من طرف</th><th>عدد الملفات</th></tr></thead><tbody>${bs.slice(0,25).map(([s,n])=>`<tr><td>${esc(s)}</td><td>${n}</td></tr>`).join("")}</tbody></table></div></section>`};
 $("rf").addEventListener("change",r);$("rt").addEventListener("change",r);
 const mark=()=>$("rpre").querySelectorAll("button").forEach(b=>b.classList.toggle("on",b.dataset.r==$("rf").value+"|"+$("rt").value));
 $("rpre").querySelectorAll("button").forEach(b=>{const k=b.dataset.p,wd=(new Date(today+"T12:00:00").getDay()+6)%7,mon=addD(today,-wd),M=today.slice(0,7),pmD=new Date(today.slice(0,8)+"01T12:00:00");pmD.setMonth(pmD.getMonth()-1);const pm=pmD.toISOString().slice(0,7),last=m=>{const d=new Date(m+"-01T12:00:00");d.setMonth(d.getMonth()+1);d.setDate(0);return d.toISOString().slice(0,10)};
  const [f,t]=k=="w"?[mon,addD(mon,6)]:k=="pw"?[addD(mon,-7),addD(mon,-1)]:k=="m"?[M+"-01",last(M)]:k=="pm"?[pm+"-01",last(pm)]:[today.slice(0,4)+"-01-01",today.slice(0,4)+"-12-31"];b.dataset.r=f+"|"+t;
  b.onclick=()=>{$("rf").value=f;$("rt").value=t;r();mark()}});$("rf").addEventListener("change",mark);$("rt").addEventListener("change",mark);mark();
 $("rpX").onclick=()=>exportXlsx(calc().L,"تقرير_الملفات");
 $("rpP").onclick=()=>{const {L,byU,bs}=calc();printDoc(`حصيلة الملفات من ${fmt(RP.from)} إلى ${fmt(RP.to)}`,`<h2>المؤشرات</h2><table><tr><th>مجموع الملفات</th><th>جارية</th><th>تجاوزت الأجل</th><th>تم الجواب</th></tr><tr><td>${L.length}</td><td>${L.filter(isOpen).length}</td><td>${L.filter(isLate).length}</td><td>${L.filter(x=>x.status==2).length}</td></tr></table>
  ${rpChartsPrint(L,byU)}<h2>حسب الوحدة الإدارية</h2><table><tr><th>الوحدة</th><th>المحالة</th><th>الجارية</th><th>المتأخرة</th><th>تم الجواب</th><th>الالتزام بالأجل</th><th>متوسط مدة الجواب</th></tr>${byU.map(b=>`<tr><td>${esc(b.u)}</td><td>${b.n}</td><td>${b.open}</td><td>${b.late}</td><td>${b.done}</td><td>${b.rate}</td><td>${b.avg}</td></tr>`).join("")}</table>
  <h2>حسب الجهة المرسل منها</h2><table><tr><th>متوصل به من طرف</th><th>العدد</th></tr>${bs.map(([s,n])=>`<tr><td>${esc(s)}</td><td>${n}</td></tr>`).join("")}</table>`)};r()}

/* ---------- parliamentary answers bank ---------- */
const BKV={"ا":"[اأإآٱ]","ه":"[هة]","ي":"[يىئ]","و":"[وؤ]"};
function bkRe(q){const w=nz(q).trim().split(/\s+/).filter(t=>t.length>1);if(!w.length)return null;
 return new RegExp("("+w.map(t=>[...t].map(c=>BKV[c]||c.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("[\\u064B-\\u0652\\u0640]*")).join("|")+")","gi")}
function bkHl(s,re){s=String(s||"");if(!re)return esc(s);let o="",k=0;s.replace(re,(m,_,i)=>{o+=esc(s.slice(k,i))+"<mark>"+esc(m)+"</mark>";k=i+m.length;return m});return o+esc(s.slice(k))}
function bkSnip(t,re){t=String(t||"");let a=0;if(re){re.lastIndex=0;const m=re.exec(t);re.lastIndex=0;if(m&&m.index>120)a=t.lastIndexOf(" ",m.index-100)+1}const e=a+320;return (a?"…":"")+bkHl(t.slice(a,e),re)+(t.length>e?"…":"")}
let BQ={q:"",s:"",u:"",y:""};
const BSTOP=new Set("في من على عن الى إلى الي حول بشان بشأن مع او أو ثم التي الذي هذه هذا ذلك تلك ما ماذا كيف هل عدد بين وزير وزارة السيد سؤال كتابي شفوي الاوقاف الاسلامية الشؤون".split(" ").map(w=>nz(w)));
const bkTok=t=>nz(t||"").replace(/[^\p{L}\p{N}\s]/gu," ").split(/\s+/).map(w=>w.replace(/^(وال|بال|فال|كال|لل|ال|و)/,"")).filter(w=>w.length>2&&!BSTOP.has(w));
function bkSimilar(q){const T=[...new Set(bkTok(q))];if(T.length<2||!BANK.length)return [];
 return BANK.map(x=>{const h=new Set(bkTok([x.subject,x.kw].join(" ")));const n=T.filter(t=>h.has(t)||[...h].some(w=>w.length>3&&(w.startsWith(t)||t.startsWith(w)))).length;return {x,sc:n/T.length,n}}).filter(o=>o.n>=2&&o.sc>=.34).sort((a,b)=>b.sc-a.sc).slice(0,3).map(o=>o.x)}
function baseV(){const years=[...new Set(BANK.map(x=>String(x.date||"").slice(0,4)).filter(Boolean))].sort().reverse();
 $("main").innerHTML=`<div class="hero bank"><div class="eyebrow">مرجع داخلي</div><h2>بنك الأجوبة البرلمانية${hp("base")}</h2><div class="sub">الأجوبة المعتمدة عن الأسئلة البرلمانية</div><div class="cta" style="margin-top:14px">${canEdit()?`<button class="btn gold" type="button" id="bAdd">${ic("add",17)}إضافة جواب برلماني</button>`:""}<button class="btn ghost" type="button" id="bTpl">${ic("file",17)}تحميل النموذج المعتمد للأجوبة البرلمانية</button></div></div>
 <div class="tools"><input id="bq" type="search" placeholder="ابحث بالكلمات المفتاحية، أو الموضوع، أو عبارة من الجواب" value="${esc(BQ.q)}" aria-label="بحث">
 <select id="by" aria-label="السنة"><option value="">كل السنوات</option>${years.map(y=>`<option ${BQ.y==y?"selected":""}>${y}</option>`).join("")}</select></div>
 <div class="sub" id="bc" style="margin:-4px 0 12px"></div><div id="bres"></div>`;
 $("bAdd")&&($("bAdd").onclick=()=>bankForm());$("bTpl").onclick=dlTpl;
 const r=()=>{BQ={s:"",q:$("bq").value.trim(),u:"",y:$("by").value};const w=nz(BQ.q).split(/\s+/).filter(Boolean);
  /* ترتيب حسب الصلة: العبارة كاملة ثم أطول تتابع للكلمات ثم عدد الكلمات، مع أولوية للعنوان */
  const sp=t=>" "+nz(t||"").replace(/[^\p{L}\p{N}]+/gu," ").trim()+" ",cw=w.filter(t=>t.length>2&&!BSTOP.has(t)),need=cw.length?cw:w;
  const runs=h=>{let best=0;for(let i=0;i<w.length;i++)for(let j=w.length;j>i+best;j--){if(h.includes(" "+w.slice(i,j).join(" ")+" ")||h.includes(w.slice(i,j).join(" "))){best=j-i;break}}return best};
  const score=x=>{if(!w.length)return 0;const S=sp([x.subject,x.kw].join(" ")),T=sp(x.text);let sc=0;
   const nS=need.filter(t=>S.includes(t)).length,nT=need.filter(t=>T.includes(t)).length,rS=runs(S),rT=runs(T);
   sc+=rS*rS*40+rT*rT*12+nS*15+nT*5;if(rS==w.length)sc+=500;if(rT==w.length)sc+=200;return sc};
  const L=BANK.filter(x=>{const qs=[x.ref,x.subject,x.kw].join(" "),as=[x.text,x.kw].join(" ");const h=nz(BQ.s=="q"?qs:BQ.s=="a"?as:qs+" "+as);return need.every(t=>h.includes(t))&&(!BQ.u||x.unit==BQ.u)&&(!BQ.y||String(x.date).startsWith(BQ.y))}).map(x=>[x,score(x)]).sort((a,b)=>b[1]-a[1]||String(b[0].date).localeCompare(String(a[0].date))).map(o=>o[0]);
  const re=bkRe(BQ.q);$("bc").textContent=BQ.q||BQ.y?L.length+" جواب مطابق من أصل "+BANK.length:BANK.length+" جواب في البنك";
  $("bres").innerHTML=L.length?L.map(x=>`<div class="bitem" data-b="${x.id}"><div class="top"><span>${esc(x.ref||"—")} · ${esc(x.house||"")} · ${esc(x.unit||"")}</span><span>${fmt(x.date)}</span></div><p class="bsub">${bkHl(x.subject,re)}</p>${x.text?`<div class="snip">${bkSnip(x.text,re)}</div>`:""}${x.kw?`<div class="kws">${x.kw.split(/[،,]/).map(k=>k.trim()).filter(Boolean).map(k=>`<span>${esc(k)}</span>`).join("")}</div>`:""}</div>`).join(""):`<div class="panel empty">${BANK.length?"لا توجد أجوبة مطابقة":"لم تُضف أي أجوبة بعد"}</div>`;
  $("bres").querySelectorAll("[data-b]").forEach(b=>b.onclick=()=>openB(b.dataset.b))};
 ["bq","by"].forEach(i=>$(i).addEventListener("input",r));r();bkFill(r)}
/* استخراج نصوص الأجوبة الناقصة في الخلفية لتظهر عناصرها في اللائحة وفي البحث */
async function bkFill(done){const P=BANK.filter(x=>!x.html&&!(x.text||"").trim()&&x.fkey&&/\.docx?$/i.test(x.file||"")&&!BKT.has(x.id));if(!P.length||bkFill.busy)return;bkFill.busy=1;let n=0;
 for(const x of P){BKT.add(x.id);try{const b=await getFile(x.fkey);if(!b)continue;const o=await wordTxt(await b.arrayBuffer(),x.file);if(o.t.length>20){x.html=o.h;x.text=o.t;n++}}catch(e){}}
 bkFill.busy=0;if(n){saveBank();if(CUR=="base"&&$("bres"))done()}}
function dlTpl(){try{const b=atob(JSON.parse(document.getElementById("tplF").textContent)),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
 saveBlob(new Blob([u],{type:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"}),"النموذج_المعتمد_للأجوبة_البرلمانية.docx")}catch(e){toast("تعذر تحميل النموذج")}}
/* استخراج نص ملف Word: docx عبر mammoth، و doc (ثنائي أو HTML) يدوياً */
async function wordTxt(ab,name){const u=new Uint8Array(ab);
 if(u[0]==0x50&&u[1]==0x4B&&window.mammoth){const h=(await mammoth.convertToHtml({arrayBuffer:ab})).value,t=(await mammoth.extractRawText({arrayBuffer:ab})).value.trim();return {h,t}}
 const head=new TextDecoder("latin1").decode(u.slice(0,4000));
 if(/^\s*\{\\rtf/.test(head))return {h:"",t:rtfTxt(new TextDecoder("latin1").decode(u))};
 if(/<html|<body|<\?xml|<div|<p[\s>]/i.test(head)){const raw=new TextDecoder(/charset=["']?windows-1256/i.test(head)?"windows-1256":"utf-8").decode(u);const d=new DOMParser().parseFromString(raw,"text/html");d.querySelectorAll("script,style,meta,link,.lh").forEach(e=>e.remove());return {h:d.body.innerHTML.trim(),t:(d.body.innerText||d.body.textContent).trim()}}
 const ok=c=>(c>=0x600&&c<=0x6FF)||(c>=0x750&&c<=0x77F)||(c>=0xFB50&&c<=0xFEFF)||(c>=32&&c<127)||c==13||c==10||c==9||c==0xA0||c==0x2013||c==0x2014||c==0xAB||c==0xBB||c==0x200F||c==0x200E;
 const scan=s=>{const R=[];let cur="";for(const ch of s){if(ok(ch.charCodeAt(0)))cur+=ch;else{if(cur.length>=6)R.push(cur);cur=""}}if(cur.length>=6)R.push(cur);return R.filter(x=>/[\u0600-\u06FF]{2}/.test(x))};
 let best=[];for(const off of [0,1]){const R=scan(new TextDecoder("utf-16le").decode(u.slice(off,off+((u.length-off)&~1))));if(R.join("").length>best.join("").length)best=R}
 const R8=scan(new TextDecoder("windows-1256").decode(u).replace(/[\u0080-\u00FF]/g,"\u0001"));if(R8.join("").length>best.join("").length*1.5)best=R8;
 const t=best.join("\n").replace(/[\r\t]/g,"\n").replace(/[\u200E\u200F]/g,"").replace(/[ \u00A0]+/g," ").replace(/\n\s*\n+/g,"\n").trim();
 return {h:"",t}}
function rtfTxt(r){let o="",i=0,dep=0,skip=-1;const st=[];let uc=1;const b=[];const flush=()=>{if(b.length){o+=new TextDecoder("windows-1256").decode(new Uint8Array(b));b.length=0}};
 while(i<r.length){const c=r[i];
  if(c=="{"){st.push(skip);dep++;i++;if(r.startsWith("{\\*",i-1)&&skip<0)skip=dep;continue}
  if(c=="}"){flush();dep--;skip=st.pop();i++;continue}
  if(c=="\\"){const m=/^\\([a-z]+)(-?\d+)? ?|^\\'([0-9a-f]{2})|^\\(.)/i.exec(r.slice(i,i+40));if(!m){i++;continue}i+=m[0].length;if(skip>=0&&dep>=skip)continue;
   if(m[3]){b.push(parseInt(m[3],16));continue}flush();
   if(m[4]){if(m[4]=="\\"||m[4]=="{"||m[4]=="}")o+=m[4];continue}
   const w=m[1];if(/^(fonttbl|colortbl|stylesheet|info|pict|header|footer|object|themedata|latentstyles|datastore|xmlnstbl|rsidtbl|listtable|listoverridetable|generator|mmathPr)$/.test(w)){skip=dep;continue}
   if(w=="uc")uc=+m[2];else if(w=="u"){let n=+m[2];if(n<0)n+=65536;o+=String.fromCharCode(n);for(let k=0;k<uc&&i<r.length;k++){if(r[i]=="\\"&&r[i+1]=="'")i+=4;else i++}}
   else if(w=="par"||w=="line")o+="\n";else if(w=="tab")o+=" ";continue}
  if(c=="\r"||c=="\n"){i++;continue}
  if(skip<0||dep<skip){flush();o+=c}i++}
 flush();return o.replace(/\n\s*\n+/g,"\n").trim()}
const BKT=new Set();
function openB(id){const x=BANK.find(y=>y.id==id);if(!x)return;
 if(!x.html&&!(x.text||"").trim()&&x.fkey&&/\.docx?$/i.test(x.file||"")&&!BKT.has(x.id)){BKT.add(x.id);getFile(x.fkey).then(async b=>{if(!b)return;try{const o=await wordTxt(await b.arrayBuffer(),x.file);if(o.t.length>20){x.html=o.h;x.text=o.t;saveBank();if($("dlg").classList.contains("open"))openB(x.id);if(CUR=="base")baseV()}}catch(e){}})}
 openDlg(`<div class="dhd"><div><div class="ttl" id="bTt">${esc(x.subject)}</div><div class="dsub">${esc(x.ref||"")} · ${esc(x.house||"")} · ${esc(x.qtype||"")} · ${esc(x.unit||"")} · ${fmt(x.date)}</div></div><button class="btn o sm" type="button" data-close aria-label="إغلاق">${ic("x",16)}</button></div>
 ${x.kw?`<div class="kws">${x.kw.split(/[،,]/).map(k=>k.trim()).filter(Boolean).map(k=>`<span>${esc(k)}</span>`).join("")}</div>`:""}
 ${x.file?`<div class="frow"><span class="dlic">${ic("file",18)}</span><span><b>${esc(x.file)}</b></span><button class="btn o sm" type="button" id="bD">${ic("save",15)}تحميل</button></div>`:""}
 <div class="bfind"><input id="bFq" type="search" placeholder="ابحث بكلمات داخل العنوان أو الجواب…" aria-label="بحث داخل الجواب"><span id="bFn"></span></div>
 ${x.pfile?`<div class="frow"><span class="dlic">${ic("file",18)}</span><span><b>${esc(x.pfile)}</b><small>${x.psize?sz(x.psize):""}</small></span><button class="btn o sm" type="button" id="bPV">${ic("search",15)}عرض</button><button class="btn o sm" type="button" id="bPD">${ic("save",15)}تحميل</button></div><div id="bPv"></div>`:""}
 <div class="ans rich" id="bAns" dir="rtl">${x.html||esc(x.text||"").replace(/\n/g,"<br>")||'<span class="empty">لا يوجد نص</span>'}</div>
 <div class="actions"><button class="btn" type="button" id="bCp">${ic("save",16)}نسخ الجواب البرلماني</button>${canEdit()?`<button class="btn o" type="button" id="bE">${ic("edit",16)}تعديل</button><button class="btn o danger" type="button" id="bX">${ic("trash",16)}حذف</button>`:""}</div>`);
 $("bCp").onclick=async()=>{const h=x.html||esc(x.text||"").replace(/\n/g,"<br>"),t=x.text||$("bAns").innerText;if(!t.trim())return toast("لا يوجد نص للنسخ");
  try{if(window.ClipboardItem)await navigator.clipboard.write([new ClipboardItem({"text/html":new Blob([`<div dir="rtl">${h}</div>`],{type:"text/html"}),"text/plain":new Blob([t],{type:"text/plain"})})]);else await navigator.clipboard.writeText(t);toast("تم نسخ الجواب البرلماني")}
  catch(e){try{await navigator.clipboard.writeText(t);toast("تم نسخ الجواب البرلماني")}catch(_){toast("تعذر النسخ")}}};
 $("bD")&&($("bD").onclick=()=>dlKey(x.fkey,x.file));$("bPD")&&($("bPD").onclick=()=>dlKey(x.pkey,x.pfile));
 $("bPV")&&($("bPV").onclick=async()=>{const b=await getFile(x.pkey);if(!b)return toast("تعذر فتح الملف");renderPdfInto($("bPv"),b)});
 {const A=$("bAns"),orig=A.innerHTML;let tm;$("bFq").oninput=()=>{clearTimeout(tm);tm=setTimeout(()=>{A.innerHTML=orig;const re=bkRe($("bFq").value),w=re?[1]:[];let n=0;$("bTt").innerHTML=bkHl(x.subject,re);if(re){n+=$("bTt").querySelectorAll("mark").length;const tw=document.createTreeWalker(A,NodeFilter.SHOW_TEXT);const T=[];while(tw.nextNode())T.push(tw.currentNode);T.forEach(t=>{if(!re.test(t.data))return;re.lastIndex=0;const sp=document.createElement("span");sp.innerHTML=esc(t.data).replace(re,m=>{n++;return `<mark>${m}</mark>`});t.replaceWith(sp)});const f=A.querySelector("mark");f&&f.scrollIntoView({block:"center",behavior:"smooth"})}$("bFn").textContent=w.length?(n?n+" نتيجة":"لا توجد نتائج"):""},200)};if(BQ.q){$("bFq").value=BQ.q;$("bFq").oninput()}}
 $("bE")&&($("bE").onclick=()=>{closeD();bankForm(x)});
 $("bX")&&($("bX").onclick=()=>confirmBox("سيتم حذف هذا الجواب من البنك. هل تؤكد؟","حذف الجواب",()=>{BANK=BANK.filter(y=>y!==x);x.fkey&&delFile(x.fkey);x.pkey&&delFile(x.pkey);saveBank();aud("حذف جواب من البنك",x.ref);closeD();toast("تم الحذف");baseV();afterRender("base")}))}
function bankForm(x){if(!canEdit())return;const ed=x&&x.id;x=x||{date:today};let bf=null,bH=x.html||"",bT=x.text||"";
 openDlg(`<div class="dhd"><div class="ttl">${ed?"تعديل جواب":"إضافة جواب برلماني"}</div><button class="btn o sm" type="button" data-close aria-label="إغلاق">${ic("x",16)}</button></div>
 <form id="bF" class="f">
 <label class="fld full">موضوع الجواب البرلماني<input name="subject" required value="${esc(x.subject||"")}"></label>
 <label class="fld">تاريخ الجواب<input name="date" type="date" value="${esc(x.date||"")}"></label>
 <label class="fld">المجلس<select name="house"><option>مجلس النواب</option><option ${x.house=="مجلس المستشارين"?"selected":""}>مجلس المستشارين</option></select></label>
 <label class="fld">نوع السؤال<select name="qtype"><option>كتابي</option><option ${x.qtype=="شفوي"?"selected":""}>شفوي</option></select></label>
 <div class="full"><label class="drop" style="padding:16px"><input type="file" id="bW" accept=".docx,.doc"><span class="dic">${ic("new",24)}</span><b id="bWT">${x.file||x.fileName?esc(x.file||x.fileName):"ملف الجواب (Word)"}</b><span id="bWS">يُستخرج نص الجواب تلقائياً لتسهيل البحث</span></label></div>
 <div class="full"><label class="drop" style="padding:16px"><input type="file" id="bP" accept=".pdf,application/pdf"><span class="dic">${ic("new",24)}</span><b id="bPT">${x.pfile?esc(x.pfile):"ملف الجواب (PDF)"}</b><span id="bPS">يُضغط الملف تلقائياً إلى أصغر حجم ممكن</span></label></div>
 <div class="full actions" style="margin:0"><button class="btn" type="submit">${ic("save",16)}حفظ في البنك</button><button class="btn o" type="button" data-close>إلغاء</button></div></form>`);
 const rd=async f=>{bf=f;$("bWT").textContent=f.name;
  try{const o=await wordTxt(await f.arrayBuffer(),f.name);if(o.t.length<20)throw 0;bH=o.h;bT=o.t;$("bWS").textContent="تم استخراج النص ("+bT.split(/\s+/).length+" كلمة)"}catch(e){$("bWS").textContent="تعذر قراءة النص، سيُرفق الملف كما هو"}};
 $("bW").onchange=e=>e.target.files[0]&&rd(e.target.files[0]);let bp=null,busy=false;
 $("bP").onchange=async e=>{const f=e.target.files[0];if(!f)return;if(!/\.pdf$/i.test(f.name)&&f.type!="application/pdf"){toast("يُرجى اختيار ملف PDF");return}busy=true;$("bPT").textContent=f.name;$("bPS").textContent="جارٍ ضغط الملف…";
  try{const c=await compressPdf(f,p=>$("bPS").textContent=`جارٍ ضغط الملف… الصفحة ${p.i} من ${p.n}`,110,0.5);bp=c&&c.size<f.size?c:f;
   $("bPS").textContent=c&&c.size<f.size?`تم الضغط: ${sz(f.size)} ← ${sz(bp.size)} (−${Math.round((1-bp.size/f.size)*100)}%)`:`الحجم ${sz(f.size)} (لا يمكن ضغطه أكثر)`;
   if(!bT&&window.pdfjsLib){try{const d=await pdfjsLib.getDocument({verbosity:0,isEvalSupported:false,data:new Uint8Array(await f.arrayBuffer())}).promise;let t="";for(let i=1;i<=d.numPages;i++){const c2=await (await d.getPage(i)).getTextContent();t+=c2.items.map(z=>z.str).join(" ")+"\n"}t=t.trim();if(t.length>40){bT=t;bH=""}}catch(_){}}}
  catch(x2){bp=f;$("bPS").textContent="تعذر الضغط، سيُرفق الملف كما هو"}busy=false};
 if(!ed&&x.fileId)getFile(x.fileId).then(b=>{if(b){const f=new File([b],x.fileName||"جواب.docx");rd(f)}});
 $("bF").onsubmit=e=>{e.preventDefault();if(busy)return toast("انتظر حتى ينتهي ضغط ملف PDF");const v=Object.fromEntries(new FormData(e.target));
  const hasW=bf||x.fkey,hasP=bp||x.pkey;if(!e.ok&&(!hasW||!hasP)){const miss=!hasW&&!hasP?"ملف الجواب بصيغة Word ولا بصيغة PDF":!hasW?"ملف الجواب بصيغة Word":"ملف الجواب بصيغة PDF";const ev=e;
   confirmBox(`لم يتم إدراج ${miss}. هل تريد المواصلة دون إدراجه؟`,"المواصلة دون إدراج",()=>{ev.ok=1;$("bF").onsubmit(ev)});return}
  const y=ed?x:{id:uid()};
  Object.assign(y,{subject:v.subject.trim(),ref:y.ref||x.ref||"",date:v.date,house:v.house,qtype:v.qtype,unit:y.unit||x.unit||"",kw:y.kw||x.kw||"",text:bT,html:bH});
  if(bf){y.fkey=y.id+"_b";putFile(y.fkey,bf);y.file=bf.name}
  if(bp){y.pkey=y.id+"_bp";putFile(y.pkey,bp);y.pfile=bp.name;y.psize=bp.size}
  if(!ed)BANK.unshift(y);delete y.fileId;delete y.fileName;saveBank();aud(ed?"تعديل جواب في البنك":"إضافة جواب إلى البنك",y.ref);closeD();toast("تم الحفظ في بنك الأجوبة");if(CUR=="base"){baseV();afterRender("base")}}}

/* ---------- import from tracking Excel ---------- */
const UMAP=[[/هموري/,"السيدة أمينة هموري"],[/مراقبة التدبير|الشخص المرجعي|^الكتا[بي]ة$/,"السيد المكلف بمراقبة التدبير بالمديرية"],[/وحدة التدبير|^الوحدة$|و\s*ت\s*إ\s*م/,"وحدة التدبير الإداري والمالي"],[/تواصل/,"وحدة التواصل الرقمي"],[/ق\s*ت\s*د|التوعية/,"قسم التوعية الدينية"],[/ق\s*د\s*إ|الدراسات|الدرسات/,"قسم الدراسات الإسلامية"],[/ق\s*أ\s*ث|الأنشطة/,"قسم الأنشطة الثقافية"],[/ق\s*ح(\s|$)|الحج/,"قسم الحج"]];
const SMAP=[[/^(و\.?\s*,?\s*)?(وزارة\s+)?الخارجية$/,"وزارة الخارجية"],[/^و\s*الخارجية$/,"وزارة الخارجية"],[/^م\s*ش\s*إ\s*ت$/,"مديرية الشؤون الإدارية والتعاون"],[/القيمين/,"مديرية شؤون القيمين الدينيين"]];
function normUnits(s){s=String(s||"").trim();if(!s)return [];if(/تعمم/.test(s)&&!s.split(/\n/).some(p=>UMAP.some(([r])=>r.test(p.trim()))))return UNITS.slice();
 const out=[];const w=s.replace(/\s+/g," ");if(w.length<=7){const m=UMAP.find(([r])=>r.test(w));if(m)return [m[1]]}s.split(/\n|،|,|\s-\s/).map(p=>p.trim()).filter(p=>p.length>1).forEach(p=>{if(/تعمم|^الأقسام$|^جميع الأقسام$|^التنسيق مع الأقسام$/.test(p)){UNITS.forEach(u=>out.includes(u)||out.push(u));return}const m=UMAP.find(([r])=>r.test(p));const u=m?m[1]:p;if(!out.includes(u))out.push(u)});return out}
const normSrc=s=>{s=String(s||"").trim().replace(/\s+/g," ");const m=SMAP.find(([r])=>r.test(s));return m?m[1]:s};
const xd=v=>{if(!v)return "";if(v instanceof Date&&!isNaN(v))return new Date(v.getTime()-v.getTimezoneOffset()*60000).toISOString().slice(0,10);if(typeof v=="number"){const d=new Date(Math.round((v-25569)*864e5));return d.toISOString().slice(0,10)}const m=String(v).match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);return m?`${m[3]}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`:""};
function guessDue(instr,recv){const m=String(instr||"").match(/(?:آخر\s*)?(?:آجال|أجل|الأجل)[^\d]*(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?/);if(!m)return "";let y=m[3]?(m[3].length==2?"20"+m[3]:m[3]):(recv||today).slice(0,4);return `${y}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`}
function guessStatus(note){const n=String(note||"").trim();if(!n)return 0;if(/encore|قيد|في انتظار|لم يتم/i.test(n))return 1;if(/تم|مذكرة|\d+\s*\/\s*\d+|الموافقة|أرسل|أحيل/.test(n))return 2;return 1}
function parseWorkbook(wb){const out=[];
 wb.SheetNames.forEach(sn=>{const ws=wb.Sheets[sn];const rows=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:""});let hi=rows.findIndex(r=>r.some(c=>/الموضوع/.test(String(c))));if(hi<0)return;
  const H=rows[hi].map(c=>String(c).trim());const col=re=>H.findIndex(c=>re.test(c));
  const cRef=col(/رقم الوارد/),cRecv=col(/تاريخ الوارد|تاريخ الوصول/),cSrc=col(/الجهة المرسلة/),cSub=col(/الموضوع/),cIns=col(/تعليمات/),cRd=col(/تاريخ الإحالة/),cU=col(/الجهة المعنية/),cN=col(/ملاحظات/);
  const sheetUnit=/ق\s*ت\s*د/.test(sn)?"قسم التوعية الدينية":/ق\s*د\s*إ/.test(sn)?"قسم الدراسات الإسلامية":/ق\s*أ\s*ث/.test(sn)?"قسم الأنشطة الثقافية":/الوحدة/.test(sn)?"وحدة التدبير الإداري والمالي":"";
  for(let i=hi+1;i<rows.length;i++){const r=rows[i];const sub=String(r[cSub]??"").trim();if(!sub||/^(المديرية|القسم)$/.test(sub))continue;
   const notes=[cN>=0?r[cN]:"",cN>=0?r[cN+1]:""].map(v=>String(v??"").trim()).filter(Boolean);
   const instrRaw=String(cIns>=0?r[cIns]:"").trim();const lines=instrRaw.split(/\n/).map(s=>s.trim()).filter(Boolean);
   const urg=/مستعجل جدا|مستعجل جداً/.test(instrRaw)?2:/مستعجل/.test(instrRaw)?1:0;
   const main=lines.find(l=>INS.some(s=>nz(l).startsWith(nz(s).slice(0,10))))||"";const ins=main?INS.find(s=>nz(main).startsWith(nz(s).slice(0,10))):"";
   const rest=lines.filter(l=>l!==main&&!/^مستعجل/.test(l)).join(" — ");
   const recv=xd(cRecv>=0?r[cRecv]:""),refDate=xd(cRd>=0?r[cRd]:"");let units=normUnits(cU>=0?r[cU]:"");if(!units.length&&sheetUnit)units=[sheetUnit];
   const status=guessStatus(notes.join(" "));
   out.push({id:uid(),type:/سؤال/.test(sub)&&/برلمان|النواب|المستشارين|كتابي|شفوي/.test(sub)?1:0,ref:String(cRef>=0?r[cRef]:"").trim(),recv:recv||refDate,source:normSrc(cSrc>=0?r[cSrc]:""),subject:sub.replace(/\s+/g," "),instr:ins||"",instr2:ins?rest:lines.filter(l=>!/^مستعجل/.test(l)).join(" — "),urg,units,refDate,due:guessDue(instrRaw,recv||refDate),replyTo:"",kw:"",status,
    log:[{t:(refDate||recv||today)+"T09:00:00.000Z",a:"استيراد من جدول التتبع ("+sn.trim()+")"},...notes.map(n=>({t:(refDate||recv||today)+"T10:00:00.000Z",a:n.replace(/\s*\n\s*/g," — ")}))],imported:sn.trim()})}});
 const seen=new Set();return out.filter(x=>{const k=nz(x.subject).replace(/\s/g,"").slice(0,60)+"|"+nz(x.ref);if(seen.has(k))return false;seen.add(k);return true})}
function importV(){if(!canEdit())return show("home");
 $("main").innerHTML=head("استيراد جدول التتبع","إدراج الملفات السابقة من ملف Excel","","import")+`<section class="panel">
 <p class="sub" style="margin:0 0 12px">ارفع ملف Excel الخاص بجدول تتبع ملفات المديرية. تُقرأ أعمدة: رقم الوارد، تاريخ الوارد، الجهة المرسلة، الموضوع، تعليمات السيد المدير، تاريخ الإحالة، الجهة المعنية، ملاحظات — من جميع الأوراق.</p>
 <label class="drop"><input type="file" id="xF" accept=".xlsx,.xls"><span class="dic">${ic("import",26)}</span><b id="xT">اختر ملف Excel</b><span>‎.xlsx‏</span></label><div id="xR"></div></section>`;
 $("xF").onchange=async e=>{const f=e.target.files[0];if(!f)return;$("xT").textContent=f.name;$("xR").innerHTML='<p class="sub"><span class="spin"></span> جارٍ القراءة…</p>';
  try{const wb=XLSX.read(await f.arrayBuffer(),{type:"array",cellDates:true});const L=parseWorkbook(wb);const ex=new Set(D.map(x=>nz(x.subject).replace(/\s/g,"").slice(0,60)+"|"+nz(x.ref)));const NEW=L.filter(x=>!ex.has(nz(x.subject).replace(/\s/g,"").slice(0,60)+"|"+nz(x.ref)));
   const c=s=>NEW.filter(x=>x.status==s).length;
   $("xR").innerHTML=`<div class="stats" style="margin-top:16px">${[["ملفات جديدة",NEW.length],["تمت إحالتها",c(0)],["قيد المعالجة",c(1)],["تم الجواب",c(2)]].map(([t,v])=>`<div class="stat"><b>${v}</b><small>${t}</small></div>`).join("")}</div>
   <p class="sub">${L.length-NEW.length?`${L.length-NEW.length} ملف موجود مسبقاً ولن يُستورد مرة أخرى. `:""}المرحلة مستنتجة من خانة الملاحظات، ويمكن تصحيحها لاحقاً من بطاقة كل ملف. الآجال المكتوبة داخل التعليمات (مثل "آخر آجال 24/01") تُستخرج تلقائياً.</p>
   <div class="tbl" style="display:block;max-height:340px;overflow:auto"><table><thead><tr><th>المرجع</th><th>تاريخ الوارد</th><th>الموضوع</th><th>الجهة المعنية</th><th>المرحلة</th></tr></thead><tbody>${NEW.slice(0,60).map(x=>`<tr><td>${esc(x.ref||"—")}</td><td>${fmt(x.recv)}</td><td>${esc(x.subject)}</td><td>${esc(unitsTxt(x))}</td><td>${st(x)}</td></tr>`).join("")}</tbody></table></div>
   ${NEW.length?`<div class="actions"><button class="btn" type="button" id="xGo">${ic("import",16)}استيراد ${NEW.length} ملف</button></div>`:""}`;
   $("xGo")&&($("xGo").onclick=()=>{NEW.forEach(x=>{if(x.source&&!SRC.includes(x.source))SRC.push(x.source)});saveLists();D=NEW.concat(D);save();aud("استيراد "+NEW.length+" ملف من جدول التتبع");toast("تم استيراد "+NEW.length+" ملف");show("list",{s:"",q:""})})}
  catch(err){$("xR").innerHTML='<div class="panel empty">تعذرت قراءة الملف</div>'}}}

/* ---------- audit view ---------- */
function auditV(){const L=AUD;const un=id=>(ACCOUNTS.find(a=>a.id==id)||{}).name||"";
 $("main").innerHTML=head("سجل العمليات",L.length+" عملية","","audit")+`<div class="tools"><input id="aq" type="search" placeholder="بحث في السجل" aria-label="بحث"></div><div id="aR"></div>`;
 const r=()=>{const q=nz($("aq").value.trim());const l=L.filter(x=>!q||nz(x.a+" "+x.r+" "+un(x.u)).includes(q)).slice(0,400);
  $("aR").innerHTML=l.length?`<div class="tbl" style="display:block"><table><thead><tr><th>التاريخ</th><th>الحساب</th><th>العملية</th><th>المرجع</th></tr></thead><tbody>${l.map(x=>`<tr><td>${fmtT(x.t)}</td><td>${esc(un(x.u))}</td><td>${esc(x.a)}</td><td>${esc(x.r)}</td></tr>`).join("")}</tbody></table></div>`:'<div class="panel empty">لا توجد عمليات</div>'};
 $("aq").addEventListener("input",r);r()}


/* ---------- director's agenda ---------- */
const saveAg=()=>{if(isC()){CAG=AG;KV.set("dt_cag",AG)}else{AGD=AG;KV.set("dt_agenda",AG)}};
const AGW=["الأحد","الإثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
const AGM=["يناير","فبراير","مارس","أبريل","ماي","يونيو","يوليوز","غشت","شتنبر","أكتوبر","نونبر","دجنبر"];
const agDay=d=>{const t=new Date(d+"T12:00:00");return `${AGW[t.getDay()]} ${t.getDate()} ${AGM[t.getMonth()]} ${t.getFullYear()}`};
const agSeen=()=>LS.get("dt_agseen_"+(ME?ME.id:""),[]);
const agNew=()=>{if(!ME)return 0;const s=agSeen();return AG.filter(a=>a.by!=ME.id&&!s.includes(a.id)&&a.date>=today).length};
/* Morocco wall-clock time, independent of the device timezone/clock */
let SKEW=0;const MAF=new Intl.DateTimeFormat("en-CA",{timeZone:"UTC",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"});
const nowMA=()=>{const o={};MAF.formatToParts(new Date(Date.now()+SKEW)).forEach(x=>o[x.type]=x.value);return `${o.year}-${o.month}-${o.day}T${o.hour}:${o.minute}:${o.second}`};
const maMs=s=>Date.parse(s.length==16?s+":00Z":s+"Z");const agMin=a=>(maMs(a.date+"T"+(a.time||"00:00"))-maMs(nowMA()))/6e4;
fetch("/api/ping",{cache:"no-store"}).then(r=>{const d=Date.parse(r.headers.get("date"));if(d)SKEW=d-Date.now()}).catch(()=>{});
const agSoon=()=>AG.filter(a=>{if(a.date<today)return false;const h=agMin(a)/60;return h>=-1&&h<=24});
const agAlert=()=>{if(ME&&ME.role=="mgr"){const d=nowMA().slice(0,10);return AG.filter(a=>a.date==d).length}const s=agSeen(),ids=new Set(agSoon().map(a=>a.id));AG.forEach(a=>{if(ME&&a.by!=ME.id&&!s.includes(a.id)&&a.date>=today)ids.add(a.id)});return ids.size};
const agNear=()=>AG.filter(a=>{if(a.date<today)return false;const h=agMin(a)/60;return h>=0&&h<=(+P().ringH||3)});
const agWho=id=>id=="mgr"?"السيد المدير":"الكتابة";
const agPast=a=>(a.date+"T"+(a.time||"23:59"))<nowMA().slice(0,16);
const agSort=(a,b)=>(a.date+a.time).localeCompare(b.date+b.time);
function agHome(){const L=AG.filter(a=>a.date>=today).sort(agSort).slice(0,4);
 return `<section class="panel aghome"><h3>${ic("calendar",17)}مواعيد السيد المدير ${agNew()?`<span class="agnew">${agNew()} جديد</span>`:""}<button type="button" class="btn o sm" id="agAll" style="margin-inline-start:auto">عرض الكل</button></h3>
 ${L.length?`<div class="agl">${L.map(a=>agItem(a,true)).join("")}</div>`:'<div class="empty">لا توجد مواعيد قادمة</div>'}</section>`}
function agItem(a,compact){const d=new Date(a.date+"T12:00:00"),isT=a.date==today,past=agPast(a),isN=!past&&a.by!=ME.id&&!agSeen().includes(a.id),O=a.out||[];
 return `<div class="agi${isT?" today":""}${past?" past":""}" data-ag="${a.id}"><div class="agd"><b>${d.getDate()}</b><span>${AGM[d.getMonth()]}</span></div>
 <div class="agb"><b>${esc(a.subject)}${isN?' <span class="agnew">جديد</span>':""}</b><small>${isT?"اليوم":AGW[d.getDay()]} · ${esc(a.time||"")}${a.place?" · "+esc(a.place):""}</small>${!compact&&a.note?`<small class="agn">${esc(a.note)}</small>`:""}<small class="agby">${a.sid?"موعد متكرر · ":""}أضافه: ${agWho(a.by)}${past?' · <span class="agdone">انتهى</span>':""}</small>${!compact&&O.length?`<ul class="agout">${O.slice(0,3).map(o=>`<li>${esc(o.t)}</li>`).join("")}${O.length>3?`<li class="more">+ ${O.length-3} نقاط أخرى</li>`:""}</ul>`:""}</div>
 ${!compact?`<div class="aga"><button type="button" class="btn o sm agob" data-ago="${a.id}" title="مخرجات الاجتماع">${ic("list",15)}المخرجات${O.length?` <b>${O.length}</b>`:""}</button><button type="button" class="btn o sm" data-age="${a.id}" aria-label="تعديل">${ic("edit",15)}</button><button type="button" class="btn o sm danger" data-agx="${a.id}" aria-label="حذف">${ic("trash",15)}</button></div>`:""}</div>`}
let AGF="today";
/* الأسبوع المقبل: من الإثنين إلى الأحد الموالي */
function agIn(a,v){if(v=="past")return agPast(a);if(agPast(a))return false;if(v=="today")return a.date==today;if(v=="tmr")return a.date==addD(today,1);if(v=="wk"){const wd=(new Date(today+"T12:00:00").getDay()+6)%7;return a.date>=today&&a.date<=addD(today,6-wd)}
 if(v=="nwk"){const wd=(new Date(today+"T12:00:00").getDay()+6)%7,mon=addD(today,7-wd);return a.date>=mon&&a.date<=addD(mon,6)}return true}
function agendaV(){
 $("main").innerHTML=head("مواعيد "+agOwn(),isC()?"خاصة بحسابك ولا تظهر لباقي الحسابات":"تُضاف من حساب الكتابة أو من حساب السيد المدير، وتظهر للحسابين معاً",`<button class="btn" type="button" id="agAdd">${ic("add",16)}إضافة موعد</button>`,"agenda")+
 `<div class="tools"><div class="seg" id="agS">${[["today","مواعيد اليوم"],["tmr","مواعيد الغد"],["wk","مواعيد هذا الأسبوع"],["nwk","الأسبوع المقبل"],["up","جميع المواعيد القادمة"],["past","الأرشيف"]].map(([v,t])=>`<button type="button" data-v="${v}" class="${AGF==v?"on":""}">${t}${v!="past"?` <b class="agc">${AG.filter(a=>agIn(a,v)).length}</b>`:""}</button>`).join("")}</div><input id="agQ" type="search" placeholder="ابحث في المواعيد ومخرجاتها" aria-label="بحث في المواعيد"></div><div id="agR"></div>`;
 const r=()=>{const wk=addD(today,7);const q=nz(($("agQ")||{}).value||"").trim();const L=AG.filter(a=>agIn(a,AGF)).filter(a=>!q||q.split(/\s+/).every(w=>nz([a.subject,a.place,a.note,...(a.out||[]).map(o=>o.t)].join(" ")).includes(w))).sort(agSort);if(AGF=="past")L.reverse();
  const g={};L.forEach(a=>(g[a.date]=g[a.date]||[]).push(a));
  $("agR").innerHTML=L.length?Object.entries(g).map(([d,l])=>`<section class="panel agday"><h3>${d==today?"اليوم — ":""}${agDay(d)}</h3><div class="agl">${l.map(a=>agItem(a,false)).join("")}</div></section>`).join(""):'<div class="panel empty">لا توجد مواعيد</div>';
  $("agR").querySelectorAll("[data-ago]").forEach(b=>b.onclick=e=>{e.stopPropagation();agOut(AG.find(a=>a.id==b.dataset.ago))});
  $("agR").querySelectorAll("[data-agf]").forEach(b=>b.onclick=e=>{e.stopPropagation();const a=AG.find(z=>z.id==b.dataset.agf);if(!a)return;show("add");const f=$("frm");if(f){f.querySelector('[name="subject"]').value="تتبع مخرجات: "+a.subject+" ("+fmt(a.date)+")";toast("عمّر باقي المعطيات ثم احفظ الملف")}});$("main").querySelectorAll("[data-age]").forEach(b=>b.onclick=e=>{e.stopPropagation();agForm(AG.find(a=>a.id==b.dataset.age))});
  $("agR").querySelectorAll("[data-agx]").forEach(b=>b.onclick=e=>{e.stopPropagation();const a=AG.find(x=>x.id==b.dataset.agx);const del=all=>{AG=AG.filter(x=>all?!(x.sid==a.sid&&x.date>=a.date):x!==a);saveAg();aud(all?"حذف سلسلة مواعيد":"حذف موعد",a.subject);toast(all?"تم حذف هذا الموعد والمواعيد الموالية":"تم حذف الموعد");agendaV();afterRender("agenda")};
   if(a.sid&&AG.some(x=>x.sid==a.sid&&x!==a&&x.date>a.date)){const m=document.createElement("div");m.className="cfm";m.innerHTML=`<div class="cfb"><h3>حذف موعد متكرر</h3><p>${esc(a.subject)}</p><div class="cfa"><button class="btn o" id="d1">هذا الموعد فقط</button><button class="btn danger-s" id="d2">هذا الموعد وكل المواعيد الموالية</button><button class="btn o" id="d3">إلغاء</button></div></div>`;document.body.appendChild(m);m.querySelector("#d1").onclick=()=>{m.remove();del(false)};m.querySelector("#d2").onclick=()=>{m.remove();del(true)};m.querySelector("#d3").onclick=()=>m.remove()}
   else confirmBox(`حذف الموعد <b>${esc(a.subject)}</b>؟`,"حذف الموعد",()=>del(false))})};
 $("agS").querySelectorAll("button").forEach(b=>b.onclick=()=>{AGF=b.dataset.v;$("agS").querySelectorAll("button").forEach(z=>z.classList.toggle("on",z==b));r()});
 $("agAdd").onclick=()=>agForm();$("agQ").addEventListener("input",r);r();
 const s=agSeen();AG.forEach(a=>{if(a.by!=ME.id&&!s.includes(a.id))s.push(a.id)});LS.set("dt_agseen_"+ME.id,s);setTimeout(navR,1500)}
function agOut(a){if(!a)return;const AID=a.id;const cur=()=>{a=AG.find(x=>x.id==AID)||a;a.out=a.out||[];return a};cur();
 const R=()=>{cur();openDlg(`<div class="dhd"><div><div class="ttl">مخرجات الاجتماع</div><div class="dsub">${esc(a.subject)} · ${agDay(a.date)} · ${esc(a.time||"")}${a.place?" · "+esc(a.place):""}</div></div><button class="btn o sm" type="button" data-close aria-label="إغلاق">${ic("x",16)}</button></div>
 ${a.out.length?`<ol class="outl">${a.out.map((o,i)=>`<li><div class="outt" data-oi="${i}">${esc(o.t)}</div><div class="outm"><small>${agWho(o.by)} · ${fmtT(o.at)}</small><button type="button" class="lnk" data-oe="${i}">تعديل</button><button type="button" class="lnk danger" data-ox="${i}">حذف</button></div></li>`).join("")}</ol>`:'<div class="empty">لم تُدوَّن أي نقطة بعد</div>'}
 <form id="outF" class="outadd"><textarea id="outI" rows="2" placeholder="أضف نقطة من أبرز مخرجات الاجتماع… (Enter للإضافة، Shift+Enter لسطر جديد)" aria-label="نقطة جديدة"></textarea><button class="btn" type="submit">${ic("plus",16)}إضافة</button></form>
 <div class="actions"><button class="btn o" type="button" id="outP">${ic("print",16)}طباعة المخرجات</button><button class="btn o" type="button" data-close>إغلاق</button></div>`);
  const add=()=>{const v=$("outI").value.trim();if(!v)return;cur();v.split(/\n+/).map(s=>s.replace(/^[-•*\d.)\s]+/,"").trim()).filter(Boolean).forEach(t=>a.out.push({t,by:ME.id,at:now()}));saveAg();aud("تدوين مخرجات اجتماع",a.subject);R();setTimeout(()=>$("outI").focus(),30)};
  $("outF").onsubmit=e=>{e.preventDefault();add()};$("outI").addEventListener("keydown",e=>{if(e.key=="Enter"&&!e.shiftKey){e.preventDefault();add()}});
  $("dIn").querySelectorAll("[data-ox]").forEach(b=>b.onclick=()=>{cur();a.out.splice(+b.dataset.ox,1);saveAg();R()});
  $("dIn").querySelectorAll("[data-oe]").forEach(b=>b.onclick=()=>{const i=+b.dataset.oe,el=$("dIn").querySelector(`[data-oi="${i}"]`);el.innerHTML=`<textarea rows="2" class="oedit">${esc(a.out[i].t)}</textarea><div class="actions" style="margin:6px 0 0"><button class="btn sm" type="button" data-os>حفظ</button></div>`;
   const ta=el.querySelector("textarea");ta.focus();el.querySelector("[data-os]").onclick=()=>{const v=ta.value.trim();cur();if(v&&a.out[i]){a.out[i].t=v;a.out[i].at=now();a.out[i].by=ME.id;saveAg()}R()}});
  $("outP").onclick=()=>printDoc("مخرجات اجتماع: "+a.subject,`<p style="text-align:center">${agDay(a.date)} · ${esc(a.time||"")}${a.place?" · "+esc(a.place):""}</p>${a.out.length?`<ol style="font-size:14px;line-height:2">${a.out.map(o=>`<li>${esc(o.t)}</li>`).join("")}</ol>`:"<p>لا توجد مخرجات مدونة.</p>"}`,{portrait:true});
  setTimeout(()=>$("outI")&&$("outI").focus(),50)};
 R();$("dlg").addEventListener("transitionend",function h(){},{once:true});
 const obs=()=>{if(!$("dlg").classList.contains("open")){if(CUR=="agenda"){agendaV();afterRender("agenda")}return}setTimeout(obs,400)};setTimeout(obs,400)}
function agForm(a){const ed=!!a;a=a||{date:today,time:""};
 openDlg(`<div class="dhd"><div class="ttl">${ed?"تعديل موعد":"إضافة موعد"}</div><button class="btn o sm" type="button" data-close aria-label="إغلاق">${ic("x",16)}</button></div>
 <form id="agFm" class="f"><label class="fld full">موضوع الموعد<input name="subject" required value="${esc(a.subject||"")}"></label>
 <label class="fld">التاريخ<input name="date" type="date" required value="${esc(a.date||"")}"></label>
 <div class="fld"><span>الوقت (نظام 24 ساعة)</span><div class="tm24" dir="ltr"><select id="agH" required aria-label="الساعة"><option value="">الساعة</option>${Array.from({length:24},(_,h)=>String(h).padStart(2,"0")).map(h=>`<option ${(a.time||"").slice(0,2)==h?"selected":""}>${h}</option>`).join("")}</select><b>:</b><select id="agMi" required aria-label="الدقائق"><option value="">الدقيقة</option>${Array.from({length:12},(_,m)=>String(m*5).padStart(2,"0")).map(m=>`<option ${(a.time||"").slice(3,5)==m?"selected":""}>${m}</option>`).join("")}</select></div><input type="hidden" name="time" value="${esc(a.time||"")}"><small class="fh" id="agHint"></small></div>
 ${ed?"":`<label class="fld">التكرار<select name="rep" id="agRep"><option value="">لا يتكرر</option><option value="7">كل أسبوع</option><option value="14">كل أسبوعين</option><option value="m">كل شهر</option></select></label><label class="fld" id="agUntilL" hidden>إلى غاية<input name="until" type="date" value="${addD(today,90)}"></label>`}
 <label class="fld full">المكان (اختياري)<input name="place" value="${esc(a.place||"")}"></label>
 <label class="fld full">ملاحظة (اختياري)<input name="note" value="${esc(a.note||"")}"></label>
 <div class="full actions" style="margin:0"><button class="btn" type="submit">${ic("save",16)}${ed?"حفظ التعديل":"إضافة الموعد"}</button><button class="btn o" type="button" data-close>إلغاء</button></div></form>`);
 $("agRep")&&($("agRep").onchange=()=>$("agUntilL").hidden=!$("agRep").value);
 {const fm=$("agFm"),mi=$("agMi"),cm=(a.time||"").slice(3,5);if(cm&&![...mi.options].some(o=>o.value==cm)){const o=new Option(cm,cm,true,true);mi.add(o)}
  const upd=()=>{const h=$("agH").value,m=mi.value;fm.time.value=h&&m?h+":"+m:"";const t=fm.time.value&&fm.date.value?agMin({date:fm.date.value,time:fm.time.value}):null;$("agHint").textContent=t!==null?(t<0?"⚠ هذا التوقيت قد مضى (الساعة الآن "+nowMA().slice(11,16)+")":"الموعد على الساعة "+fm.time.value+"، أي بعد "+(()=>{const mn=Math.round(t);return mn<60?mn+" دقيقة":mn<1440?Math.floor(mn/60)+" ساعة و"+(mn%60)+" دقيقة":Math.floor(mn/1440)+" يوم"})()):"";$("agHint").style.color=t!==null&&t<0?"var(--err)":""};
  $("agH").onchange=upd;mi.onchange=upd;fm.date.addEventListener("change",upd);upd()}
 $("agFm").onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target));if(!/^\d{2}:\d{2}$/.test(v.time||"")){toast("يُرجى اختيار الساعة والدقيقة");return}const y=ed?a:{id:uid(),by:ME.id,t:now()};
  Object.assign(y,{subject:v.subject.trim(),date:v.date,time:v.time,place:v.place.trim(),note:v.note.trim()});if(ed){y.edBy=ME.id;y.by=y.by}
  let extra=0;if(!ed&&v.rep){const sid=uid();y.sid=sid;let d=v.date;const until=v.until||addD(v.date,90);for(let k=0;k<200;k++){if(v.rep=="m"){const t=new Date(d+"T12:00");t.setMonth(t.getMonth()+1);d=t.toISOString().slice(0,10)}else d=addD(d,+v.rep);if(d>until)break;AG.push({...y,id:uid(),date:d,out:[]});extra++}}
  if(!ed)AG.push(y);if(extra)toast("تمت إضافة "+(extra+1)+" مواعيد متكررة");saveAg();aud(ed?"تعديل موعد":"إضافة موعد",y.subject);closeD();toast(ed?"تم تعديل الموعد":"تمت إضافة الموعد");if(CUR=="agenda"){agendaV();afterRender("agenda")}else if(CUR=="home")home();navR()}}

/* soft reminder chime */
const SND_ON='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>',SND_OFF='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="m22 9-6 6M16 9l6 6"/></svg>';
let AC=null;const CHIMED=new Set();
function chime(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state=="suspended")AC.resume();const t0=AC.currentTime;
 [[880,0],[1318.5,.18]].forEach(([f,d])=>{const o=AC.createOscillator(),g=AC.createGain();o.type="sine";o.frequency.value=f;g.gain.setValueAtTime(0,t0+d);g.gain.linearRampToValueAtTime(.28,t0+d+.02);g.gain.exponentialRampToValueAtTime(.0001,t0+d+1.1);o.connect(g).connect(AC.destination);o.start(t0+d);o.stop(t0+d+1.2)})}catch(e){}}
function softChime(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state=="suspended")AC.resume();const t0=AC.currentTime;
 [[659.25,0],[987.77,.22]].forEach(([f,d])=>{const o=AC.createOscillator(),g=AC.createGain(),lp=AC.createBiquadFilter();lp.type="lowpass";lp.frequency.value=1800;o.type="sine";o.frequency.value=f;
  g.gain.setValueAtTime(0,t0+d);g.gain.linearRampToValueAtTime(.07,t0+d+.08);g.gain.exponentialRampToValueAtTime(.0001,t0+d+1.6);o.connect(lp).connect(g).connect(AC.destination);o.start(t0+d);o.stop(t0+d+1.7)})}catch(e){}}
let AGACK=new Set();
setInterval(()=>{if(!ME||document.hidden||CUR!="home")return;const b=document.querySelector(".hbadge");if(!b)return;const near=agNear();if(!near.length){b.classList.remove("beat");return}
 const key=near.map(a=>a.id).join(",");if(AGACK.has(ME.id+key))return;b.classList.remove("beat");void b.offsetWidth;b.classList.add("beat");if(P().sound!==false)softChime()},5000);
/* ---------- phone notifications (PWA) ---------- */
let SWR=null;if("serviceWorker" in navigator)navigator.serviceWorker.register("/sw.js").then(r=>SWR=r).catch(()=>{});
if("serviceWorker" in navigator)navigator.serviceWorker.addEventListener("message",e=>{if(e.data&&e.data.go&&ME){const v=e.data.go.replace(/^\/#?/,"");if(VIEWS.some(x=>x[0]==v))show(v)}});
const ntOn=()=>"Notification" in window&&Notification.permission=="granted"&&P().ntf!==false;
const NSENT=new Set(JSON.parse(localStorage.getItem("dt_nsent")||"[]"));
async function ntSend(key,title,body,view){if(!ntOn()||NSENT.has(key))return;NSENT.add(key);try{localStorage.setItem("dt_nsent",JSON.stringify([...NSENT].slice(-300)))}catch(e){}
 const o={body,icon:"/icon-192.png",badge:"/icon-192.png",tag:key,lang:"ar",dir:"rtl",requireInteraction:true,renotify:true,vibrate:[200,100,200],data:{url:"/#"+(view||"home")}};
 try{const r=SWR||await navigator.serviceWorker.ready;await r.showNotification(title,o)}catch(e){try{new Notification(title,o)}catch(_){}}}
const u8k=b=>{const p=(b+"====".slice(b.length%4||4)).replace(/-/g,"+").replace(/_/g,"/"),r=atob(p);return Uint8Array.from(r,c=>c.charCodeAt(0))};
async function pushSub(){try{if(!("PushManager" in window)||!ntOn())return false;const reg=SWR||await navigator.serviceWorker.ready;let s=await reg.pushManager.getSubscription();
 if(!s){const k=await fetch("/api/push/key").then(r=>r.json());if(!k.pub)return false;s=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8k(k.pub)})}
 const ok=(await fetch("/api/push/sub",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({sub:s.toJSON()})})).ok;if(ok)localStorage.setItem("dt_push","1");return ok}catch(e){return false}}
function ntPanel(){const c=NT(),T=(k)=>`<select class="ntt" data-nk="${k}">${Array.from({length:48},(_,i)=>String(Math.floor(i/2)).padStart(2,"0")+":"+(i%2?"30":"00")).map(v=>`<option ${c[k]==v?"selected":""}>${v}</option>`).join("")}</select>`,C=(k,t)=>`<label class="ntc"><input type="checkbox" data-nk="${k}" ${c[k]?"checked":""}><span>${t}</span></label>`;
 return `<div class="ntbox"><div class="ntg"><b>${ic("calendar",15)}إشعارات المواعيد ${C("ag","مفعّلة")}</b><div class="ntl ${c.ag?"":"off"}">${C("ag1","يوماً قبل الموعد على الساعة")}${T("ag1t")}<br>${C("ag0","يوم الموعد على الساعة")}${T("ag0t")}<br>${C("agh","قبل الموعد بـ")}<select class="ntt" data-nk="aghm">${[[30,"30 دقيقة"],[60,"ساعة"],[120,"ساعتين"]].map(([v,t])=>`<option value="${v}" ${+c.aghm==v?"selected":""}>${t}</option>`).join("")}</select></div></div>
 ${isC()?"":`<div class="ntg"><b>${ic("list",15)}إشعارات آجال الملفات ${C("fl","مفعّلة")}</b><div class="ntl ${c.fl?"":"off"}">${C("f3","قبل الأجل بـ 3 أيام")}${C("f1","قبل الأجل بيوم")}${C("f0","يوم انتهاء الأجل")}<br>${C("fl8","تذكير يومي بالملفات المتأخرة")}<br><span class="ntlb">على الساعة</span>${T("ft")}</div></div>`}</div>`}
const NT=()=>Object.assign({},NTD,P().nt||{});
function pushPlan(){const c=NT(),now=Date.now(),lim=now+35*864e5,out=[],at=(d,hm)=>Date.parse(d+"T"+hm+":00Z"),add=(id,t,title,body,view)=>{if(t>now&&t<lim)out.push({id,at:t,title,body,view})};
 const shift=(d,n)=>new Date(Date.parse(d+"T12:00:00Z")+n*864e5).toISOString().slice(0,10);
 if(c.ag)AG.forEach(a=>{if(!a.date)return;const tm=a.time?" على الساعة "+a.time:"";
  if(c.ag1)add("ag1-"+a.id+"-"+a.date,at(shift(a.date,-1),c.ag1t),"موعد غداً","لديكم موعد غداً"+tm,"agenda");
  if(c.ag0)add("ag0-"+a.id+"-"+a.date,at(a.date,c.ag0t),"موعد اليوم","لديكم موعد اليوم"+tm,"agenda");
  if(c.agh&&a.time){const m=+c.aghm||60;add("agh-"+a.id+"-"+a.date+a.time,at(a.date,a.time)-m*6e4,"موعد قريب","موعد السيد المدير بعد "+(m<60?m+" دقيقة":m==60?"ساعة":m==120?"ساعتين":m/60+" ساعات")+tm,"agenda")}});
 if(c.fl&&!isC()){const byD={};D.filter(x=>isOpen(x)&&x.due).forEach(x=>byD[x.due]=(byD[x.due]||0)+1);
  Object.entries(byD).forEach(([d,n])=>{const f=(k,txt)=>add("due"+k+"-"+d+"-"+n,at(shift(d,-k),c.ft),k?"أجل قريب":"أجل اليوم",txt,"list");const nn=n==1?"ملف واحد":n+" ملفات";
   if(c.f3)f(3,"ينتهي بعد 3 أيام أجل "+nn);if(c.f1)f(1,"ينتهي غداً أجل "+nn);if(c.f0)f(0,"ينتهي اليوم أجل "+nn)});
  const late=D.filter(isLate).length;if(c.fl8&&late){const td=nowMA().slice(0,10);for(let k=0;k<7;k++)add("late-"+shift(td,k),at(shift(td,k),c.ft),"ملفات متأخرة",late==1?"ملف واحد تجاوز الأجل":late+" ملفات تجاوزت الأجل","list")}}
 try{tdPlan(add)}catch(e){}try{ntPlan(add)}catch(e){}
 return out.sort((a,b)=>a.at-b.at)}
let PPH="",PSUBT=0;async function pushSync(){if(!ME||localStorage.getItem("dt_push")!="1")return;const items=pushPlan(),h=JSON.stringify(items);if(h==PPH)return;
 try{if((await fetch("/api/push/plan",{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify({items})})).ok)PPH=h}catch(e){}}
function ntCheck(){if(ME&&ntOn()&&localStorage.getItem("dt_push")!="1"&&Date.now()-PSUBT>36e5){PSUBT=Date.now();pushSub()}pushSync();if(!ME||!ntOn())return;if(localStorage.getItem("dt_push")=="1")return;
 {const td=nowMA().slice(0,10),tm=new Date(Date.parse(td+"T12:00:00Z")+864e5).toISOString().slice(0,10);const det=a=>(a.time?"الساعة "+a.time:"")+(a.place?" · "+a.place:"");
  AG.filter(a=>a.date==tm).forEach(a=>ntSend("ag1"+a.id+a.date,"موعد غداً: "+(a.title||"موعد"),det(a)||"غداً","agenda"));
  AG.filter(a=>a.date==td&&!agPast(a)).forEach(a=>ntSend("ag0"+a.id+a.date,"موعد اليوم: "+(a.title||"موعد"),det(a)||"اليوم","agenda"))}
 const due=D.filter(x=>isOpen(x)&&x.due&&daysTo(x.due)<=1&&daysTo(x.due)>=0);
 if(due.length)ntSend("due"+today+due.length,"آجال قريبة",due.length==1?"ينتهي أجل الملف «"+(due[0].subject||due[0].ref||"")+"» "+(daysTo(due[0].due)==0?"اليوم":"غداً"):due.length+" ملفات ينتهي أجلها اليوم أو غداً","list");
 const late=D.filter(isLate).length;if(late)ntSend("late"+today,"ملفات تجاوزت الأجل",late+" ملف تجاوز الأجل","list")}
async function ntAsk(){if(!("Notification" in window))return toast("هذا المتصفح لا يدعم الإشعارات. على آيفون: ثبّت المنصة في الشاشة الرئيسية أولاً");
 const p=await Notification.requestPermission();if(p=="granted"){setP("ntf",true);await pushSub();await ntSend("test"+Date.now(),"منصة تتبع الملفات","تم تفعيل الإشعارات بنجاح","home");toast("تم تفعيل الإشعارات")}else toast("لم يُسمح بالإشعارات من إعدادات المتصفح")}
function agRing(){ntCheck();if(!ME||P().sound===false)return;const se=agSeen(),s=agNear().filter(a=>!CHIMED.has(ME.id+a.id));if(s.length){s.forEach(a=>CHIMED.add(ME.id+a.id));softChime()}}
document.addEventListener("pointerdown",()=>{try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(e){}},{once:true});
/* ---------- weekly backup ---------- */
function bkPw(title,note){return new Promise(res=>{const m=document.createElement("div");m.className="cfm";m.innerHTML=`<form class="cfb" role="dialog" aria-modal="true"><h3>${title}</h3><p>${note}</p><label class="fld">كلمة المرور<input type="password" id="bkP" dir="ltr" autocomplete="current-password" required></label><div class="cfa"><button class="btn" type="submit">متابعة</button><button type="button" class="btn o" id="bkX">إلغاء</button></div></form>`;document.body.appendChild(m);const f=m.querySelector("form");m.querySelector("#bkX").onclick=()=>{m.remove();res(null)};f.onsubmit=e=>{e.preventDefault();const v=m.querySelector("#bkP").value;m.remove();res(v)};setTimeout(()=>m.querySelector("#bkP").focus(),30)})}
async function doBackup(){if(!(await rsAll()))return false;const pw=await bkPw("حفظ نسخة احتياطية مشفرة","أدخل كلمة مرور حسابك الحالي. ستُشفَّر النسخة بها، ولن يمكن فتحها أو استرجاعها إلا بكلمة المرور نفسها.");if(!pw)return false;
 const keep=DK;const ok=await SEC.unlock(ME.id,pw);DK=keep;if(!ok||ok=="default"){toast("كلمة المرور غير صحيحة");return false}
 const data={v:2,t:now(),files:D,bank:BANK,agenda:AG,units:UNITS,src:SRC,ins:INS,dir:DIR,prog:PRG,pdir:PDIR,pref:PREF};const salt=crypto.getRandomValues(new Uint8Array(16));const k=await pwKey(pw,salt);const o=await aesEnc(k,enc.encode(JSON.stringify(data)));
 saveBlob(new Blob([JSON.stringify({kind:"dai-suivi-backup",enc:1,t:data.t,n:D.length,salt:b64(salt),iv:o.iv,ct:o.ct})],{type:"application/json"}),"نسخة_احتياطية_مشفرة_تتبع_الملفات_"+today+".json");localStorage.setItem("dt_lastbk",today);aud("حفظ نسخة احتياطية مشفرة");toast("تم حفظ النسخة الاحتياطية المشفرة");return true}
function bkDue(){const l=localStorage.getItem("dt_lastbk");return !l||daysTo(l)<=-7}
let BKSRV=0;
function bkBanner(){if(!canEdit()||!D.length||!bkDue())return "";if(REMOTE&&BKSRV&&Date.now()-BKSRV<9*864e5)return "";const l=localStorage.getItem("dt_lastbk");
 return `<div class="bkb" role="status">${ic("save",18)}<span><b>حان موعد النسخة الاحتياطية الأسبوعية</b><small>${l?"آخر نسخة بتاريخ "+fmt(l):"لم تُحفظ أي نسخة بعد"}</small></span><button class="btn sm" type="button" id="bkNow">${ic("save",15)}حفظ النسخة الآن</button></div>`}
/* ---------- settings ---------- */

async function axLoad(){const box=$("axL");if(!box)return;let r;try{r=await fetch("/api/access",{cache:"no-store"})}catch(e){box.innerHTML='<span class="sub">تعذر الاتصال بالخادم</span>';return}
 if(r.status==501){box.innerHTML='<span class="sub">لم يُفعَّل بعد: يلزم إضافة مفتاح Cloudflare (CF_API_TOKEN) في إعدادات الاستضافة.</span>';return}
 const d=await r.json().catch(()=>({}));if(!r.ok){box.innerHTML='<span class="sub">تعذر جلب اللائحة</span>';return}axDraw(d.emails||[])}
function axDraw(L){const box=$("axL");if(!box)return;
 box.innerHTML=`<div class="axl">${L.map(e=>`<div class="axi"><b dir="ltr">${esc(e)}</b>${L.length>1?`<button class="btn o sm" type="button" data-ax="${esc(e)}">حذف</button>`:""}</div>`).join("")}</div><form id="axF" class="axf"><input id="axI" type="email" dir="ltr" placeholder="name@example.com" required><button class="btn sm" type="submit">${ic("plus",14)}إضافة</button></form>`;
 box.querySelectorAll("[data-ax]").forEach(b=>b.onclick=()=>{const e=b.dataset.ax;confirmBox(`حذف الإيميل ${e} من لائحة الدخول؟`,"حذف",()=>axSave(L.filter(x=>x!==e),"حذف إيميل من لائحة الدخول: "+e))});
 $("axF").onsubmit=ev=>{ev.preventDefault();const v=$("axI").value.trim().toLowerCase();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v))return toast("يُرجى إدخال إيميل صحيح");if(L.includes(v))return toast("الإيميل موجود مسبقاً");axSave([...L,v],"إضافة إيميل للائحة الدخول: "+v)}}
async function axSave(L,msg){try{const r=await fetch("/api/access",{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify({emails:L})});const d=await r.json().catch(()=>({}));if(!r.ok)return toast("تعذر الحفظ");aud(msg);toast("تم تحديث لائحة الدخول");axDraw(d.emails)}catch(e){toast("تعذر الاتصال بالخادم")}}

async function dvLoad(){const box=$("dvL");if(!box)return;try{const r=await fetch("/api/dev",{cache:"no-store"});const d=await r.json();if(!r.ok)throw 0;
 box.parentNode.querySelectorAll(".slogx").forEach(x=>x.remove());slogLoad(box);box.innerHTML=`<div class="axl">${d.list.map(x=>`<div class="axi"><span><b>${esc(x.name||"جهاز")}</b>${x.id==d.me?` <span class="dvme">هذا الجهاز</span>`:""}<small class="fh" style="display:block">أُضيف ${fmt(new Date(x.t).toISOString())} · آخر استعمال ${fmt(new Date(x.last||x.t).toISOString())}</small></span>${x.id!=d.me&&d.adm?`<button class="btn o sm" type="button" data-dv="${esc(x.id)}" data-nm="${esc(x.name||"")}">حذف</button>`:""}</div>`).join("")}</div>`;
 box.querySelectorAll("[data-dv]").forEach(b=>b.onclick=()=>confirmBox(`حذف الجهاز «${b.dataset.nm}»؟ لن يتمكن من فتح المنصة إلا برمز تفعيل جديد.`,"حذف",async()=>{const r=await fetch("/api/dev/"+encodeURIComponent(b.dataset.dv),{method:"DELETE"});if(r.ok){aud("حذف جهاز موثوق: "+b.dataset.nm);toast("تم حذف الجهاز");dvLoad()}else toast("تعذر الحذف")}))}catch(e){box.innerHTML='<span class="sub">تعذر جلب لائحة الأجهزة</span>'}}
async function slogLoad(box){try{const r=await fetch("/api/dev/log",{cache:"no-store"});if(!r.ok)return;const L=(await r.json()).list.slice(0,15);if(!L.length)return;const d=document.createElement("details");d.className="slogx";d.innerHTML=`<summary>سجل الخادم (الأجهزة والعمليات الحساسة)</summary><div class="axl">${L.map(x=>`<div class="axi"><span>${esc(x.act)}<small class="fh" style="display:block">${fmtT(new Date(x.t).toISOString())} · ${esc(x.dev)}</small></span></div>`).join("")}</div>`;box.after(d)}catch(e){}}
function dvCode(){dvCode2()}
async function dvCode2(){try{const r=await fetch("/api/dev/code",{method:"POST"});const d=await r.json();if(!r.ok)throw 0;aud("إنشاء رمز تفعيل جهاز جديد");const m=document.createElement("div");m.className="cfm";
 m.innerHTML=`<div class="cfb"><h3>رمز تفعيل جهاز جديد</h3><p>افتح المنصة على الجهاز الجديد وأدخل هذا الرمز. يُستعمل مرة واحدة فقط، وينتهي بعد 15 دقيقة (على الساعة ${new Date(d.exp).toLocaleTimeString("ar-MA",{hour:"2-digit",minute:"2-digit"})}).</p><div class="reccode" dir="ltr">${d.code}</div><div class="cfa"><button class="btn" type="button" id="dvX">إغلاق</button></div></div>`;
 document.body.appendChild(m);$("dvX").onclick=()=>{m.remove();dvLoad()}}catch(e){toast("تعذر إنشاء الرمز")}}

/* ---------- دليل الاتصال ---------- */
const DTYPES=["المصالح المركزية","مندوبية جهوية","مندوبية إقليمية","المندوبيات","نظارة أوقاف","مجلس علمي","مؤسسة","جامعة القرويين"];
let DF={q:"",t:"",o:"",n:120};const saveDir=()=>KV.set("dt_dir",DIR);
const fmtFx=p=>{const d=String(p).replace(/\D/g,"");return d.length==10?d.replace(/(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/,"$1.$2.$3.$4.$5"):esc(p)};
const telA=p=>{const d=String(p).replace(/\D/g,"");const f=d.length==10?d.replace(/(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/,"$1.$2.$3.$4.$5"):p;return `<a class="dph" href="tel:${d}" dir="ltr">${f}</a><button type="button" class="dcp" data-cp="${d}" title="نسخ">${ic("copy",13)}</button>`};
function dirV(){const ed=canEdit();
 $("main").innerHTML=head("دليل الاتصال",`<span id="dcnt">${DIR.length} جهة اتصال</span>`,ed?`<button class="btn" type="button" id="dAdd">${ic("add",16)}إضافة جهة اتصال</button>`:"","dir")+
 (DIR.length?`<div class="tools"><input id="dq" type="search" placeholder="ابحث بالاسم أو المديرية أو القسم أو المصلحة أو المدينة أو الرقم أو البريد" value="${esc(DF.q)}" aria-label="بحث"><select id="dt" aria-label="نوع الهيئة"><option value="">الكل</option>${DTYPES.filter(t=>DIR.some(x=>x.type==t)).map(t=>`<option ${DF.t==t?"selected":""}>${t}</option>`).join("")}</select></div><div id="dres"></div>`:`<div class="panel" style="text-align:center;padding:40px"><p>لم تتم إضافة معطيات الدليل بعد.</p>${ed?`<p class="sub">يمكن استيراد الدليل من «الإعدادات ← دليل الاتصال»، أو إضافة جهات الاتصال يدوياً.</p>`:""}</div>`);
 $("dAdd")&&($("dAdd").onclick=()=>dirForm());if(!DIR.length)return;
 const orgs=()=>[...new Set(DIR.filter(x=>!DF.t||x.type==DF.t).map(x=>x.org).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"ar"));
 
 const r=()=>{DF.q=$("dq").value.trim();const ws=nz(DF.q).split(/\s+/).filter(Boolean);
  const L=DIR.filter(x=>(!DF.t||x.type==DF.t)&&(!ws.length||(()=>{const h=nz([x.org,x.sec,x.name,x.role,x.note,(x.phones||[]).join(" "),(x.ext||[]).join(" "),(x.fax||[]).join(" "),(x.emails||[]).join(" ")].join(" "))+" "+(x.phones||[]).join(" ")+" "+(x.fax||[]).join(" ");return ws.every(w=>h.includes(w.replace(/[.\s]/g,"").match(/^\d+$/)?w.replace(/[.\s]/g,""):w))})()));
  $("dcnt").textContent=(L.length==DIR.length?DIR.length:L.length+" من أصل "+DIR.length)+" جهة اتصال";
  let last="";$("dres").innerHTML=L.length?`<div class="dgrid">${L.slice(0,DF.n).map(x=>{const g=x.org!==last?`<div class="dorg">${ic("dir",15)}${esc(x.org||"—")}<small>${esc(x.type||"")}</small></div>`:"";last=x.org;return g+`<div class="dcard"><div class="dtop"><div><b>${esc(x.name||"—")}</b>${x.role?`<span>${esc(x.role)}</span>`:""}${x.sec?`<span class="dsec">تابعة لـ ${esc(x.sec)}</span>`:""}</div>${ed?`<div class="dact"><button type="button" class="qab" data-de="${x.id}" title="تعديل">${ic("edit",14)}</button><button type="button" class="qab qdel" data-dd="${x.id}" title="حذف">${ic("trash",14)}</button></div>`:""}</div>
   ${(x.phones||[]).length?`<div class="drow">${ic("phone",14)}<div>${x.phones.map(telA).join("")}</div></div>`:""}${(x.fax||[]).length?`<div class="drow">${ic("printer",14)}<span>فاكس: <b dir="ltr">${x.fax.map(fmtFx).join(" / ")}</b></span></div>`:""}${(x.ext||[]).length?`<div class="drow">${ic("hash",14)}<span>رقم داخلي: <b dir="ltr">${x.ext.map(esc).join(" / ")}</b></span></div>`:""}
   ${(x.emails||[]).length?`<div class="drow">${ic("mail",14)}<div>${x.emails.map(e=>`<a class="dml" href="mailto:${esc(e)}" dir="ltr">${esc(e)}</a><button type="button" class="dcp" data-cp="${esc(e)}" title="نسخ">${ic("copy",13)}</button>`).join("")}</div></div>`:""}${x.note?`<div class="dnote">${esc(x.note)}</div>`:""}</div>`}).join("")}</div>${L.length>DF.n?`<div style="text-align:center;margin:16px"><button class="btn o" type="button" id="dMore">عرض المزيد (${L.length-DF.n})</button></div>`:""}`:`<p class="empty">لا توجد نتائج مطابقة.</p>`;
  $("dMore")&&($("dMore").onclick=()=>{DF.n+=200;r()});
  $("dres").querySelectorAll("[data-cp]").forEach(b=>b.onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(b.dataset.cp).then(()=>toast("تم النسخ"),()=>{})});
  $("dres").querySelectorAll("[data-de]").forEach(b=>b.onclick=()=>dirForm(DIR.find(x=>x.id==b.dataset.de)));
  $("dres").querySelectorAll("[data-dd]").forEach(b=>b.onclick=()=>{const x=DIR.find(y=>y.id==b.dataset.dd);confirmBox(`حذف «${esc(x.name||x.org)}» من الدليل؟`,"حذف",()=>{DIR=DIR.filter(y=>y!==x);saveDir();aud("حذف جهة اتصال من الدليل",x.name||x.org);toast("تم الحذف");r()})})};
 let tm;$("dq").oninput=()=>{clearTimeout(tm);DF.n=120;tm=setTimeout(r,180)};$("dt").onchange=()=>{DF.t=$("dt").value;DF.o="";DF.n=120;r()};r()}
function dirForm(x){const nw=!x;x=x||{type:DF.t||"المصالح المركزية",org:DF.o||"",name:"",role:"",phones:[],fax:[],ext:[],emails:[],note:""};
 openDlg(nw?"إضافة جهة اتصال":"تعديل جهة اتصال",`<form id="dF" class="frm"><label class="fld">نوع الهيئة<select name="type">${DTYPES.map(t=>`<option ${x.type==t?"selected":""}>${t}</option>`).join("")}</select></label>
 <label class="fld">الهيئة / الوحدة<input name="org" list="dOrgs" value="${esc(x.org||"")}" placeholder="مثال: المندوبية الإقليمية للشؤون الإسلامية بفاس"><datalist id="dOrgs">${[...new Set(DIR.map(y=>y.org).filter(Boolean))].map(o=>`<option value="${esc(o)}">`).join("")}</datalist></label>
 <label class="fld">الاسم<input name="name" value="${esc(x.name||"")}" placeholder="السيد/السيدة …"></label><label class="fld">الصفة<input name="role" value="${esc(x.role||"")}" placeholder="مثال: رئيس مصلحة"></label>
 <label class="fld">أرقام الهاتف<input name="phones" dir="ltr" value="${esc((x.phones||[]).join(" / "))}" placeholder="05.37.00.00.00 / 06.00.00.00.00"></label><label class="fld">الفاكس<input name="fax" dir="ltr" value="${esc((x.fax||[]).join(" / "))}"></label><label class="fld">الرقم الداخلي<input name="ext" dir="ltr" value="${esc((x.ext||[]).join(" / "))}"></label>
 <label class="fld full">البريد الإلكتروني<input name="emails" dir="ltr" value="${esc((x.emails||[]).join(" / "))}" placeholder="name@mhai.gov.ma"></label><label class="fld full">العنوان / ملاحظة<textarea name="note" rows="2">${esc(x.note||"")}</textarea></label>
 <div class="actions full"><button class="btn" type="submit">${ic("save",16)}حفظ</button><button class="btn o" type="button" data-close>إلغاء</button></div></form>`);
 $("dF").onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target));const sp=t=>String(t||"").split(/[\/،,;]+/).map(s=>s.trim()).filter(Boolean);
  if(!v.name.trim()&&!v.org.trim()){toast("يُرجى إدخال الاسم أو الهيئة");return}
  const o={type:v.type,org:v.org.trim(),name:v.name.trim(),role:v.role.trim(),phones:sp(v.phones).map(p=>p.replace(/[^\d]/g,"")).filter(p=>p.length>=6),fax:sp(v.fax).map(p=>p.replace(/[^\d]/g,"")).filter(p=>p.length>=6),ext:sp(v.ext),emails:sp(v.emails).map(s=>s.toLowerCase()),note:v.note.trim()};
  if(nw){o.id=uid();DIR.push(o);aud("إضافة جهة اتصال إلى الدليل",o.name||o.org)}else{const y=DIR.find(z=>z.id==x.id)||x;Object.assign(y,o);aud("تعديل جهة اتصال في الدليل",o.name||o.org)}
  saveDir();closeD();toast("تم الحفظ");if(CUR=="dir"){dirV();afterRender("dir")}}}
function settingsV(){const p=P();
 const seg=(k,opts)=>`<div class="seg" role="radiogroup">${opts.map(([v,t,i])=>`<button type="button" role="radio" aria-checked="${p[k]==v}" class="${p[k]==v?"on":""}" data-k="${k}" data-v="${v}">${i?ic(i,16):""}${t}</button>`).join("")}</div>`;
 const lst=(id,t,L)=>`<div class="lstb"><b>${t}</b><div class="lst" id="${id}">${L.map((u,i)=>`<span class="lsti">${esc(u)}<button type="button" data-del="${i}" aria-label="حذف ${esc(u)}">${ic("x",13)}</button></span>`).join("")}</div><div class="addlog"><input id="${id}I" placeholder="إضافة عنصر"><button class="btn sm o" type="button" data-add="${id}">${ic("plus",15)}إضافة</button></div></div>`;
 $("main").innerHTML=head("الإعدادات",ME.name,"","settings")+`<div class="setg">
 <section class="panel"><h3>${ic("sun",16)}المظهر${hp("look")}</h3>
  <div class="row"><span>الوضع</span>${seg("theme",[["light","عادي","sun"],["dark","ليلي","moon"],["auto","حسب الجهاز","settings"],["time","حسب الوقت","clock"]])}</div>
  <div class="row"><span>لوحة الألوان</span><div class="pals" role="radiogroup">${PALS.map(([k,t,c1,c2])=>`<button type="button" role="radio" aria-checked="${P().pal==k}" class="pal${P().pal==k?" on":""}" data-pal="${k}" title="${t}"><i style="background:linear-gradient(135deg,${c1},${c2})"></i><span>${t}</span></button>`).join("")}</div></div><div class="row"><span>حجم الخط</span>${seg("font",[["s","صغير"],["m","متوسط"],["l","كبير"]])}</div>
  ${false?"":`<div class="row"><span>صوت تذكير المواعيد</span><div class="seg" role="radiogroup"><button type="button" class="${P().sound!==false?"on":""}" data-snd="1">مفعّل</button><button type="button" class="${P().sound===false?"on":""}" data-snd="0">معطّل</button><button type="button" data-sndt="1">${ic("bell",15)}تجربة</button></div></div>`}<div class="row"><span>إشعارات الهاتف والحاسوب</span><div class="seg">${"Notification" in window&&Notification.permission=="granted"?`<button type="button" class="${P().ntf!==false?"on":""}" data-ntf="1">مفعّلة</button><button type="button" class="${P().ntf===false?"on":""}" data-ntf="0">معطّلة</button><button type="button" data-ntft="1">${ic("bell",15)}تجربة</button>`:`<button type="button" data-ntfa="1">${ic("bell",15)}تفعيل الإشعارات</button>`}</div></div>${ntPanel()}<div class="row"><span>بدء رنين تذكير الاجتماع قبل موعده بـ</span><div class="seg" role="radiogroup">${[[1,"ساعة"],[2,"ساعتين"],[3,"3 ساعات"],[4,"4 ساعات"],[6,"6 ساعات"]].map(([v,t])=>`<button type="button" role="radio" aria-checked="${+P().ringH==v}" class="${+P().ringH==v?"on":""}" data-k="ringH" data-v="${v}">${t}</button>`).join("")}</div></div><div class="row"><span>التنبيه قبل الأجل بـ</span>${seg("dueDays",[[3,"3 أيام"],[5,"5 أيام"],[7,"أسبوع"]])}</div></section>
 <section class="panel"><h3>${ic("lock",16)}الحساب${hp("account")}</h3>
  <div class="row"><span>الحساب</span><b>${esc(ME.name)}</b></div>
  <div class="row"><span>الخروج التلقائي عند عدم النشاط</span>${seg("idle",[[30,"30 دقيقة"],[60,"ساعة"],[120,"ساعتان"],[180,"3 ساعات"],[0,"معطّل"]])}</div>${DAYS?`<p class="sub" style="font-size:12px;margin:2px 0 8px">على هذا الهاتف: تبقى الجلسة مفتوحة إلى نهاية اليوم.</p>`:""}
  <div class="row" id="offR"><span>التصفح بدون إنترنت على هذا الجهاز<small class="fh" style="display:block">الاطلاع فقط على آخر نسخة من المعطيات عند انقطاع الاتصال</small></span><div class="seg"><button type="button" data-off="1">مفعّل</button><button type="button" data-off="0">معطّل</button></div></div>
  <form id="pwf" class="pwf"><label class="fld">كلمة المرور الحالية<input type="password" id="pw0" required></label><label class="fld">كلمة المرور الجديدة<input type="password" id="pw1" minlength="10" required><small class="fh">10 أحرف على الأقل، حروف وأرقام</small></label><label class="fld">تأكيد كلمة المرور الجديدة<input type="password" id="pw2" required></label>
  <div class="actions" style="margin-top:4px"><button class="btn" type="submit">${ic("lock",16)}تغيير كلمة المرور</button></div></form>
  ${(ME.role=="sec"?[["mgr","حساب السيد المدير"],["ctrl","حساب المكلف بمراقبة التدبير"]]:ME.role=="mgr"?[["sec","حساب الكتابة"]]:[]).map(([id,n],k)=>`<div class="row" ${k?"":'style="margin-top:10px"'}><span>كلمة مرور ${n}${SEC.get().acc[id]?"":`<small class="fh" style="display:block">الحساب غير مفعّل بعد</small>`}</span><button class="btn o sm" type="button" data-rst="${id}" data-rn="${n}">${ic("key",15)}${SEC.get().acc[id]?"إعادة تعيينها":"تفعيل الحساب"}</button></div>`).join("")}
   ${canEdit()?`<div class="row"><span>إيميل الاسترجاع والنسخ الاحتياطية</span><span class="emrow"><b id="recE" dir="ltr">${esc(SEC.get().email||DEF_MAIL).replace(/, /g,"<br>")}</b><button class="btn o sm" type="button" id="recEB">${ic("edit",15)}تعديل</button></span></div><p class="sub" style="font-size:12px;margin:-4px 0 8px">إيميل واحد يُستعمل لاسترجاع كلمة المرور ولاستقبال النسخ الاحتياطية الأسبوعية. سيُفعَّل الإرسال الآلي بعد ربط خدمة البريد.</p>`:""}
  ${false?`<div class="row" style="align-items:flex-start"><span>الإيميلات المسموح لها بالدخول<small class="fh" style="display:block">يتوصل كل إيميل برمز من Cloudflare عند الدخول</small></span><span id="axL" style="flex:1;max-width:420px"><span class="sub">جارٍ التحميل…</span></span></div>`:""}
  ${canEdit()&&REMOTE?`<div class="row" style="align-items:flex-start"><span>الأجهزة الموثوقة<small class="fh" style="display:block">لا تُفتح المنصة إلا من هذه الأجهزة</small></span><span style="flex:1;max-width:440px"><span id="dvL"><span class="sub">جارٍ التحميل…</span></span><button class="btn o sm" type="button" id="dvN" style="margin-top:8px">${ic("key",15)}إنشاء رمز تفعيل لجهاز جديد</button></span></div>`:""}
  ${REMOTE?`<div class="row" style="align-items:flex-start"><span>التحقق بخطوتين<small class="fh" style="display:block">رمز من تطبيق Google Authenticator عند الدخول</small></span><span style="flex:1;max-width:520px" id="tfL"><span class="sub">جارٍ التحميل…</span></span></div>`:""}
  ${canEdit()?`<div class="row"><span>دليل الطوارئ<small class="fh" style="display:block">ما العمل عند ضياع هاتف أو نسيان كلمة المرور أو سرقة جهاز</small></span><button class="btn o sm" type="button" id="emgB">${ic("print",15)}عرض وطباعة</button></div>`:""}
  ${canProg()?`<div class="row"><span>برنامج عمل المديرية<small class="fh" style="display:block">${PRG.length} مشروعاً · ${PDIR.length} محوراً بمشروع المديرية</small></span><span><input type="file" id="prgI" accept=".json,application/json" hidden><button class="btn o sm" type="button" id="prgB">${ic("upload",15)}استيراد المعطيات</button></span></div>`:""}
  ${canEdit()?`<div class="row"><span>دليل الاتصال<small class="fh" style="display:block">${DIR.length} جهة اتصال · الإضافة والتعديل والحذف من صفحة الدليل</small></span><span style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn o sm" type="button" id="dirGo">${ic("edit",15)}تعديل معطيات الدليل</button><input type="file" id="dirI" accept=".json,application/json" hidden><button class="btn o sm" type="button" id="dirB">${ic("upload",15)}استيراد الدليل</button></span></div>`:""}
  ${canEdit()?`<div class="row"><span>استيراد ملفات التتبع<small class="fh" style="display:block">ملف الاستيراد المُعدّ من جدول Excel (.json)</small></span><span><input type="file" id="impI" accept=".json,application/json" hidden><button class="btn o sm" type="button" id="impB">${ic("upload",15)}استيراد</button></span></div>`:""}
  ${canEdit()?`<div class="row"><span>رمز الاسترجاع</span><button class="btn o sm" type="button" id="recN">${ic("key",15)}إنشاء رمز جديد</button></div>`:""}</section>
 ${canEdit()?`<section class="panel"><h3>${ic("list",16)}اللوائح${hp("lists")}</h3>${lst("lU","الوحدات الإدارية المعنية",UNITS)}${lst("lS","متوصل به من طرف",SRC)}${lst("lI","تعليمات السيد المدير",INS)}</section>
 <section class="panel"><h3>${ic("save",16)}المعطيات${hp("data")}</h3><p class="sub" style="margin:0 0 6px">الحجم المستعمل: <b id="stU">…</b></p><p class="sub" style="margin:0 0 14px">تُحفظ المعطيات في هذا المتصفح. تُذكّركم المنصة كل أسبوع بحفظ نسخة احتياطية. آخر نسخة: <b>${localStorage.getItem("dt_lastbk")?fmt(localStorage.getItem("dt_lastbk")):"لا توجد"}</b></p>
  <div class="actions" style="margin:0"><button class="btn o" type="button" id="bkS">${ic("save",16)}حفظ نسخة احتياطية</button><label class="btn o" style="cursor:pointer">${ic("import",16)}استرجاع نسخة<input type="file" id="bkL" accept=".json" hidden></label></div><div class="row" id="bkMR"><span>النسخة الأسبوعية عبر البريد</span><span id="bkMS" class="muted">…</span></div></section>`:""}</div>`;
 $("main").querySelectorAll(".seg button[data-k]").forEach(b=>b.onclick=()=>{const v=isNaN(+b.dataset.v)?b.dataset.v:+b.dataset.v;setP(b.dataset.k,v);settingsV()});$("main").querySelectorAll("[data-pal]").forEach(b=>b.onclick=()=>{setP("pal",b.dataset.pal);settingsV()});$("main").querySelectorAll("[data-snd]").forEach(b=>b.onclick=()=>{setP("sound",b.dataset.snd=="1");settingsV()});{const q=$("main").querySelector("[data-sndt]");if(q)q.onclick=chime}$("main").querySelectorAll("[data-nk]").forEach(el=>el.onchange=()=>{const c=NT(),k=el.dataset.nk;c[k]=el.type=="checkbox"?el.checked:(k=="aghm"?+el.value:el.value);setP("nt",c);PPH="";pushSync();if(k=="ag"||k=="fl")settingsV();toast("تم حفظ إعدادات الإشعارات")});$("main").querySelectorAll("[data-ntf]").forEach(b=>b.onclick=()=>{setP("ntf",b.dataset.ntf=="1");settingsV()});$("main").querySelector("[data-ntfa]")&&($("main").querySelector("[data-ntfa]").onclick=async()=>{await ntAsk();settingsV()});$("main").querySelector("[data-ntft]")&&($("main").querySelector("[data-ntft]").onclick=async()=>{if(localStorage.getItem("dt_push")=="1"||await pushSub()){const r=await fetch("/api/push/test",{method:"POST"}).then(r=>r.json()).catch(()=>null);toast(r&&r.res&&r.res.some(x=>x==201||x==200)?"أُرسل إشعار تجريبي من الخادم":"تعذر الإرسال من الخادم")}else ntSend("test"+Date.now(),"منصة تتبع الملفات","هذا إشعار تجريبي","home")});
 $("pwf").onsubmit=async e=>{e.preventDefault();const keep=DK;const ok=await SEC.unlock(ME.id,$("pw0").value);if(!ok||ok=="default")DK=keep;if(!ok||ok=="default")return toast("كلمة المرور الحالية غير صحيحة");const er=pwWeak($("pw1").value);if(er)return toast(er);if($("pw1").value!==$("pw2").value)return toast("كلمتا المرور غير متطابقتين");
  try{await SEC.wrap(ME.id,$("pw1").value,false)}catch(x){return}aud("تغيير كلمة المرور");e.target.reset();toast("تم تغيير كلمة المرور")};
 $("prgB")&&($("prgB").onclick=()=>$("prgI").click(),$("prgI").onchange=()=>{const f=$("prgI").files[0];$("prgI").value="";if(f)progImport(f)});$("main").querySelectorAll("[data-rst]").forEach(b=>b.onclick=()=>{const oid=b.dataset.rst,on=b.dataset.rn,isNew=!SEC.get().acc[oid];confirmBox(isNew?`سيتم تفعيل ${on} بكلمة مرور مؤقتة تُعرض عليكم مرة واحدة، وسيُطلب تعيين كلمة مرور جديدة عند أول دخول. هل تؤكد؟`:`ستُعوَّض كلمة مرور ${on} بكلمة مرور مؤقتة تُعرض عليكم مرة واحدة، وسيُطلب تعيين كلمة مرور جديدة عند أول دخول. هل تؤكد؟`,"تأكيد",async()=>{const tp=genTmp();try{await SEC.wrap(oid,tp,true)}catch(e){return}SECDEL.delete(oid);aud((isNew?"تفعيل ":"إعادة تعيين كلمة مرور ")+on);settingsV();showTmp(on,tp)})});
 if($("impB")){$("impB").onclick=()=>$("impI").click();$("impI").onchange=async()=>{const f=$("impI").files[0];$("impI").value="";if(!f)return;let j;try{j=JSON.parse(await f.text())}catch(e){toast("الملف غير صالح");return}
  if(!j||j.kind!="dai-suivi-import"||!Array.isArray(j.files)){toast("هذا ليس ملف استيراد للمنصة");return}
  const key=x=>nz(x.subject||"").replace(/\s+/g," ").trim()+"|"+(x.refDate||"");const have=new Set(D.map(key));
  const nw=j.files.filter(x=>x&&x.subject&&!have.has(key(x))),dup=j.files.length-nw.length;
  confirmBox(`سيتم استيراد <b>${nw.length}</b> ملف${dup?` (وتجاهل ${dup} ملف موجود مسبقاً)`:""}. هل تؤكد؟`,"استيراد",()=>{const ids=new Set(D.map(x=>x.id));nw.forEach(x=>{if(ids.has(x.id))x.id=uid();x.units=Array.isArray(x.units)?x.units:[];x.log=Array.isArray(x.log)?x.log:[];x.status=[0,1,2].includes(x.status)?x.status:0;D.push(x)});
   D.sort((a,b)=>(b.refDate||b.recv||"").localeCompare(a.refDate||a.recv||""));save();aud("استيراد ملفات من جدول التتبع",nw.length+" ملف");toast("تم استيراد "+nw.length+" ملف");refresh&&refresh()})}}
 $("dirGo")&&($("dirGo").onclick=()=>show("dir"));
 if($("dirB")){$("dirB").onclick=()=>$("dirI").click();$("dirI").onchange=async()=>{const f=$("dirI").files[0];$("dirI").value="";if(!f)return;let j;try{j=JSON.parse(await f.text())}catch(e){toast("الملف غير صالح");return}
  if(!j||j.kind!="dai-suivi-dir"||!Array.isArray(j.items)){toast("هذا ليس ملف دليل للمنصة");return}
  confirmBox(`سيتم ${DIR.length?"تعويض الدليل الحالي ("+DIR.length+") بـ":"استيراد "}<b>${j.items.length}</b> جهة اتصال. هل تؤكد؟`,"استيراد",()=>{DIR=j.items.map(x=>({...x,id:x.id||uid()}));saveDir();aud("استيراد دليل الاتصال",DIR.length+" جهة");toast("تم استيراد الدليل");settingsV();afterRender("settings")})}}
 axLoad();dvLoad();tfaLoad();$("emgB")&&($("emgB").onclick=emgPrint);$("dvN")&&($("dvN").onclick=dvCode);
 $("recEB")&&($("recEB").onclick=()=>{const cur=SEC.get().email||DEF_MAIL;const m=document.createElement("div");m.className="cfm";
  m.innerHTML=`<form class="cfb" id="emF"><h3>إيميل الاسترجاع والنسخ الاحتياطية</h3><div id="emL"></div><button class="btn o sm" type="button" id="emA" style="margin-top:6px">+ إضافة إيميل آخر</button><div class="cfa"><button class="btn" type="submit">حفظ</button><button class="btn o" type="button" id="emX">إلغاء</button></div></form>`;
  document.body.appendChild(m);$("emX").onclick=()=>m.remove();
  const add=v=>{const L=$("emL");if(L.children.length>=5)return toast("5 إيميلات على الأكثر");const r=document.createElement("div");r.style.cssText="display:flex;gap:6px;align-items:center;margin-top:6px";r.innerHTML=`<input class="emI" type="email" dir="ltr" value="${esc(v||"")}" placeholder="name@gmail.com" style="flex:1;min-width:0"><button class="btn o sm" type="button" title="حذف">✕</button>`;r.querySelector("button").onclick=()=>{if(L.children.length>1)r.remove();else r.querySelector("input").value=""};L.appendChild(r);return r.querySelector("input")};
  cur.split(/[\s,;،]+/).filter(Boolean).forEach(add);if(!$("emL").children.length)add("");$("emL").querySelector("input").focus();$("emA").onclick=()=>{const i=add("");i&&i.focus()};
  $("emF").onsubmit=e=>{e.preventDefault();const L=[...new Set([...m.querySelectorAll(".emI")].map(i=>i.value.trim().toLowerCase()).filter(Boolean))];if(!L.length||L.some(x=>!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)))return toast("يُرجى إدخال إيميل صحيح في كل خانة");const v=L.join(", ");const s=SEC.get();s.email=v;SEC.put(s);aud("تعديل إيميل الاسترجاع والنسخ الاحتياطية");m.remove();toast(L.length>1?"تم حفظ الإيميلات":"تم حفظ الإيميل");settingsV()}});
 $("recN")&&($("recN").onclick=()=>confirmBox("سيُلغى رمز الاسترجاع السابق ويُنشأ رمز جديد. هل تؤكد؟","إنشاء رمز جديد",()=>showRec()));
 if(!canEdit())return;
 const M={lU:UNITS,lS:SRC,lI:INS};
 $("main").querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{const id=b.dataset.add,i=$(id+"I"),v=i.value.trim();if(!v)return;if(M[id].includes(v))return toast("العنصر موجود مسبقاً");M[id].push(v);saveLists();settingsV()});
 $("main").querySelectorAll(".lst").forEach(l=>l.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{const L=M[l.id],v=L[+b.dataset.del];confirmBox(`حذف <b>${esc(v)}</b> من اللائحة؟ لن تتأثر الملفات المسجلة.`,"حذف",()=>{L.splice(+b.dataset.del,1);saveLists();settingsV()})}));
 (navigator.storage&&navigator.storage.estimate?navigator.storage.estimate():Promise.resolve(null)).then(e=>{const el=$("stU");if(el)el.textContent=e?sz(e.usage||0)+" من أصل "+sz(e.quota||0):"غير متاح"});
 $("bkS").onclick=async()=>{if(await doBackup())settingsV()};
 (async()=>{const el=$("bkMS");if(!el)return;try{const r=await fetch("/api/bk").then(r=>r.json());if(!r.configured){el.textContent="غير مفعّلة";return}
  el.innerHTML=(r.last?"آخر إرسال: "+fmtT(new Date(r.last).toISOString()):r.err&&r.err!="sending"?"تعذر الإرسال":"لم تُرسل بعد")+` <button class="btn o sm" type="button" id="bkMN">${ic("mail",15)}إرسال الآن</button>`;
  $("bkMN").onclick=async()=>{$("bkMN").disabled=true;const x=await fetch("/api/bk",{method:"POST"}).then(r=>r.json()).catch(()=>({error:1}));toast(x.sent?"تم إرسال النسخة إلى البريد":"تعذر الإرسال");settingsV()}}catch(e){el.textContent="غير متاح"}})();
 $("bkL").onchange=async e=>{const f=e.target.files[0];if(!f)return;if(!(await rsAll()))return;e.target.value="";let d;try{d=JSON.parse(await f.text())}catch(err){return toast("تعذرت قراءة النسخة الاحتياطية")}if(d&&d.kind=="dai-suivi-server-backup"){const pw=await bkPw("استرجاع نسخة البريد الأسبوعية","أدخل كلمة مرور حسابك كما كانت عند تاريخ هذه النسخة.");if(!pw)return;try{const sec=JSON.parse(d.rows.dt_sec||"{}"),a=(sec.acc||{})[ME.id];if(!a)throw 0;const raw=await aesDec(await pwKey(pw,ub64(a.salt)),a);const K=await crypto.subtle.importKey("raw",raw,"AES-GCM",false,["decrypt"]);const g=async k=>d.rows[k]?JSON.parse(dec.decode(await aesDec(K,JSON.parse(d.rows[k])))):undefined;d={t:d.t,files:await g("dt_files")||[],bank:await g("dt_bank"),agenda:await g("dt_agenda"),dir:await g("dt_dir"),prog:await g("dt_prog"),pdir:await g("dt_pdir"),pref:await g("dt_pref")}}catch(err){return toast("كلمة المرور غير صحيحة أو الملف تالف")}}
 if(d&&d.enc){const pw=await bkPw("استرجاع نسخة مشفرة","أدخل كلمة مرور الحساب الذي حُفظت منه هذه النسخة.");if(!pw)return;try{d=JSON.parse(dec.decode(await aesDec(await pwKey(pw,ub64(d.salt)),d)))}catch(err){return toast("كلمة المرور غير صحيحة أو الملف تالف")}}try{if(!Array.isArray(d.files))throw 0;
  confirmBox(`ستُعوَّض المعطيات الحالية بنسخة ${fmtT(d.t)} (${d.files.length} ملف). هل تؤكد؟`,"استرجاع",()=>{D=d.files;BANK=d.bank||[];AG=d.agenda||AG;saveAg();UNITS=d.units||UNITS;SRC=d.src||SRC;INS=d.ins||INS;if(Array.isArray(d.dir)){DIR=d.dir;saveDir()}if(Array.isArray(d.prog)){PRG=d.prog;savePrg()}if(Array.isArray(d.pdir)){PDIR=d.pdir;savePdir()}if(Array.isArray(d.pref)){PREF=d.pref;savePref()}save();saveBank();saveLists();aud("استرجاع نسخة احتياطية");toast("تم استرجاع النسخة");show("home")})}catch(err){toast("تعذرت قراءة النسخة الاحتياطية")}}}

setInterval(()=>{if(ME){navR();agRing()}},60000);
try{sessionStorage.removeItem("dtme")}catch(e){}
const RESUME=resumeSess().catch(()=>{});Promise.all([DBREADY.catch(()=>{}),RESUME]).then(()=>bootOut());

/* ---------- show / hide password ---------- */
(function(){const EYE='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
 EYEX='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.5 0 10 7 10 7a17.4 17.4 0 0 1-3.2 4.2M6.6 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7a9.8 9.8 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
 function enh(i){if(i.__pw)return;i.__pw=1;const w=document.createElement("span");w.className="pww";i.parentNode.insertBefore(w,i);w.appendChild(i);
  const b=document.createElement("button");b.type="button";b.className="pwe";b.innerHTML=EYE;b.setAttribute("aria-label","إظهار كلمة المرور");b.title="إظهار كلمة المرور";w.appendChild(b);
  b.onclick=()=>{const show=i.type=="password";i.type=show?"text":"password";b.innerHTML=show?EYEX:EYE;const t=show?"إخفاء كلمة المرور":"إظهار كلمة المرور";b.setAttribute("aria-label",t);b.title=t;i.focus()}}
 const run=()=>document.querySelectorAll('input[type=password]').forEach(enh);
 new MutationObserver(run).observe(document.documentElement,{childList:true,subtree:true});run()})();

setInterval(()=>{try{if(P().theme=="time")applyPrefs()}catch(e){}},600000);

/* الإعدادات مصنفة: تبويب لكل قسم */
let SETTAB="";
const SETG=[["الإشعارات","bell",/^(صوت تذكير|إشعارات الهاتف|إشعارات المواعيد|بدء رنين|التنبيه قبل)/],["حسابي","user",/^(الحساب$|الخروج التلقائي|@pwf)/],["الحسابات والأمان","lock",/^(كلمة مرور حساب|إيميل الاسترجاع|الأجهزة الموثوقة|رمز الاسترجاع|التحقق بخطوتين|دليل الطوارئ)/],["المعطيات","save",/^(دليل الاتصال|استيراد|برنامج عمل)/]];
function setRegroup(g){const secs=[...g.children].filter(x=>x.tagName=="SECTION");const title=x=>x.querySelector("h3").textContent.replace(/\?/g,"").trim();const box={};
 const get=(t,i)=>{if(box[t])return box[t];let x=secs.find(z=>title(z)==t);if(!x){x=document.createElement("section");x.className="panel";x.innerHTML=`<h3>${ic(i,16)}${t}</h3>`;g.appendChild(x)}return box[t]=x};
 const order=[];secs.forEach(sec=>{let prev=null;[...sec.children].forEach(el=>{if(el.tagName=="H3")return;const lab=el.classList.contains("pwf")?"@pwf":el.classList.contains("ntbox")?"إشعارات المواعيد":((el.querySelector(":scope>span,:scope>label,:scope>b,:scope>h4,:scope span")||{}).textContent||"").trim();
  let grp=SETG.find(r=>r[2].test(lab));if(!lab&&prev)grp=prev;if(grp)order.push([el,grp]);prev=grp||null})});
 order.forEach(([el,[t,i]])=>get(t,i).appendChild(el));
 [...g.children].filter(x=>x.tagName=="SECTION"&&x.children.length<=1).forEach(x=>x.remove());
 const ORD=["المظهر","الإشعارات","حسابي","الحسابات والأمان","اللوائح","المعطيات"];[...g.children].filter(x=>x.tagName=="SECTION").sort((a,b)=>{const ia=ORD.indexOf(title(a)),ib=ORD.indexOf(title(b));return (ia<0?99:ia)-(ib<0?99:ib)}).forEach(x=>g.appendChild(x))}
function setTabs(){const g=document.querySelector("#main .setg");if(!g)return;try{setRegroup(g)}catch(e){}const S=[...g.children].filter(x=>x.tagName=="SECTION"&&x.querySelector("h3"));if(S.length<2)return;
 const nm=x=>x.querySelector("h3").textContent.replace(/\?/g,"").trim();if(!S.some(x=>nm(x)==SETTAB))SETTAB=nm(S[0]);
 const t=document.createElement("div");t.className="seg stabs";t.setAttribute("role","tablist");
 t.innerHTML=S.map(x=>{const n=nm(x),i=x.querySelector("h3 svg");return `<button type="button" role="tab" data-st="${esc(n)}" class="${n==SETTAB?"on":""}">${i?i.outerHTML:""}${esc(n)}</button>`}).join("");
 g.before(t);g.classList.add("tabbed");const ap=()=>{S.forEach(x=>x.hidden=nm(x)!=SETTAB);t.querySelectorAll("button").forEach(b=>b.classList.toggle("on",b.dataset.st==SETTAB))};
 t.querySelectorAll("button").forEach(b=>b.onclick=()=>{SETTAB=b.dataset.st;ap()});
 S.forEach(x=>{const n=nm(x),keys=SETDEF[n];const f=document.createElement("div");f.className="setf";f.innerHTML=`<button type="button" class="btn" data-sv>${ic("save",16)}حفظ الإعدادات</button>${keys?`<button type="button" class="btn o" data-rs>${ic("refresh",16)||""}استرجاع الإعدادات التلقائية</button>`:""}<small>${n=="المظهر"?"إعدادات المظهر خاصة بهذا الجهاز.":"تُعمَّم هذه الإعدادات على جميع الأجهزة."}</small>`;x.appendChild(f);
  f.querySelector("[data-sv]").onclick=()=>{if(n!="المظهر")cfgPush();toast(n=="المظهر"?"تم حفظ إعدادات المظهر على هذا الجهاز":"تم حفظ الإعدادات وتعميمها على جميع الأجهزة")};
  const rb=f.querySelector("[data-rs]");rb&&(rb.onclick=()=>confirmBox(`استرجاع الإعدادات التلقائية لقسم «${n}»؟`,"استرجاع",()=>{const p=P();keys.forEach(k=>{p[k]=DEF[k]===undefined?null:DEF[k];if(k=="sound")delete p.sound});LS.set("dt_p_"+ME.id,p);if(n!="المظهر"){const c=cfgOf(ME.id);if(c)keys.forEach(k=>delete c[k]);cfgPush()}applyPrefs();idleReset&&idleReset();toast("تم استرجاع الإعدادات التلقائية");settingsV()}))});ap()}
{const _sv=settingsV;settingsV=function(){const r=_sv.apply(this,arguments);try{setTabs()}catch(e){}offSet().catch(()=>{});return r}}

/* الواجهة الرئيسية: ملاءمة المحتوى مع علو الشاشة في الحواسيب الصغيرة */
function fitHome(){const m=$("main");if(!m||CUR!="home")return;m.style.zoom="";if(innerWidth<=900||document.querySelector(".pw.open"))return;
 const f=document.querySelector("footer.foot"),r=m.getBoundingClientRect(),last=m.lastElementChild;if(!last)return;const need=last.getBoundingClientRect().bottom-r.top,avail=innerHeight-(f?f.offsetHeight:0)-16-r.top;if(need>avail){let z=Math.max(.9,avail/need);m.style.zoom=z.toFixed(3);const se=document.scrollingElement;for(let i=0;i<6&&z>.9&&se.scrollHeight>innerHeight;i++){z=Math.max(.9,z-.02);m.style.zoom=z.toFixed(3)}}}
addEventListener("resize",()=>{clearTimeout(fitHome.t);fitHome.t=setTimeout(fitHome,150)});
/* القوائم المنسدلة متعددة الاختيار: تبقى كاملة داخل الشاشة (تنقلب للأعلى أو يُقلَّص ارتفاعها) */
function fitDrop(c){c.classList.remove("up");c.style.maxHeight="";const t=c.parentElement.querySelector(".utog")||c.parentElement,r=t.getBoundingClientRect(),need=Math.min(c.scrollHeight,320)+8,below=innerHeight-r.bottom-48,above=r.top-80;
 if(below<need&&above>below){c.classList.add("up");c.style.maxHeight=Math.max(140,Math.min(320,above))+"px"}else c.style.maxHeight=Math.max(140,Math.min(320,below))+"px"}
document.addEventListener("click",e=>{if(!e.target.closest(".utog"))return;setTimeout(()=>document.querySelectorAll(".uchips:not([hidden])").forEach(fitDrop),0)});
addEventListener("resize",()=>document.querySelectorAll(".uchips:not([hidden])").forEach(fitDrop));

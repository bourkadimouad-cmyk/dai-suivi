/* ---------- التصفح بدون إنترنت (للاطلاع فقط) ----------
   يُفعَّل من الإعدادات على كل جهاز ولكل حساب. _off = {acc:{id: مفتاح المعطيات مغلَّفاً بكلمة مرور الحساب}, t: آخر تحديث}
   المعطيات: النسخ المشفرة c:<key>؛ والواجهة: ذاكرة "dai-shell" التي يقرأ منها sw.js. لا تُحفظ مفاتيح الحسابات الأخرى ولا رمز الاسترجاع. */
const OFFSUP="caches" in window&&"serviceWorker" in navigator,OFFNO="التعديل غير متاح بدون اتصال بالإنترنت.";
async function offGet(){const o=await KV.raw("_off");return o&&o.acc&&Object.keys(o.acc).length?o:null}
async function offPing(){for(let i=0;i<2&&navigator.onLine;i++){const c=new AbortController(),t=setTimeout(()=>c.abort(),5000);try{const r=await fetch("/api/ping",{cache:"no-store",signal:c.signal});if(r.ok){const j=await r.json();if(j&&j.ok)return j}}catch(e){}finally{clearTimeout(t)}if(!i)await new Promise(z=>setTimeout(z,700))}return null}
const offWhen=t=>new Date(t).toLocaleString("ar-MA",{day:"numeric",month:"long",year:"numeric",hour:"2-digit",minute:"2-digit"});
let OFFT=0;
function offStart(o){OFFM=true;OFFT=o.t;REMOTE=true;SECC={acc:o.acc};SECV=0;document.body.classList.add("offm");
 const ids=Object.keys(o.acc);[...$("lu").options].forEach(x=>{if(!ids.includes(x.value))x.remove()});if(!ids.includes($("lu").value))$("lu").value=ids[0];$("lu").dispatchEvent(new Event("change"));
 const n=document.createElement("div");n.id="offL";n.setAttribute("role","status");n.innerHTML=`${ic("lock",17)}<span><b>لا يوجد اتصال بالإنترنت.</b> ستتصفحون المنصة في وضع الاطلاع فقط، وفق آخر تحديث بتاريخ ${offWhen(o.t)}.</span>`;$("lf").prepend(n);
 addEventListener("online",offBack);setInterval(offBack,20000)}
function offBar(){if(!OFFM)return;setTimeout(()=>syncBadge(0),150);if($("offB"))return;const b=document.createElement("div");b.id="offB";b.setAttribute("role","status");b.innerHTML=`<span><b>وضع عدم الاتصال: للاطلاع فقط</b><small>آخر تحديث: ${offWhen(OFFT)}</small></span>`;$("main").parentElement.before(b)}
/* رجوع الاتصال: تحديث تلقائي إن لم يكن المستعمل منشغلاً وكانت جلسة اليوم محفوظة، وإلا زر للتحديث */
async function offBack(){if(!OFFM||offBack.b)return;offBack.b=1;try{const j=await offPing();if(!j)return;if(j.trusted===false){ME=null;devBlock(false);return}
  const go=()=>{try{sessionStorage.setItem("dt_view",CUR||"")}catch(e){}location.reload()};if(!ME){if(!$("lp").value)go();return}
  const s=await KV.raw("_sess");if(s&&s.exp>Date.now()&&!rsBusyUI()&&!$("ntOv"))return go();
  const b=$("offB");if(b&&!$("offG")){b.classList.add("on");b.firstElementChild.innerHTML="<b>عاد الاتصال بالإنترنت</b>";const g=document.createElement("button");g.type="button";g.id="offG";g.className="btn sm";g.textContent="تحديث المعطيات";g.onclick=go;b.append(g)}}finally{offBack.b=0}}
/* محاولة تعديل بدون اتصال: لا يُحفظ شيء، وتُسترجع النسخة الأصلية */
function offDeny(k){if(["dt_aud","dt_cfg"].includes(k))return;clearTimeout(offDeny.h);offDeny.h=setTimeout(async()=>{toast(OFFNO);if(RSK.includes(k)&&DK&&await rsCached(k))rsShow()},60)}
/* حفظ واجهة المنصة: لا تُستبدل الصفحة المحفوظة إلا بعد اكتمال كل ملفاتها */
async function offShell(){const C=await caches.open("dai-shell"),r=await fetch("/",{cache:"no-store"});if(!r.ok)throw 0;const RX=/\/a\/[0-9a-f]{16}\.(?:js|css)/g,need=new Set((await r.clone().text()).match(RX)||[]);if(!need.size)throw 0;
 for(const u of need){let x=await C.match(u);if(!x){x=await fetch(u);if(!x.ok)throw 0;await C.put(u,x.clone())}((await x.text()).match(RX)||[]).forEach(v=>need.add(v))}
 for(const u of ["/manifest.webmanifest","/icon-192.png"]){const x=await fetch(u);if(x.ok)await C.put(u,x)}
 await C.put("/",r);for(const q of await C.keys()){const p=new URL(q.url).pathname;if(p.startsWith("/a/")&&!need.has(p))await C.delete(q)}}
let OFFS=0,OFFH=0;
/* بعد كل مزامنة ناجحة: تحديث تاريخ النسخة وكلمات المرور المغلَّفة، وتحديث الواجهة مرة عند كل فتح */
async function offSync(force){if(OFFM||!OFFSUP||!REMOTE||!ME||(!force&&Date.now()-OFFS<60000))return;const o=await offGet();if(!o)return;if(RSK.some(k=>RS.ld[k]||RS.miss[k]))return;OFFS=Date.now();const A=SEC.get().acc;for(const id in o.acc){if(A[id]&&!A[id].must)o.acc[id]=A[id];else delete o.acc[id]}
 o.t=Date.now();KV.put("_off",o);if(!Object.keys(o.acc).length){caches.delete("dai-shell");return}if(!OFFH){OFFH=1;try{await offShell()}catch(e){OFFH=0}}}
async function offEnable(){const a=SEC.get().acc[ME.id];if(!a||a.must)return false;if(!(await rsAll()))return false;for(const k of OFFK)if(!(await RS.get(k)))return false;await navigator.serviceWorker.ready;await offShell();OFFH=1;const o=await offGet()||{acc:{}};o.acc[ME.id]=a;o.t=Date.now();KV.put("_off",o);try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}return true}
async function offDisable(){const o=await offGet();if(!o)return;delete o.acc[ME.id];if(Object.keys(o.acc).length)KV.put("_off",o);else{KV.put("_off",null);await caches.delete("dai-shell")}}
async function offSet(){const R=$("offR");if(!R)return;if(!OFFSUP||!REMOTE){R.remove();return}const o=await offGet(),on=!!(o&&o.acc[ME.id]);
 R.querySelectorAll("[data-off]").forEach(b=>{b.classList.toggle("on",(b.dataset.off=="1")==on);b.onclick=()=>{const v=b.dataset.off=="1";if(v==on)return;
  if(!v)return offDisable().then(()=>{aud("تعطيل التصفح بدون إنترنت على أحد الأجهزة");toast("تم تعطيل التصفح بدون إنترنت على هذا الجهاز");offSet()});
  confirmBox("ستُحفظ على هذا الجهاز نسخة مشفرة من المعطيات، ويمكن الاطلاع عليها عند انقطاع الإنترنت بكلمة المرور وحدها، دون رمز التحقق بخطوتين. يُنصح بتفعيل هذه الخاصية على جهاز شخصي محمي بقفل الشاشة فقط.","تفعيل",async()=>{ldOn("جارٍ تجهيز المعطيات للتصفح بدون إنترنت…");let ok=false;try{ok=await offEnable()}catch(e){}ldOff();if(ok){aud("تفعيل التصفح بدون إنترنت على أحد الأجهزة");toast("أصبح التصفح بدون إنترنت متاحاً على هذا الجهاز")}else toast("تعذر التفعيل، يُرجى التحقق من الاتصال ثم إعادة المحاولة");offSet()})}})}

/* ---------- مذكرتي: مذكرات خاصة بالجهاز (محلية ومشفرة) مع تذكير اختياري ---------- */
var MNT=null,MNTS=null,MNTQ=[],MNTT=0;
const MNTIC='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h10l4 4v14H5z"/><path d="M15 3v4h4M8 12h8M8 16h6"/></svg>';
const MTDIC='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="m8.5 11 1.5 1.5 3-3"/></svg>';
async function ntLoad(){if(MNT||!ME||!DK)return;MNT=(await KV.get("nt_list"))||[];ntTick();try{pushSync()}catch(e){}}
function ntSave(){KV.set("nt_list",MNT);try{pushSync()}catch(e){}}
function ntTitle(x){const l=(x.b||"").split("\n").map(s=>s.trim()).find(Boolean);return l?l.slice(0,70):"مذكرة بدون عنوان"}
function ntPlan(add){(MNT||[]).forEach(x=>{if(x.rem&&!x.fired)add("nt-"+x.id+"-"+x.rem,x.rem,"تذكير: "+ntTitle(x),"من مذكرتي","home")})}
function ntLocal(t){const d=new Date(t-new Date(t).getTimezoneOffset()*6e4);return d.toISOString().slice(0,16)}
function ntWhen(t){return fmt(ntLocal(t).slice(0,10))+" · "+ntLocal(t).slice(11)}
function hvBtns(){const p=(TD||[]).filter(x=>!x.done).length,r=(MNT||[]).filter(x=>x.rem&&!x.fired).length;return `<button class="btn ghost" type="button" id="hvTd">${MTDIC}مهامي${p?`<span class="hbadge">${p}</span>`:""}</button><button class="btn ghost" type="button" id="hvNt">${MNTIC}مذكرتي${r?`<span class="hbadge" title="تذكيرات مبرمجة">${r}</span>`:""}</button>`}
function hvWire(){const t=$("hvTd"),n=$("hvNt");if(t)t.onclick=()=>{tdShell();const w=$("tdW");if(w&&!w.classList.contains("open"))$("tdT").click()};if(n)n.onclick=()=>ntOpen()}
async function ntOpen(id){await ntLoad();if(!MNT)return;let o=$("ntOv");if(!o){o=document.createElement("div");o.id="ntOv";o.innerHTML=`<div class="ntbx" role="dialog" aria-label="مذكرتي"><header><div><h3>${MNTIC}مذكرتي</h3><small>خاصة بهذا الجهاز فقط</small></div><button type="button" class="ntx" id="ntC" aria-label="إغلاق">✕</button></header><div class="ntg"><aside><button type="button" class="btn sm" id="ntN">${ic("plus",15)}مذكرة جديدة</button><input type="search" id="ntQ" placeholder="بحث في المذكرات…"><ul id="ntL"></ul></aside><section id="ntE"></section></div></div>`;document.body.appendChild(o);
 o.addEventListener("click",e=>{if(e.target==o)ntClose()});$("ntC").onclick=ntClose;$("ntN").onclick=()=>{const x={id:uid(),c:Date.now(),u:Date.now(),b:"",rem:0,fired:0};MNT.unshift(x);MNTS=x.id;ntSave();ntR();document.querySelector("#ntOv .ntg").classList.add("ed");setTimeout(()=>$("ntB")&&$("ntB").focus(),30)};$("ntQ").oninput=ntList;
 document.addEventListener("keydown",ntKey)}
 if(id)MNTS=id;if(!MNTS||!MNT.find(x=>x.id==MNTS))MNTS=(MNT[0]||{}).id||null;o.classList.add("open");ntR()}
function ntKey(e){if(e.key=="Escape"&&$("ntOv"))ntClose()}
function ntClose(){const o=$("ntOv");if(o)o.remove();document.removeEventListener("keydown",ntKey);if(CUR=="home"){try{home();afterRender("home")}catch(e){}}}
function ntList(){const L=$("ntL");if(!L)return;const q=($("ntQ").value||"").trim(),S=MNT.slice().sort((a,b)=>b.u-a.u).filter(x=>!q||x.b.includes(q));
 L.innerHTML=S.length?S.map(x=>`<li class="${x.id==MNTS?"on":""}" data-id="${x.id}"><b>${esc(ntTitle(x))}</b><small>${x.rem&&!x.fired?`${ic("bell",12)} ${ntWhen(x.rem)}`:fmt(ntLocal(x.u).slice(0,10))}</small></li>`).join(""):`<li class="ntem">${q?"لا توجد نتائج":"لا توجد مذكرات بعد"}</li>`;
 L.querySelectorAll("li[data-id]").forEach(li=>li.onclick=()=>{MNTS=li.dataset.id;ntR();document.querySelector("#ntOv .ntg").classList.add("ed")})}
function ntR(){ntList();const E=$("ntE"),x=MNT.find(y=>y.id==MNTS);if(!x){E.innerHTML=`<div class="ntempty">${MNTIC}<p>اختر مذكرة أو أنشئ مذكرة جديدة</p></div>`;return}
 const on=!!(x.rem&&!x.fired),dv=x.rem?ntLocal(x.rem):ntLocal(Date.now()+36e5);
 E.innerHTML=`<div class="ntbar"><button type="button" class="ntbk" id="ntBk">→ المذكرات</button><span class="ntst" id="ntSt">${ntWhen(x.u)}</span><button type="button" class="ntdel" id="ntD" title="حذف المذكرة">${ic("trash",16)}</button></div><textarea id="ntB" placeholder="اكتب مذكرتك هنا… السطر الأول يصبح عنوانها">${esc(x.b)}</textarea><div class="ntrem${on?" on":""}"><label class="ntsw"><input type="checkbox" id="ntR"${on?" checked":""}><span></span>${ic("bell",16)} تذكير</label><input type="datetime-local" id="ntW" value="${dv}"${on?"":" disabled"}>${x.rem&&x.fired?`<small class="ntfd">تم التذكير في ${ntWhen(x.rem)}</small>`:""}</div>`;
 const B=$("ntB");B.oninput=()=>{x.b=B.value;x.u=Date.now();clearTimeout(MNTT);$("ntSt").textContent="جارٍ الحفظ…";MNTT=setTimeout(()=>{ntSave();$("ntSt").textContent="تم الحفظ · "+ntWhen(x.u);ntList()},500)};
 const R=$("ntR"),W=$("ntW"),setR=()=>{if(R.checked){const t=new Date(W.value).getTime();if(!t||t<=Date.now()){toast("يُرجى اختيار تاريخ وساعة لاحقين");R.checked=false;W.disabled=false;x.rem=0;}else{x.rem=t;x.fired=0;toast("سيتم التذكير في "+ntWhen(t))}}else{x.rem=0;x.fired=0}W.disabled=!R.checked&&!!x.rem;E.querySelector(".ntrem").classList.toggle("on",!!x.rem);ntSave();ntList()};
 R.onchange=()=>{W.disabled=false;setR()};W.onchange=()=>{if(R.checked)setR()};
 $("ntBk").onclick=()=>document.querySelector("#ntOv .ntg").classList.remove("ed");
 $("ntD").onclick=()=>confirmBox("حذف هذه المذكرة نهائياً؟","حذف",()=>{MNT=MNT.filter(y=>y.id!=x.id);MNTS=null;ntSave();ntOpen()})}
function ntTick(){if(!ME||!MNT)return;const n=Date.now();let ch=0;MNT.forEach(x=>{if(x.rem&&!x.fired&&x.rem<=n){x.fired=1;ch=1;if(!MNTQ.includes(x.id))MNTQ.push(x.id)}});if(ch){KV.set("nt_list",MNT);if($("ntOv"))ntR();ntPop()}}
function ntPop(){if($("tdOv")||!MNTQ.length)return;const x=MNT.find(y=>y.id==MNTQ[0]);if(!x){MNTQ.shift();return ntPop()}
 try{if(P().sound!==false)chime()}catch(e){}
 const o=document.createElement("div");o.id="tdOv";o.innerHTML=`<div class="tdbx" role="alertdialog"><button class="tdcl" data-a="x" title="إغلاق" aria-label="إغلاق">✕</button><div class="tdbell">${ic("bell",30)}</div><small>تذكير من مذكرتي</small><h2>${esc(ntTitle(x))}</h2><p class="tdwhen">${ntWhen(x.rem)}</p><button class="tdok" data-a="open">${MNTIC} فتح المذكرة</button><div class="tdsn">${[5,15,30].map(m=>`<button data-a="${m}">${ic("clock",15)} تأجيل ${m} د</button>`).join("")}</div></div>`;document.body.appendChild(o);document.body.classList.add("tdblur");
 o.querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>{const a=b.dataset.a;o.remove();document.body.classList.remove("tdblur");MNTQ.shift();if(a=="open")ntOpen(x.id);else if(a!="x"){x.rem=Date.now()+(+a)*6e4;x.fired=0;ntSave();toast("سيتم التذكير بعد "+a+" دقيقة")}ntPop()})}
function ntOff(){MNT=null;MNTQ=[];MNTS=null;const o=$("ntOv");if(o)o.remove()}
setInterval(()=>{if(ME&&DK){if(!MNT)ntLoad();else ntTick()}else if(MNT||$("ntOv"))ntOff()},4000);

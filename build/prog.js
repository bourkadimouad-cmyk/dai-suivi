/* ---------- برنامج عمل المديرية ومشروع المديرية (حساب المكلف بمراقبة التدبير) ---------- */
let PRG=[],PDIR=[],PREF=[];
const savePrg=()=>{KV.set("dt_prog",PRG);try{bellR()}catch(e){}},savePdir=()=>KV.set("dt_pdir",PDIR),savePref=()=>KV.set("dt_pref",PREF);
const canProg=()=>ME&&ME.role=="ctrl"&&!OFFM;
const PST={green:"بلغت الهدف",yellow:"قيد الإنجاز",red:"لم تنجز شيئاً"},PBST={green:"ملتزم/مؤدى",yellow:"التزام جزئي",red:"غير ملتزم",none:"غير ميزانياتي"};
const PCOL={green:"#2E9D7A",yellow:"#D9A21B",red:"#D64545",none:"#98A3AF"};
let PF={q:"",n:1e9};
const pPct=v=>v==null||isNaN(v)?"—":(Math.round(v*1000)/10)+"%";
const pMoney=v=>{v=+v||0;return v>=1e6?(Math.round(v/1e5)/10)+"M":v.toLocaleString("fr-MA").replace(/ /g," ")};
const pMoneyF=v=>Math.round(+v||0).toLocaleString("fr-MA").replace(/ /g," ");
function pRecompute(d){const det=d.detail||(d.detail={});if(det.midDen>0&&det.achMidNum!=null)d.achMid=(+det.achMidNum||0)/det.midDen;
 if(d.q3&&d.q3.den>0)d.q3.pct=(+d.q3.num||0)/d.q3.den;const cur=d.q3&&d.q3.pct!=null?Math.max(d.q3.pct,d.achMid||0):d.achMid;
 if(cur>=d.expMid)d.status="green";else if(cur>0)d.status="yellow";else d.status=d.expMid===0?"green":"red";
 if(!d.budget)d.budgetStatus="none";else if(d.committed>=d.budget||d.disbursed>=d.budget)d.budgetStatus="green";else if(d.committed>0||d.disbursed>0)d.budgetStatus="yellow";else d.budgetStatus="red"}
function pKpis(L){const b=L.reduce((s,d)=>s+(+d.budget||0),0),c=L.reduce((s,d)=>s+(+d.committed||0),0),p=L.reduce((s,d)=>s+(+d.disbursed||0),0);
 return {n:L.length,g:L.filter(d=>d.status=="green").length,y:L.filter(d=>d.status=="yellow").length,r:L.filter(d=>d.status=="red").length,b,c,p,cr:b?c/b:0,pr:b?p/b:0}}
const pDepts=()=>[...new Set(PRG.map(d=>d.dept).filter(Boolean))];
function pDonut(k,sz){sz=sz||150;const r=sz/2-12,c=2*Math.PI*r,tot=k.n||1;let off=0;const C=rpColors();
 const seg=[[k.g,PCOL.green,PST.green],[k.y,PCOL.yellow,PST.yellow],[k.r,PCOL.red,PST.red]].filter(x=>x[0]>0);
 const arcs=seg.map(([v,col,t])=>{const len=v/tot*c,gap=seg.length>1?3:0,o=`<circle cx="${sz/2}" cy="${sz/2}" r="${r}" fill="none" stroke="${col}" stroke-width="14" stroke-dasharray="${Math.max(0,len-gap)} ${c}" stroke-dashoffset="${-off}" transform="rotate(-90 ${sz/2} ${sz/2})"><title>${t}: ${v}</title></circle>`;off+=len;return o}).join("");
 return `<svg viewBox="0 0 ${sz} ${sz}" width="${sz}" height="${sz}" role="img" aria-label="توزيع المشاريع حسب وضعية الإنجاز"><circle cx="${sz/2}" cy="${sz/2}" r="${r}" fill="none" stroke="${C.track}" stroke-width="14"/>${arcs}<text x="${sz/2}" y="${sz/2-2}" text-anchor="middle" font-size="30" font-weight="800" fill="${C.ink}">${k.n}</text><text x="${sz/2}" y="${sz/2+20}" text-anchor="middle" font-size="12" fill="${C.mut}">مشروعاً</text></svg>`}
function pEmpty(){return `<div class="panel" style="text-align:center;padding:40px"><p>لم يتم بعد استيراد معطيات برنامج عمل المديرية.</p>${canProg()?`<p class="sub">من الإعدادات ← «برنامج عمل المديرية» ← استيراد.</p>`:""}</div>`}
/* ---------- محاور برنامج العمل ومشاريعه ---------- */
const pAxis=d=>String(d.detail?.axis||"").trim()||"محور غير محدد";
const pOption=(value,label,selected)=>`<option value="${esc(value)}"${value===selected?" selected":""}>${esc(label)}</option>`;
const pSort=(a,b)=>(+a.rt||0)-(+b.rt||0);
let programAxis="";
function progV(){
 const available=[...new Set(PRG.map(pAxis))].sort((a,b)=>a.localeCompare(b,"ar"));
 if(programAxis&&!available.includes(programAxis))programAxis="";
 const add=canProg()?`<div class="actions" style="margin:0"><button class="btn o" type="button" id="pQk">${ic("edit",16)}تحيين سريع</button><button class="btn" type="button" id="pAdd">${ic("add",16)}إضافة مشروع</button></div>`:"";
 $("main").innerHTML=head("إعداد وتحيين برنامج عمل المديرية","إضافة المشاريع وتعديل بطاقاتها وتحيين معطيات إنجازها",add)+
  (PRG.length?`<div class="tools">
   <input id="pq" type="search" placeholder="ابحث برقم المشروع أو اسمه أو المؤشر" value="${esc(PF.q)}" aria-label="بحث في المشاريع">
   <select id="pAxis" aria-label="المحور">${pOption("","جميع المحاور",programAxis)}${available.map(axis=>pOption(axis,pAxLab(axis),programAxis)).join("")}</select>
  </div><div id="pres"></div>`:pEmpty());
 if($("pAdd"))$("pAdd").onclick=()=>pForm();if($("pQk"))$("pQk").onclick=()=>pQuick();
 if(!PRG.length)return;

 const draw=()=>{
  const q=nz(PF.q).trim();
  const groups=new Map();
  [...PRG].sort(pSort).forEach(d=>{
   const axis=pAxis(d);
   if(programAxis&&programAxis!==axis)return;
   if(q&&!nz([d.rt,d.project,d.indicator,axis,d.dept].join(" ")).includes(q))return;
   if(!groups.has(axis))groups.set(axis,[]);
   groups.get(axis).push(d);
  });
  const total=[...groups.values()].reduce((sum,list)=>sum+list.length,0);
  let remaining=PF.n;
  const sections=[...groups].map(([axis,list])=>{
   if(!remaining)return "";
   const visible=list.slice(0,remaining);
   remaining-=visible.length;
   return visible.map(pCard).join("");
  }).join("");
  $("pres").innerHTML=sections?`<div class="pgrid">${sections}</div>`:'<div class="panel empty">لا توجد مشاريع مطابقة للبحث.</div>';
  if(total>PF.n)$("pres").insertAdjacentHTML("beforeend",`<button type="button" class="btn o" id="pMore">عرض المزيد (${total-PF.n})</button>`);
  $("pres").querySelectorAll("[data-pid]").forEach(btn=>btn.onclick=()=>pOpen(btn.dataset.pid));
  $("pres").querySelectorAll("[data-pe]").forEach(btn=>btn.onclick=()=>pEdit(btn.dataset.pe));
  if($("pMore"))$("pMore").onclick=()=>{PF.n+=1e9;draw()};
 };
 $("pq").oninput=()=>{PF.q=$("pq").value;PF.n=1e9;draw()};
 $("pAxis").onchange=()=>{programAxis=$("pAxis").value;PF.n=1e9;draw()};
 draw();
}
function pCard(d){
 return `<article class="pcard p-project-card"><div class="pch"><span class="prt">${esc(d.rt)}</span>
 <button class="p-project-link" type="button" data-pid="${esc(d.id)}"><b>${esc(d.project)}</b><small>${esc(d.indicator||"")}</small></button>
 ${canProg()?`<button class="btn o sm ico" type="button" data-pe="${esc(d.id)}" aria-label="تحيين المشروع">${ic("edit",15)}</button>`:""}</div>
 ${d.dept?`<div class="ppills"><span class="ppl n">${esc(d.dept)}</span></div>`:""}
 <div class="pmid"><div><span>${ic("calendar",13)}الشروع المتوقع: ${esc(d.startDate||"—")}</span><b>${pPct(d.achMid)}</b></div><i><em style="width:${Math.max(0,Math.min(100,(d.achMid||0)*100))}%;background:${PCOL[d.status||"red"]}"></em></i><small>منتصف السنة: المنجز ${pPct(d.achMid)} · المتوقع ${pPct(d.expMid)}</small></div></article>`;
}

/* ---------- حصيلة برنامج العمل ---------- */
const P_BUDGET_STAGES={none:"بلا اعتماد مرصود",missing:"بيانات غير متوفرة",zero:"لم يبدأ",partial:"جزئي",full:"مكتمل أو أكثر"};
const pHasAmount=value=>value!==null&&value!==undefined&&String(value).trim()!==""&&Number.isFinite(Number(value));
function pBudgetStage(project,field){
 if(!pHasAmount(project.budget))return "missing";
 if(+project.budget<=0)return "none";
 if(!pHasAmount(project[field]))return "missing";
 const amount=+project[field];
 if(amount<=0)return "zero";
 return amount<+project.budget?"partial":"full";
}
const pBudgetRatio=(amount,budget)=>pHasAmount(amount)&&pHasAmount(budget)&&+budget>0?pPct(+amount/+budget):"—";
/* فلتر الوضعية الميزانياتية */
const P_BUD_F=[["c_full","التزام كلي"],["c_part","التزام جزئي"],["c_zero","لم يبدأ الالتزام بعد"],["p_full","أداء كلي"],["p_part","أداء جزئي"],["p_zero","لم يبدأ الأداء بعد"],["cnp","ملتزم بها دون أداء"],["nobud","بلا اعتماد مرصود"]];
function pBudMatch(d,k){if(!k)return true;const c=pBudgetStage(d,"committed"),p=pBudgetStage(d,"disbursed");
 return k=="c_full"?c=="full":k=="c_part"?c=="partial":k=="c_zero"?c=="zero":k=="p_full"?p=="full":k=="p_part"?p=="partial":k=="p_zero"?p=="zero":k=="cnp"?(c=="partial"||c=="full")&&p=="zero":k=="nobud"?c=="none"||c=="missing":true}
function pBudLab(d){const c=pBudgetStage(d,"committed");return c=="none"||c=="missing"?["غير ميزانياتي","nb"]:c=="full"?["التزام كلي","ok"]:c=="partial"?["التزام جزئي","pt"]:["لم يتم الالتزام بعد","zr"]}
function pRCard(d){const st=d.status||"red",B=pHasAmount(d.budget)&&+d.budget>0,[bl,bk]=pBudLab(d),cur=d.q3&&d.q3.pct!=null?Math.max(d.q3.pct,d.achMid||0):d.achMid;
 const kp=(v,l,i)=>`<div>${ic(i,15)}<b dir="ltr">${v}</b><small>${l}</small></div>`;
 return `<article class="prr" data-pid="${esc(d.id)}" tabindex="0" role="button" style="--c:${PCOL[st]}"><div class="prr-n">${esc(d.rt)}</div>
 <div class="prr-b"><h4>${esc(d.project)}</h4><div class="prr-m">${ic("building",13)}${esc(d.dept||"")}${B?` · ${ic("base",13)}<span class="num">${pMoneyF(d.budget)}</span> درهم`:""}</div>
 <div class="prr-t"><span class="st">${PST[st]}</span><span class="${bk}">${bl}</span>${d.startDate?`<span>${ic("calendar",12)}الشروع المتوقع: ${esc(d.startDate)}</span>`:""}</div></div>
 <div class="prr-k">${kp(pPct(cur),"الإنجاز","chart")}${kp(B?pBudgetRatio(d.committed,d.budget):"—","الالتزام","file")}${kp(B?pBudgetRatio(d.disbursed,d.budget):"—","الأداء","done")}</div></article>`}
/* ---------- لوحة قيادة المديرية (عرض فقط) ---------- */
const pEditable=()=>canProg()&&CUR=="prog";
const P_BT=[["state","الميزانية العامة للدولة"],["awqaf","الميزانية الرئيسية للأوقاف العامة"],["segma","ميزانية مرافق الدولة المسيرة بصورة مستقلة"]];
function pBType(d){const s=String(d.support||"")+" "+((d.detail||{}).budgetYears||[]).map(b=>b.label||"").join(" "),t=d.detail||{},o=[];
 if(/مستقلة/.test(s)||+t.budgetSpecial>0)o.push("segma");if(/العامة للدولة/.test(s)||+t.budgetState>0)o.push("state");if(/أوقاف|اوقاف/.test(s)||+t.budgetAwqaf>0)o.push("awqaf");return o}
const P_CR_F=[["c_zero","لم يتم الالتزام بها"],["p_zero","لم يتم أداؤها"],["c_part","التزام جزئي"],["p_part","أداء جزئي"]];
/* أرقام المحاور المرجعية بخارطة الطريق */
function pAxCode(a){a=String(a||"").trim();const R=PREF[0]||{},x=(R.axes||[]).find(z=>String(z.text||"").trim()==a);if(x&&x.num!=null)return String(x.num);const h=(R.db||[]).find(z=>String(z.axis||"").trim()==a);return h&&h.axisCode?String(h.axisCode):""}
const pAxLab=a=>{const c=pAxCode(a);return c?"محور "+c+" — "+a:a};
function pAxCombo(id,axes,sel,onPick){const w=$(id);
 w.innerHTML=`<input type="search" class="axc-i" placeholder="المحور: ابحث برقم المحور أو بكلمة مفتاحية" value="${esc(sel?pAxLab(sel):"")}" aria-label="المحور" autocomplete="off"><div class="axc-l" hidden></div>`;
 const I=w.querySelector("input"),L=w.querySelector(".axc-l"),ord=axes.map(a=>[a,pAxCode(a)]).sort((a,b)=>(+a[1]||999)-(+b[1]||999)||a[0].localeCompare(b[0],"ar"));
 const draw=()=>{const q=nz(I.value).trim(),M=ord.filter(([a,c])=>!q||nz(a).includes(q)||c==q.replace(/\D/g,"")&&c||nz("محور "+c+" "+a).includes(q));
  L.innerHTML=`<button type="button" data-a="">جميع المحاور</button>`+M.map(([a,c])=>`<button type="button" data-a="${esc(a)}">${c?`<b>${esc(c)}</b>`:""}<span>${esc(a)}</span></button>`).join("")+(M.length?"":'<div class="gs-empty">لا يوجد محور مطابق</div>');
  L.querySelectorAll("[data-a]").forEach(b=>b.onmousedown=e=>{e.preventDefault();const a=b.dataset.a;I.value=a?pAxLab(a):"";L.hidden=true;onPick(a)})};
 I.onfocus=()=>{I.select();draw();L.hidden=false};I.oninput=()=>{draw();L.hidden=false;if(!I.value)onPick("")};I.onblur=()=>setTimeout(()=>L.hidden=true,150);
 I.onkeydown=e=>{if(e.key=="Enter"){e.preventDefault();const b=L.querySelector("[data-a]:not([data-a=''])");if(b)b.dispatchEvent(new MouseEvent("mousedown"))}if(e.key=="Escape")I.blur()}}
let pResultsFilter={axis:"",st:"",bt:"",cr:"",q:"",unit:""},PRLOPEN=false;const pFAct=()=>Object.values(pResultsFilter).some(Boolean);
function pFiltered(){const F=pResultsFilter,q=nz(F.q).trim();return PRG.filter(d=>(!F.unit||d.dept===F.unit)&&(!F.axis||pAxis(d)===F.axis)&&(!F.st||(d.status||"red")==F.st)&&(!F.bt||pBType(d).includes(F.bt))&&(!F.cr||(+d.budget>0&&pBudMatch(d,F.cr)))&&(!q||nz([d.rt,d.project,d.indicator,(d.detail||{}).program,(d.detail||{}).operations].join(" ")).includes(q))).sort(pSort)}
function progResultsV(keep){
 if(!keep)$("main").innerHTML="";
 if(!PRG.length){$("main").insertAdjacentHTML("beforeend",pEmpty());return}
 const axes=[...new Set(PRG.map(pAxis))],F=pResultsFilter;if(F.axis&&!axes.includes(F.axis))F.axis="";
 $("main").insertAdjacentHTML("beforeend",`<section class="panel prl"><div id="prDash"></div><div class="hbtns" style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;margin-top:12px"><button class="btn o sm" type="button" id="prExcel">${ic("excel",16)}Excel</button><button class="btn sm" type="button" id="prPrint">${ic("print",16)}طباعة</button></div></section><section class="panel prsum phome" id="prSum" role="button" tabindex="0" title="عرض المشاريع مع أدوات التصفية">${(()=>{const c={green:0,yellow:0,red:0};PRG.forEach(d=>{c[d.status||"red"]++});const B=PRG.reduce((a,d)=>a+(+d.budget||0),0),pc=k=>B?Math.round(PRG.reduce((a,d)=>a+(+d[k]||0),0)*100/B):0,L=[["green","بلغت الهدف"],["yellow","قيد الإنجاز"],["red","لم تنجز بعد"]];
 return `<div class="phh"><h3>${ic("list",16)}المشاريع <span class="cntb">${PRG.length} مشروعاً</span></h3><span class="phgo">عرض المشاريع ${ic("arrow",14)}</span></div>
 <div class="phbar" role="img" aria-label="وضعية الإنجاز">${L.map(([k,t])=>c[k]?`<span class="pb-${k}" style="flex:${c[k]}" title="${t}: ${c[k]}"></span>`:"").join("")}</div>
 <div class="phl">${L.map(([k,t])=>`<span><i class="pd-${k}"></i>${t} <b>${c[k]}</b></span>`).join("")}<span class="phm">الالتزام <b>${pc("committed")}%</b> · الأداء <b>${pc("disbursed")}%</b></span></div>`})()}</section><section class="panel prl" id="prList" style="margin-top:16px"><div class="prl-h"><h3>المشاريع <span class="cntb" id="prN"></span></h3><span style="display:flex;gap:6px"><button type="button" class="btn o sm ico" id="prFold" title="طي لائحة المشاريع" aria-label="طي لائحة المشاريع"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 15 6-6 6 6"/></svg></button></span></div>
 <div class="pfr">
  <label class="pfi pfq">${ic("search",16)}<input id="prQ" type="search" placeholder="ابحث بكلمة مفتاحية" value="${esc(F.q)}" aria-label="بحث"></label><div class="pfs">
  <label class="pfi" title="المحور">${ic("pdir",16)}<select id="prAxS" aria-label="المحور">${pOption("","المحور",F.axis)}${axes.map(a=>[a,pAxCode(a)]).sort((x,y)=>(+x[1]||999)-(+y[1]||999)).map(([a])=>pOption(a,pAxLab(a),F.axis)).join("")}</select></label>
  <label class="pfi" title="الوحدة الإدارية">${ic("building",16)}<select id="prUn" aria-label="الوحدة الإدارية">${pOption("","الوحدة",F.unit)}${pDepts().sort((a,b)=>a.localeCompare(b,"ar")).map(u=>pOption(u,u,F.unit)).join("")}</select></label>
  <label class="pfi" title="وضعية الإنجاز">${ic("chart",16)}<select id="prSs" aria-label="وضعية الإنجاز">${pOption("","الإنجاز",F.st)}${["green","yellow","red"].map(k=>pOption(k,PST[k]+" ("+PRG.filter(d=>(d.status||"red")==k).length+")",F.st)).join("")}</select></label>
  <label class="pfi" title="صنف الميزانية">${ic("base",16)}<select id="prBt" aria-label="أصناف الميزانية">${pOption("","الميزانية",F.bt)}${P_BT.map(([k,t])=>pOption(k,t,F.bt)).join("")}</select></label>
  <label class="pfi" title="وضعية الاعتمادات المالية">${ic("total",16)}<select id="prCr" aria-label="وضعية الاعتمادات المالية">${pOption("","الاعتمادات",F.cr)}${P_CR_F.map(([k,t])=>pOption(k,t,F.cr)).join("")}</select></label><button type="button" class="pclr" id="prClr" title="إلغاء جميع الفلاتر" aria-label="إلغاء جميع الفلاتر"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h18l-7 8v6l-4 2v-8z"/><path d="m16 3 5 5m0-5-5 5"/></svg></button></div></div>
<div id="prResults"></div></section>`);
 const vis=()=>{const o=PRLOPEN||pFAct();$("prList").hidden=!o;$("prSum").hidden=o};const openL=()=>{PRLOPEN=true;vis();$("prList").scrollIntoView({behavior:"smooth",block:"start"})};$("prSum").onclick=openL;$("prSum").onkeydown=e=>{if(e.key=="Enter"||e.key==" "){e.preventDefault();openL()}};$("prFold").onclick=()=>{PRLOPEN=false;pResultsFilter={axis:"",st:"",bt:"",cr:"",q:"",unit:""};progResultsV();afterRender("progresults")};
 const render=()=>{if(pFAct())PRLOPEN=true;vis();const list=pFiltered(),base=list.length?list:PRG,k=pKpis(base);$("prN").textContent=list.length+" / "+PRG.length;$("prExcel").disabled=$("prPrint").disabled=!list.length;
  $("prUn").value=F.unit;$("prSs").value=F.st;
  const progress=(label,amount,color,n)=>`<div class="pgr2"><div><span>${label}</span><small>${pMoneyF(amount)} درهم · ${n} مشروعاً</small><b>${pBudgetRatio(amount,k.b)}</b></div><div class="pbar"><i style="width:${k.b?Math.max(0,Math.min(100,amount/k.b*100)):0}%;background:${color}"></i></div></div>`;
  const avgA=base.length?base.reduce((t,d)=>t+Math.max(d.q3&&d.q3.pct!=null?d.q3.pct:0,d.achMid||0),0)/base.length:0,avgE=base.length?base.reduce((t,d)=>t+(+d.expMid||0),0)/base.length:0;
  const BL=base.filter(d=>+d.budget>0),nC=BL.filter(d=>+d.committed>0).length,nP=BL.filter(d=>+d.disbursed>0).length,nNC=BL.filter(d=>(+d.committed||0)<+d.budget).length,nNP=BL.filter(d=>(+d.disbursed||0)<+d.budget).length;
  $("prDash").innerHTML=`<div class="dash dash2">
   <section class="panel dcard2 dn pclk" id="prAch" tabindex="0" role="button" title="عرض وضعية الإنجاز حسب الوحدات"><h3>${ic("chart",17)}وضعية الإنجاز</h3><div class="pach">${pDonut(k,118)}<div class="pach-r">${[[k.g,"green"],[k.y,"yellow"],[k.r,"red"]].map(([count,status])=>`<div class="pgr2"><div><span><em style="background:${PCOL[status]}"></em>${PST[status]}</span><small>${pPct(count/(k.n||1))}</small><b>${count}</b></div><div class="pbar"><i style="width:${k.n?count*100/k.n:0}%;background:${PCOL[status]}"></i></div></div>`).join("")}</div></div>
   <div class="pbud pavg">${ic("chart",15)}<span>معدل الإنجاز</span><b>${pPct(avgA)} <small>مقابل متوقع ${pPct(avgE)}</small></b></div></section>
   <section class="panel dcard2 hk pca"><h3>${ic("total",17)}وضعية الالتزام والأداء</h3><div class="pbud">${ic("base",15)}<span>الاعتمادات المرصودة</span><b>${pMoneyF(k.b)} <small>درهم · ${base.filter(d=>+d.budget>0).length} مشروعاً مموَّلاً</small></b></div>${progress("نسبة الالتزام",k.c,"var(--p-500)",nC)}${progress("نسبة الأداء",k.p,"#2E9D7A",nP)}</section></div>`;
  $("prAch").onclick=$("prAch").onkeydown=e=>{if(e.type=="keydown"&&e.key!="Enter")return;pUnitsDlg(base)};
  $("prResults").innerHTML=list.length?`<div class="prrl">${list.map(pRCard).join("")}</div>`:'<div class="empty">لا توجد مشاريع تطابق التصفية المحددة.</div>';
  $("prResults").querySelectorAll("[data-pid]").forEach(c=>{c.onclick=()=>pOpen(c.dataset.pid);c.onkeydown=e=>{if(e.key=="Enter")pOpen(c.dataset.pid)}});
  const act=(el,fn)=>{el.onclick=e=>{e.stopPropagation();fn()};el.onkeydown=e=>{if(e.key=="Enter"){e.stopPropagation();fn()}}};
  $("prDash").querySelectorAll("[data-ks]").forEach(r=>act(r,()=>{F.st=r.dataset.ks;render();$("prResults").scrollIntoView({behavior:"smooth"})}));
  $("prDash").querySelectorAll("[data-an]").forEach(r=>act(r,()=>pAnalytics(base)));
  $("prDash").querySelectorAll("[data-pb]").forEach(b=>act(b,()=>pBud(b.dataset.pb,base)));
  $("prDash").querySelectorAll("[data-dp]").forEach(r=>r.onclick=()=>{F.unit=r.dataset.dp;render();$("prResults").scrollIntoView({behavior:"smooth"})});
 };
 $("prAxS").onchange=()=>{F.axis=$("prAxS").value;render()};
 [["prBt","bt"],["prCr","cr"]].forEach(([id,k])=>$(id).onchange=()=>{F[k]=$(id).value;render()});
 $("prQ").oninput=()=>{F.q=$("prQ").value;render()};
 $("prUn").onchange=()=>{F.unit=$("prUn").value;render()};$("prSs").onchange=()=>{F.st=$("prSs").value;render()};
 $("prClr").onclick=()=>{pResultsFilter={axis:"",st:"",bt:"",cr:"",q:"",unit:""};progResultsV();afterRender("progresults")};
 $("prExcel").onclick=()=>pExcel(pFiltered());$("prPrint").onclick=()=>pPrint(pFiltered());
 render();
}
function pDeptRows(projects){const by=Object.create(null);projects.forEach(d=>{const k=d.dept||"غير محدد";(by[k]=by[k]||{u:k,n:0,g:0,y:0,r:0}).n++;by[k][d.status=="green"?"g":d.status=="yellow"?"y":"r"]++});
 const dr=u=>/مديرية|المديرية|المدير/.test(u)?0:1,A=Object.values(by).sort((a,b)=>dr(a.u)-dr(b.u)||b.n-a.n),mx=Math.max(1,...A.map(a=>a.n));
 return A.map(a=>{const seg=(v,s)=>v>0?`<i style="flex:${v};background:${PCOL[s]}" title="${PST[s]}: ${v}"></i>`:"";return `<div class="urow pdr" data-dp="${esc(a.u)}"><div class="uhd"><span>${esc(a.u)}</span><b><small>${a.n} مشروعاً · بلغت الهدف </small><span style="font-size:1.35em;font-weight:800;color:var(--ink,#111)">${a.n?Math.round(a.g*100/a.n):0}%</span></b></div><div class="utrack"><div class="ufill" style="width:${a.n*100/mx}%">${seg(a.g,"green")}${seg(a.y,"yellow")}${seg(a.r,"red")}</div></div></div>`}).join("")}
function pOpen(id){const d=PRG.find(x=>x.id==id);if(!d)return;const t=d.detail||{},ic2=t.indicatorCard||{},bs=d.budgetStatus||"none";
 const sec=(h,v)=>v?`<div class="psec"><h4>${h}</h4><p>${esc(String(v)).replace(/\n/g,"<br>")}</p></div>`:"";
 const st=(v,l)=>`<div class="pst"><b>${v}</b><small>${l}</small></div>`;
 openDlg(`<div class="dhd"><div><div class="dsub">مشروع رقم ${d.rt}${d.dept?" · "+esc(d.dept):""}</div><div class="ttl">${esc(d.project)}</div></div><span class="hbtns"><button class="btn o sm" type="button" id="pPr" title="طباعة بطاقة المشروع (A4)">${ic("print",15)}طباعة</button><button class="btn o sm" type="button" data-close aria-label="إغلاق">${ic("x",16)}</button></span></div>
 <div class="ppills" style="margin:0 0 12px"><span class="ppl" style="--c:${PCOL[d.status]}">${PST[d.status]}</span><span class="ppl" style="--c:${PCOL[bs]}">${PBST[bs]}</span></div>
 <div class="pstats">${st(pPct(d.achMid),"المنجز منتصف السنة (متوقع "+pPct(d.expMid)+")")}${d.q3?st(pPct(d.q3.pct),"المنجز "+esc(d.q3.lab||"")+" ("+(+d.q3.num)+"/"+(+d.q3.den)+")"):""}${st(t.achEndNum!=null&&t.endDen?pPct(t.achEndNum/t.endDen):"—","المنجز نهاية السنة (متوقع "+pPct(d.expEnd)+")")}${st(pMoneyF(d.budget)+" درهم","الاعتمادات المرصودة")}</div>
 ${sec("المحور",t.axis)}${sec("البرنامج",t.program)}${sec("الهدف / الرافعة",t.goal)}${sec("التوجه الاستراتيجي",t.orientation)}
 <div class="psec"><h4>مؤشر الأداء</h4><p>${esc(d.indicator||"—")}</p></div>${sec("توصيف العمليات",t.operations)}${sec("رئيس المشروع",t.lead)}
 <div class="pstats">${st((t.midNum??"—")+" / "+(t.midDen??"—"),"منتصف السنة (المتوقع)")}${st((t.endNum??"—")+" / "+(t.endDen??"—"),"نهاية السنة (المتوقع)")}${st(esc(d.startDate||"—"),"الشروع المتوقع")}${st(esc(t.duration||"—"),"المدة المبرمجة")}</div>
 ${sec("المخاطر المرتبطة بالمشروع",t.risks)}
 <div class="psec"><h4>ميزانية تنفيذ المشروع</h4>${(t.budgetYears||[]).length?`<div class="tbl" style="display:block"><table><thead><tr><th>البند</th><th>السنة 1</th><th>السنة 2</th><th>السنة 3</th></tr></thead><tbody>${t.budgetYears.map(b=>`<tr><td>${esc(b.label||"")}</td><td>${b.y1?pMoneyF(b.y1):"—"}</td><td>${b.y2?pMoneyF(b.y2):"—"}</td><td>${b.y3?pMoneyF(b.y3):"—"}</td></tr>`).join("")}</tbody></table></div>`:`<p>لا توجد ميزانية مفصلة لهذا المشروع</p>`}
 <div class="pstats">${st(pMoneyF(d.committed)+" درهم","الاعتمادات الملتزم بها")}${st(pMoneyF(d.disbursed)+" درهم","الاعتمادات المؤداة")}</div></div>
 ${ic2.unit||ic2.numerator?`<div class="psec"><h4>بطاقة المؤشر</h4><div class="pkv">${[["الوحدة",ic2.unit],["الدورية",ic2.freq],["البسط",ic2.numerator],["المقام",ic2.denominator],["القيمة المرجعية",ic2.refValue],["مرسل المعطيات",ic2.dataSender],["مصدر المعطيات",ic2.dataSource],["المصادق على المعطيات",ic2.dataApprover]].filter(x=>x[1]).map(([a,b])=>`<div><small>${a}</small><span>${esc(b)}</span></div>`).join("")}</div></div>`:""}
 ${d.note?sec("ملاحظات التتبع",d.note):""}${pHistHtml(d)}${d.upd?`<p class="sub" style="font-size:12px">آخر تحيين: ${fmt(d.upd.slice(0,10))}</p>`:""}
 ${pEditable()?`<div class="cfa" style="justify-content:flex-start"><button class="btn" type="button" id="pE">${ic("edit",15)}تحيين المعطيات</button><button class="btn o" type="button" id="pF">${ic("file",15)}تعديل البطاقة</button><button class="btn o danger-s" type="button" id="pD">${ic("trash",15)}حذف</button></div>`:""}`);
 $("pPr").onclick=()=>pCardPrint(d);if(pEditable()){$("pE").onclick=()=>pEdit(id);$("pF").onclick=()=>pForm(id);$("pD").onclick=()=>confirmBox(`سيُحذف المشروع رقم ${d.rt} نهائياً. هل تؤكد؟`,"حذف",()=>{PRG=PRG.filter(x=>x.id!=id);savePrg();aud("حذف مشروع من برنامج العمل",d.project);closeD();show("prog")})}}
function pEdit(id){const d=PRG.find(x=>x.id==id);if(!d||!canProg())return;const t=d.detail||{};
 const num=(n,v,l,dis)=>`<label class="fld">${l}<input type="number" name="${n}" min="0" step="any" dir="ltr" value="${v??""}" ${dis?"disabled":""}></label>`;
 openDlg(`<div class="dhd"><div><div class="dsub">مشروع رقم ${d.rt}</div><div class="ttl">تحيين معطيات المشروع</div></div><button class="btn o sm" type="button" data-close aria-label="إغلاق">${ic("x",16)}</button></div>
 <p class="sub" style="margin:0 0 10px">${esc(d.project)}</p><form id="peF" class="pform">
 <fieldset><legend>المنجز منتصف السنة</legend><div class="g2">${num("achMidNum",t.achMidNum??(t.midDen?Math.round((d.achMid||0)*t.midDen*100)/100:""),"البسط")}${num("midDen",t.midDen,"المقام",1)}</div><small class="sub">المتوقع: ${pPct(d.expMid)}</small></fieldset>
 ${d.q3?`<fieldset><legend>المنجز ${esc(d.q3.lab||"")}</legend><div class="g2">${num("q3Num",d.q3.num,"البسط")}${num("q3Den",d.q3.den,"المقام",1)}</div></fieldset>`:""}<fieldset><legend>المنجز نهاية السنة</legend><div class="g2">${num("achEndNum",t.achEndNum,"البسط")}${num("endDen",t.endDen,"المقام",1)}</div><small class="sub">المتوقع: ${pPct(d.expEnd)}</small></fieldset>
 <fieldset><legend>الاعتمادات (درهم)</legend><div class="g3">${num("budget",d.budget,"المرصودة")}${num("committed",d.committed,"الملتزم بها")}${num("disbursed",d.disbursed,"المؤداة")}</div></fieldset>
 <label class="fld full">ملاحظات التتبع<textarea name="note" rows="3">${esc(d.note||"")}</textarea></label>
 <div class="cfa"><button class="btn" type="submit">${ic("save",15)}حفظ التعديلات</button><button class="btn o" type="button" data-close>إلغاء</button></div></form>`);
 $("peF").onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target)),n=v=>v===""||v==null?null:Math.max(0,+v);
  pCommit([{d,apply:()=>{const t=d.detail||(d.detail={});t.achMidNum=n(f.achMidNum)??0;if(d.q3&&f.q3Num){d.q3.num=n(f.q3Num)??0;d.q3.den=n(f.q3Den)??d.q3.den}t.achEndNum=n(f.achEndNum);if(!(t.midDen>0))d.achMid=0;
  d.budget=n(f.budget)??0;d.committed=n(f.committed)??0;d.disbursed=n(f.disbursed)??0;d.note=f.note.trim();d.upd=now()}}],()=>{aud("تحيين مشروع ببرنامج العمل","رقم "+d.rt);toast("تم حفظ التحيين");closeD();show("prog")})}}
function pForm(id){if(!canProg())return;const d=id?PRG.find(x=>x.id==id):null,t=(d&&d.detail)||{},ax=(PREF[0]&&PREF[0].axes)||[];
 const f=(n,l,v,o)=>`<label class="fld ${o&&o.full?"full":""}">${l}<input name="${n}" value="${esc(v??"")}" ${o&&o.num?'type="number" step="any" min="0" dir="ltr"':""} ${o&&o.req?"required":""} ${o&&o.list?`list="${o.list}"`:""}></label>`;
 const ta=(n,l,v)=>`<label class="fld full">${l}<textarea name="${n}" rows="2">${esc(v||"")}</textarea></label>`;
 openDlg(`<div class="dhd"><div><div class="ttl">${d?"تعديل بطاقة المشروع رقم "+d.rt:"إضافة مشروع لبرنامج عمل المديرية"}</div></div><button class="btn o sm" type="button" data-close aria-label="إغلاق">${ic("x",16)}</button></div>
 <form id="pfF" class="pform"><div class="g2">${f("rt","رقم المشروع",d?d.rt:Math.max(0,...PRG.map(x=>x.rt||0))+1,{num:1,req:1})}<label class="fld">الوحدة المكلفة<input name="dept" list="pdl" value="${esc(d?d.dept||"":"")}"><datalist id="pdl">${pDepts().map(x=>`<option>${esc(x)}</option>`).join("")}</datalist></label></div>
 ${f("project","اسم المشروع",d&&d.project,{full:1,req:1})}${f("indicator","مؤشر الأداء",d&&d.indicator,{full:1})}
 <fieldset><legend>المحور الاستراتيجي</legend><div class="seg" id="pAxM" style="margin-bottom:8px"><button type="button" data-m="ex" class="on">محور موجود</button><button type="button" data-m="new">محور جديد</button></div>
 <select name="axisEx" id="pAxEx" aria-label="محور موجود"><option value="">— اختر المحور —</option>${[...new Set(ax.map(a=>a.text).concat(PRG.map(x=>(x.detail||{}).axis)).filter(Boolean))].map(a=>`<option ${a==t.axis?"selected":""}>${esc(a)}</option>`).join("")}</select>
 <input name="axisNew" id="pAxNew" placeholder="اكتب اسم المحور الجديد" hidden></fieldset>
 ${f("program","البرنامج",t.program,{full:1})}${ta("operations","توصيف العمليات",t.operations)}
 <div class="g2">${f("lead","رئيس المشروع",t.lead)}${f("startDate","الشروع المتوقع",d&&d.startDate)}</div>
 <label class="fld full">صنف الميزانية<select name="support"><option value="">— غير ميزانياتي —</option>${P_BT.map(([,x])=>`<option ${d&&String(d.support||"").trim()==x?"selected":""}>${x}</option>`).join("")}${d&&d.support&&d.support!="---"&&!P_BT.some(([,x])=>x==String(d.support).trim())?`<option selected>${esc(d.support)}</option>`:""}</select></label>
 <div class="g2">${f("duration","المدة المبرمجة",t.duration)}${f("budget","الاعتمادات المرصودة (درهم)",d?d.budget:0,{num:1})}</div>
 <fieldset><legend>القيم المتوقعة</legend><div class="g2">${f("expMidN","منتصف السنة: البسط",t.midNum,{num:1})}${f("midDen","منتصف السنة: المقام",t.midDen,{num:1})}${f("endNum","نهاية السنة: البسط",t.endNum,{num:1})}${f("endDen","نهاية السنة: المقام",t.endDen,{num:1})}</div></fieldset>
 ${ta("risks","المخاطر المرتبطة بالمشروع",t.risks)}
 <div class="cfa"><button class="btn" type="submit">${ic("save",15)}حفظ</button><button class="btn o" type="button" data-close>إلغاء</button></div></form>`);
 let axM="ex";$("pAxM").querySelectorAll("button").forEach(b=>b.onclick=()=>{axM=b.dataset.m;$("pAxM").querySelectorAll("button").forEach(z=>z.classList.toggle("on",z==b));$("pAxEx").hidden=axM!="ex";$("pAxNew").hidden=axM=="ex";(axM=="ex"?$("pAxEx"):$("pAxNew")).focus()});
 $("pfF").onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target)),n=x=>x===""?null:+x;const rt=+v.rt;v.axis=axM=="ex"?v.axisEx:v.axisNew;if(axM=="new"&&!v.axis.trim())return toast("المرجو كتابة اسم المحور الجديد");
  if(PRG.some(x=>x.rt==rt&&(!d||x.id!=d.id)))return toast("رقم المشروع مكرر");
  const x=d||{id:"p"+Date.now().toString(36),achMid:0,committed:0,disbursed:0,detail:{}};
  const apply=()=>{const T=x.detail||(x.detail={});Object.assign(x,{rt,project:v.project.trim(),indicator:v.indicator.trim(),dept:v.dept.trim(),startDate:v.startDate.trim(),budget:n(v.budget)||0,support:v.support||""});
  Object.assign(T,{axis:v.axis.trim(),program:v.program.trim(),operations:v.operations.trim(),lead:v.lead.trim(),duration:v.duration.trim(),risks:v.risks.trim(),midNum:n(v.expMidN),midDen:n(v.midDen),endNum:n(v.endNum),endDen:n(v.endDen)});
  x.expMid=T.midDen>0&&T.midNum!=null?T.midNum/T.midDen:(x.expMid||0);x.expEnd=T.endDen>0&&T.endNum!=null?T.endNum/T.endDen:(x.expEnd||0);
  x.upd=now()};
  if(!d){apply();pRecompute(x);x.hist=[{at:now(),by:ME.name,ch:[["إنشاء المشروع","",x.project]]}];PRG.push(x)}
  pCommit(d?[{d:x,apply}]:[],()=>{aud(d?"تعديل بطاقة مشروع ببرنامج العمل":"إضافة مشروع لبرنامج العمل",x.project);toast("تم الحفظ");closeD();show("prog")})}}
function pExcel(L){if(!window.XLSX)return toast("تعذر إنشاء ملف Excel");const rows=L.map(d=>({"ر.ت":d.rt,"المشروع":d.project,"الوحدة":d.dept||"","مؤشر الأداء":d.indicator||"","المحور":(d.detail||{}).axis||"","الشروع المتوقع":d.startDate||"","المتوقع منتصف السنة":pPct(d.expMid),"المنجز منتصف السنة":pPct(d.achMid),"المنجز إلى غاية آخر تحيين":d.q3?pPct(d.q3.pct):"","المتوقع نهاية السنة":pPct(d.expEnd),"وضعية الإنجاز":PST[d.status],"الاعتمادات المرصودة":+d.budget||0,"الملتزم بها":+d.committed||0,"المؤداة":+d.disbursed||0,"الوضعية المالية":PBST[d.budgetStatus||"none"],"ملاحظات":d.note||""}));
 const wb=XLSX.utils.book_new(),ws=XLSX.utils.json_to_sheet(rows);ws["!cols"]=[6,60,20,50,40,14,12,12,12,14,16,16,16,16,40].map(w=>({wch:w}));ws["!views"]=[{RTL:true}];wb.Workbook={Views:[{RTL:true}]};XLSX.utils.book_append_sheet(wb,ws,"برنامج العمل");
 saveBlob(new Blob([XLSX.write(wb,{bookType:"xlsx",type:"array"})],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}),"برنامج_عمل_المديرية_"+today+".xlsx")}
function pPrint(L){const k=pKpis(L),bc={green:0,yellow:0,red:0,none:0};L.forEach(d=>bc[d.budgetStatus||"none"]++);
 const box=(v,l)=>`<div class="kb"><b>${v}</b><small>${l}</small></div>`,leg=A=>A.map(([v,c,t])=>`<div><i style="background:${c}"></i>${t}: <b>${v}</b> (${pPct(v/(L.length||1))})</div>`).join("");
 const sA=[[k.g,PCOL.green,PST.green],[k.y,PCOL.yellow,PST.yellow],[k.r,PCOL.red,PST.red]],bA=["green","yellow","red","none"].map(x=>[bc[x],PCOL[x],PBST[x]]);
 const bar=(l,v,mx,sub,g)=>`<div class="br"><div><span>${l}</span><b>${sub}</b></div><p><em style="width:${mx?v*100/mx:0}%"></em>${g!=null?`<em class="g" style="width:${mx?g*100/mx:0}%"></em>`:""}</p></div>`;
 const grp=f=>{const m=new Map();L.forEach(d=>{const x=f(d);if(!m.has(x))m.set(x,{n:0,g:0,b:0,c:0,p:0});const o=m.get(x);o.n++;if(d.status=="green")o.g++;o.b+=+d.budget||0;o.c+=+d.committed||0;o.p+=+d.disbursed||0});return [...m].sort((a,b)=>b[1].n-a[1].n)};
 const U=grp(d=>d.dept||"غير محدد"),A=grp(pAxis),mu=Math.max(1,...U.map(x=>x[1].n)),ma=Math.max(1,...A.map(x=>x[1].n));
 const BT=P_BT.map(([key,t])=>{const X=L.filter(d=>pBType(d).includes(key));return [t,X.length,X.reduce((s,d)=>s+(+d.budget||0),0),X.reduce((s,d)=>s+(+d.committed||0),0),X.reduce((s,d)=>s+(+d.disbursed||0),0)]}).filter(r=>r[1]);
 const F=pResultsFilter,fl=[F.axis&&"المحور: "+pAxLab(F.axis),F.st&&"الوضعية: "+PST[F.st],F.bt&&(P_BT.find(x=>x[0]==F.bt)||[])[1],F.cr&&(P_CR_F.find(x=>x[0]==F.cr)||[])[1],F.unit&&"الوحدة: "+F.unit,F.q&&"بحث: "+F.q].filter(Boolean);
 printDoc("لوحة قيادة مديرية الشؤون الإسلامية",`<style>.kp{display:flex;gap:8px;margin:10px 0}.kb{flex:1;border:1px solid #bbb;border-radius:6px;padding:8px;text-align:center}.kb b{display:block;font-size:16px}.kb small{color:#555;font-size:11px}
 .ch{display:flex;gap:14px;margin:10px 0}.ch section{flex:1;border:1px solid #bbb;border-radius:6px;padding:10px;display:flex;align-items:center;gap:14px}.ch h3{font-size:13px;margin:0 0 6px}.lg div{font-size:11.5px;margin:3px 0}.lg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-left:5px}
 .br{margin:5px 0;font-size:11.5px;break-inside:avoid}.br>div{display:flex;justify-content:space-between}.br p{position:relative;height:8px;background:#e6e6e6;border-radius:4px;margin:2px 0 0;overflow:hidden}.br em{position:absolute;top:0;bottom:0;right:0;background:#9fb4c8}.br em.g{background:#2E9D7A}.cols{display:flex;gap:18px}.cols>div{flex:1}</style>
 <div class="s">برنامج عمل المديرية — ${L.length} مشروعاً${fl.length?" · التصفية: "+esc(fl.join(" · ")):""}</div>
 <style>${[...document.styleSheets].map(x=>{try{return [...x.cssRules].map(r=>r.cssText).join("")}catch(e){return ""}}).join("")}
 @page{size:A4 landscape;margin:0 0 9mm 0;@bottom-center{content:"الصفحة " counter(page) " من " counter(pages);font-size:10px;color:#5b6b80;font-family:Arial,sans-serif}}html{zoom:.72!important}body{background:#fff!important;padding:8mm 12mm!important;margin:0!important}
 .lh{margin-bottom:2px!important}.lhc img{height:84px!important}h1{margin:-6px 0 2px!important;font-size:19px!important}.s{margin-bottom:8px!important}
 .cw{width:100%;border-collapse:separate;border-spacing:12px 0;margin:0 -12px;width:calc(100% + 24px)}.cw>tbody>tr>td{width:50%;vertical-align:top;border:0!important;padding:0!important;height:1px}.cw>tbody>tr>td>.panel{height:100%;box-sizing:border-box;margin:0!important}
 .dash2 *,.cw *{animation:none!important;transition:none!important}.panel{opacity:1!important;transform:none!important;cursor:default!important}
 .pt{break-inside:avoid;margin-top:10px;border:1px solid var(--line,#dfe5ee);border-radius:16px;padding:12px 16px;background:#fff}.pt h3{display:flex;align-items:center;gap:8px;font-size:15px;margin:0 0 8px}
 .pt table{width:100%;border-collapse:separate!important;border-spacing:0 5px;font-size:13px!important}.pt th{background:none!important;border:0!important;color:#5b6b80;font-weight:600;font-size:12px;padding:2px 10px!important;text-align:right}
 .pt td{border:0!important;background:#eef3f9;padding:8px 10px!important}.pt td:first-child{border-radius:0 10px 10px 0;font-weight:700}.pt td:last-child{border-radius:10px 0 0 10px}
 .pt .mb{display:flex;align-items:center;gap:8px}.pt .mb i{flex:1;height:7px;border-radius:4px;background:#dbe4ef;overflow:hidden;display:block;min-width:60px}.pt .mb i em{display:block;height:100%;border-radius:4px}.pt .mb b{min-width:44px;font-size:12.5px}
 .pt2{display:flex;gap:12px}.pt2>.pt{flex:1}.pt .urows [data-dp]{cursor:default}.pt .urows{display:grid;grid-template-columns:1fr 1fr;gap:6px 18px}</style>
 <table class="cw"><tr>${[...((($("prDash")||{}).querySelector?.(".dash2")||{}).children||[])].map(x=>`<td>${x.outerHTML}</td>`).join("")}</tr></table>
 ${(()=>{const mb=(v,c)=>`<div class="mb"><b>${pPct(v)}</b><i><em style="width:${Math.min(100,Math.max(0,v*100))}%;background:${c}"></em></i></div>`;
 const bt=BT.length?`<div class="pt"><h3>${ic("base",16)}الاعتمادات حسب صنف الميزانية</h3><table><tr><th>صنف الميزانية</th><th>المشاريع</th><th>المرصودة (درهم)</th><th>الملتزم بها</th><th>المؤداة</th></tr>${BT.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td>${pMoneyF(r[2])}</td><td>${pMoneyF(r[3])} (${pPct(r[2]?r[3]/r[2]:0)})</td><td>${pMoneyF(r[4])} (${pPct(r[2]?r[4]/r[2]:0)})</td></tr>`).join("")}</table></div>`:"";
 const un=U.length?`<div class="pt"><h3>${ic("building",16)}الإنجاز حسب الوحدة الإدارية</h3><table><tr><th>الوحدة</th><th>المشاريع</th><th>بلغت الهدف</th><th>نسبة بلوغ الهدف</th><th>المرصودة (درهم)</th><th>نسبة الالتزام</th><th>نسبة الأداء</th></tr>${U.map(([u,o])=>`<tr><td>${esc(u)}</td><td>${o.n}</td><td>${o.g}</td><td>${mb(o.n?o.g/o.n:0,PCOL.green)}</td><td>${pMoneyF(o.b)}</td><td>${mb(o.b?o.c/o.b:0,"#3b82c4")}</td><td>${mb(o.b?o.p/o.b:0,"#2E9D7A")}</td></tr>`).join("")}</table></div>`:"";
 const R=L.filter(d=>(d.status||"red")=="red"),RU=[...R.reduce((m,d)=>{const u=d.dept||"غير محدد";m.set(u,[...(m.get(u)||[]),d]);return m},new Map())].sort((a,b)=>b[1].length-a[1].length);
 const st=RU.length?`<div class="pt"><h3>${ic("alert",16)}المشاريع العالقة (لم تنجز شيئاً) — ${R.length} من ${L.length}</h3><table><tr><th>الرقم</th><th>المشروع</th><th>الوحدة</th><th>تاريخ الشروع</th><th>المتوقع</th><th>المنجز</th><th>الفارق</th><th>المرصودة (درهم)</th><th>الملتزم بها</th><th>المؤداة</th></tr>${R.slice().sort((a,b)=>(+a.rt||1e9)-(+b.rt||1e9)).map(d=>{const e=+d.expMid||0,a=Math.max(d.q3&&d.q3.pct!=null?d.q3.pct:0,d.achMid||0),b=+d.budget||0;return `<tr><td>${esc(String(d.rt||"—"))}</td><td>${esc(d.project||"")}</td><td>${esc(d.dept||"غير محدد")}</td><td>${esc(d.startDate||"—")}</td><td>${pPct(e)}</td><td>${pPct(a)}</td><td style="color:${PCOL.red};font-weight:700">${a-e<0?pPct(a-e):"—"}</td><td>${pMoneyF(b)}</td><td>${pMoneyF(+d.committed||0)} (${pPct(b?(+d.committed||0)/b:0)})</td><td>${pMoneyF(+d.disbursed||0)} (${pPct(b?(+d.disbursed||0)/b:0)})</td></tr>`}).join("")}</table></div>`:"";
 const NC=L.filter(d=>+d.budget>0&&!(+d.committed>0)).sort((a,b)=>(+a.rt||1e9)-(+b.rt||1e9));
 const nc=NC.length?`<div class="pt"><h3>${ic("base",16)}مشاريع لم يُشرع بعد في الالتزام باعتماداتها — ${NC.length} من ${L.length}</h3><table><tr><th>الرقم</th><th>المشروع</th><th>الوحدة</th><th>صنف الميزانية</th><th>تاريخ الشروع المتوقع</th><th>المرصودة (درهم)</th><th>وضعية الإنجاز</th></tr>${NC.map(d=>`<tr><td>${esc(String(d.rt||"—"))}</td><td>${esc(d.project||"")}</td><td>${esc(d.dept||"غير محدد")}</td><td>${esc(pBType(d).map(k=>(P_BT.find(x=>x[0]==k)||[])[1]).filter(Boolean).join("، ")||"—")}</td><td>${esc(d.startDate||"—")}</td><td>${pMoneyF(+d.budget||0)}</td><td style="color:${PCOL[d.status||"red"]};font-weight:700">${PST[d.status||"red"]}</td></tr>`).join("")}</table></div>`:"";
 const ud=`<div class="pt"><h3 style="justify-content:space-between">${ic("building",16)}<span style="flex:1">وضعية الإنجاز حسب الوحدات</span><span class="ppills" style="margin:0">${["green","yellow","red"].map(x=>`<span class="ppl" style="--c:${PCOL[x]}">${PST[x]}</span>`).join("")}</span></h3><div class="urows">${pDeptRows(L)}</div></div>`;
 return bt+ud+(st?`<table class="rp" style="width:100%;border-collapse:collapse;border:0"><thead><tr><td style="height:9mm;border:0;padding:0;background:none"></td></tr></thead><tbody><tr><td style="border:0;padding:0;background:none">${st.replace('class="pt"','class="pt" style="margin-top:0"')}${nc}</td></tr></tbody></table>`:nc)})()}
 `,{land:1})}
/* ---------- مشروع المديرية ---------- */
const PBT=["الحسابات الخصوصية للأوقاف العامة","الميزانية الرئيسية للأوقاف العامة","الميزانية العامة للدولة"],PBY=["2025","2026","2027","2028"];
let pdF={q:"",axis:"",bt:"",yr:""};
const pdTot=p=>(p.budgets||[]).reduce((s,b)=>s+(+b.amount||0),0);
const pdCode=p=>String(p.code||pAxCode(p.axis)||"");
function pdirV(){const btn=`<span class="hbtns">${canProg()?`<button class="btn" type="button" id="dAddP">${ic("add",16)}إضافة محور لمشروع المديرية</button>`:""}${PDIR.length?`<button class="btn o" type="button" id="pdPrA">${ic("print",16)}طباعة</button>`:""}</span>`;
 $("main").innerHTML=head("مشروع المديرية","المحاور والمؤشرات المدرجة بمشروع المديرية وميزانيتها",btn);
 $("dAddP")&&($("dAddP").onclick=()=>pdForm());
 if(!PDIR.length){$("main").insertAdjacentHTML("beforeend",`<div class="panel empty" style="text-align:center;padding:40px">لم تتم بعد إضافة أي محور لمشروع المديرية.</div>`);return}
 const F=pdF,yrs=[...new Set(PDIR.flatMap(p=>(p.budgets||[]).map(b=>b.year)).filter(Boolean))].sort();
 $("main").insertAdjacentHTML("beforeend",`<div id="pdDash"></div><section class="panel prl"><div class="prl-h"><h3>المحاور <span class="cntb" id="pdN"></span></h3><button type="button" class="btn o sm" id="pdClr">إلغاء التصفية</button></div>
 <div class="tools p-result-filters"><input id="pdQ" type="search" placeholder="ابحث في المحاور والمؤشرات" value="${esc(F.q)}" aria-label="بحث"><div class="axc" id="pdAx"></div>
 <select id="pdBt" aria-label="نوع الميزانية">${pOption("","جميع أنواع الميزانية",F.bt)}${PBT.map(t=>pOption(t,t,F.bt)).join("")}</select>
 <select id="pdYr" aria-label="السنة">${pOption("","جميع السنوات",F.yr)}${yrs.map(y=>pOption(y,y,F.yr)).join("")}</select></div><div id="pdRes"></div></section>`);
 const list=()=>{const q=nz(F.q).trim();return PDIR.filter(p=>(!F.axis||p.axis==F.axis)&&(!F.bt||(p.budgets||[]).some(b=>b.type==F.bt))&&(!F.yr||(p.budgets||[]).some(b=>b.year==F.yr))&&(!q||nz([pdCode(p),p.axis,p.indicator,p.target].join(" ")).includes(q))).sort((a,b)=>(+pdCode(a)||999)-(+pdCode(b)||999))};
 const render=()=>{const L=list(),B=L.length?L:PDIR;$("pdN").textContent=L.length+" / "+PDIR.length;
  const tot=B.reduce((s,p)=>s+pdTot(p),0),byT=PBT.map(t=>[t,B.reduce((s,p)=>s+(p.budgets||[]).filter(b=>b.type==t&&(!F.yr||b.year==F.yr)).reduce((a,b)=>a+(+b.amount||0),0),0)]),byY=yrs.map(y=>[y,B.reduce((s,p)=>s+(p.budgets||[]).filter(b=>b.year==y&&(!F.bt||b.type==F.bt)).reduce((a,b)=>a+(+b.amount||0),0),0)]);
  const nAx=new Set(B.map(p=>p.axis)).size,nInd=B.filter(p=>p.indicator).length,nB=B.filter(p=>pdTot(p)>0).length;
  const avg=k=>{const X=B.filter(p=>+p[k+"Den"]>0);return X.length?X.reduce((s,p)=>s+p[k+"Num"]/p[k+"Den"],0)/X.length:null};
  const row=(l,v,mx,c)=>`<div class="pgr"><div><span>${esc(l)}</span><b>${tot?pPct(v/tot):"—"}</b></div><div class="pbar"><i style="width:${mx?v*100/mx:0}%;background:${c}"></i></div><small>${pMoneyF(v)} درهم</small></div>`;
  const C=["var(--p-500)","#2E9D7A","#D9A21B","#D64545"],mT=Math.max(1,...byT.map(x=>x[1])),mY=Math.max(1,...byY.map(x=>x[1]));
  $("pdDash").innerHTML=`<div class="dash">
   <section class="panel dcard2 dn"><h3>محاور مشروع المديرية</h3><div class="pdk">${[[nAx,"محوراً"],[nInd,"مؤشراً"],[nB,"محوراً بميزانية"]].map(([v,l])=>`<div><b>${v}</b><small>${l}</small></div>`).join("")}</div>
    <div class="pdk2">${[["المتوقع منتصف السنة",avg("mid")],["المتوقع نهاية السنة",avg("end")]].map(([l,v])=>`<div class="pgr"><div><span>${l} (المعدل)</span><b>${v==null?"—":pPct(v)}</b></div><div class="pbar"><i style="width:${Math.min(100,(v||0)*100)}%;background:var(--p-500)"></i></div></div>`).join("")}</div></section>
   <section class="panel dcard2 hk"><h3>الميزانية الإجمالية</h3><div class="hero-n">${pMoneyF(tot)}<small> درهم</small></div><small class="sub">${nB} محوراً ممولاً</small></section>
   <section class="panel dcard2 hk pdbt"><h3>الميزانية حسب النوع</h3>${byT.filter(x=>x[1]).map((x,i)=>row(x[0],x[1],mT,C[i%4])).join("")||'<small class="sub">—</small>'}</section>
   ${byY.length?`<section class="panel dwide"><h3>الميزانية حسب السنة</h3><div class="urows">${byY.map(([y,v])=>`<div class="urow"><div class="uhd"><span>${esc(y)}</span><b>${pMoneyF(v)}<small> درهم · ${tot?pPct(v/tot):"—"}</small></b></div><div class="utrack"><div class="ufill" style="width:${v*100/mY}%"><i style="flex:1;background:var(--p-500)"></i></div></div></div>`).join("")}</div></section>`:""}</div>`;
  $("pdRes").innerHTML=L.length?`<div class="prg">${L.map(pdCard).join("")}</div>`:'<div class="empty">لا توجد محاور تطابق التصفية المحددة.</div>';
  $("pdRes").querySelectorAll("[data-di]").forEach(c=>{c.onclick=()=>pdOpen(c.dataset.di);c.onkeydown=e=>{if(e.key=="Enter")pdOpen(c.dataset.di)}})};
 pAxCombo("pdAx",[...new Set(PDIR.map(p=>p.axis))],F.axis,a=>{F.axis=a;render()});
 $("pdQ").oninput=()=>{F.q=$("pdQ").value;render()};$("pdBt").onchange=()=>{F.bt=$("pdBt").value;render()};$("pdYr").onchange=()=>{F.yr=$("pdYr").value;render()};
 $("pdClr").onclick=()=>{pdF={q:"",axis:"",bt:"",yr:""};pdirV();afterRender("pdir")};$("pdPrA").onclick=()=>pdPrint(list());
 render()}
function pdCard(p){const t=pdTot(p),m=p.midDen>0?p.midNum/p.midDen:null,e=p.endDen>0?p.endNum/p.endDen:null,c=pdCode(p);
 const bar=(l,v,col)=>`<div><span>${l}</span><i><em style="width:${Math.max(0,Math.min(100,(v||0)*100))}%;background:${col}"></em></i><b>${v==null?"—":pPct(v)}</b></div>`;
 return `<article class="prc pdc" data-di="${esc(p.id)}" tabindex="0" role="button">
 <div class="prc-h"><span class="prt">${esc(c||"—")}</span><div class="prc-tt"><b class="prc-t">${esc(p.axis)}</b>${p.indicator?`<small class="prc-i">${esc(p.indicator)}</small>`:""}</div></div>
 <div class="prc-s">${p.target?`<span class="prc-bs pt">المستهدف: ${esc(p.target)}${p.year?" · "+esc(p.year):""}</span>`:""}${t?`<span class="prc-bs ok">ميزانية: ${pMoneyF(t)} درهم</span>`:`<span class="prc-bs nb">بدون ميزانية</span>`}</div>
 <div class="prc-b">${bar("منتصف السنة",m,"var(--p-500)")}${bar("نهاية السنة",e,"#2E9D7A")}</div>
 <div class="prc-f"><span>${[...new Set((p.budgets||[]).map(b=>b.type))].map(esc).join(" · ")||"—"}</span>${p.upd?`<small>آخر تحيين ${fmt(String(p.upd).slice(0,10))}</small>`:""}</div></article>`}
function pdPrint(L){const tot=L.reduce((s,p)=>s+pdTot(p),0);
 printDoc("مشروع المديرية",`<div class="s">${L.length} محوراً · الميزانية الإجمالية ${pMoneyF(tot)} درهم</div><table><tr><th>رقم المحور</th><th>المحور</th><th>المؤشر</th><th>المستهدف</th><th>السنة</th><th>منتصف السنة</th><th>نهاية السنة</th><th>الميزانية (درهم)</th><th>تفاصيل الميزانية</th></tr>${L.map(p=>`<tr><td>${esc(pdCode(p))}</td><td>${esc(p.axis)}</td><td>${esc(p.indicator||"")}</td><td>${esc(p.target||"")}</td><td>${esc(p.year||"")}</td><td>${p.midDen?pPct(p.midNum/p.midDen):"—"}</td><td>${p.endDen?pPct(p.endNum/p.endDen):"—"}</td><td>${pMoneyF(pdTot(p))}</td><td>${(p.budgets||[]).map(b=>esc(b.type)+" "+esc(b.year||"")+": "+pMoneyF(b.amount)).join("<br>")}</td></tr>`).join("")}</table>`,{land:1})}
function pdHit(axis){const db=(PREF[0]&&PREF[0].db)||[];return db.find(x=>x.axis==axis)}
function pdOpen(id){const p=PDIR.find(x=>x.id==id);if(!p)return;const h=pdHit(p.axis)||{};const agg={};(p.budgets||[]).forEach(b=>agg[b.type]=(agg[b.type]||0)+(+b.amount||0));
 const row=(a,b)=>b?`<div><small>${a}</small><span>${esc(String(b))}</span></div>`:"";
 openDlg(`<div class="dhd"><div><div class="dsub">مشروع المديرية${p.code?" · محور "+esc(p.code):""}</div><div class="ttl">${esc(p.axis)}</div></div><button class="btn o sm" type="button" data-close aria-label="إغلاق">${ic("x",16)}</button></div>
 <div class="pkv">${row("التوجه بخارطة الطريق",h.ori)}${row("الهدف أو الرافعة",h.obj)}${row("المؤشر المعتمد",p.indicator)}${row("طريقة الاحتساب",h.method)}${row("القيمة المستهدفة",p.target)}${row("سنة القيمة المستهدفة",p.year)}${row("المتوقع منتصف السنة",p.midDen?pPct(p.midNum/p.midDen)+" ("+p.midNum+"/"+p.midDen+")":"")}${row("المتوقع نهاية السنة",p.endDen?pPct(p.endNum/p.endDen)+" ("+p.endNum+"/"+p.endDen+")":"")}${row("ملاحظات",p.note)}</div>
 ${(p.budgets||[]).length?`<div class="psec"><h4>الميزانية</h4><div class="tbl" style="display:block"><table><thead><tr><th>نوع الميزانية</th><th>السنة</th><th>المبلغ (درهم)</th></tr></thead><tbody>${p.budgets.map(b=>`<tr><td>${esc(b.type)}</td><td>${esc(b.year||"")}</td><td>${pMoneyF(b.amount)}</td></tr>`).join("")}</tbody></table></div><div class="pkv">${Object.entries(agg).map(([k,v])=>row(k,pMoneyF(v)+" درهم")).join("")}</div></div>`:""}
 ${canProg()?`<div class="cfa" style="justify-content:flex-start"><button class="btn" type="button" id="pdE">${ic("edit",15)}تعديل</button><button class="btn o danger-s" type="button" id="pdD">${ic("trash",15)}حذف</button></div>`:""}`);
 if(canProg()){$("pdE").onclick=()=>pdForm(id);$("pdD").onclick=()=>confirmBox("سيُحذف هذا المحور من مشروع المديرية نهائياً. هل تؤكد؟","حذف",()=>{PDIR=PDIR.filter(x=>x.id!=id);savePdir();aud("حذف محور من مشروع المديرية",p.axis);closeD();pdirV()})}}
function pdForm(id){if(!canProg())return;const p=id?PDIR.find(x=>x.id==id):null,db=(PREF[0]&&PREF[0].db)||[];const axes=[...new Map(db.map(x=>[x.axis,x.axisCode])).entries()];
 const bl=b=>`<div class="pbl"><select name="bt">${PBT.map(t=>`<option ${b&&b.type==t?"selected":""}>${t}</option>`).join("")}</select><select name="by">${PBY.map(y=>`<option ${b&&b.year==y?"selected":""}>${y}</option>`).join("")}</select><input name="ba" type="number" min="0" step="any" dir="ltr" placeholder="المبلغ" value="${b?b.amount:""}"><button class="btn o sm ico" type="button" data-rm aria-label="حذف">${ic("x",14)}</button></div>`;
 openDlg(`<div class="dhd"><div><div class="ttl">${p?"تعديل محور بمشروع المديرية":"إضافة محور لمشروع المديرية"}</div></div><button class="btn o sm" type="button" data-close aria-label="إغلاق">${ic("x",16)}</button></div>
 <form id="pdF" class="pform"><label class="fld full">المحور الاستراتيجي<input name="axis" list="pdal" required value="${esc(p?p.axis:"")}"><datalist id="pdal">${axes.map(([a,c])=>`<option value="${esc(a)}">محور ${esc(c||"")}</option>`).join("")}</datalist></label>
 <label class="fld full">المؤشر المعتمد بخارطة الطريق<input name="indicator" list="pdil" value="${esc(p?p.indicator:"")}"><datalist id="pdil"></datalist></label>
 <div class="g2"><label class="fld">القيمة المستهدفة<input name="target" value="${esc(p?p.target:"")}"></label><label class="fld">سنة القيمة المستهدفة<input name="year" dir="ltr" value="${esc(p?p.year:"")}"></label></div>
 <fieldset><legend>المتوقع</legend><div class="g2">${[["midNum","منتصف السنة: البسط"],["midDen","منتصف السنة: المقام"],["endNum","نهاية السنة: البسط"],["endDen","نهاية السنة: المقام"]].map(([n,l])=>`<label class="fld">${l}<input name="${n}" type="number" min="0" step="any" dir="ltr" value="${p&&p[n]!=null?p[n]:""}"></label>`).join("")}</div></fieldset>
 <fieldset><legend>الميزانية</legend><div id="pbls">${(p&&p.budgets||[]).map(bl).join("")}</div><button class="btn o sm" type="button" id="pbAdd">${ic("add",14)}إضافة سطر ميزانية</button><div class="pbagg" id="pbAgg"></div></fieldset>
 <label class="fld full">ملاحظات<textarea name="note" rows="2">${esc(p?p.note||"":"")}</textarea></label>
 <div id="pdPv" hidden></div><div class="cfa"><button class="btn" type="submit">${ic("save",15)}حفظ</button><button class="btn o" type="button" id="pdPvB">${ic("file",15)}معاينة</button><button class="btn o" type="button" data-close>إلغاء</button></div></form>`);
 const F=$("pdF"),fillInd=()=>{$("pdil").innerHTML=db.filter(x=>x.axis==F.axis.value).map(x=>`<option value="${esc(x.ind)}">${esc(x.tgt||"")}</option>`).join("");const h=db.find(x=>x.axis==F.axis.value&&x.ind==F.indicator.value);if(h&&!F.target.value)F.target.value=h.tgt||""};
 F.axis.oninput=fillInd;F.indicator.oninput=fillInd;fillInd();
 const bind=()=>{$("pbls").querySelectorAll("[data-rm]").forEach(b=>b.onclick=()=>{b.parentNode.remove();pdAgg(F)});pdAgg(F)};bind();$("pbls").oninput=$("pbls").onchange=()=>pdAgg(F);$("pdPvB").onclick=()=>pdPreview(F,db);$("pbAdd").onclick=()=>{$("pbls").insertAdjacentHTML("beforeend",bl());bind()};
 F.onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(F)),n=x=>x===""?null:+x;
  const budgets=[...$("pbls").querySelectorAll(".pbl")].map(r=>({type:r.querySelector("[name=bt]").value,year:r.querySelector("[name=by]").value,amount:+r.querySelector("[name=ba]").value||0})).filter(b=>b.amount>0);
  const x=p||{id:"d"+Date.now().toString(36)};const h=db.find(y=>y.axis==v.axis.trim());
  Object.assign(x,{axis:v.axis.trim(),code:h?h.axisCode:x.code||"",indicator:v.indicator.trim(),target:v.target.trim(),year:v.year.trim(),midNum:n(v.midNum),midDen:n(v.midDen),endNum:n(v.endNum),endDen:n(v.endDen),budgets,note:v.note.trim(),upd:now()});
  if(!p)PDIR.push(x);savePdir();aud(p?"تعديل محور بمشروع المديرية":"إضافة محور لمشروع المديرية",x.axis);toast("تم الحفظ");closeD();pdirV()}}
/* ---------- استيراد معطيات برنامج العمل (الإعدادات) ---------- */
async function progImport(file){let j;try{j=JSON.parse(await file.text())}catch(e){return toast("تعذرت قراءة الملف")}
 if(!j||j.kind!="dai-suivi-prog"||!Array.isArray(j.projects))return toast("الملف ليس ملف برنامج عمل المديرية");
 confirmBox(`سيتم استيراد ${j.projects.length} مشروعاً${j.ref?" ومرجع خارطة الطريق":""}${PRG.length?`، وستُعوَّض المعطيات الحالية (${PRG.length} مشروعاً)`:""}. هل تؤكد؟`,"استيراد",()=>{
  PRG=j.projects.map(d=>({...d,id:d.id||"p"+d.rt}));savePrg();
  if(j.ref){PREF=[{id:"ref",axes:j.ref.axes||[],db:j.ref.db||[]}];savePref()}
  if(Array.isArray(j.dir)){PDIR=j.dir;savePdir()}
  aud("استيراد برنامج عمل المديرية",j.projects.length+" مشروعاً");toast("تم الاستيراد");settingsV()})}

function progUpdate(o,lab){let n=0;const miss=[];for(const [rt,v] of Object.entries(o)){const d=PRG.find(x=>x.rt==rt);if(!d){miss.push(rt);continue}
 d.q3={num:+v.num||0,den:+v.den||0,lab,at:now()};const N=x=>typeof x=="number"?x:null;if(N(v.budget)!=null)d.budget=v.budget;if(N(v.committed)!=null)d.committed=v.committed;if(N(v.disbursed)!=null)d.disbursed=v.disbursed;if(v.note)d.note=String(v.note).trim();d.upd=now();pRecompute(d);n++}
 savePrg();aud("تحيين حصيلة برنامج العمل",lab+" · "+n+" مشروعاً");return {n,miss}}

function pBud(m,projects=PRG){const T={b:"الاعتمادات المرصودة حسب المشاريع",c:"الاعتمادات الملتزم بها حسب المشاريع",p:"الاعتمادات المؤداة حسب المشاريع"}[m],key={b:"budget",c:"committed",p:"disbursed"}[m];
 let L=projects.filter(d=>(+d.budget||0)>0||(+d.committed||0)>0||(+d.disbursed||0)>0);const k=pKpis(projects),tot=L.reduce((s,d)=>s+(+d[key]||0),0);
 const draw=srt=>{const l=[...L].sort((a,b)=>srt=="rt"?a.rt-b.rt:srt=="cr"?((+a.committed||0)/(+a.budget||1))-((+b.committed||0)/(+b.budget||1)):srt=="pr"?((+a.disbursed||0)/(+a.budget||1))-((+b.disbursed||0)/(+b.budget||1)):(+b[key]||0)-(+a[key]||0));
  $("pbt").innerHTML=l.map(d=>{const b=+d.budget||0,c=+d.committed||0,p=+d.disbursed||0,v=+d[key]||0;return `<tr data-po="${d.id}"><td>${d.rt}</td><td class="pbn">${esc(d.project)}<small>${esc(d.dept||"")}</small><div class="pbar"><i style="width:${tot?Math.max(1,v/(+(L.reduce((m,x)=>Math.max(m,+x[key]||0),0))||1)*100):0}%;background:${m=="b"?"var(--p-500)":m=="c"?"var(--p-500)":"#2E9D7A"}"></i></div></td><td>${pMoneyF(b)}</td><td>${pMoneyF(c)}<small>${b?pPct(c/b):"—"}</small></td><td>${pMoneyF(p)}<small>${b?pPct(p/b):"—"}</small></td></tr>`}).join("")||'<tr><td colspan="5">لا توجد مبالغ مسجلة للمشاريع المطابقة.</td></tr>';
  $("pbt").querySelectorAll("[data-po]").forEach(r=>r.onclick=()=>{closeD();pOpen(r.dataset.po)})};
 openDlg(`<div class="dhd"><div><div class="ttl">${T}</div><div class="pbk"><span>${L.length}<small>مشروعاً مموَّلاً</small></span><span>${pMoney(k.b)}<small>المرصودة</small></span><span>${pMoney(k.c)} · ${pPct(k.cr)}<small>الملتزم بها</small></span><span>${pMoney(k.p)} · ${pPct(k.pr)}<small>المؤداة</small></span></div></div><button class="btn o sm" type="button" data-close aria-label="إغلاق">${ic("x",16)}</button></div>
 ${pBudSplit(L,key)}<div class="seg" id="pbs" style="margin:10px 0">${[["v","الأكبر مبلغاً"],["cr","الأضعف التزاماً"],["pr","الأضعف أداءً"],["rt","حسب الرقم"]].map(([v,t],i)=>`<button type="button" data-s="${v}" class="${i?"":"on"}">${t}</button>`).join("")}</div>
 <div class="pbw"><table class="pbtb"><thead><tr><th>ر.ت</th><th>المشروع</th><th>المرصودة</th><th>الملتزم بها</th><th>المؤداة</th></tr></thead><tbody id="pbt"></tbody></table></div>`);
 draw("v");$("pbs").querySelectorAll("button").forEach(b=>b.onclick=()=>{$("pbs").querySelectorAll("button").forEach(x=>x.classList.toggle("on",x==b));draw(b.dataset.s)})}

/* ---------- تنبيهات المكلف بمراقبة التدبير: تنزيل برنامج العمل ---------- */
const P_MONTHS=[["يناير",0],["جانفي",0],["فبراير",1],["فبرایر",1],["مارس",2],["أبريل",3],["ابريل",3],["إبريل",3],["ماي",4],["مايو",4],["يونيو",5],["يوليوز",6],["يوليو",6],["غشت",7],["أغسطس",7],["شتنبر",8],["سبتمبر",8],["أكتوبر",9],["اكتوبر",9],["نونبر",10],["نوفمبر",10],["دجنبر",11],["ديسمبر",11]];
function pStart(s){s=String(s||"").trim();if(!s)return null;let m=s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);if(m)return new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));
 m=s.match(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/);if(m)return new Date(Date.UTC(+m[3],+m[2]-1,+m[1]));
 const mo=P_MONTHS.find(([n])=>s.includes(n));if(!mo)return null;const y=(s.match(/(20\d{2})/)||[])[1];const dd=(s.replace(/20\d{2}/,"").match(/\b(\d{1,2})\b/)||[])[1];
 return new Date(Date.UTC(y?+y:+today.slice(0,4),mo[1],dd?+dd:1))}
const P_WIN=60;
function pAlerts(){const t0=Date.parse(today+"T00:00:00Z"),soon=[],late=[];
 PRG.forEach(d=>{const dt=pStart(d.startDate);if(!dt)return;const n=Math.round((dt-t0)/864e5);
  if(n>=0&&n<=P_WIN&&d.status!="green")soon.push({d,n});else if(n<0&&d.status=="red")late.push({d,n:-n})});
 soon.sort((a,b)=>a.n-b.n);late.sort((a,b)=>a.n-b.n);return {soon,late}}
function pBell(){const A=pAlerts(),as=agSoon().sort(agSort),n=A.soon.length+A.late.length+as.length;
 $("bell").innerHTML=ic("bell",19)+(n?`<span class="bdot">${n>99?"99+":n}</span>`:"");
 $("bell").onclick=e=>{e.stopPropagation();const p=$("npop");if(!p.hidden){p.hidden=true;return}
  const it=(x,t,c)=>`<button type="button" class="nit" data-po="${esc(x.d.id)}"><span class="ndot ${c}"></span><span><b>${esc(x.d.rt)}. ${esc(x.d.project)}</b><small>${t}${x.d.dept?" · "+esc(x.d.dept):""}</small></span></button>`;
  p.innerHTML=`<div class="nhd"><b>التنبيهات</b></div>${n?as.map(a=>`<button type="button" class="nit" data-agn="1"><span class="ndot b"></span><span><b>${esc(a.subject)}</b><small>موعد ${a.date==today?"اليوم":"غداً"} على الساعة ${esc(a.time||"")}${a.place?" · "+esc(a.place):""}</small></span></button>`).join("")+(A.soon.length?`<div class="navlbl" style="padding:6px 12px">مشاريع اقترب موعد الشروع في تنفيذها (${P_WIN} يوماً)</div>`:"")+A.soon.map(x=>it(x,"الشروع المتوقع "+(x.n==0?"اليوم":"بعد "+dN(x.n))+" ("+esc(x.d.startDate)+")","o")).join("")
   +(A.late.length?`<div class="navlbl" style="padding:6px 12px">حلّ موعد الشروع المتوقع دون إنجاز</div>`:"")+A.late.map(x=>it(x,"منذ "+dN(x.n)+" ("+esc(x.d.startDate)+")","r")).join(""):'<div class="gs-empty">لا توجد تنبيهات</div>'}`;
  p.hidden=false;p.querySelectorAll("[data-po]").forEach(b=>b.onclick=()=>{p.hidden=true;pOpen(b.dataset.po)});p.querySelectorAll("[data-agn]").forEach(b=>b.onclick=()=>{p.hidden=true;show("agenda")})}}

/* ---------- المقاييس والمبيانات ---------- */
function pRing(segs,sz,center,sub){const r=sz/2-12,c=2*Math.PI*r,tot=segs.reduce((s,x)=>s+x[0],0)||1;let off=0;const C=rpColors(),S=segs.filter(x=>x[0]>0);
 const arcs=S.map(([v,col,t])=>{const len=v/tot*c,gap=S.length>1?3:0,o=`<circle cx="${sz/2}" cy="${sz/2}" r="${r}" fill="none" stroke="${col}" stroke-width="14" stroke-dasharray="${Math.max(0,len-gap)} ${c}" stroke-dashoffset="${-off}" transform="rotate(-90 ${sz/2} ${sz/2})"><title>${t}: ${v}</title></circle>`;off+=len;return o}).join("");
 return `<svg viewBox="0 0 ${sz} ${sz}" width="${sz}" height="${sz}" role="img"><circle cx="${sz/2}" cy="${sz/2}" r="${r}" fill="none" stroke="${C.track}" stroke-width="14"/>${arcs}<text x="${sz/2}" y="${sz/2-2}" text-anchor="middle" font-size="26" font-weight="800" fill="${C.ink}">${center}</text><text x="${sz/2}" y="${sz/2+18}" text-anchor="middle" font-size="12" fill="${C.mut}">${sub}</text></svg>`}
function pAnalytics(L){const k=pKpis(L),bc={green:0,yellow:0,red:0,none:0};L.forEach(d=>bc[d.budgetStatus||"none"]++);
 const leg=A=>`<div class="dnl">${A.map(([v,col,t])=>`<div><em style="background:${col}"></em><span>${t}</span><b>${v}</b><small>${pPct(v/(L.length||1))}</small></div>`).join("")}</div>`;
 const sA=[[k.g,PCOL.green,PST.green],[k.y,PCOL.yellow,PST.yellow],[k.r,PCOL.red,PST.red]],bA=["green","yellow","red","none"].map(s=>[bc[s],PCOL[s],PBST[s]]);
 const by=new Map();L.forEach(d=>{const a=pAxis(d);if(!by.has(a))by.set(a,{n:0,g:0,b:0,c:0});const o=by.get(a);o.n++;if(d.status=="green")o.g++;o.b+=+d.budget||0;o.c+=+d.committed||0});
 const mx=Math.max(1,...[...by.values()].map(o=>o.n));
 const bars=[...by].sort((a,b)=>b[1].n-a[1].n).map(([a,o])=>`<div class="pan-r"><div><span>${esc(a)}</span><b>${o.n} <small>· ${Math.round(o.g*100/o.n)}% بلغت الهدف</small></b></div><i><em style="width:${o.n*100/mx}%"></em><em class="g" style="width:${o.g*100/mx}%"></em></i>${o.b?`<small>الاعتمادات ${pMoneyF(o.b)} درهم · الالتزام ${pPct(o.c/o.b)}</small>`:""}</div>`).join("");
 openDlg(`<div class="dhd"><div><div class="dsub">${L.length} مشروعاً</div><div class="ttl">مقاييس ومبيانات وضعية المشاريع والميزانية</div></div><button class="btn o sm" type="button" data-close aria-label="إغلاق">${ic("x",16)}</button></div>
 <div class="pstats">${[[pMoneyF(k.b)+" درهم","الاعتمادات المرصودة"],[pPct(k.cr),"نسبة الالتزام"],[pPct(k.pr),"نسبة الأداء"],[k.g+" / "+k.n,"بلغت الهدف"]].map(([v,l])=>`<div class="pst"><b>${v}</b><small>${l}</small></div>`).join("")}</div>
 <div class="pan-g"><section><h4>وضعية إنجاز المشاريع</h4><div class="dnw">${pRing(sA,150,k.n,"مشروعاً")}${leg(sA)}</div></section><section><h4>حالة الاعتمادات المرصودة</h4><div class="dnw">${pRing(bA,150,k.n,"مشروعاً")}${leg(bA)}</div></section></div>
 <div class="psec"><h4>الإنجاز حسب المحور</h4>${bars}</div>`)}

/* ---------- معاينة مشروع المديرية قبل الحفظ ---------- */
function pdRows(F,db){const v=Object.fromEntries(new FormData(F)),h=db.find(x=>x.axis==String(v.axis||"").trim())||{},pc=(a,b)=>+b>0&&a!==""?pPct(+a/+b)+" ("+a+"/"+b+")":"";
 const B=[...F.querySelectorAll(".pbl")].map(r=>({t:r.querySelector("[name=bt]").value,y:r.querySelector("[name=by]").value,a:+r.querySelector("[name=ba]").value||0})).filter(b=>b.a>0),agg={};B.forEach(b=>agg[b.t]=(agg[b.t]||0)+b.a);
 return [["رقم المحور",h.axisCode?"محور "+h.axisCode:"",0],["المحور الاستراتيجي",v.axis,1],["التوجه بخارطة الطريق",h.ori,0],["الهدف أو الرافعة أو إجراءات المواكبة",h.obj,0],["المؤشر المعتمد بخارطة الطريق",v.indicator,1],["طريقة الاحتساب",h.method,0],["القيمة المستهدفة",v.target,1],["سنة القيمة المستهدفة",v.year,1],["المتوقع منتصف السنة",pc(v.midNum,v.midDen),1],["المتوقع نهاية السنة",pc(v.endNum,v.endDen),1]]
  .concat(B.length?B.map((b,i)=>["الميزانية "+(i+1),b.t+" · "+b.y+" · "+pMoneyF(b.a)+" درهم",0]):[["الميزانية","",1]])
  .concat(Object.keys(agg).length?[["تجميع الميزانية حسب النوع",Object.entries(agg).map(([t,a])=>t+": "+pMoneyF(a)+" درهم").join(" | "),0]]:[])}
function pdAgg(F){const agg={};F.querySelectorAll(".pbl").forEach(r=>{const a=+r.querySelector("[name=ba]").value||0;if(a>0){const t=r.querySelector("[name=bt]").value;agg[t]=(agg[t]||0)+a}});
 const tot=Object.values(agg).reduce((s,a)=>s+a,0);$("pbAgg").innerHTML=tot?Object.entries(agg).map(([t,a])=>`<span>${esc(t)}: <b>${pMoneyF(a)}</b></span>`).join("")+`<span>المجموع: <b>${pMoneyF(tot)}</b> درهم</span>`:""}
function pdPreview(F,db){const R=pdRows(F,db),miss=R.filter(r=>!r[1]&&r[2]).length,box=$("pdPv");
 box.innerHTML=`<div class="pdpv"><h4>معاينة — مشروع المديرية (نموذج 1)</h4>${miss?`<p class="pdmiss">${miss} خانة إلزامية فارغة</p>`:""}<div class="pkv">${R.map(r=>`<div><small>${esc(r[0])}</small><span class="${!r[1]&&r[2]?"miss":""}">${r[1]?esc(String(r[1])):"—"}</span></div>`).join("")}</div>
 <div class="cfa" style="justify-content:flex-start"><button class="btn o sm" type="button" id="pdPr">${ic("print",14)}طباعة</button><button class="btn o sm" type="button" id="pdXl">${ic("excel",14)}Excel</button></div></div>`;box.hidden=false;
 $("pdPr").onclick=()=>printDoc("مشروع المديرية — نموذج 1",`<h1>مشروع المديرية — نموذج 1</h1><table>${R.map(r=>`<tr><th style="width:38%">${esc(r[0])}</th><td>${r[1]?esc(String(r[1])):"—"}</td></tr>`).join("")}</table>`);
 $("pdXl").onclick=()=>{if(!window.XLSX)return toast("تعذر إنشاء ملف Excel");const ws=XLSX.utils.aoa_to_sheet([["البند","القيمة"]].concat(R.map(r=>[r[0],r[1]||""])));ws["!cols"]=[{wch:40},{wch:80}];ws["!views"]=[{RTL:true}];const wb=XLSX.utils.book_new();wb.Workbook={Views:[{RTL:true}]};XLSX.utils.book_append_sheet(wb,ws,"مشروع المديرية");saveBlob(new Blob([XLSX.write(wb,{bookType:"xlsx",type:"array"})],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}),"مشروع_المديرية_"+today+".xlsx")};
 box.scrollIntoView({behavior:"smooth",block:"nearest"})}

function pBudSplit(L,key){const row=P_BT.map(([k,t])=>{const X=L.filter(d=>pBType(d).includes(k));return [t,X.length,X.reduce((s,d)=>s+(+d.budget||0),0),X.reduce((s,d)=>s+(+d[key]||0),0)]}).filter(r=>r[1]);
 const st=P_CR_F.map(([k,t])=>[t,L.filter(d=>+d.budget>0&&pBudMatch(d,k)).length]);
 return `<div class="pbsp">${row.map(r=>`<div><small>${r[0]}</small><b>${pMoneyF(key=="budget"?r[2]:r[3])} درهم</b><span>${r[1]} مشروعاً${key!="budget"&&r[2]?" · "+pPct(r[3]/r[2]):""}</span></div>`).join("")}</div>
 <div class="pbst">${st.map(([t,n])=>`<span>${t}: <b>${n}</b></span>`).join("")}</div>`}

/* ---------- سجل التحيينات والتحقق من المعطيات ---------- */
const P_HF=[["project","اسم المشروع"],["indicator","مؤشر الأداء"],["dept","الوحدة"],["startDate","الشروع المتوقع"],["support","صنف الميزانية"],["achNum","المنجز منتصف السنة (البسط)"],["q3Num","المنجز آخر تحيين (البسط)"],["achEndNum","المنجز نهاية السنة (البسط)"],["budget","الاعتمادات المرصودة"],["committed","الملتزم بها"],["disbursed","المؤداة"],["expMid","المتوقع منتصف السنة"],["expEnd","المتوقع نهاية السنة"],["note","ملاحظات التتبع"]];
function pSnap(d){const t=d.detail||{};return {project:d.project,indicator:d.indicator,dept:d.dept,startDate:d.startDate,support:d.support,achNum:t.achMidNum,q3Num:d.q3?d.q3.num:null,achEndNum:t.achEndNum,budget:d.budget,committed:d.committed,disbursed:d.disbursed,expMid:d.expMid,expEnd:d.expEnd,note:d.note}}
const pHv=(k,v)=>v==null||v===""?"—":/^(budget|committed|disbursed)$/.test(k)?pMoneyF(v):/^exp/.test(k)?pPct(v):String(v);
function pLog(d,b){const a=pSnap(d),ch=P_HF.filter(([k])=>String(b[k]??"")!==String(a[k]??"")).map(([k,l])=>[l,pHv(k,b[k]),pHv(k,a[k])]);
 if(!ch.length)return;(d.hist=d.hist||[]).unshift({at:now(),by:ME?ME.name:"",ch});d.hist=d.hist.slice(0,60)}
function pWarn(d){const t=d.detail||{},W=[],c=+d.committed||0,p=+d.disbursed||0,b=+d.budget||0;
 if(p>c)W.push("المؤداة ("+pMoneyF(p)+") تفوق الملتزم بها ("+pMoneyF(c)+")");
 if(b>0&&c>b)W.push("الملتزم بها ("+pMoneyF(c)+") تفوق المرصودة ("+pMoneyF(b)+")");else if(!b&&c>0)W.push("اعتمادات ملتزم بها دون اعتمادات مرصودة");
 if(t.midDen>0&&+t.achMidNum>t.midDen)W.push("المنجز منتصف السنة ("+t.achMidNum+") يفوق المقام ("+t.midDen+")");
 if(d.q3&&d.q3.den>0&&+d.q3.num>d.q3.den)W.push("المنجز آخر تحيين ("+d.q3.num+") يفوق المقام ("+d.q3.den+")");
 if(t.endDen>0&&+t.achEndNum>t.endDen)W.push("المنجز نهاية السنة ("+t.achEndNum+") يفوق المقام ("+t.endDen+")");return W}
function pCommit(list,after){const bk=list.map(x=>JSON.stringify(x.d)),before=list.map(x=>pSnap(x.d));
 const run=()=>list.forEach(x=>{x.apply();pRecompute(x.d)});run();
 const W=list.flatMap(x=>pWarn(x.d).map(w=>`<li><b>رقم ${esc(x.d.rt)}:</b> ${esc(w)}</li>`));
 const done=()=>{list.forEach((x,i)=>pLog(x.d,before[i]));savePrg();after()};
 if(!W.length)return done();
 list.forEach((x,i)=>{const o=JSON.parse(bk[i]);Object.keys(x.d).forEach(k=>delete x.d[k]);Object.assign(x.d,o)});
 confirmBox(`<b>تنبيه: معطيات غير منسجمة</b><ul class="pwl">${W.join("")}</ul>هل تريد الحفظ رغم ذلك؟`,"الحفظ رغم ذلك",()=>{run();done()})}
function pHistHtml(d){const H=d.hist||[];if(!H.length)return "";
 return `<details class="psec phist"><summary><h4 style="display:inline">سجل التحيينات (${H.length})</h4></summary>${H.map(h=>`<div class="phi"><div class="phh2"><b>${esc(h.by||"")}</b><small>${fmtT?fmtT(h.at):esc(h.at)}</small></div><table><tbody>${h.ch.map(c=>`<tr><td>${esc(c[0])}</td><td class="old">${esc(c[1])}</td><td>←</td><td class="new">${esc(c[2])}</td></tr>`).join("")}</tbody></table></div>`).join("")}</details>`}

/* ---------- التحيين السريع ---------- */
function pQuick(){if(!canProg())return;const L=[...PRG].sort(pSort);
 const cell=(n,v,id)=>`<input type="number" min="0" step="any" dir="ltr" name="${n}" data-q="${id}" value="${v??""}">`;
 openDlg(`<div class="dhd"><div><div class="ttl">تحيين سريع لمعطيات المشاريع</div><div class="dsub">عدّل الخانات مباشرة ثم احفظ مرة واحدة</div></div><button class="btn o sm" type="button" data-close aria-label="إغلاق">${ic("x",16)}</button></div>
 <input type="search" id="pqkS" placeholder="تصفية برقم المشروع أو اسمه أو الوحدة" style="width:100%;margin-bottom:8px">
 <div class="pqk"><table><thead><tr><th>ر.ت</th><th>المشروع</th><th>المنجز (البسط / المقام)</th><th>المرصودة</th><th>الملتزم بها</th><th>المؤداة</th></tr></thead><tbody>${L.map(d=>{const t=d.detail||{},q=!!(d.q3&&d.q3.den>0),num=q?d.q3.num:t.achMidNum,den=q?d.q3.den:t.midDen;
  return `<tr data-r="${esc(d.id)}" data-k="${esc(nz([d.rt,d.project,d.dept].join(" ")))}"><td>${esc(d.rt)}</td><td class="pqn">${esc(d.project)}<small>${esc(d.dept||"")}${q?" · "+esc(d.q3.lab||"آخر تحيين"):" · منتصف السنة"}</small></td><td><span class="pqf">${cell("num",num,d.id)}<i>/ ${den??"—"}</i></span></td><td>${cell("budget",d.budget,d.id)}</td><td>${cell("committed",d.committed,d.id)}</td><td>${cell("disbursed",d.disbursed,d.id)}</td></tr>`}).join("")}</tbody></table></div>
 <div class="cfa"><span class="sub" id="pqkN">لا تعديلات</span><button class="btn" type="button" id="pqkSave">${ic("save",15)}حفظ التعديلات</button><button class="btn o" type="button" data-close>إلغاء</button></div>`);
 const dirty=new Set(),box=$("dIn");
 box.querySelectorAll("[data-q]").forEach(i=>i.oninput=()=>{dirty.add(i.dataset.q);i.closest("tr").classList.add("dirty");$("pqkN").textContent=dirty.size+" مشروعاً معدَّلاً"});
 $("pqkS").oninput=()=>{const q=nz($("pqkS").value).trim();box.querySelectorAll("tr[data-r]").forEach(r=>r.hidden=!!q&&!r.dataset.k.includes(q))};
 $("pqkSave").onclick=()=>{if(!dirty.size)return toast("لا توجد تعديلات");const n=v=>v===""||v==null?null:Math.max(0,+v);
  const list=[...dirty].map(id=>{const d=PRG.find(x=>x.id==id),r=box.querySelector(`tr[data-r="${CSS.escape(id)}"]`),g=k=>r.querySelector(`[name=${k}]`).value;
   return {d,apply:()=>{const t=d.detail||(d.detail={});if(d.q3&&d.q3.den>0)d.q3.num=n(g("num"))??0;else t.achMidNum=n(g("num"))??0;d.budget=n(g("budget"))??0;d.committed=n(g("committed"))??0;d.disbursed=n(g("disbursed"))??0;d.upd=now()}}});
  pCommit(list,()=>{aud("تحيين سريع لبرنامج العمل",list.length+" مشروعاً");toast("تم حفظ "+list.length+" مشروعاً");closeD();show("prog")})}}

function pShareDesc(f){return [f.q&&"بحث: "+f.q,f.axis&&pAxLab(f.axis),f.unit&&"الوحدة: "+f.unit,f.st&&PST[f.st],f.bt&&(P_BT.find(x=>x[0]==f.bt)||[])[1],f.cr&&(P_CR_F.find(x=>x[0]==f.cr)||[])[1]].filter(Boolean).join(" · ")||"جميع المشاريع"}
/* ---------- طباعة بطاقة المشروع (A4 عمودي) ---------- */
const P_PCSS=`<style>.pc{font-family:Arial,sans-serif;color:#1d2b3a}.pc h1{font-size:18px;margin:6px 0 2px;text-align:right}.pc .rt{display:inline-block;background:#123F73;color:#fff;border-radius:8px;padding:2px 10px;font-weight:bold;font-size:12px}
.pc .sb{color:#5b6b7c;font-size:12px;margin-bottom:10px}.pl{display:inline-block;border-radius:20px;padding:3px 12px;font-size:12px;font-weight:bold;margin-left:6px;color:#fff}
.sg{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.st{flex:1;min-width:120px;border:1px solid #dfe6ee;border-radius:10px;padding:8px;text-align:center;background:#f6f9fc}.st b{display:block;font-size:15px;color:#123F73}.st small{font-size:10.5px;color:#5b6b7c}
.sc{border-right:4px solid #3F8FD8;background:#fbfdff;border-radius:6px;padding:6px 10px;margin:7px 0;break-inside:avoid}.sc h4{margin:0 0 3px;font-size:12px;color:#123F73}.sc p{margin:0;font-size:12px;line-height:1.6}
.bar{height:9px;background:#e6ebf1;border-radius:6px;overflow:hidden;margin-top:4px}.bar i{display:block;height:100%;border-radius:6px}.kv{display:grid;grid-template-columns:1fr 1fr;gap:4px 14px}.kv div{font-size:11.5px}.kv small{color:#5b6b7c;display:block}
.pc table{font-size:11px}.pc th{background:#eaf2fb!important;color:#123F73}</style>`;
function pCardPrint(d){const t=d.detail||{},ic2=t.indicatorCard||{},bs=d.budgetStatus||"none",B=+d.budget||0;
 const st=(v,l)=>`<div class="st"><b>${v}</b><small>${l}</small></div>`,sc=(h,v)=>v?`<div class="sc"><h4>${h}</h4><p>${esc(String(v)).replace(/\n/g,"<br>")}</p></div>`:"";
 const bar=(l,v,c)=>`<div style="margin:6px 0"><div style="display:flex;justify-content:space-between;font-size:11.5px"><span>${l}</span><b>${pPct(v)}</b></div><div class="bar"><i style="width:${Math.max(0,Math.min(100,(v||0)*100))}%;background:${c}"></i></div></div>`;
 printDoc("بطاقة المشروع رقم "+d.rt,`${P_PCSS}<div class="pc"><span class="rt">مشروع رقم ${esc(d.rt)}</span><h1>${esc(d.project)}</h1><div class="sb">${esc(d.dept||"")}${t.axis?" · "+esc(pAxLab(pAxis(d))):""}</div>
 <span class="pl" style="background:${PCOL[d.status||"red"]}">${PST[d.status||"red"]}</span><span class="pl" style="background:${PCOL[bs]}">${PBST[bs]}</span>
 <div class="sg">${st(pPct(d.achMid),"المنجز منتصف السنة")}${st(pPct(d.expMid),"المتوقع منتصف السنة")}${d.q3?st(pPct(d.q3.pct),"المنجز "+esc(d.q3.lab||"آخر تحيين")):""}${st(pPct(d.expEnd),"المتوقع نهاية السنة")}${st(esc(d.startDate||"—"),"الشروع المتوقع")}</div>
 ${bar("المنجز منتصف السنة مقارنة بالمتوقع ("+pPct(d.expMid)+")",d.achMid,PCOL[d.status||"red"])}${d.q3?bar("المنجز "+esc(d.q3.lab||""),d.q3.pct,"#3F8FD8"):""}
 ${B?`<div class="sg">${st(pMoneyF(B)+" درهم","الاعتمادات المرصودة")}${st(pMoneyF(d.committed)+" درهم","الملتزم بها")}${st(pMoneyF(d.disbursed)+" درهم","المؤداة")}</div>${bar("نسبة الالتزام",(+d.committed||0)/B,"#3F8FD8")}${bar("نسبة الأداء",(+d.disbursed||0)/B,"#2E9D7A")}`:`<div class="sc"><h4>الميزانية</h4><p>مشروع غير ميزانياتي</p></div>`}
 ${d.support&&d.support!="---"?sc("صنف الميزانية",d.support):""}${sc("البرنامج",t.program)}${sc("الهدف / الرافعة",t.goal)}${sc("التوجه الاستراتيجي",t.orientation)}${sc("مؤشر الأداء",d.indicator)}${sc("توصيف العمليات",t.operations)}${sc("رئيس المشروع",t.lead)}${sc("المدة المبرمجة",t.duration)}${sc("المخاطر المرتبطة بالمشروع",t.risks)}
 ${ic2.unit||ic2.numerator?`<div class="sc"><h4>بطاقة المؤشر</h4><div class="kv">${[["الوحدة",ic2.unit],["الدورية",ic2.freq],["البسط",ic2.numerator],["المقام",ic2.denominator],["القيمة المرجعية",ic2.refValue],["مصدر المعطيات",ic2.dataSource]].filter(x=>x[1]).map(([a,b])=>`<div><small>${a}</small>${esc(b)}</div>`).join("")}</div></div>`:""}
 ${sc("ملاحظات التتبع",d.note)}<div class="sb" style="margin-top:12px">${d.upd?"آخر تحيين: "+fmt(String(d.upd).slice(0,10))+" · ":""}طُبع بتاريخ ${fmt(today)}</div></div>`,{portrait:1})}

/* ---------- تقرير للسيد المدير (A4 عمودي، بالألوان) ---------- */
function pReport(L){if(!L.length)return;const k=pKpis(L),bc={green:0,yellow:0,red:0,none:0};L.forEach(d=>bc[d.budgetStatus||"none"]++);
 const cur=d=>Math.max(d.q3&&d.q3.pct!=null?d.q3.pct:0,d.achMid||0),gap=d=>(d.expMid||0)-cur(d);
 const best=[...L].filter(d=>d.status=="green").sort((a,b)=>cur(b)-cur(a)||(b.budget||0)-(a.budget||0)).slice(0,5),worst=[...L].filter(d=>d.status!="green").sort((a,b)=>gap(b)-gap(a)).slice(0,5);
 const lowBud=[...L].filter(d=>+d.budget>0).sort((a,b)=>(+a.committed||0)/a.budget-(+b.committed||0)/b.budget).slice(0,5);
 const sA=[[k.g,PCOL.green,PST.green],[k.y,PCOL.yellow,PST.yellow],[k.r,PCOL.red,PST.red]],bA=["green","yellow","red","none"].map(x=>[bc[x],PCOL[x],PBST[x]]);
 const leg=A=>A.map(([v,c,t])=>`<div><i style="background:${c}"></i>${t}: <b>${v}</b> <span dir="ltr">(${pPct(v/(L.length||1))})</span></div>`).join("");
 const grp=f=>{const m=new Map();L.forEach(d=>{const x=f(d);if(!m.has(x))m.set(x,{n:0,g:0,y:0,r:0,b:0,c:0});const o=m.get(x);o.n++;o[d.status=="green"?"g":d.status=="yellow"?"y":"r"]++;o.b+=+d.budget||0;o.c+=+d.committed||0});return [...m].sort((a,b)=>b[1].n-a[1].n)};
 const stack=(l,o,mx)=>`<div class="sk"><div><span>${l}</span><b>${o.n} · <span dir="ltr">${Math.round(o.g*100/o.n)}%</span></b></div><p style="width:${o.n*100/mx}%">${[["g","green"],["y","yellow"],["r","red"]].map(([z,s])=>o[z]?`<i style="flex:${o[z]};background:${PCOL[s]}"></i>`:"").join("")}</p></div>`;
 const U=grp(d=>d.dept||"غير محدد"),A=grp(pAxis),mu=Math.max(1,...U.map(x=>x[1].n)),ma=Math.max(1,...A.map(x=>x[1].n));
 const BT=P_BT.map(([key,t])=>{const X=L.filter(d=>pBType(d).includes(key)),b=X.reduce((s,d)=>s+(+d.budget||0),0),c=X.reduce((s,d)=>s+(+d.committed||0),0),p=X.reduce((s,d)=>s+(+d.disbursed||0),0);return {t,n:X.length,b,c,p}}).filter(r=>r.n);
 const tb=(rows,cols)=>`<table class="rt2"><tr>${cols.map(c=>`<th>${c[0]}</th>`).join("")}</tr>${rows.map(d=>`<tr>${cols.map(c=>`<td>${c[1](d)}</td>`).join("")}</tr>`).join("")}</table>`;
 const pill=d=>`<span class="pl" style="background:${PCOL[d.status||"red"]}">${PST[d.status||"red"]}</span>`;
 const kb=(v,l,c)=>`<div class="kb" style="border-top:4px solid ${c}"><b style="color:${c}">${v}</b><small>${l}</small></div>`;
 const fl=pShareDesc(pResultsFilter);
 printDoc("تقرير لوحة قيادة المديرية",`<style>body{color:#1d2b3a}.hd{background:linear-gradient(90deg,#123F73,#3F8FD8);color:#fff;border-radius:12px;padding:12px 16px;margin:6px 0 12px}.hd h2{margin:0;font-size:17px;color:#fff}.hd small{opacity:.9;font-size:11.5px}
 .kp{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:8px 0}.kb{border:1px solid #dfe6ee;border-radius:10px;padding:8px;text-align:center;background:#f8fbfe}.kb b{display:block;font-size:17px}.kb small{font-size:10.5px;color:#5b6b7c}
 .ch{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0}.ch section{border:1px solid #dfe6ee;border-radius:10px;padding:10px;display:flex;align-items:center;gap:10px;background:#fbfdff}.ch h3{font-size:12.5px;margin:0 0 6px;color:#123F73}.lg div{font-size:11px;margin:3px 0}.lg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-left:5px}
 h2.t{font-size:13.5px;color:#123F73;border-bottom:2px solid #3F8FD8;padding-bottom:3px;margin:14px 0 6px}.sk{margin:5px 0;font-size:11px;break-inside:avoid}.sk>div{display:flex;justify-content:space-between}.sk p{display:flex;height:9px;border-radius:5px;overflow:hidden;margin:2px 0 0;min-width:4px}
 .rt2 th{background:#eaf2fb!important;color:#123F73}.rt2 td,.rt2 th{font-size:10.5px}.pl{display:inline-block;border-radius:12px;padding:1px 8px;color:#fff;font-size:10px;font-weight:bold;white-space:nowrap}.cols{display:grid;grid-template-columns:1fr 1fr;gap:14px}.ok h2.t{border-color:#2E9D7A;color:#1f7a5c}.ko h2.t{border-color:#D64545;color:#a83232}</style>
 <div class="hd"><h2>تقرير لوحة قيادة المديرية — وضعية تنزيل برنامج عمل المديرية</h2><small>${L.length} مشروعاً · ${esc(fl)} · بتاريخ ${fmt(today)}</small></div>
 <div class="kp">${kb(k.n,"مشروعاً","#123F73")}${kb(k.g+` <small dir="ltr">(${pPct(k.g/k.n)})</small>`,PST.green,PCOL.green)}${kb(k.y,PST.yellow,PCOL.yellow)}${kb(k.r,PST.red,PCOL.red)}
 ${kb(pMoney(k.b),"الاعتمادات المرصودة (درهم)","#123F73")}${kb(pMoney(k.c),"الملتزم بها (درهم)","#3F8FD8")}${kb(`<span dir="ltr">${pPct(k.cr)}</span>`,"نسبة الالتزام","#3F8FD8")}${kb(`<span dir="ltr">${pPct(k.pr)}</span>`,"نسبة الأداء","#2E9D7A")}</div>
 <div class="ch"><section>${pRing(sA,120,k.n,"مشروعاً")}<div><h3>وضعية إنجاز المشاريع</h3><div class="lg">${leg(sA)}</div></div></section><section>${pRing(bA,120,k.n,"مشروعاً")}<div><h3>حالة الاعتمادات المرصودة</h3><div class="lg">${leg(bA)}</div></div></section></div>
 ${BT.length?`<h2 class="t">الاعتمادات حسب صنف الميزانية</h2>${tb(BT,[["صنف الميزانية",r=>r.t],["المشاريع",r=>r.n],["المرصودة",r=>pMoneyF(r.b)],["الملتزم بها",r=>pMoneyF(r.c)+` <b style="color:#3F8FD8" dir="ltr">${pPct(r.b?r.c/r.b:0)}</b>`],["المؤداة",r=>pMoneyF(r.p)+` <b style="color:#2E9D7A" dir="ltr">${pPct(r.b?r.p/r.b:0)}</b>`]])}`:""}
 <div class="cols"><div><h2 class="t">الإنجاز حسب الوحدة</h2>${U.map(([u,o])=>stack(esc(u),o,mu)).join("")}</div><div><h2 class="t">الإنجاز حسب المحور</h2>${A.map(([a,o])=>stack(esc(pAxLab(a)),o,ma)).join("")}</div></div>
 <div class="ok"><h2 class="t">أحسن المشاريع أداءً</h2>${best.length?tb(best,[["ر.ت",d=>d.rt],["المشروع",d=>esc(d.project)],["الوحدة",d=>esc(d.dept||"")],["المنجز / المتوقع",d=>`<span dir="ltr">${pPct(cur(d))} / ${pPct(d.expMid)}</span>`],["الوضعية",pill]]):"<p>—</p>"}</div>
 <div class="ko"><h2 class="t">أضعف المشاريع إنجازاً</h2>${worst.length?tb(worst,[["ر.ت",d=>d.rt],["المشروع",d=>esc(d.project)],["الوحدة",d=>esc(d.dept||"")],["المنجز / المتوقع",d=>`<span dir="ltr">${pPct(cur(d))} / ${pPct(d.expMid)}</span>`],["الوضعية",pill]]):"<p>—</p>"}</div>
 ${lowBud.length?`<div class="ko"><h2 class="t">أضعف المشاريع التزاماً بالاعتمادات</h2>${tb(lowBud,[["ر.ت",d=>d.rt],["المشروع",d=>esc(d.project)],["المرصودة",d=>pMoneyF(d.budget)],["الملتزم بها",d=>pMoneyF(d.committed)+` <b dir="ltr">${pPct((+d.committed||0)/d.budget)}</b>`],["المؤداة",d=>pMoneyF(d.disbursed)+` <b dir="ltr">${pPct((+d.disbursed||0)/d.budget)}</b>`]])}</div>`:""}`,{portrait:1})}

function pUnitsDlg(L){openDlg(`<div class="dhd"><div><div class="dsub">${L.length} مشروعاً</div><div class="ttl">وضعية الإنجاز حسب الوحدات</div></div><button class="btn o sm" type="button" data-close aria-label="إغلاق">${ic("x",16)}</button></div>
 <div class="ppills" style="margin:0 0 10px">${["green","yellow","red"].map(s=>`<span class="ppl" style="--c:${PCOL[s]}">${PST[s]}</span>`).join("")}</div><div class="urows">${pDeptRows(L)}</div><p class="sub" style="font-size:12px;margin-top:10px">اضغط على وحدة لعرض مشاريعها.</p>`);
 $("dIn").querySelectorAll("[data-dp]").forEach(r=>r.onclick=()=>{pResultsFilter.unit=r.dataset.dp;closeD();progResultsV();afterRender("progresults");setTimeout(()=>$("prResults").scrollIntoView({behavior:"smooth"}),100)})}
/* ---------- الواجهة الرئيسية للمكلف بمراقبة التدبير: مشاريع تستدعي التتبع ---------- */
function pWatch(){if(!PRG.length)return "";const A=pAlerts().late,U=PRG.filter(d=>d.budgetStatus=="red").sort((a,b)=>(+b.budget||0)-(+a.budget||0));
 const card=(k,icn,t,sub,L,row,empty)=>`<section class="panel pw pw-${k}"><button type="button" class="pwh" data-pwt aria-expanded="false"${L.length?"":" disabled"}><span class="pwi">${ic(icn,18)}</span><span class="pwt"><b>${t}</b><small>${L.length?"اضغط لعرض التفاصيل":empty}</small></span><b class="pwn">${L.length}</b>${L.length?`<span class="pwc">${ic("arrow",16)}</span>`:""}</button>${L.length?`<div class="pwl" hidden>${L.map(row).join("")}</div>`:""}</section>`;
 const r=(d,meta,tag)=>`<button type="button" class="pwr" data-pw="${esc(d.id)}"><span class="pwk">${esc(d.rt||"—")}</span><span class="pwb"><b>${esc(d.project||"")}</b><small>${meta}</small></span><span class="pwg">${tag}</span></button>`;
 return `<div class="pwgrid">${card("red","alert","مشاريع حلّ أجل انطلاقها","لم يُنجز فيها أي شيء إلى حدود اليوم",A,x=>r(x.d,(x.d.dept?esc(x.d.dept)+" · ":"")+"الشروع: <bdi dir=\"ltr\">"+esc(x.d.startDate)+"</bdi>","متأخر "+dN(x.n)),"لا توجد مشاريع متأخرة الانطلاق")}${card("amber","total","مشاريع لم يُلتزم بميزانيتها","لم يُسجَّل أي التزام مالي بعد",U,d=>r(d,esc(d.dept||"—"),"<bdi dir=\"ltr\">"+pMoney(d.budget)+"</bdi> درهم"),"تم الالتزام بميزانيات جميع المشاريع")}</div>`}
function pWatchWire(){const m=$("main");m.querySelectorAll("[data-pw]").forEach(b=>b.onclick=()=>pOpen(b.dataset.pw));m.querySelectorAll(".pw").forEach((c,i)=>c.style.viewTransitionName="pw"+i);m.querySelectorAll("[data-pwt]").forEach(b=>b.onclick=()=>{const l=b.nextElementSibling;if(!l)return;const o=l.hidden,c=b.closest(".pw"),go=()=>{l.hidden=!o;b.setAttribute("aria-expanded",o);c.classList.toggle("open",o);const sm=b.querySelector(".pwt small");if(sm)sm.textContent=o?"اضغط لإخفاء التفاصيل":"اضغط لعرض التفاصيل";try{fitHome()}catch(e){}};
 if(document.startViewTransition&&!matchMedia("(prefers-reduced-motion: reduce)").matches){c.classList.remove("reveal");document.startViewTransition(go).finished.then(()=>o&&c.scrollIntoView({behavior:"smooth",block:"start"}))}else{go();o&&c.scrollIntoView({behavior:"smooth",block:"start"})}})}

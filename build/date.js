(function(){const fmt=v=>v?v.split("-").reverse().join("/"):"";
function enh(i){if(i.__dz)return;i.__dz=1;const w=document.createElement("span");w.className="dzw";i.parentNode.insertBefore(w,i);w.appendChild(i);
 const t=document.createElement("input");t.type="text";t.className="dzt";t.placeholder="يوم/شهر/سنة";t.inputMode="numeric";t.dir="ltr";w.insertBefore(t,i);
 const bt=document.createElement("button");bt.type="button";bt.className="dzb";bt.setAttribute("aria-label","اختيار التاريخ من التقويم");bt.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';w.appendChild(bt);
 i.tabIndex=-1;const sync=()=>{if(document.activeElement!==t)t.value=fmt(i.value)};i.__sync=sync;sync();
 i.addEventListener("change",()=>{t.value=fmt(i.value)});
 t.addEventListener("input",()=>{let d=t.value.replace(/[^\d]/g,"").slice(0,8);let o=d.slice(0,2);if(d.length>2)o+="/"+d.slice(2,4);if(d.length>4)o+="/"+d.slice(4);t.value=o;
  const m=o.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);const nv=m?`${m[3]}-${m[2]}-${m[1]}`:"";if(nv&&!isNaN(new Date(nv))){i.value=nv;i.dispatchEvent(new Event("change",{bubbles:true}))}else if(!o){i.value="";i.dispatchEvent(new Event("change",{bubbles:true}))}});
 t.addEventListener("blur",()=>{t.value=fmt(i.value)});
 bt.onclick=()=>{try{i.showPicker()}catch(e){i.focus();i.click()}}}
const run=()=>document.querySelectorAll('input[type=date]').forEach(i=>{enh(i);i.__sync&&i.__sync()});
new MutationObserver(run).observe(document.documentElement,{childList:true,subtree:true});setInterval(run,700);run()})();

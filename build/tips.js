/* ---------- help tooltips ---------- */
const tip=document.createElement("div");tip.className="tip";tip.setAttribute("role","tooltip");tip.hidden=true;document.body.appendChild(tip);
let tipFor=null;
function showTip(el){const k=el.dataset.h;if(!HELP[k])return;tip.textContent=HELP[k];tip.hidden=false;tipFor=el;
 const r=el.getBoundingClientRect(),w=Math.min(300,innerWidth-24);tip.style.width=w+"px";
 let x=r.left+r.width/2-w/2;x=Math.max(12,Math.min(x,innerWidth-w-12));
 let y=r.bottom+8;tip.style.left=x+"px";tip.style.top=y+"px";
 const th=tip.offsetHeight;if(y+th>innerHeight-10)tip.style.top=(r.top-th-8)+"px"}
function hideTip(){tip.hidden=true;tipFor=null}
document.addEventListener("mouseover",e=>{const h=e.target.closest(".hlp");if(h&&h!==tipFor)showTip(h)});
document.addEventListener("mouseout",e=>{const h=e.target.closest(".hlp");if(h&&!h.contains(e.relatedTarget))hideTip()});
document.addEventListener("click",e=>{const h=e.target.closest(".hlp");if(h){e.preventDefault();e.stopPropagation();tipFor===h&&!tip.hidden?hideTip():showTip(h)}else if(!tip.hidden)hideTip()},true);
document.addEventListener("focusin",e=>{const h=e.target.closest&&e.target.closest(".hlp");if(h)showTip(h)});
document.addEventListener("focusout",e=>{if(e.target.closest&&e.target.closest(".hlp"))hideTip()});
document.addEventListener("keydown",e=>{const h=e.target.closest&&e.target.closest(".hlp");if(h&&(e.key=="Enter"||e.key==" ")){e.preventDefault();showTip(h)}if(e.key=="Escape")hideTip()});
addEventListener("scroll",hideTip,true);


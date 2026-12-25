/* ---------- auto logout ---------- */
let idleT=null;
function idleReset(){clearTimeout(idleT);if(!ME||DAYS)return;const m=+P().idle;if(m>0)idleT=setTimeout(()=>{if(!ME)return;$("logout").onclick(null,true);$("lerr").textContent="تم تسجيل الخروج تلقائياً بعد "+({30:"30 دقيقة",60:"ساعة",120:"ساعتين",180:"3 ساعات"}[m]||m+" دقيقة")+" من عدم النشاط.";},m*60000)}
["click","keydown","scroll","touchstart","mousemove"].forEach(ev=>addEventListener(ev,()=>{if(ME&&!idleReset.b){idleReset.b=1;setTimeout(()=>idleReset.b=0,5000);idleReset()}},{passive:true}));
(function(){const a=document.querySelector("img.arms");if(a)document.querySelectorAll("img.armsI").forEach(i=>i.src=a.src)})();

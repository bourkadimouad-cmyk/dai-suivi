let RO=null;
function revealObs(){const els=[...document.querySelectorAll(".reveal:not(.in)")];if(!("IntersectionObserver" in window)||matchMedia("(prefers-reduced-motion: reduce)").matches){els.forEach(e=>e.classList.add("in"));return}
 RO&&RO.disconnect();RO=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");RO.unobserve(e.target)}}),{threshold:.08,rootMargin:"0px 0px -30px 0px"});els.forEach(e=>RO.observe(e))}
function countUp(root){const red=matchMedia("(prefers-reduced-motion: reduce)").matches;root.querySelectorAll("[data-count]").forEach(el=>{const to=+el.dataset.count,suf=el.dataset.suf||"";if(red||!to){el.textContent=to+suf;return}
 const ob=new IntersectionObserver(es=>{if(!es[0].isIntersecting)return;ob.disconnect();const t0=performance.now(),d=1100;const step=t=>{const k=Math.min(1,(t-t0)/d),e=1-Math.pow(1-k,3);el.textContent=Math.round(to*e)+suf;if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)});ob.observe(el)})}

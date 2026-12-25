self.addEventListener("install",e=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil((async()=>{try{if(self.registration.navigationPreload)await self.registration.navigationPreload.enable()}catch(_){}await self.clients.claim()})()));
// التصفح بدون إنترنت: "dai-shell" تملؤها الصفحة (build/off.js) عند تفعيل الخاصية فقط. الشبكة أولاً، والنسخة المحفوظة عند تعذرها. لا يُخزَّن أي طلب /api/
const shell=async p=>{try{const c=await caches.open("dai-shell");return await c.match(p)}catch(_){return undefined}};
const page=async e=>{const net=(async()=>(await e.preloadResponse)||fetch(e.request))(),c=await caches.has("dai-shell").then(h=>h?shell("/"):undefined).catch(()=>undefined);if(!c)return net;
 try{const r=await Promise.race([net,new Promise((_,x)=>setTimeout(()=>x(new Error("slow")),5000))]);return r.status<500?r:c}catch(_){net.catch(()=>{});return c}};
const file=async e=>{const p=new URL(e.request.url).pathname,has=await caches.has("dai-shell").catch(()=>false);if(!has)return fetch(e.request);if(p.startsWith("/a/"))return (await shell(p))||fetch(e.request);try{return await fetch(e.request)}catch(x){const c=await shell(p);if(c)return c;throw x}};
self.addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);if(r.method!="GET"||u.origin!=location.origin)return;
 if(r.mode=="navigate"){if(u.pathname=="/")e.respondWith(page(e));return}
 if(u.pathname.startsWith("/a/")||u.pathname=="/icon-192.png"||u.pathname=="/manifest.webmanifest")e.respondWith(file(e))});
self.addEventListener("push",e=>e.waitUntil((async()=>{let m={title:"منصة تتبع الملفات",body:"لديك تنبيه جديد"};
 try{const s=await self.registration.pushManager.getSubscription();if(s){const r=await fetch("/api/push/msg?ep="+encodeURIComponent(s.endpoint),{cache:"no-store"});if(r.ok)m=await r.json()}}catch(_){}
 return self.registration.showNotification(m.title||"منصة تتبع الملفات",{body:m.body||"",icon:"/icon-192.png",badge:"/icon-192.png",tag:m.tag||"dai",renotify:true,requireInteraction:true,vibrate:[200,100,200],lang:"ar",dir:"rtl",data:{url:"/#"+(m.view||"agenda")}})})()));
self.addEventListener("notificationclick",e=>{e.notification.close();const u=(e.notification.data&&e.notification.data.url)||"/";
 e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(cs=>{for(const c of cs){if("focus" in c){c.postMessage({go:u});return c.focus()}}return self.clients.openWindow(u)}))});

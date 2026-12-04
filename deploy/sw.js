self.addEventListener("install",e=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",()=>{});
self.addEventListener("push",e=>e.waitUntil((async()=>{let m={title:"منصة تتبع الملفات",body:"لديك تنبيه جديد"};
 try{const s=await self.registration.pushManager.getSubscription();if(s){const r=await fetch("/api/push/msg?ep="+encodeURIComponent(s.endpoint),{cache:"no-store"});if(r.ok)m=await r.json()}}catch(_){}
 return self.registration.showNotification(m.title||"منصة تتبع الملفات",{body:m.body||"",icon:"/icon-192.png",badge:"/icon-192.png",tag:m.tag||"dai",renotify:true,requireInteraction:true,vibrate:[200,100,200],lang:"ar",dir:"rtl",data:{url:"/#"+(m.view||"agenda")}})})()));
self.addEventListener("notificationclick",e=>{e.notification.close();const u=(e.notification.data&&e.notification.data.url)||"/";
 e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(cs=>{for(const c of cs){if("focus" in c){c.postMessage({go:u});return c.focus()}}return self.clients.openWindow(u)}))});

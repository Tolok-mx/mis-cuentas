const V="mis-cuentas-e8a7899abc",F=["./","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(F)))});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("mis-cuentas-")&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET"||!r.url.startsWith(self.registration.scope))return;
 e.respondWith(fetch(r).then(x=>{if(x.ok&&!r.url.endsWith(".txt")){const y=x.clone();e.waitUntil(caches.open(V).then(c=>c.put(r.mode==="navigate"?"./":r,y)))}return x}).catch(()=>caches.match(r.mode==="navigate"?"./":r).then(x=>x||Response.error())))});

const C='atomic-v1'
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(C),r=await fetch('/index.html'),h=await r.clone().text();await c.put('/index.html',r);
await c.addAll(['/manifest.webmanifest','/icon-192.png',...[...h.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(m=>m[1])]);self.skipWaiting()})()))
self.addEventListener('activate',e=>e.waitUntil(clients.claim()))
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET')return
if(q.mode==='navigate')e.respondWith(fetch(q).then(async r=>{if(r.ok)(await caches.open(C)).put('/index.html',r.clone());return r}).catch(()=>caches.match('/index.html')))
else e.respondWith(caches.match(q,{ignoreVary:true}).then(m=>m||fetch(q)))})

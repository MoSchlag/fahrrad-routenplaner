// Zuerst Netz, sonst Zwischenspeicher: allein spielen geht damit auch ohne Internet.
const C='muehle-14';
const SHELL=['./','index.html','engine.js','dame.js','halma.js','netz.js','slf.html','rauswerfen.html','rauswurf.js','ringdieb.html','ringdieb.js','ringbilder.js','listen.js','pruef.js','raum.js','huelle.js','spiele.css','vendor/peerjs.min.js','vendor/qrcode.js','manifest.webmanifest','icon-180.png','icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys()) if(k.startsWith('muehle-')&&k!==C) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin) return;
  e.respondWith((async()=>{
    const c=await caches.open(C);
    try{const r=await fetch(e.request); if(r.ok) await c.put(e.request,r.clone()); return r}
    catch(err){const hit=await c.match(e.request,{ignoreSearch:true}); if(hit) return hit; throw err}
  })());
});

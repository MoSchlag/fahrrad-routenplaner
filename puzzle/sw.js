// Zuerst Netz, sonst Zwischenspeicher: puzzeln geht damit auch ohne Internet.
const C='puzzle-1';
const SHELL=['./','index.html','puzzle.css','foto.js','teile.js','speicher.js','spiel.js','app.js','bergsee.jpg','vendor/tf.min.js','vendor/modell/model.json','vendor/modell/group1-shard1of1.bin','manifest.webmanifest','icon-180.png','icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys()) if(k.startsWith('puzzle-')&&k!==C) await caches.delete(k);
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

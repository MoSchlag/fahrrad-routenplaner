// Zuerst Netz, sonst Zwischenspeicher: die App startet damit auch ohne Internet.
// „no-cache“ fragt immer beim Server nach, sonst liefert der Browser bis zu zehn Minuten lang die alte Fassung.
const C='foto-51';
const SHELL=['./','index.html','foto.css','app.js','werkzeuge.js','entwickeln.js','ebenen.js','formen.js','effekte.js','lut.js','filter.js','gesicht.js','palette.js','textbahn.js','entfernen.js','fuellen.js','datei.js','xmp.js','speicher.js','paket.js','stile.js','ordnung.js','auswahl.js','linien.js','objektiv.js','rahmen.js','allerlei.js','post.js','film.js','papier.js','gebrauch.js','spass.js','extra.js','gross.js','serie.js','reihen.js','naht.js','tif.js','katalog.js','psd.js','psdangaben.js','psdlesen.js','ansicht.js','zeigen.js','werkstatt.js','pdf.js','abgleich.js','nasabgleich.js','vendor/peerjs/peerjs.min.js','vendor/libraw/index.js','vendor/libraw/worker.js','vendor/libraw/libraw.wasm','manifest.webmanifest','icon-180.png','icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'no-cache'})))));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys()) if(k.startsWith('foto-')&&k!==C) await caches.delete(k);
  await self.clients.claim();
})()));
// auch der Arbeitsspeicher des Browsers soll nachfragen
const frisch=r=>{if(!r.ok) return r;const h=new Headers(r.headers);h.set('cache-control','no-cache');return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h})};
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin) return;
  e.respondWith((async()=>{
    const c=await caches.open(C);
    try{const r=frisch(await fetch(e.request.url,{cache:'no-cache'})); if(r.ok) await c.put(e.request,r.clone()); return r}
    catch(err){const hit=await c.match(e.request,{ignoreSearch:true}); if(hit) return hit; throw err}
  })());
});

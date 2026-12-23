// App-Dateien: zuerst Netz, sonst Zwischenspeicher. Angesehene Karten bleiben begrenzt gespeichert.
const APP='radroute-app-2', TILES='radroute-karten-1', MAX=800;
const SHELL=['./','index.html','radwege.brf','touren.brf','gravel.brf','mtb.brf','rennrad.brf','manifest.webmanifest','vendor/leaflet.js','vendor/leaflet.css','icons/icon-180.png','icons/icon-192.png'];
const TILE=/tile\.openstreetmap\.de|arcgisonline\.com|geodatenzentrum\.de|opentopomap\.org|openstreetmap\.fr|waymarkedtrails\.org/;
self.addEventListener('install',e=>{e.waitUntil(caches.open(APP).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys()) if(k.startsWith('radroute-')&&k!==APP&&k!==TILES) await caches.delete(k);
  await self.clients.claim();
})()));
let n=0;
async function tile(req){
  const c=await caches.open(TILES), hit=await c.match(req.url);
  if(hit) return hit;
  const res=await fetch(req);
  if(res.ok||res.type==='opaque'){
    try{await c.put(req.url,res.clone());
      if(++n%50===0){const ks=await c.keys(); for(const k of ks.slice(0,Math.max(0,ks.length-MAX))) await c.delete(k)}
    }catch{}
  }
  return res;
}
async function app(req){
  const c=await caches.open(APP);
  try{const res=await fetch(req); if(res.ok) await c.put(req,res.clone()); return res}
  catch(e){const hit=await c.match(req,{ignoreSearch:true}); if(hit) return hit; throw e}
}
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET') return;
  const u=new URL(e.request.url);
  if(TILE.test(u.hostname)) e.respondWith(tile(e.request));
  else if(u.origin===location.origin) e.respondWith(app(e.request));
});

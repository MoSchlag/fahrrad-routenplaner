// Puzzles und Bilder in der Datenbank des Browsers (IndexedDB)
'use strict';
const Speicher=(()=>{
let db;
const auf=()=>db||=new Promise((ok,nein)=>{
  const q=indexedDB.open('puzzle',1);
  q.onupgradeneeded=()=>{q.result.createObjectStore('puzzles',{keyPath:'id'});q.result.createObjectStore('bilder')};
  q.onsuccess=()=>{q.result.onclose=()=>db=null;ok(q.result)}; q.onerror=()=>{db=null;nein(q.error)};
});
async function tu(art,f){
  const t=(await auf()).transaction(['puzzles','bilder'],art);
  return new Promise((ok,nein)=>{const r=f(t.objectStore('puzzles'),t.objectStore('bilder'));
    t.oncomplete=()=>ok(r&&r.result); t.onabort=t.onerror=()=>nein(t.error||new Error('Speichern fehlgeschlagen'))});
}
return {
  liste:async()=>(await tu('readonly',p=>p.getAll())).sort((a,b)=>b.zuletzt-a.zuletzt),
  bild:id=>tu('readonly',(p,b)=>b.get(id)),
  anlegen:(p,blob)=>tu('readwrite',(a,b)=>{a.put(p);b.put(blob,p.id)}),
  sichern:p=>tu('readwrite',a=>{a.put(p)}),
  weg:id=>tu('readwrite',(a,b)=>{a.delete(id);b.delete(id)}),
};
})();

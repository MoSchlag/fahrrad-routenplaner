// Puzzles und Bilder in der Datenbank des Browsers (IndexedDB)
// Safari speichert Blobs unzuverlässig, vor allem beim zweiten Mal (WebKit-Fehler 235687). Deshalb liegen
// Bilder als ArrayBuffer in der Datenbank, und beim Spielen wird nur der Spielstand ohne Bild geschrieben.
'use strict';
const Speicher=(()=>{
let db;
const auf=()=>db||=new Promise((ok,nein)=>{
  const q=indexedDB.open('puzzle',1);
  q.onupgradeneeded=()=>{q.result.createObjectStore('puzzles',{keyPath:'id'});q.result.createObjectStore('bilder')};
  q.onsuccess=()=>{q.result.onclose=()=>db=null;ok(q.result)}; q.onerror=()=>{db=null;nein(q.error)};
});
async function einmal(art,f){
  const t=(await auf()).transaction(['puzzles','bilder'],art);
  return new Promise((ok,nein)=>{let r,grund; t.onerror=e=>grund=e.target.error;
    t.oncomplete=()=>ok(r&&r.result); t.onabort=()=>nein(t.error||grund||new Error('abgebrochen'));
    try{r=f(t.objectStore('puzzles'),t.objectStore('bilder'))}catch(e){grund=e;try{t.abort()}catch{nein(e)}}});
}
// iPads trennen die Verbindung manchmal im Hintergrund: dann neu öffnen und noch einmal
async function tu(art,f){
  try{return await einmal(art,f)}
  catch(e){if(e.name==='QuotaExceededError') throw e; const alt=db; db=null; alt?.then(d=>d.close(),()=>{}); return einmal(art,f)}
}
const roh=b=>b instanceof Blob?new Response(b).arrayBuffer():b;
const alsBild=b=>b&&!(b instanceof Blob)?new Blob([b],{type:'image/jpeg'}):b;
const STAND='#stand';                           // Spielstände liegen neben den Bildern, Schlüssel: id#stand
return {
  async liste(){
    const l=await tu('readonly',p=>p.getAll()), s=await Promise.all(l.map(p=>tu('readonly',(a,b)=>b.get(p.id+STAND))));
    return l.map((p,i)=>({...p,...s[i],klein:alsBild(p.klein)})).sort((a,b)=>b.zuletzt-a.zuletzt);
  },
  bild:async id=>alsBild(await tu('readonly',(p,b)=>b.get(id))),
  async anlegen(p,blob){const bild=await roh(blob),klein=await roh(p.klein); return tu('readwrite',(a,b)=>{a.put({...p,klein});b.put(bild,p.id)})},
  sichern(p){const {klein,...stand}=p; return tu('readwrite',(a,b)=>{b.put(stand,p.id+STAND)})},
  weg:id=>tu('readwrite',(a,b)=>{a.delete(id);b.delete(id);b.delete(id+STAND)}),
};
})();

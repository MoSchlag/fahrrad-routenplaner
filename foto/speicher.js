// Bewertungen, Einstellungen, Vorschaubilder und die Kopien der Werkstatt („original“) im Browser ablegen.
let db;
const offen=()=>db??=new Promise((ja,nein)=>{const r=indexedDB.open('fotowerkstatt',2);r.onupgradeneeded=()=>{for(const n of ['fotos','bilder','ebenen','sonst','original']) if(!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n)};
  r.onblocked=()=>alert('Bitte schließe die Fotowerkstatt in den anderen Fenstern, damit sie auf die neue Version umstellen kann.');r.onsuccess=()=>{const d=r.result;d.onversionchange=()=>{d.close();db=null};ja(d)};r.onerror=()=>nein(r.error)});
const tu=async(s,art,f)=>{const d=await offen();return new Promise((ja,nein)=>{const t=d.transaction(s,art),r=f(t.objectStore(s));t.oncomplete=()=>ja(r?.result);t.onerror=t.onabort=()=>nein(t.error)})};
export const hole=(s,k)=>tu(s,'readonly',o=>o.get(k));
export const setze=(s,k,v)=>tu(s,'readwrite',o=>o.put(v,k));
export const wegViele=(s,l)=>tu(s,'readwrite',o=>{for(const k of l) o.delete(k)});
export const viele=(s,paare)=>tu(s,'readwrite',o=>{for(const [k,v] of paare) o.put(v,k)});
export const weg=(s,k)=>tu(s,'readwrite',o=>o.delete(k));
export const alle=async s=>{const d=await offen();return new Promise((ja,nein)=>{const t=d.transaction(s),m=new Map(),r=t.objectStore(s).openCursor();r.onsuccess=()=>{const c=r.result;if(c){m.set(c.key,c.value);c.continue()}};t.oncomplete=()=>ja(m);t.onerror=()=>nein(t.error)})};

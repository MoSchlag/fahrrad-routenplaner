// Sammlungen, eigene Stile und Farbmarkierungen.
// Jede Angabe trägt ihren Zeitpunkt. So lassen sich die Stände zweier Geräte zusammenführen, ohne dass etwas verloren geht.
import {neu} from './xmp.js';
export const FARBMARKEN=[['rot','Rot','#e5483f'],['gelb','Gelb','#e9cf35'],['gruen','Grün','#4cae4f'],['blau','Blau','#3f6fe0'],['lila','Lila','#8a55d6']];
// Lightroom schreibt die Farbe als Wort in der eingestellten Sprache
const WORT={rot:'rot',red:'rot',gelb:'gelb',yellow:'gelb','grün':'gruen',green:'gruen',blau:'blau',blue:'blau',lila:'lila',purple:'lila',violett:'lila'};
export const farbmarke=f=>WORT[(f.farbe||'').trim().toLowerCase()]||'';
export const farbwort=k=>FARBMARKEN.find(f=>f[0]===k)?.[1]||'';

export const leer=()=>({sammlungen:{},stile:{}});
export const neueId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
// Fotos einer Sammlung: {schlüssel: Zeitpunkt}, negativ heißt herausgenommen
export const drin=(s,key)=>s.fotos[key]>0;
export function merge(a,b){ // b in a einfügen; true, wenn sich a geändert hat
  let neuer=false;if(!obj(b)) return false;
  for(const [id,s] of Object.entries(obj(b.sammlungen)?b.sammlungen:{})){
    if(!obj(s)||typeof s.name!=='string'||!(s.z>0)) continue;
    const t=a.sammlungen[id]??=(neuer=true,{name:s.name,z:0,fotos:{}});
    if(s.z>t.z){t.name=s.name.slice(0,80);t.z=s.z;t.weg=!!s.weg;t.regel=obj(s.regel)?s.regel:undefined;neuer=true}
    for(const [k,v] of Object.entries(obj(s.fotos)?s.fotos:{})) if(Number.isFinite(v)&&Math.abs(v)>Math.abs(t.fotos[k]||0)){t.fotos[k]=v;neuer=true}
  }
  for(const [id,s] of Object.entries(obj(b.stile)?b.stile:{})) if(obj(s)&&typeof s.name==='string'&&obj(s.w)&&s.z>(a.stile[id]?.z||0)){a.stile[id]={name:s.name.slice(0,40),z:s.z,weg:!!s.weg,w:s.w};neuer=true}
  return neuer;
}
export const liste=t=>Object.entries(t).filter(([,s])=>!s.weg).map(([id,s])=>({id,...s})).sort((a,b)=>a.name.localeCompare(b.name,'de',{numeric:true}));
export const spaeter=alt=>Math.max(Date.now(),Math.abs(alt||0)+1);

// ---- Stile. Zum einzelnen Foto gehören und bleiben deshalb unberührt:
const BLEIBT=['crop','form','motiv','rahmen','effekt','puzzle','marke','karte','streifen','plakat','zeitung','zeichnung','steckbrief','comic','masken','flecken','ebenen','Temperature','Tint','LuminanceSmoothing'];
const kopie=x=>JSON.parse(JSON.stringify(x));
export function stilAus(s){const w=kopie(s);for(const k of BLEIBT) delete w[k];return w}
// Ein Stil setzt alle übrigen Regler, damit beim Wechsel nichts vom vorigen hängen bleibt
const voll=w=>{const n=stilAus(neu());for(const k in n) if(k in w&&typeof w[k]===typeof n[k]) n[k]=w[k];return kopie(n)};
export const mitStil=(s,w)=>({...s,...voll(w)});
export const istStil=(s,w)=>{const v=voll(w);return Object.keys(v).every(k=>JSON.stringify(s[k])===JSON.stringify(v[k]))};

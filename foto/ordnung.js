// Sammlungen, eigene Stile und Farbmarkierungen.
// Jede Angabe trägt ihren Zeitpunkt. So lassen sich die Stände zweier Geräte zusammenführen, ohne dass etwas verloren geht.
import {neu,WIRKUNG} from './xmp.js';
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
const BLEIBT=['crop','form','objektiv','motiv','rahmen','alter','gesicht','ruht',...WIRKUNG,'masken','entfernt','flecken','ebenen','smart','klar','Temperature','Tint','LuminanceSmoothing'];
const kopie=x=>JSON.parse(JSON.stringify(x));
export function stilAus(s){const w=kopie(s);for(const k of BLEIBT) delete w[k];return w}
// Ein Stil setzt alle übrigen Regler, damit beim Wechsel nichts vom vorigen hängen bleibt
const voll=w=>{const n=stilAus(neu());for(const k in n) if(k in w&&typeof w[k]===typeof n[k]) n[k]=w[k];return kopie(n)};
export const mitStil=(s,w)=>({...s,...voll(w)});
export const istStil=(s,w)=>{const v=voll(w);return Object.keys(v).every(k=>JSON.stringify(s[k])===JSON.stringify(v[k]))};

// ---- Smart-Sammlungen aus Lightroom: Regeln stehen als kleine Lua-Tabelle im Katalog
export function lua(t){
  let p=0;const ws=()=>{for(;;){const m=/^(\s+|--[^\n]*)/.exec(t.slice(p));if(!m) return;p+=m[0].length}},wert=()=>{ws();const c=t[p];
    if(c==='{'){p++;const o={l:[]};for(;;){ws();if(p>=t.length) throw new Error('Regel unvollständig');if(t[p]==='}'){p++;return o}const m=/^([A-Za-z_]\w*|\[\s*"([^"]*)"\s*\])\s*=(?!=)/.exec(t.slice(p));if(m){p+=m[0].length;o[m[2]??m[1]]=wert()}else o.l.push(wert());ws();if(t[p]===','||t[p]===';') p++}}
    if(c==='"'||c==="'"){let r='';p++;while(p<t.length&&t[p]!==c){if(t[p]==='\\') p++;r+=t[p++]}p++;return r}
    const m=/^[-+.\w]+/.exec(t.slice(p));if(!m) throw new Error('Regel nicht lesbar');p+=m[0].length;return m[0]==='true'?true:m[0]==='false'?false:m[0]==='nil'?null:Number.isNaN(+m[0])?m[0]:+m[0]};
  ws();const m=/^[A-Za-z_]\w*\s*=/.exec(t.slice(p));if(m) p+=m[0].length;return wert();
}
const FARBE={red:'rot',yellow:'gelb',green:'gruen',blue:'blau',purple:'lila',1:'rot',2:'gelb',3:'gruen',4:'blau',5:'lila'};
const tag=d=>{const x=new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString();return x.slice(0,10)};
// je Kriterium: Art und Wert am Foto. Nur was hier steht, wird übernommen
const KRITERIEN={rating:['zahl',f=>f.sterne||0],pick:['zahl',f=>f.flagge||0],labelColor:['farbe',f=>farbmarke(f)],keywords:['worte',f=>f.woerter||[]],filename:['text',f=>f.name],camera:['text',f=>f.info?.kamera||''],lens:['text',f=>f.info?.objektiv||''],folder:['text',f=>(f.pfad||'').split('/').slice(0,-1).join(' ')],captureTime:['tag',f=>(f.datum||'').slice(0,10).replace(/:/g,'-')],hasAdjustments:['ja',f=>!!f.hat],virtualCopy:['ja',f=>!!f.kopieVon]};
const OPS={zahl:['==','!=','>','<','>=','<=','in'],farbe:['==','!='],worte:['any','all','words','noneOf','empty','notEmpty'],text:['any','all','words','noneOf','beginsWith','endsWith','==','!='],tag:['==','!=','>','<','>=','<=','in','inLast','notInLast','today','yesterday','thisWeek','thisMonth','thisYear'],ja:['isTrue','isFalse','==','!=']};
// Lua-Tabelle → {und|oder|ohne:[Regeln]} oder null, wenn etwas dabei ist, das die App nicht kennt
export function regelAus(o){
  const art={intersect:'und',union:'oder',exclude:'ohne'}[o?.combine||'intersect'];if(!art||!o.l?.length) return null;const l=[];
  for(const r of o.l){if(r.combine||!r.criteria&&r.l?.length){const u=regelAus(r);if(!u) return null;l.push(u);continue}const K=KRITERIEN[r.criteria];if(!K||!OPS[K[0]].includes(r.operation)) return null;if(K[0]==='farbe'&&!FARBE[r.value]) return null;if(/^(inLast|notInLast)$/.test(r.operation)&&!/^(hour|day|week|month|year)s?$/.test(r.value_units||'days')) return null;l.push({k:r.criteria,op:r.operation,v:r.value,...(r.value2!=null?{v2:r.value2}:{}),...(r.value_units?{e:r.value_units}:{})})}
  return {[art]:l};
}
export function klug(f,r){
  if(r.und) return r.und.every(x=>klug(f,x));if(r.oder) return r.oder.some(x=>klug(f,x));if(r.ohne) return !r.ohne.some(x=>klug(f,x));const K=KRITERIEN[r.k];if(!K) return false;const a=K[1](f),op=r.op,v=r.v;
  const ver=(a,b)=>op==='=='?a===b:op==='!='?a!==b:op==='>'?a>b:op==='<'?a<b:op==='>='?a>=b:op==='<='?a<=b:op==='in'?a>=b&&a<=(typeof b==='string'?String(r.v2).slice(0,10):r.v2):false;
  if(K[0]==='zahl') return ver(a,+v);if(K[0]==='farbe') return (a===FARBE[v])===(op==='==');if(K[0]==='ja') return op==='isTrue'||op==='=='&&v!==false||op==='!='&&v===false?a:!a;
  if(K[0]==='tag'){if(!a) return false;const h=new Date(),zu=(t,m=0,j=0)=>{const d=new Date(h.getFullYear()-j,h.getMonth()-m,h.getDate()-t);return tag(d)},n=+v||1,e=(r.e||'days').replace(/s$/,'');
    if(op==='today') return a===zu(0);if(op==='yesterday') return a===zu(1);if(op==='thisWeek') return a>=zu((h.getDay()+6)%7);if(op==='thisMonth') return a.slice(0,7)===zu(0).slice(0,7);if(op==='thisYear') return a.slice(0,4)===zu(0).slice(0,4);
    if(/Last/.test(op)){const ab=e==='year'?zu(0,0,n):e==='month'?zu(0,n):e==='week'?zu(7*n):e==='hour'?zu(Math.ceil(n/24)):zu(n);return (a>=ab)===(op==='inLast')}return ver(a,String(v).slice(0,10))}
  const T=String(v??'').toLowerCase(),W=T.split(K[0]==='worte'?/[,;]/:/[\s,;]+/).map(w=>w.trim()).filter(Boolean),A=(Array.isArray(a)?a:[a]).map(x=>x.toLowerCase()),hat=w=>A.some(x=>x.includes(w)),ganz=w=>A.some(x=>x===w||x.split(/[\s_.,;()-]+/).includes(w));
  switch(op){case 'any':return W.some(hat);case 'all':return W.every(hat);case 'words':return W.every(ganz);case 'noneOf':return !W.some(hat);case 'beginsWith':return A[0].startsWith(T);case 'endsWith':return A[0].endsWith(T);case '==':return A[0]===T;case '!=':return A[0]!==T;case 'empty':return !A.length;case 'notEmpty':return !!A.length}return false;
}

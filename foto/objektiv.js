// Objektivkorrektur mit den Messwerten von Lensfun: Verzeichnung, Randabschattung, Farbsäume.
// settings.objektiv = {n Name, u Umrechnung Halbdiagonale → Messradius, d Verzeichnung, t Farbsäume, v Randabschattung, w Umrechnung dafür, sv, sr Stärken in %, farb}
let daten;export const lade=()=>daten??=fetch(new URL('./vendor/lensfun/objektive.json',import.meta.url)).then(r=>{if(!r.ok) throw new Error('offline');return r.json()}).catch(e=>{daten=null;throw e});
const glatt=t=>(t||'').toLowerCase().replace(/ƒ/g,'f').replace(/corporation|imaging|company|co\.,?|ltd\.?|optical|inc\.?/g,'').replace(/[^a-z0-9.]/g,''),ohneMarke=(t,m)=>{t=glatt(t);m=glatt(m);while(m&&t.startsWith(m)) t=t.slice(m.length);return t};
export async function finde(info){ // {o: Objektiv oder null, crop, liste: passende Vorschläge}
  const D=await lade(),K=glatt(info.kamera);let cam=null,lang=0;for(const [k,v] of Object.entries(D.kameras)){const [m,n]=k.split('|'),s=ohneMarke(n,m);if(s.length>lang&&s.length>1&&ohneMarke(K,m)===s&&(K.includes(glatt(m).slice(0,4))||K===s)){cam=v;lang=s.length}}
  const crop=cam?.[0]||null,O=glatt(info.objektiv),naeher=(a,b)=>Math.abs(Math.log(a.c/(crop||1)))-Math.abs(Math.log(b.c/(crop||1)));let l=[];
  if(cam?.[1]) l=D.objektive.filter(o=>o.f===cam[1]);if(!l.length&&O.length>4) l=D.objektive.filter(o=>{const s=ohneMarke(o.n,o.m);return s===O||s===ohneMarke(O,o.m)});
  if(!l.length&&O.length>9) l=D.objektive.filter(o=>{const s=ohneMarke(o.n,o.m);return s.length>9&&(O.endsWith(s)||s.endsWith(O))});
  // der Messwert gilt nur für gleich große oder kleinere Sensoren
  const gut=l.filter(o=>!crop||o.c<=crop*1.05);return {o:(gut.length?gut:l).sort(naeher)[0]||null,crop};
}
export async function suche(t){const D=await lade(),w=t.toLowerCase().split(/\s+/).filter(Boolean);return D.objektive.filter(o=>{const n=(o.m+' '+o.n).toLowerCase();return w.every(x=>n.includes(x))}).slice(0,40)}
const zwischen=(l,x)=>{ // Werte zwischen zwei Messungen mitteln, l: [[x, …]]
  if(!l?.length) return null;if(x<=l[0][0]) return l[0].slice(1);for(let i=1;i<l.length;i++) if(x<=l[i][0]){const a=l[i-1],b=l[i],t=(x-a[0])/Math.max(1e-6,b[0]-a[0]);return a.slice(1).map((v,k)=>k===3&&a.length===5?v:v+(b[k+1]-v)*t)}return l.at(-1).slice(1)};
export function werte(o,info,crop){
  const f=info.brennweite||o.d?.[0]?.[0]||50,c=crop||o.c,r=v=>+v.toPrecision(5),d=zwischen(o.d,f),t=zwischen(o.t,f);let v=null;
  if(o.v){const F=[...new Set(o.v.map(q=>q[0]))],a=info.blende||8,je=F.map(x=>[x,...zwischen(o.v.filter(q=>q[0]===x).map(q=>q.slice(1)),a)]);v=zwischen(je,f)}
  return {n:o.n,u:r(21.633/c/(12/o.c)),w:r(o.c/c),...(d?{d:d.map(r)}:{}),...(t?{t:t.map(r)}:{}),...(v?{v:v.map(r)}:{}),sv:100,sr:100,farb:true};
}
// Radius im begradigten Bild → im Original, Einheit Halbdiagonale
const verz=(O,r)=>{const d=O.d;if(!d) return 1;const x=r*O.u,s=(O.sv??100)/100,p=d[3]===5?1+d[0]*x*x+d[1]*x**4:d[0]*x**3+d[1]*x*x+d[2]*x+1-d[0]-d[1]-d[2];return 1+(p-1)*s};
export function strecke(O,W,H){ // {z Vergrößerung ohne leere Ränder, hin, her}; Koordinaten um die Mitte
  const D=Math.hypot(W,H)/2,X=W/2/D,Y=H/2/D,rand=[];for(let i=0;i<=12;i++){rand.push([X,Y*i/12,1]);rand.push([X*i/12,Y,0])}
  const passt=z=>rand.every(([x,y,q])=>{const r=Math.hypot(x,y)*z,f=verz(O,r)*z;return q?x*f<=X*1.0003:y*f<=Y*1.0003});let a=.7,b=1.15;for(let i=0;i<22;i++){const m=(a+b)/2;passt(m)?a=m:b=m}const z=a;
  return {z,hin:(x,y)=>{const f=verz(O,Math.hypot(x,y)*z)*z;return [x*f,y*f]},her:(x,y)=>{const r=Math.hypot(x,y);let q=r/z;for(let i=0;i<14;i++) q=r/(verz(O,q*z)*z);const t=r?q/r:1/z;return [x*t,y*t]}};
}
// Werte für den Shader
export const fuerShader=(O,z)=>{const s=(O.sv??100)/100,d=O.d||[0,0,0],p5=d[3]===5;return {a:[O.u,z,p5?1:0,s],d:[...d.slice(0,3),p5?0:1-d[0]-d[1]-d[2]],t:O.farb&&O.t?O.t:[0,0,1,0,0,1],v:[...(O.v||[0,0,0]),O.w*O.w],r:O.v?(O.sr??100)/100:0}};

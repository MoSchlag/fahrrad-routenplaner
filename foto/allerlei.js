// Allerlei: Effekte, die aus dem fertigen Foto etwas Neues machen. Den Anfang macht das Puzzle.
// settings.puzzle = {teile,rand,grund,farbe,saat,fuge,lose:[{i,x,y,w}]}; x,y: Mitte des Teils in Anteilen des Fotos, w: Drehung in Grad
import {rahme,faktor as rahmenfaktor,untergrund} from './rahmen.js';
import {briefmarke,markenmass,postkarte,kartenmass} from './post.js';
export const neuesPuzzle=()=>({teile:48,rand:25,grund:'papier',farbe:'#2b3a4a',saat:1,fuge:50,lose:[]});
export function raster(teile,B,H){let best=null;for(let c=2;c<=40;c++)for(let r=2;r<=40;r++){const f=Math.abs(Math.log(B/c/(H/r)))*.9+Math.abs(Math.log(c*r/teile));if(!best||f<best.f) best={c,r,f}}return best}
// Größe mit dem Platz rundherum
export const puzzlemass=(p,B,H)=>{const m=p?p.rand/100*Math.min(B,H):0;return {m,W:B+2*m,H:H+2*m}};
// Es wirkt immer nur ein Effekt (settings.effekt); die Einstellungen der anderen bleiben liegen
export const EFFEKTE={puzzle:'Puzzle',marke:'Briefmarke',karte:'Postkarte'};
export const aktiv=s=>s.effekt==='ohne'?null:s.effekt?(s[s.effekt]?s.effekt:null):s.puzzle?'puzzle':null;
export const effektmass=(s,B,H)=>{const a=aktiv(s);return a==='marke'?markenmass(s.marke,B,H):a==='karte'?kartenmass(s.karte,B,H):puzzlemass(a?s.puzzle:null,B,H)};
export function effekt(c,s,o){const a=aktiv(s);return a==='marke'?briefmarke(c,s.marke,o):a==='karte'?postkarte(c,s.karte,o):a?puzzle(c,s.puzzle,o):c}
export const hatSchluss=s=>!!(aktiv(s)||s.rahmen);
export function gesamtfaktor(s,B,H){const p=effektmass(s,B,H),f=Math.max(p.W,p.H)/Math.max(B,H);return s.rahmen?f*rahmenfaktor(s.rahmen,p.W,p.H):f}
// letzter Schritt für Vorschau, Übersicht, Buch und Export: erst der Effekt, dann der Rahmen
export function fertige(c,s,{leer}={}){
  if(aktiv(s)){const q=effekt(c,s,{leer:leer&&!s.rahmen});c.width=c.height=1;c=q}
  if(s.rahmen){const q=rahme(c,s.rahmen,{leer});c.width=c.height=1;c=q}return c;
}

const wurf=(a,b,c,s)=>{let h=Math.imul(a+11,374761393)^Math.imul(b+7,668265263)^Math.imul(c+3,1274126177)^Math.imul(s+1,2246822519);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296};
// Kante von 0 bis 1 mit Nase; Punkte für drei Bögen
function nase(k,c,r,saat){const z=n=>wurf(k*100+c,r,n,saat),j=n=>(z(n)-.5)*.07,t=.095+z(9)*.02,v=z(0)<.5?-1:1,a=j(1),b=j(2),d=j(3),e=j(4),f=j(5);
  return [[0,0],[.2,a],[.5+b+e,-t+d],[.5-t+b,t+d],[.5-2*t+b-e,3*t+d],[.5+2*t+b-e,3*t+d],[.5+t+b,t+d],[.5+b+e,-t+d],[.8,f],[1,0]].map(([x,y])=>[x,y*v])}
const formen=new Map();
// Umriss jedes Teils in Bildpunkten des Fotos
export function teile(p,B,H){
  const key=[p.teile,p.saat,B,H].join();if(formen.has(key)) return formen.get(key);
  const {c,r}=raster(p.teile,B,H),w=B/c,h=H/r,waag=(x,y)=>nase(1,x,y,p.saat).map(([a,b])=>[(x+a)*w,y*h+b*w]),senk=(x,y)=>nase(2,x,y,p.saat).map(([a,b])=>[x*w+b*h,(y+a)*h]),l=[];
  const geh=(P,q,um)=>{if(um) q=[...q].reverse();for(let i=1;i<10;i+=3) P.bezierCurveTo(...q[i],...q[i+1],...q[i+2])};
  for(let y=0;y<r;y++)for(let x=0;x<c;x++){const P=new Path2D();P.moveTo(x*w,y*h);y?geh(P,waag(x,y)):P.lineTo((x+1)*w,0);x<c-1?geh(P,senk(x+1,y)):P.lineTo(B,(y+1)*h);y<r-1?geh(P,waag(x,y+1),1):P.lineTo(x*w,H);x?geh(P,senk(x,y),1):P.lineTo(0,y*h);P.closePath();l.push({P,x:(x+.5)*w,y:(y+.5)*h})}
  const naht=new Path2D();for(let y=0;y<r;y++)for(let x=0;x<c;x++){if(y){naht.moveTo(x*w,y*h);geh(naht,waag(x,y))}if(x){naht.moveTo(x*w,y*h);geh(naht,senk(x,y))}}
  const e={l,c,r,w,h,naht};formen.set(key,e);if(formen.size>6) formen.delete(formen.keys().next().value);return e;
}
const leinwand=(b,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(b));c.height=Math.max(1,Math.round(h));const x=c.getContext('2d');if(!x) throw new Error('zu groß für dieses Gerät, bitte kleinere Größe wählen');return [c,x]};
function fase(x,P,s,st){ // helle und dunkle Kante, damit die Teile dick wirken
  const d=s*.011;x.lineJoin='round';for(const [dx,dy,f,b] of [[d,d,`rgba(255,255,255,${.5*st})`,1.6],[-d,-d,`rgba(0,0,0,${.45*st})`,1.6],[0,0,`rgba(20,14,8,${.35+.45*st})`,1]]){x.save();x.translate(dx,dy);x.strokeStyle=f;x.lineWidth=Math.max(.6,d*b);x.stroke(P);x.restore()}
}
// foto: fertiges Foto. gewaehlt: Nummer des markierten Teils (nur in der Vorschau)
export function puzzle(foto,p,{leer,gewaehlt=-1}={}){
  const B=foto.width,H=foto.height,M=puzzlemass(p,B,H),T=teile(p,B,H),s=Math.min(T.w,T.h),st=p.fuge/50,lose=(p.lose||[]).filter(t=>T.l[t.i]),[aus,x]=leinwand(M.W,M.H);
  if(!(p.grund==='leer'&&leer)) untergrund(x,aus.width,aus.height,Math.min(B,H),p);
  // liegende Teile: ganzes Foto, herausgenommene ausgeschnitten, Nähte nachgezogen
  const [L,y]=leinwand(B,H);y.drawImage(foto,0,0);fase(y,T.naht,s,st);y.lineWidth=Math.max(1,s*.02);y.strokeStyle='rgba(255,255,255,.35)';y.strokeRect(0,0,B,H);y.globalCompositeOperation='destination-out';for(const t of lose) y.fill(T.l[t.i].P);
  const schatten=(d,f)=>{x.shadowColor=`rgba(0,0,0,${f})`;x.shadowBlur=s*d*1.6;x.shadowOffsetX=x.shadowOffsetY=s*d};
  x.save();schatten(.055,.6);x.drawImage(L,M.m,M.m);x.restore();L.width=L.height=1;
  for(const t of lose){const o=T.l[t.i],g=Math.ceil(Math.max(T.w,T.h)*1.9),[c,z]=leinwand(g,g);z.translate(g/2-o.x,g/2-o.y);z.save();z.clip(o.P);z.drawImage(foto,0,0);z.restore();z.save();z.clip(o.P);fase(z,o.P,s*1.5,st);z.restore();
    x.save();x.translate(M.m+t.x*B,M.m+t.y*H);x.rotate((t.w||0)*Math.PI/180);schatten(.08,.65);x.drawImage(c,-g/2,-g/2);x.restore();
    if(t.i===gewaehlt){x.save();x.translate(M.m+t.x*B,M.m+t.y*H);x.rotate((t.w||0)*Math.PI/180);x.translate(-o.x,-o.y);x.strokeStyle='#f0b429';x.lineWidth=Math.max(2,s*.035);x.stroke(o.P);x.restore()}}
  return aus;
}
// Welches Teil liegt an dieser Stelle? px,py im Gesamtbild (Bildpunkte). Obenliegende lose zuerst
let pruefer;
export function treffer(p,B,H,px,py){
  const M=puzzlemass(p,B,H),T=teile(p,B,H),x=pruefer??=document.createElement('canvas').getContext('2d'),u=px-M.m,v=py-M.m;
  for(let n=p.lose.length-1;n>=0;n--){const t=p.lose[n],o=T.l[t.i];if(!o) continue;const a=-(t.w||0)*Math.PI/180,dx=u-t.x*B,dy=v-t.y*H;if(x.isPointInPath(o.P,o.x+dx*Math.cos(a)-dy*Math.sin(a),o.y+dx*Math.sin(a)+dy*Math.cos(a))) return {i:t.i,lose:n}}
  const weg=new Set(p.lose.map(t=>t.i));for(let i=0;i<T.l.length;i++) if(!weg.has(i)&&x.isPointInPath(T.l[i].P,u,v)) return {i,lose:-1};return null;
}
// n zufällige Teile herausnehmen und rundherum verteilen
export function streue(p,B,H,n){
  const M=puzzlemass(p,B,H),T=teile(p,B,H),da=new Set(p.lose.map(t=>t.i)),frei=T.l.map((_,i)=>i).filter(i=>!da.has(i)),z=Math.random;
  for(let k=0;k<n&&frei.length;k++){const i=frei.splice(Math.floor(z()*frei.length),1)[0];let best=null;for(let v=0;v<24;v++){const seite=Math.floor(z()*4),q=z(),d=M.m*(.35+.3*z()),X=seite<2?q*B:seite===2?-d:B+d,Y=seite<2?(seite?H+d:-d):q*H,ab=Math.min(1e9,...p.lose.map(t=>Math.hypot(t.x*B-X,t.y*H-Y)));if(!best||ab>best.ab) best={X,Y,ab}}
    p.lose.push({i,x:best.X/B,y:best.Y/H,w:Math.round(z()*360-180)})}
}

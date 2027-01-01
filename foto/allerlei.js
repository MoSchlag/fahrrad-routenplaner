// Allerlei: Effekte, die aus dem fertigen Foto etwas Neues machen. Den Anfang macht das Puzzle.
// settings.puzzle = {teile,rand,grund,farbe,saat,fuge,lose:[{i,x,y,w}]}; x,y: Mitte des Teils in Anteilen des Fotos, w: Drehung in Grad
import {rahme,faktor as rahmenfaktor,untergrund} from './rahmen.js';
import {filmstreifen,streifenmass,filmplakat,plakatmass} from './film.js';
import {zeitung,zeitungmass,zeichnung,zeichnungmass} from './papier.js';
import {steckbrief,steckbriefmass,comic,comicmass} from './spass.js';
import {EXTRA} from './extra.js';
import {briefmarke,markenmass,postkarte,kartenmass} from './post.js';
export const neuesPuzzle=()=>({teile:48,rand:25,grund:'papier',farbe:'#2b3a4a',saat:1,fuge:50,lose:[]});
export function raster(teile,B,H){let best=null;for(let c=2;c<=40;c++)for(let r=2;r<=40;r++){const f=Math.abs(Math.log(B/c/(H/r)))*.9+Math.abs(Math.log(c*r/teile));if(!best||f<best.f) best={c,r,f}}return best}
// Größe mit dem Platz rundherum
export const puzzlemass=(p,B,H)=>{const m=p?p.rand/100*Math.min(B,H):0;return {m,W:B+2*m,H:H+2*m}};
// Es wirkt immer nur ein Effekt (settings.effekt); die Einstellungen der anderen bleiben liegen
export const EFFEKTE={puzzle:'Puzzle',marke:'Briefmarke',karte:'Postkarte',streifen:'Filmstreifen',plakat:'Filmplakat',zeitung:'Zeitungsseite',zeichnung:'Zeichnung',steckbrief:'Steckbrief',comic:'Comic',...Object.fromEntries(Object.entries(EXTRA).map(([k,e])=>[k,e.n]))};
// Gruppen für die Auswahl
export const GRUPPEN={'Papier und Post':['puzzle','marke','karte','zeitung','steckbrief','kalender'],'Film und Musik':['streifen','plakat','magazin','platte','comic'],'Kunst und Zauber':['zeichnung','gemaelde','fenster','sammel','kugel']};
export const brauchtMotiv=s=>!!s.motiv&&(aktiv(s)==='plakat'&&!s.plakat.motivId||aktiv(s)==='zeichnung'&&s.zeichnung.nur||aktiv(s)==='steckbrief'||EXTRA[aktiv(s)]?.motiv);
export const aktiv=s=>s.effekt==='ohne'?null:s.effekt?(s[s.effekt]?s.effekt:null):s.puzzle?'puzzle':null;
export const effektmass=(s,B,H)=>{const a=aktiv(s);if(EXTRA[a]) return EXTRA[a].mass(s[a],B,H);return a==='marke'?markenmass(s.marke,B,H):a==='karte'?kartenmass(s.karte,B,H):a==='streifen'?streifenmass(s.streifen,B,H):a==='plakat'?plakatmass(s.plakat,B,H):a==='zeitung'?zeitungmass(s.zeitung,B,H):a==='zeichnung'?zeichnungmass(s.zeichnung,B,H):a==='steckbrief'?steckbriefmass(s.steckbrief,B,H):a==='comic'?comicmass(s.comic,B,H):puzzlemass(a?s.puzzle:null,B,H)};
export function effekt(c,s,o){const a=aktiv(s);if(EXTRA[a]) return EXTRA[a].male(c,s[a],o||{});return a==='marke'?briefmarke(c,s.marke,o):a==='karte'?postkarte(c,s.karte,o):a==='streifen'?filmstreifen(c,s.streifen,o):a==='plakat'?filmplakat(c,s.plakat,o):a==='zeitung'?zeitung(c,s.zeitung,o):a==='zeichnung'?zeichnung(c,s.zeichnung,o):a==='steckbrief'?steckbrief(c,s.steckbrief,o):a==='comic'?comic(c,s.comic,o):a?puzzle(c,s.puzzle,o):c}
export const hatSchluss=s=>!!(aktiv(s)||s.rahmen);
export function gesamtfaktor(s,B,H){const p=effektmass(s,B,H),f=Math.max(p.W,p.H)/Math.max(B,H);return s.rahmen?f*rahmenfaktor(s.rahmen,p.W,p.H):f}
// letzter Schritt für Vorschau, Übersicht, Buch und Export: erst der Effekt, dann der Rahmen
export function fertige(c,s,{leer,bilder,motiv}={}){
  if(aktiv(s)){const q=effekt(c,s,{leer:leer&&!s.rahmen,bilder,motiv});c.width=c.height=1;c=q}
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
// ---- Plastik: aus einer Höhenkarte (Abstand zur Kante) Licht, Glanz und dunkle Fugen rechnen
const VS=`#version 300 es
in vec2 p;out vec2 v;void main(){v=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0,1);}`,FS=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D uF,uH;uniform vec4 uT;uniform vec2 uS,uL;uniform float uK;
float h(vec2 u){return texture(uH,u).r;}
float g(vec2 u){float s=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)s+=h(u+vec2(i,j)*uS*.7)*(i==0?2.:1.)*(j==0?2.:1.);return s/16.;}
void main(){vec2 u=uT.xy+v*uT.zw;vec4 c=texture(uF,u);if(c.a<.004){o=vec4(0);return;}c.rgb/=c.a;
 vec2 d=vec2(g(u+vec2(uS.x,0))-g(u-vec2(uS.x,0)),g(u+vec2(0,uS.y))-g(u-vec2(0,uS.y)));float l=-dot(d,uL)*2.6*uK,H=h(u);
 vec3 r=c.rgb*(1.+clamp(l,-.8,.9)*.75);r+=vec3(1.,.97,.9)*(.30*smoothstep(.06,1.,l)+.10*max(l,0.));r*=1.-.45*smoothstep(-.05,-.9,l);
 float f=smoothstep(.42,.0,H)*min(1.,uK);r*=1.-.72*f;r=clamp(r,0.,1.);o=vec4(r,c.a);}`;
let licht;
function beleuchte(F,H,schritt,winkel,k){ // schritt: Abtastweite in Bildpunkten der Höhenkarte
  if(licht?.g.isContextLost()) licht=null;
  if(!licht){const c=document.createElement('canvas'),g=c.getContext('webgl2',{alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:true});if(!g) return F;const p=g.createProgram();for(const [t,q] of [[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,FS]]){const x=g.createShader(t);g.shaderSource(x,q);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)||'Puzzle');g.attachShader(p,x)}
    g.bindAttribLocation(p,0,'p');g.linkProgram(p);g.useProgram(p);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);licht={c,g,p}}
  const {c,g,p}=licht,u=n=>g.getUniformLocation(p,n),t=[F,H].map((q,i)=>{const t=g.createTexture();g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,q);for(const [a,b] of [[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]]) g.texParameteri(g.TEXTURE_2D,a,b);return t});
  g.uniform1i(u('uF'),0);g.uniform1i(u('uH'),1);g.uniform2f(u('uS'),schritt/H.width,schritt/H.height);const a=-winkel*Math.PI/180;g.uniform2f(u('uL'),-.6*Math.cos(a)+.8*Math.sin(a),-.6*Math.sin(a)-.8*Math.cos(a));g.uniform1f(u('uK'),k);
  const [A,y]=leinwand(F.width,F.height),K=2048;for(let b=0;b<F.height;b+=K)for(let q=0;q<F.width;q+=K){const w=Math.min(K,F.width-q),h=Math.min(K,F.height-b);if(c.width!==w||c.height!==h){c.width=w;c.height=h}g.viewport(0,0,w,h);g.uniform4f(u('uT'),q/F.width,b/F.height,w/F.width,h/F.height);g.drawArrays(g.TRIANGLE_STRIP,0,4);y.drawImage(c,q,b)}
  t.forEach(x=>g.deleteTexture(x));return A;
}
// gewölbte Kante: von breit und hell nach schmal und dunkel übereinander gezogene Linien
function hoehe(x,P,breit){x.lineJoin=x.lineCap='round';const n=16;for(let i=0;i<n;i++){const d=1-i/n,h=Math.sqrt(1-(1-d)**2);x.strokeStyle=`rgb(${[0,0,0].map(()=>Math.round(255*Math.max(0,h-.02)))})`;x.lineWidth=Math.max(.5,breit*d);x.stroke(P)}}
const gefaerbt=(c,f)=>{const [k,x]=leinwand(c.width,c.height);x.drawImage(c,0,0);x.globalCompositeOperation='source-in';x.fillStyle=f;x.fillRect(0,0,k.width,k.height);return k};
// foto: fertiges Foto. gewaehlt: Nummer des markierten Teils (nur in der Vorschau)
export function puzzle(foto,p,{leer,gewaehlt=-1}={}){
  const B=foto.width,H=foto.height,M=puzzlemass(p,B,H),T=teile(p,B,H),s=Math.min(T.w,T.h),k=p.fuge/50,lose=(p.lose||[]).filter(t=>T.l[t.i]),[aus,x]=leinwand(M.W,M.H),breit=s*.15,dick=s*.05*Math.min(1.4,.35+.65*k);
  if(!(p.grund==='leer'&&leer)) untergrund(x,aus.width,aus.height,Math.min(B,H),p);
  const schatten=(d,f)=>{x.shadowColor=`rgba(0,0,0,${f})`;x.shadowBlur=s*d*1.6;x.shadowOffsetX=x.shadowOffsetY=s*d};
  // Pappe: dieselbe Form mehrmals nach rechts unten versetzt, darüber das beleuchtete Teil
  const stapel=(c,X,Y,w,d,sch)=>{const pappe=gefaerbt(c,'#8d7a5c'),n=Math.max(2,Math.min(9,Math.round(d)));for(let i=n;i>=0;i--){x.save();if(i===n) schatten(...sch);x.translate(X+d*i/n,Y+d*i/n);x.rotate(w);x.drawImage(i?pappe:c,-c.width/2,-c.height/2);x.restore()}pappe.width=pappe.height=1};
  const [L,y]=leinwand(B,H);y.drawImage(foto,0,0);y.globalCompositeOperation='destination-out';for(const t of lose) y.fill(T.l[t.i].P);
  const zh=Math.min(1,2048/Math.max(B,H)),[G,q]=leinwand(B*zh,H*zh);q.fillStyle='#fff';q.fillRect(0,0,G.width,G.height);q.scale(G.width/B,G.height/H);const rand=new Path2D();rand.rect(0,0,B,H);const alles=new Path2D();alles.addPath(T.naht);alles.addPath(rand);hoehe(q,alles,breit);
  const E=beleuchte(L,G,Math.max(1,breit*zh*.07),0,k);if(E!==L) L.width=L.height=1;stapel(E,M.m+B/2,M.m+H/2,0,dick,[.07,.6]);E.width=E.height=1;
  for(const t of lose){const o=T.l[t.i],g=Math.ceil(Math.max(T.w,T.h)*1.9),[c,z]=leinwand(g,g);z.translate(g/2-o.x,g/2-o.y);z.clip(o.P);z.drawImage(foto,0,0);
    const f=Math.min(1,512/g),[h,v]=leinwand(g*f,g*f);v.fillStyle='#fff';v.fillRect(0,0,h.width,h.height);v.scale(h.width/g,h.height/g);v.translate(g/2-o.x,g/2-o.y);hoehe(v,o.P,breit);const X=M.m+t.x*B,Y=M.m+t.y*H,w=(t.w||0)*Math.PI/180;stapel(beleuchte(c,h,Math.max(1,breit*f*.07),t.w||0,k),X,Y,w,dick*1.25,[.11,.65]);
    if(t.i===gewaehlt){x.save();x.translate(X,Y);x.rotate(w);x.translate(-o.x,-o.y);x.strokeStyle='#f0b429';x.lineWidth=Math.max(2,s*.035);x.stroke(o.P);x.restore()}}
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

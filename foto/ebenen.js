// Ebenen über (oder hinter) dem entwickelten Foto: Text, Bilder, Pinsel, Farbflächen und Einstellungsebenen, mit Masken, Schnittmasken und Gruppen.
// s.ebenen läuft von unten nach oben. Eine Gruppe ist ein eigener Eintrag direkt über ihren Mitgliedern (e.in = id der Gruppe).
import {rahme,mass} from './rahmen.js';
import {kurve} from './entwickeln.js';
import {entpacke} from './auswahl.js';
import {ausBild} from './lut.js';
import {filterDa,ausblenden,istMehr,mische,istUnscharf,filtere,hatFilter,filterRand} from './filter.js';
import {linienzug,knoten,zeichnePfad,verzerrt,verzerre,hin,FORMEN} from './formen.js';
import {istBahn,aufBahn,kachele,stufe,satz,setze,hatFx,fxRand,wende} from './effekte.js';
// Ebenen (Text und Bilder) über das entwickelte Foto legen. B/H: Ausgabegröße in Pixeln des Zielfelds
export const MISCHEN={'source-over':'Normal',multiply:'Multiplizieren',screen:'Negativ multiplizieren',overlay:'Ineinanderkopieren','soft-light':'Weiches Licht','hard-light':'Hartes Licht',darken:'Abdunkeln',lighten:'Aufhellen','color-dodge':'Farbig abwedeln','color-burn':'Farbig nachbelichten',luminosity:'Luminanz',color:'Farbe',hue:'Farbton',saturation:'Sättigung',difference:'Differenz',exclusion:'Ausschluss',lighter:'Linear abwedeln'};
// nur für Ebenen und Gruppen, nicht für Effekte
export const MISCHEN_MEHR={'linear-burn':'Linear nachbelichten','linear-light':'Lineares Licht','vivid-light':'Strahlendes Licht','pin-light':'Lichtpunkt','hard-mix':'Hart mischen','darker-color':'Dunklere Farbe','lighter-color':'Hellere Farbe',subtract:'Subtrahieren',divide:'Dividieren'};
const isoliert=g=>!!g&&(hatFx(g)||!!g.misch);
// eingefügtes Bild mit Rand; die letzten fertigen bleiben liegen, damit Verschieben flüssig ist
const fertige=new Map();
function gerahmt(b,e,w){
  const px=Math.min(b.width,2**Math.ceil(Math.log2(Math.max(64,w)))),k=JSON.stringify([e.id,b.nr||0,px,!!e.spiegel,e.rahmen]);let c=fertige.get(k);if(c){fertige.delete(k);fertige.set(k,c);return c}
  const q=document.createElement('canvas');q.width=Math.round(px);q.height=Math.max(1,Math.round(px*b.height/b.width));const x=q.getContext('2d');x.imageSmoothingQuality='high';if(e.spiegel){x.translate(q.width,0);x.scale(-1,1)}x.drawImage(b,0,0,q.width,q.height);
  c=rahme(q,e.rahmen,{leer:true});fertige.set(k,c);if(fertige.size>8) fertige.delete(fertige.keys().next().value);return c;
}
export const hatHinter=s=>!!s.motiv&&s.ebenen.some(e=>e.hinter&&!e.aus&&e.art!=='gruppe');
// Ebenen, die immer das ganze Foto bedecken
export const istVoll=e=>/^(farbe|flaeche|pinsel)$/.test(e.art);
export const ARTEN={text:'Text',bild:'Bild',farbe:'Einstellung',flaeche:'Farbfläche',pinsel:'Pinsel',vektor:'Form',gruppe:'Gruppe'};
export const EINSTELLUNG={hell:'Helligkeit',kontrast:'Kontrast',saett:'Sättigung',warm:'Temperatur',toen:'Tönung',farbton:'Farbton'};
export const ebenenname=e=>e.art==='text'?`Text: ${e.text}`:e.art==='bild'?`${e.smart?'Smart Object':'Bild'}: ${e.name}`:e.name||(e.art==='vektor'&&FORMEN[e.form])||ARTEN[e.art];

// ---- Reihenfolge: Gruppen bleiben mit ihren Mitgliedern zusammen
// Auch eine Gruppe kann mit „in“ zu einer anderen gehören
const gruppen=E=>new Map(E.filter(e=>e.art==='gruppe').map(e=>[e.id,e]));
export function kette(E,e){const G=E instanceof Map?E:gruppen(E),l=[];for(let g=e.in&&G.get(e.in);g&&!l.includes(g)&&g!==e;g=g.in&&G.get(g.in)) l.push(g);return l} // umschließende Gruppen, von innen nach außen
export const mitglieder=(E,e)=>{if(e.art!=='gruppe') return [e];const G=gruppen(E);return E.filter(k=>k!==e&&kette(G,k).includes(e))}; // mit allem, was in Untergruppen liegt
const bloecke=(E,inn=null)=>{const G=gruppen(E);if(inn===null) for(const e of E) if(e.in){let g=G.get(e.in),n=0;while(g&&g!==e&&g.in&&n++<99) g=G.get(g.in);if(!G.has(e.in)||g===e||n>98) delete e.in}
  return E.filter(e=>(e.in||null)===inn).map(e=>e.art==='gruppe'?[...bloecke(E,e.id).flat(),e]:[e])};
export function ordne(E){E.splice(0,E.length,...bloecke(E).flat());return E}
export function schiebe(E,e,n){ // n: 1 nach vorn, -1 nach hinten; was auf eine Ebene zugeschnitten ist, wandert mit ihr
  ordne(E);const L=bloecke(E,e.in||null),fertig=l=>{const neu=l.flat();if(e.in){const ab=Math.min(...neu.map(k=>E.indexOf(k)));E.splice(ab,neu.length,...neu)}else E.splice(0,E.length,...neu);return true};
  if(e.schnitt){const i=L.findIndex(b=>b[0]===e),nb=L[i+n];if(!nb?.[0].schnitt||nb.length>1) delete e.schnitt;if(n>0&&!e.schnitt||!nb) return true;[L[i],L[i+n]]=[nb,L[i]];return fertig(L)}
  const P=[];for(const b of L) if(b[0].schnitt&&b.length===1&&P.length) P.at(-1).push(...b);else P.push([...b]);
  const i=P.findIndex(b=>b.includes(e)),j=i+n;if(!P[j]) return false;[P[i],P[j]]=[P[j],P[i]];return fertig(P);
}
// Ebene oder Gruppe an eine andere Stelle legen. wo: 'ueber' oder 'unter' z, 'hinein' in die Gruppe z; ohne z ganz nach unten
export function verlege(E,e,z,wo){
  const gr=e.art==='gruppe',B=gr?[...mitglieder(E,e),e]:[e];if(!gr&&!e.schnitt) for(let i=E.indexOf(e)+1;E[i]?.schnitt&&E[i].art!=='gruppe'&&E[i].in===e.in;i++) B.push(E[i]);if(z&&B.includes(z)) return false;
  const vorher=[...E],inn=e.in||null,ziel=!z?null:wo==='hinein'?z.id:z.in||null,R=E.filter(k=>!B.includes(k));let i=0;
  if(z){const a=R.indexOf(z);i=wo==='hinein'?a:wo==='ueber'?a+1:z.art==='gruppe'?a-mitglieder(R,z).length:a}
  if(!e.schnitt||gr) while(R[i]?.schnitt&&R[i].art!=='gruppe'&&(R[i].in||null)===ziel) i++; // nicht zwischen eine Ebene und das, was auf sie zugeschnitten ist
  R.splice(i,0,...B);for(const k of gr?[e]:B){if(ziel) k.in=ziel;else delete k.in}if(e.schnitt){const u=R[i-1];if(!u||u.art==='gruppe'||(u.in||null)!==ziel) delete e.schnitt}
  // war unten nur noch Zugeschnittenes übrig, hat es keine Unterlage mehr
  R.forEach((k,j)=>{if(k.schnitt){const u=R[j-1];if(!u||u.art==='gruppe'||(u.in||null)!==(k.in||null)) delete k.schnitt}});E.splice(0,E.length,...R);ordne(E);return inn!==ziel||E.some((k,j)=>k!==vorher[j]);
}

// ---- Zeichnen
// Strich mit weicher Kante: abgestufte Breiten ergeben zusammen einen gleichmäßigen Übergang (Safari kennt ctx.filter nicht)
function strich(x,z,w,h,art,farbe){
  const r=Math.max(.5,z.r*w),n=(z.weich??.5)>.03?Math.round(Math.max(14,Math.min(64,r*(z.weich??.5)/3))):1;x.save();x.lineCap=x.lineJoin='round';x.strokeStyle=farbe;x.globalCompositeOperation=art;
  const weg=()=>{x.beginPath();z.p.forEach((q,i)=>i?x.lineTo(q[0]*w,q[1]*h):x.moveTo(q[0]*w,q[1]*h));if(z.p.length===1) x.lineTo(z.p[0][0]*w+.01,z.p[0][1]*h)};weg();
  for(let i=0;i<n;i++){x.globalAlpha=1/(n-i);x.lineWidth=Math.max(.5,2*r*(1-(n>1?(z.weich??.5)*i/n:0)));x.stroke()}x.restore();
}
const neueFlaeche=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,w);c.height=Math.max(1,h);return c};
// Maske einer Ebene als Deckung (undurchsichtig = sichtbar) in ihrem eigenen Rechteck
const masken=new Map();
function maske(e,b,h,bilder){
  const M=e.maske,mb=M.bild&&bilder.get(M.bild),f=(M.bild?2400:1200)/Math.max(b,h),W=Math.max(2,Math.round(b*f)),H=Math.max(2,Math.round(h*f)),L=M.striche||[],alt=L.slice(0,-1);
  const schl=l=>JSON.stringify([W,H,M.ki?[M.ki.w,M.ki.h,M.ki.d.length,M.ki.d.slice(0,400),M.ki.d.slice(-400)]:0,M.leer||0,mb?M.bild:0,l]),hol=(k,bau)=>{let c=masken.get(k);if(!c) c=bau();masken.delete(k);masken.set(k,c);while(masken.size>10) masken.delete(masken.keys().next().value);return c};
  const grund=()=>{const c=neueFlaeche(W,H),x=c.getContext('2d');if(mb){x.imageSmoothingQuality='high';x.drawImage(mb,0,0,W,H)}else if(M.ki){const q=entpacke(M.ki),t=neueFlaeche(M.ki.w,M.ki.h),I=new ImageData(M.ki.w,M.ki.h);for(let i=0;i<q.length;i++) I.data[i*4+3]=q[i];t.getContext('2d').putImageData(I,0,0);x.imageSmoothingQuality='high';x.drawImage(t,0,0,W,H)}else if(!M.leer) x.fillRect(0,0,W,H);return c};
  const male=(c,l)=>{const x=c.getContext('2d');for(const z of l) strich(x,z,W,H,z.weg?'destination-out':'source-over','#000');return c};
  if(!L.length) return hol(schl([]),grund);
  // alles bis auf den letzten Strich bleibt liegen, damit Malen flüssig ist
  return hol(schl(L),()=>{const u=hol(schl(alt),()=>male(grund(),alt)),c=neueFlaeche(W,H);c.getContext('2d').drawImage(u,0,0);return male(c,L.slice(-1))});
}
export function ebenenmass(x,e,bilder,B,H=B){ // Breite und Höhe einer Ebene
  if(istVoll(e)) return [B,H];
  if(istBahn(e)) return [e.bw*B,e.bw*B*e.hv];
  if(e.art==='text'){const g=e.gr*B,{w,h}=satz(x,e.text?e:{...e,text:' '},g);return [w+g*.3,h]}
  if(e.hv) return [e.gr*B,e.gr*B*e.hv];
  const b=bilder.get(e.id),w=e.gr*B,h=b?w*b.height/b.width:w;if(e.rahmen){const m=mass(e.rahmen,w,h);return [m.dw*m.k,m.dh*m.k]}return [w,h];
}
const lage=(x,e,B,H)=>{if(istVoll(e)) x.translate(B/2,H/2);else{x.translate(e.x*B,e.y*H);x.rotate((e.w||0)*Math.PI/180)}};
// Smart Object: eigene kleine Ebenenliste in s.smart, die beliebig viele Ebenen gemeinsam zeigen
export function bilderVon(E,smart,tief=0){return E.flatMap(e=>[e.art==='bild'&&e.id,e.maske?.bild,e.fx?.muster?.bild,e.muster?.bild,e.werte?.lut?.bild,e.filter?.maske?.bild,...(e.smart&&smart?.[e.smart]&&tief<6?bilderVon(smart[e.smart].ebenen,smart,tief+1):[])]).filter(Boolean)}
export function raeumeSmart(s){if(!s.smart) return;const da=new Set(),geh=E=>{for(const e of E) if(e.smart&&!da.has(e.smart)&&s.smart[e.smart]){da.add(e.smart);geh(s.smart[e.smart].ebenen)}};geh(s.ebenen);for(const k in s.smart) if(!da.has(k)) delete s.smart[k];if(!da.size) s.smart=null}
const smarte=new Map();let zaehler=0,tiefe=0;
function smartbild(e,s,bilder,w){
  const S=s.smart?.[e.smart];if(!S||tiefe>5) return null;const px=Math.min(4096,2**Math.ceil(Math.log2(Math.max(64,w)))),f=Math.min(1,4096/(px*S.H/S.W)),W=Math.round(px*f),H=Math.max(1,Math.round(W*S.H/S.W)),k=JSON.stringify([e.smart,W,bilderVon(S.ebenen,s.smart).map(i=>bilder.has(i)?1:0).join(''),S.ebenen.some(k=>k.smart)?s.smart:S]);
  let c=smarte.get(k);if(!c){c=neueFlaeche(W,H);c.nr=++zaehler;const y=c.getContext('2d');tiefe++;try{legeEbenen(y,{ebenen:S.ebenen,smart:s.smart},bilder,W,H)}finally{tiefe--}}smarte.delete(k);smarte.set(k,c);while(smarte.size>6) smarte.delete(smarte.keys().next().value);return c;
}
function innen(x,e,s,bilder,B,H){ // Inhalt um die Mitte herum, ohne Lage und Verzerrung
  if(e.art==='text'){const g=e.gr*B;if(e.schatten){x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=g*.15;x.shadowOffsetY=g*.03}istBahn(e)?aufBahn(x,e,g,linienzug(e.teile,e.bw*B,e.bw*B*e.hv)):setze(x,e,g)}
  else if(e.art==='vektor'){const w=e.gr*B,h=w*e.hv;zeichnePfad(x,knoten(e),w,h);if(e.schatten){x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=B*.015;x.shadowOffsetY=B*.005}x.lineJoin=x.lineCap=e.form==='rechteck'&&!e.rund?'miter':'round';if(x.lineCap!=='round') x.lineCap='butt';
    if(e.fuell){x.fillStyle=e.farbe;x.fill(e.regel==='voll'?'nonzero':'evenodd');x.shadowColor='transparent'}if(e.rand){x.strokeStyle=e.randfarbe;x.lineWidth=e.rand*B;x.stroke()}}
  else if(e.art==='flaeche'&&e.verlauf==='muster') kachele(x,e.muster,bilder,B,-B/2,-H/2,-B/2,-H/2,B,H);
  else if(e.art==='flaeche'){const a=(e.winkel??90)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),l=(Math.abs(c)*B+Math.abs(s)*H)/2;let f=e.farbe;
    if(e.verlauf){f=e.verlauf==='kreis'?x.createRadialGradient(0,0,0,0,0,Math.hypot(B,H)/2):x.createLinearGradient(-c*l,-s*l,c*l,s*l);stufe(f,e.stufen||[[0,e.farbe],[1,e.durchsichtig?e.farbe:e.farbe2,e.durchsichtig?0:1]])}
    x.fillStyle=f;x.fillRect(-B/2,-H/2,B,H)}
  else if(e.art==='pinsel'){x.translate(-B/2,-H/2);for(const z of e.striche||[]) strich(x,z,B,H,z.weg?'destination-out':'source-over',z.farbe||'#fff')}
  else if(e.art==='bild'){const w=e.gr*B,b=e.smart?smartbild(e,s,bilder,w):bilder.get(e.id);if(b){const h=w*(e.hv||b.height/b.width);x.imageSmoothingQuality='high';if(e.rahmen){const m=mass(e.rahmen,w,h),g=gerahmt(b,e,w);x.drawImage(g,-m.W*m.k/2,-m.H*m.k/2,m.W*m.k,m.H*m.k)}else{x.scale(e.spiegel?-1:1,1);x.drawImage(b,-w/2,-h/2,w,h)}}}
}
function inhalt(x,e,s,bilder,B,H){ // Ebene selbst, ohne Maske (bei Verzerrung schon mit); x steht in Fotolage
  x.save();lage(x,e,B,H);
  if(!verzerrt(e)||istVoll(e)) innen(x,e,s,bilder,B,H);
  else{const [b,h]=ebenenmass(x,e,bilder,B,H),z=Math.min(1,3000/Math.max(b,h)),c=neueFlaeche(Math.ceil(b*z),Math.ceil(h*z)),y=c.getContext('2d');y.scale(c.width/b,c.height/h);y.translate(b/2,h/2);y.save();innen(y,e,s,bilder,B,H);y.restore();
    if(e.maske&&!e.maske.aus){y.globalCompositeOperation='destination-in';if(e.spiegel) y.scale(-1,1);y.drawImage(maske(e,b,h,bilder),-b/2,-h/2,b,h)}verzerre(x,c,e,b,h);c.width=c.height=1}
  x.restore();
}
const masken_=maske;
const hatMaske=e=>!!e.maske&&!e.maske.aus&&!(verzerrt(e)&&!istVoll(e));
function maskiere(x,e,bilder,B,H){x.save();x.globalCompositeOperation='destination-in';const [b,h]=ebenenmass(x,e,bilder,B,H);lage(x,e,B,H);if(e.spiegel) x.scale(-1,1);x.imageSmoothingQuality='high';x.drawImage(maske(e,b,h,bilder),-b/2,-h/2,b,h);x.restore()}

// Einstellungsebene: rechnet die Farben einer Leinwand auf der Grafikkarte um
const FFS=`#version 300 es
precision highp float;precision highp sampler3D;in vec2 v;out vec4 o;uniform sampler3D lut;uniform float nL;uniform vec4 S[9];uniform int mitS;uniform sampler2D t,k;
// Selektive Farbkorrektur: je Bereich Cyan, Magenta, Gelb, Schwarz; 1 relativ, 2 absolut
vec3 selektiv(vec3 c){float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),md=c.r+c.g+c.b-mx-mn,w[9];w[0]=c.r==mx?mx-md:0.;w[1]=c.b==mn?md-mn:0.;w[2]=c.g==mx?mx-md:0.;w[3]=c.r==mn?md-mn:0.;w[4]=c.b==mx?mx-md:0.;w[5]=c.g==mn?md-mn:0.;w[6]=max(0.,mn-.5)*2.;w[7]=1.-(abs(mx-.5)+abs(mn-.5));w[8]=max(0.,.5-mx)*2.;
 vec3 s=vec3(0);for(int i=0;i<9;i++){if(w[i]<=0.)continue;vec3 q=(-1.-S[i].xyz)*S[i].w-S[i].xyz;if(mitS==1)q*=1.-c;s+=clamp(q,-c,1.-c)*w[i];}return clamp(c+s,0.,1.);}
uniform bool mitK,mitM;uniform mat3 M;uniform vec3 MK;uniform float a[6];
void main(){vec4 q=texture(t,v);if(q.a<=0.){o=vec4(0);return;}vec3 c=q.rgb/q.a;
 c*=vec3(1.+a[3]*.22,1.-a[4]*.16,1.-a[3]*.22);c=a[0]>0.?1.-pow(max(1.-c,0.),vec3(1.+a[0]*1.3)):c*(1.+a[0]*.8);c=clamp(c,0.,1.);
 if(a[1]>0.){vec3 s=c*c*(3.-2.*c);c=mix(c,mix(s,s*s*(3.-2.*s),.4),a[1]);}else c=mix(c,vec3(.5),-a[1]*.7);
 float w=a[5]*3.14159265;if(w!=0.){float C=cos(w),S=sin(w);vec3 k=vec3(.57735);c=c*C+cross(k,c)*S+k*dot(k,c)*(1.-C);}
 float y=dot(c,vec3(.2126,.7152,.0722));c=clamp(y+(c-y)*(a[2]>0.?1.+a[2]*1.2:1.+a[2]),0.,1.);
 if(mitM)c=clamp(c*M+MK,0.,1.);if(mitS>0)c=selektiv(c);if(mitK){vec3 q=(c*255.+.5)/256.;c=vec3(texture(k,vec2(q.r,.5)).r,texture(k,vec2(q.g,.5)).g,texture(k,vec2(q.b,.5)).b);}if(nL>0.)c=texture(lut,(c*(nL-1.)+.5)/nL).rgb;o=vec4(c*q.a,q.a);}`;
let filter;
export const neueKurven=()=>Object.fromEntries(['rgb','r','g','b'].map(k=>[k,[[0,0],[255,255]]]));
const gerade=K=>Object.values(K).every(p=>p.every(q=>q[0]===q[1])&&p[0][0]===0&&p.at(-1)[0]===255);
function bauFilter(){
  const c=document.createElement('canvas'),g=c.getContext('webgl2',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});if(!g) throw new Error('Dieses Gerät bietet kein WebGL 2.');const p=g.createProgram();
  for(const [t,s] of [[g.VERTEX_SHADER,`#version 300 es\nin vec2 p;out vec2 v;void main(){v=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0,1);}`],[g.FRAGMENT_SHADER,FFS]]){const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS)&&!g.isContextLost()) throw new Error(g.getShaderInfoLog(x));g.attachShader(p,x)}
  g.bindAttribLocation(p,0,'p');g.linkProgram(p);g.useProgram(p);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
  const tex=()=>{g.bindTexture(g.TEXTURE_2D,g.createTexture());for(const [k,v] of [[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.NEAREST],[g.TEXTURE_MAG_FILTER,g.NEAREST]]) g.texParameteri(g.TEXTURE_2D,k,v)};g.activeTexture(g.TEXTURE1);tex();g.uniform1i(g.getUniformLocation(p,'k'),1);g.uniform1i(g.getUniformLocation(p,'lut'),2);g.activeTexture(g.TEXTURE0);tex();
  return {c,g,S:g.getUniformLocation(p,'S'),mitS:g.getUniformLocation(p,'mitS'),nL:g.getUniformLocation(p,'nL'),mitM:g.getUniformLocation(p,'mitM'),M:g.getUniformLocation(p,'M'),MK:g.getUniformLocation(p,'MK'),mitK:g.getUniformLocation(p,'mitK'),a:g.getUniformLocation(p,'a')};
}
function ladeLut(id,bilder){ // Tabelle einmal hochladen; gibt ihre Kantenlänge oder 0 zurück
  const {g}=filter,b=bilder?.get(id);if(!b) return 0;if(filter.lut===id) return filter.n;const {n,d}=ausBild(b);g.activeTexture(g.TEXTURE2);if(!filter.T3){filter.T3=g.createTexture();g.bindTexture(g.TEXTURE_3D,filter.T3);for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T,g.TEXTURE_WRAP_R]) g.texParameteri(g.TEXTURE_3D,k,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_3D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_3D,g.TEXTURE_MAG_FILTER,g.LINEAR)}
  g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);g.texImage3D(g.TEXTURE_3D,0,g.RGBA8,n,n,n,0,g.RGBA,g.UNSIGNED_BYTE,d);g.activeTexture(g.TEXTURE0);filter.lut=id;return filter.n=n;
}
function faerbe(von,zu,w,bilder){ // von und zu: gleich große Leinwände, in Kacheln wegen der Grenzen auf dem iPad
  if(!filter||filter.g.isContextLost()) filter=bauFilter();const {c,g}=filter,K=2048,y=zu.getContext('2d'),t=neueFlaeche(Math.min(K,von.width),Math.min(K,von.height)),x=t.getContext('2d');
  if(c.width!==t.width||c.height!==t.height){c.width=t.width;c.height=t.height}g.viewport(0,0,c.width,c.height);g.uniform1fv(filter.a,Object.keys(EINSTELLUNG).map(k=>(w?.[k]||0)/100));
  const K4=w?.kurven&&!gerade(w.kurven)?w.kurven:null;g.uniform1i(filter.mitK,!!K4);g.uniform1f(filter.nL,w?.lut?ladeLut(w.lut.bild,bilder):0);const sl=w?.selektiv;g.uniform1i(filter.mitS,sl?sl.abs?2:1:0);if(sl) g.uniform4fv(filter.S,sl.l.flat().map(v=>v/100));const m=w?.matrix;g.uniform1i(filter.mitM,!!m);if(m){g.uniformMatrix3fv(filter.M,false,m.slice(0,9));g.uniform3fv(filter.MK,m.slice(9))}g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  if(K4){const M=kurve(K4.rgb),F=['r','g','b'].map(k=>kurve(K4[k])),d=new Uint8Array(1024),kl=v=>Math.max(0,Math.min(255,v));for(let i=0;i<256;i++){F.forEach((f,k)=>d[i*4+k]=Math.round(kl(M(kl(f(i/255))/255))));d[i*4+3]=255}g.activeTexture(g.TEXTURE1);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,256,1,0,g.RGBA,g.UNSIGNED_BYTE,d);g.activeTexture(g.TEXTURE0)}
  g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);y.save();y.setTransform(1,0,0,1,0,0);y.globalCompositeOperation='copy';y.globalAlpha=1;if(von.width>K||von.height>K){y.clearRect(0,0,zu.width,zu.height);y.globalCompositeOperation='source-over'}
  for(let b=0;b<von.height;b+=K)for(let a=0;a<von.width;a+=K){x.globalCompositeOperation='copy';x.drawImage(von,-a,-b);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,t);g.drawArrays(g.TRIANGLE_STRIP,0,4);y.drawImage(c,a,b)}
  y.restore();
}

// Zwischenflächen in der Größe des Ziels; große werden danach wieder freigegeben
const vorrat=[];
function zwischen(x,i){const c=vorrat[i+tiefe*3]??=document.createElement('canvas'),q=x.canvas;if(c.width!==q.width||c.height!==q.height){c.width=q.width;c.height=q.height}const y=c.getContext('2d');y.setTransform(1,0,0,1,0,0);y.globalAlpha=1;y.globalCompositeOperation='source-over';y.clearRect(0,0,c.width,c.height);y.setTransform(x.getTransform());return y}
const lege=(x,c,deck,misch,wenn)=>{if(wenn) c=ausblenden(x.canvas,c,wenn);if(istMehr(misch)){const q=mische(x.canvas,c,deck,misch);x.save();x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='copy';x.drawImage(q,0,0);x.restore();return}x.save();x.setTransform(1,0,0,1,0,0);x.globalAlpha=deck;x.globalCompositeOperation=misch||'source-over';x.drawImage(c,0,0);x.restore()};
// halb durchsichtige Stellen deckend machen, Farbe bleibt: mehrfach unter sich selbst legen
function deckend(c,y){const x=c.getContext('2d');for(let i=0;i<7;i++){y.save();y.setTransform(1,0,0,1,0,0);y.globalAlpha=1;y.globalCompositeOperation='copy';y.drawImage(c,0,0);y.restore();lege(x,y.canvas,1,'destination-over')}}
// ---- Ebeneneffekte: nur der betroffene Ausschnitt wird gerechnet, mit genug Rand für weiche Schatten
export function umfang(x,e,bilder,B,H){ // gezeichneter Bereich einer Ebene in Fotolage
  if(istVoll(e)) return {l:0,o:0,r:B,u:H};const [b,h]=ebenenmass(x,e,bilder,B,H),w=(e.w||0)*Math.PI/180,f=hin(e,h/b),d=(e.rand||0)*B/2+(e.schatten?B*.03:0)+(e.rahmen?Math.max(b,h)*.2:0)+(e.art==='text'?e.gr*B*(istBahn(e)?1.3+Math.abs(e.ab||0)/100:.25):0)+filterRand(e)*B;let l=1e9,r=-1e9,o=1e9,u=-1e9;
  for(let n=0;n<=8;n++)for(let m=0;m<=8;m++){const q=f(n/8,m/8),X=(q[0]-.5)*b,Y=(q[1]-.5)*h,px=e.x*B+X*Math.cos(w)-Y*Math.sin(w),py=e.y*H+X*Math.sin(w)+Y*Math.cos(w);l=Math.min(l,px);r=Math.max(r,px);o=Math.min(o,py);u=Math.max(u,py)}return {l:l-d,o:o-d,r:r+d,u:u+d};
}
const fxlager=new Map();
function fxTeile(x,e,oben,s,bilder,B,H,mit){ // mit: Mitglieder, wenn e eine Gruppe ist
  const t=x.getTransform(),U=mit?mit.filter(k=>k.art!=='gruppe').map(k=>umfang(x,k,bilder,B,H)).reduce((a,b)=>({l:Math.min(a.l,b.l),o:Math.min(a.o,b.o),r:Math.max(a.r,b.r),u:Math.max(a.u,b.u)})):umfang(x,e,bilder,B,H),p=Math.ceil(fxRand(e)*B)+3,l=Math.floor(Math.max(-p,U.l+t.e-p)),o=Math.floor(Math.max(-p,U.o+t.f-p)),w=Math.ceil(Math.min(x.canvas.width+p,U.r+t.e+p))-l,h=Math.ceil(Math.min(x.canvas.height+p,U.u+t.f+p))-o;if(w<2||h<2) return null;
  const L=[e,...(mit||oben)],k=JSON.stringify([L,B,H,l-t.e,o-t.f,w,h,L.some(k=>k.smart)?s.smart:0,bilderVon(L,s.smart).map(i=>bilder.has(i)?1:0).join('')]);let T=fxlager.get(k);
  if(!T){const male=L=>{const c=neueFlaeche(w,h),y=c.getContext('2d');y.translate(t.e-l,t.f-o);tiefe++;try{legeEbenen(y,{ebenen:L,smart:s.smart},bilder,B,H)}finally{tiefe--}return c},b={...e,deck:100};for(const k of ['fx','fuellung','misch','in','aus','hinter','schnitt']) delete b[k];
    const c=mit?male(mit.map(({hinter:_h,...q})=>{if(q.in===e.id) delete q.in;return q})):male([b]),i=oben.length?male([b,...oben.map(({in:_,...q})=>q)]):c;T=wende(e,c,i,B,(e.deck??100)<100,{x:U.l+t.e-l,y:U.o+t.f-o,w:U.r-U.l,h:U.u-U.o,fx:t.e-l,fy:t.f-o},bilder);
    if(w*h*(2+T.unten.length)<1.6e7){fxlager.set(k,T);while(fxlager.size>5) fxlager.delete(fxlager.keys().next().value)}}
  return {...T,l,o};
}
const legeTeil=(x,c,l,o,deck,misch,wenn)=>{if(istMehr(misch)||wenn){const q=neueFlaeche(x.canvas.width,x.canvas.height);q.getContext('2d').drawImage(c,l,o);return lege(x,q,deck,misch,wenn)}x.save();x.setTransform(1,0,0,1,0,0);x.globalAlpha=deck;x.globalCompositeOperation=misch||'source-over';x.drawImage(c,l,o);x.restore()};
// Filter auf eine fertige Zwischenfläche anwenden
function gefiltert(y,e,B,H,mehr,bilder){if(!hatFilter(e)) return;const t=y.getTransform(),c=filtere(y.canvas,e.filter,B,{ort:[t.e,t.f],H,faerbe,maske:e.filter.maske?bilder?.get(e.filter.maske.bild):null,...mehr});if(c===y.canvas) return;y.save();y.setTransform(1,0,0,1,0,0);y.globalAlpha=1;y.globalCompositeOperation='copy';y.drawImage(c,0,0);y.restore()}
// Unschärfe nur im Hintergrund braucht das freigestellte Motiv, sonst läuft es als Saum hinein
export const brauchtFrei=s=>hatHinter(s)&&s.ebenen.some(e=>e.hinter&&!e.aus&&e.art==='farbe'&&istUnscharf(e.filter));
// teil: 'hinten' nur Ebenen hinter dem Motiv, 'vorn' nur die davor
// frei: Leinwand in der Größe von x mit dem freigestellten Motiv, nur bei brauchtFrei nötig
// s.klar: Die Photoshop-Datei hatte keinen Hintergrund, das Weiß dahinter gehört nicht zum Bild. Dann erst die Ebenen für sich, danach auf das Weiß
export function legeEbenen(x,s,bilder,B,H,teil,frei){
  if(s.klar&&!tiefe&&!hatHinter(s)){const c=neueFlaeche(x.canvas.width,x.canvas.height),y=c.getContext('2d');y.setTransform(x.getTransform());legeEbenen(y,{...s,klar:false},bilder,B,H,teil,frei);x.save();x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';x.drawImage(c,0,0);x.restore();c.width=c.height=1;return}
  const E=s.ebenen,gruppe=gruppen(E),um=new Map(E.map(e=>[e,kette(gruppe,e)])),kd=e=>um.get(e).reduce((d,g)=>d*(g.deck??100)/100,1),deck=e=>(e.deck??100)/100*kd(e),
    an=e=>!e.aus&&!um.get(e).some(g=>g.aus)&&!(teil&&(teil==='hinten')!==!!(e.hinter&&s.motiv));
  for(let i=0;i<E.length;i++){
    const e=E[i];if(e.art==='gruppe') continue;
    // Schnittmasken: alle direkt darüberliegenden Ebenen mit „schnitt“ gehören zu dieser
    // Gruppen mit Effekt oder Mischmodus werden erst für sich gerechnet, die äußerste zuerst; in ihr geht es genauso weiter
    const g=um.get(e).findLast(isoliert);if(g){const mit=[];let j=i;while(j<E.length&&um.get(E[j]).includes(g)) mit.push(E[j++]);i=j-1;const L=mit.filter(k=>k.art!=='gruppe'),da=mit.filter(k=>k.art==='gruppe'||!teil||(teil==='hinten')===!!(L.slice(0,L.indexOf(k)+1).findLast(q=>!q.schnitt)?.hinter&&s.motiv));if(g.aus||um.get(g).some(k=>k.aus)||!da.some(k=>k.art!=='gruppe'&&!k.aus)) continue;
      const T=fxTeile(x,g,[],s,bilder,B,H,da),d=(g.deck??100)/100*kd(g);if(T){for(const u of T.unten) legeTeil(x,u.c,T.l,T.o,u.deck*d,u.misch);legeTeil(x,T.mitte,T.l,T.o,d,g.misch)}continue}
    const oben=[];let j=i+1;while(e.art!=='farbe'&&E[j]?.schnitt&&E[j].art!=='gruppe'&&E[j].in===e.in) oben.push(E[j++]);i=j-1;if(!an(e)) continue;const o=oben.filter(k=>!k.aus);
    if(e.art==='farbe'){const y=zwischen(x,0);faerbe(x.canvas,y.canvas,e.werte,bilder);gefiltert(y,e,B,H,{voll:true,ohne:e.hinter?frei:null},bilder);if(hatMaske(e)) maskiere(y,e,bilder,B,H);lege(x,y.canvas,deck(e),e.misch,e.wenn);continue}
    if(hatFx(e)){const T=fxTeile(x,e,o,s,bilder,B,H);if(T){for(const u of T.unten) legeTeil(x,u.c,T.l,T.o,u.deck*deck(e),u.misch);legeTeil(x,T.mitte,T.l,T.o,deck(e),e.misch,e.wenn);for(const t of T.innen||[]) legeTeil(x,t.c,T.l,T.o,t.deck*deck(e),t.misch)}continue}
    if(!o.length&&!e.wenn&&!istMehr(e.misch)&&!hatMaske(e)&&!hatFilter(e)&&!(e.art==='pinsel'&&e.striche?.length)){x.save();x.globalAlpha=deck(e);x.globalCompositeOperation=e.misch||'source-over';inhalt(x,e,s,bilder,B,H);x.restore();continue}
    const y=zwischen(x,0);inhalt(y,e,s,bilder,B,H);gefiltert(y,e,B,H,null,bilder);if(hatMaske(e)) maskiere(y,e,bilder,B,H);
    if(o.length){const form=zwischen(x,1);lege(form,y.canvas,1);deckend(y.canvas,zwischen(x,2));
      for(const k of o){const z=zwischen(x,2);if(k.art!=='farbe'&&hatFx(k)){tiefe++;try{legeEbenen(z,{ebenen:[{...k,schnitt:false,deck:100,misch:null,in:null}],smart:s.smart},bilder,B,H)}finally{tiefe--}}else{if(k.art==='farbe') faerbe(y.canvas,z.canvas,k.werte,bilder);else inhalt(z,k,s,bilder,B,H);gefiltert(z,k,B,H,{voll:k.art==='farbe'},bilder);if(hatMaske(k)) maskiere(z,k,bilder,B,H)}lege(y,z.canvas,(k.deck??100)/100,k.misch,k.wenn)}
      lege(y,form.canvas,1,'destination-in')}
    lege(x,y.canvas,deck(e),e.misch,e.wenn);
  }
  if(!tiefe) for(const c of vorrat) if(c&&c.width*c.height>9e6) c.width=c.height=1;if(filter&&x.canvas.width*x.canvas.height>9e6) filter.c.width=filter.c.height=1;
}

// Einstellung in Schritte zerlegen, die Photoshop genau so kennt: Kurven und Kanalmixer (Farbton und Sättigung sind lineare Mischungen)
export function alsSchritte(w={}){
  const a=Object.keys(EINSTELLUNG).map(k=>(w[k]||0)/100),kl=v=>Math.max(0,Math.min(1,v)),S=[],gain=[1+a[3]*.22,1-a[4]*.16,1-a[3]*.22];
  const ton=(x,i)=>{x*=gain[i];x=kl(a[0]>0?1-Math.max(1-x,0)**(1+a[0]*1.3):x*(1+a[0]*.8));if(a[1]>0){const s=x*x*(3-2*x),t=s*s*(3-2*s);return x+(s+(t-s)*.4-x)*a[1]}return x+(.5-x)*(-a[1]*.7)};
  const nach=w.kurven&&!gerade(w.kurven)?w.kurven:null,f=nach&&['rgb','r','g','b'].map(k=>kurve(nach[k])),vor=a[0]||a[1]||a[3]||a[4],mix=a[2]||a[5]||w.matrix,linie=()=>[[0,0],[255,255]],P=g=>{const l=[];for(let i=0;i<=16;i++){const x=Math.min(255,i*16);l.push([x,Math.round(kl(g(x/255))*255)])}return l};
  const kurz=(g3)=>{const l=[0,1,2].map(i=>P(x=>g3(x,i)));return {rgb:linie(),r:l[0],g:l[1],b:l[2]}};
  if(vor&&nach&&!mix&&!w.selektiv) return [{kurven:kurz((x,i)=>kl(f[0](kl(f[i+1](ton(x,i))/255))/255))},...(w.lut?[{lut:w.lut}]:[])];
  if(vor) S.push({kurven:kurz(ton)});
  if(mix){const C=Math.cos(a[5]*Math.PI),N=Math.sin(a[5]*Math.PI),k=1/Math.sqrt(3),e=(1-C)/3,R=[C+e,e-k*N,e+k*N,e+k*N,C+e,e-k*N,e-k*N,e+k*N,C+e],L=[.2126,.7152,.0722],s=a[2]>0?1+a[2]*1.2:1+a[2],T=[0,1,2].flatMap(i=>[0,1,2].map(j=>(i===j?s:0)+(1-s)*L[j])),mal=(A,B)=>[0,1,2].flatMap(i=>[0,1,2].map(j=>A[i*3]*B[j]+A[i*3+1]*B[3+j]+A[i*3+2]*B[6+j]));let M=mal(T,R),K=[0,0,0];if(w.matrix){M=mal(w.matrix,M);K=w.matrix.slice(9)}S.push({matrix:[...M,...K]})}
  if(w.selektiv) S.push({selektiv:w.selektiv});if(nach) S.push({kurven:nach});if(w.lut) S.push({lut:w.lut});return S;
}
// Ebenen einzeln für eine Photoshop-Datei ausgeben und dabei auf x zum Gesamtbild zusammenlegen. nimm({name,c,…}) von unten nach oben.
// Einstellungen ohne Gegenstück in Photoshop gehen als fertig gerechnetes Bild mit, reine Kurven als echte Kurvenebene.
// hilfe (psdangaben.js) hält Texte, Effekte und Smart Objects bearbeitbar; ohne sie wird alles eingerechnet.
export async function zerlege(x,s,bilder,B,H,teil,nimm,hilfe,frei){
  const E=s.ebenen,G=E.filter(e=>e.art==='gruppe'),dran=e=>e.art!=='gruppe'&&!(teil&&(teil==='hinten')!==!!(e.hinter&&s.motiv)),leinen=()=>neueFlaeche(B,H),offen=new Set(),GM=gruppen(E),allein=e=>kette(GM,e).some(isoliert);
  const gib=async(e,c,mehr)=>{let m=null;if(mehr?.maske) m=mehr.maske;else if(e.maske&&!(verzerrt(e)&&!istVoll(e))){m=leinen();const y=m.getContext('2d');y.fillRect(0,0,B,H);maskiere(y,e,bilder,B,H)}await nimm({name:e.art==='text'?e.text.replace(/\n/g,' '):e.name||(e.art==='vektor'&&FORMEN[e.form])||ARTEN[e.art],c,maske:m,maskeAus:e.maske?.aus,deck:(e.deck??100)/100,misch:e.misch,aus:e.aus,wenn:e.wenn,...mehr,...(mehr?.zusatz?{name:`${mehr.zusatz} von ${e.art==='text'?e.text.split('\n')[0]:e.name||FORMEN[e.form]||ARTEN[e.art]}`}:{})});if(m) m.width=m.height=1;if(c) c.width=c.height=1};
  // Ebene mit allen Angaben: das Bild ohne Effekte, die rechnet Photoshop selbst dazu
  const ganz=async(e,mehr)=>{const bl=await hilfe.fuer(x,e,B,H),p={...e};delete p.fx;delete p.fuellung;if(p.art!=='bild') delete p.schatten;
    if(e.art==='vektor'&&!verzerrt(e)&&!filterDa(e)){const c=leinen();if(e.rand||!e.fuell) inhalt(c.getContext('2d'),p,s,bilder,B,H);return gib(e,e.rand||!e.fuell?c:null,{...mehr,bloecke:bl,form:{farbe:e.farbe,voll:e.regel==='voll',teile:imFoto(e,B,H)}})}
    if(e.art==='flaeche'&&!hatFilter(e)) return gib(e,null,{...mehr,bloecke:bl}); // Füllebenen rechnet Photoshop selbst
    const c=leinen(),y=c.getContext('2d');let maske;if(e.maske&&verzerrt(e)&&!filterDa(e)&&hilfe.alsSmart(e)){ // die Maske bleibt auch bei Verformung eine eigene Maske
      maske=leinen();const t=maske.getContext('2d'),[b,h]=ebenenmass(x,e,bilder,B,H),z=Math.min(1,3000/Math.max(b,h)),q=neueFlaeche(Math.ceil(b*z),Math.ceil(h*z)),r=q.getContext('2d');if(e.spiegel){r.translate(q.width,0);r.scale(-1,1)}r.drawImage(masken_(e,b,h,bilder),0,0,q.width,q.height);t.save();lage(t,e,B,H);verzerre(t,q,e,b,h);t.restore();delete p.maske}
    inhalt(y,p,s,bilder,B,H);if(filterDa(e)) hilfe.merkeUngefiltert(c,e);gefiltert(y,e,B,H,null,bilder);await gib(e,c,{...mehr,bloecke:bl,...(maske?{maske}:{})})};
  const farbe=async(e,von,mehr)=>{const w=e.werte||{},nurKurve=!hatFilter(e)&&w.kurven&&!Object.keys(EINSTELLUNG).some(k=>w[k]);if(nurKurve&&!w.matrix&&!w.selektiv&&!w.lut) return gib(e,null,{...mehr,kurven:w.kurven});if(hilfe&&!hatFilter(e)){const S=alsSchritte(w);if(S.length<2||(e.deck??100)===100&&!e.misch){for(const q of S.length?S:[{kurven:neueKurven()}]) await gib(e,null,q.kurven?{...mehr,kurven:q.kurven}:{...mehr,bloecke:hilfe.schritt(q)});return}}const c=leinen();faerbe(von,c,w,bilder);gefiltert(c.getContext('2d'),e,B,H,{voll:true,ohne:e.hinter?frei:null},bilder);await gib(e,c,mehr)};
  for(let i=0;i<E.length;i++){const e=E[i];
    if(e.art==='gruppe'){if(offen.has(e.id)) await nimm({name:ebenenname(e),teiler:1,misch:e.misch,deck:(e.deck??100)/100,aus:e.aus,bloecke:hatFx(e)&&hilfe?hilfe.gruppe(e,B):[]});if(isoliert(e)&&!allein(e)) legeEbenen(x,{...s,ebenen:[...mitglieder(E,e),e,...kette(GM,e)]},bilder,B,H,teil,frei);continue}
    const oben=[];let j=i+1;while(e.art!=='farbe'&&E[j]?.schnitt&&E[j].art!=='gruppe'&&E[j].in===e.in) oben.push(E[j++]);i=j-1;if(!dran(e)) continue;
    for(const g of kette(GM,e).reverse()) if(!offen.has(g.id)){offen.add(g.id);await nimm({name:'</Layer group>',teiler:3})}
    if(e.art!=='farbe'&&hatFx(e)&&!hilfe){const T=fxTeile(x,e,oben.filter(k=>!k.aus),s,bilder,B,H),b={...e};delete b.maske;if(T){const voll=q=>{const c=leinen();c.getContext('2d').drawImage(q,T.l,T.o);return c};for(const u of T.unten) await gib(b,voll(u.c),{zusatz:u.name,deck:u.deck*(e.deck??100)/100,misch:u.misch});await gib(b,voll(T.mitte))}legeEbenen(x,{...s,ebenen:[...G,e,...oben]},bilder,B,H,teil,frei);continue}
    if(e.art==='farbe') await farbe(e,x.canvas);else if(hilfe) await ganz(e);else if(e.art==='vektor'&&!hatFilter(e)&&e.fuell&&!e.rand&&!e.schatten&&!verzerrt(e)) await gib(e,null,{form:{farbe:e.farbe,voll:e.regel==='voll',teile:imFoto(e,B,H)}});else{const c=leinen();inhalt(c.getContext('2d'),e,s,bilder,B,H);gefiltert(c.getContext('2d'),e,B,H,null,bilder);await gib(e,c)}
    for(const [n,k] of oben.entries()){if(k.art!=='farbe'&&hilfe){await ganz(k,{schnitt:true});continue}if(k.art!=='farbe'){const c=leinen(),f=hatFx(k);if(f) legeEbenen(c.getContext('2d'),{ebenen:[{...k,schnitt:false,deck:100,misch:null,in:null,aus:false}],smart:s.smart},bilder,B,H);else inhalt(c.getContext('2d'),k,s,bilder,B,H);await gib(f?{...k,maske:null}:k,c,{schnitt:true});continue}
      const u=leinen(),b={...e,deck:100,aus:false};delete b.in;delete b.misch;delete b.fx;delete b.fuellung;legeEbenen(u.getContext('2d'),{smart:s.smart,ebenen:[b,...oben.slice(0,n).map(({in:_,...q})=>q)]},bilder,B,H);deckend(u,leinen().getContext('2d'));await farbe(k,u,{schnitt:true});u.width=u.height=1}
    if(!allein(e)) legeEbenen(x,{...s,ebenen:[...G,e,...oben]},bilder,B,H,teil,frei);
  }
}
// Knoten einer Form in Bildanteilen, für echte Formebenen in Photoshop
function imFoto(e,B,H){const b=e.gr*B,h=b*e.hv,w=(e.w||0)*Math.PI/180,C=Math.cos(w),S=Math.sin(w);return knoten(e).map(t=>({zu:t.zu,k:t.k.map(q=>[0,2,4].flatMap(i=>{const X=(q[i]-.5)*b,Y=(q[i+1]-.5)*h;return [e.x+(X*C-Y*S)/B,e.y+(X*S+Y*C)/H]}))}))}

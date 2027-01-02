// Ebenen über (oder hinter) dem entwickelten Foto: Text, Bilder, Pinsel, Farbflächen und Einstellungsebenen, mit Masken, Schnittmasken und Gruppen.
// s.ebenen läuft von unten nach oben. Eine Gruppe ist ein eigener Eintrag direkt über ihren Mitgliedern (e.in = id der Gruppe).
import {rahme,mass} from './rahmen.js';
import {kurve} from './entwickeln.js';
import {entpacke} from './auswahl.js';
// Ebenen (Text und Bilder) über das entwickelte Foto legen. B/H: Ausgabegröße in Pixeln des Zielfelds
export const MISCHEN={'source-over':'Normal',multiply:'Multiplizieren',screen:'Negativ multiplizieren',overlay:'Ineinanderkopieren','soft-light':'Weiches Licht','hard-light':'Hartes Licht',darken:'Abdunkeln',lighten:'Aufhellen','color-dodge':'Farbig abwedeln','color-burn':'Farbig nachbelichten',luminosity:'Luminanz',color:'Farbe',hue:'Farbton',saturation:'Sättigung',difference:'Differenz',exclusion:'Ausschluss',lighter:'Linear abwedeln'};
// eingefügtes Bild mit Rand; die letzten fertigen bleiben liegen, damit Verschieben flüssig ist
const fertige=new Map();
function gerahmt(b,e,w){
  const px=Math.min(b.width,2**Math.ceil(Math.log2(Math.max(64,w)))),k=JSON.stringify([e.id,px,!!e.spiegel,e.rahmen]);let c=fertige.get(k);if(c){fertige.delete(k);fertige.set(k,c);return c}
  const q=document.createElement('canvas');q.width=Math.round(px);q.height=Math.max(1,Math.round(px*b.height/b.width));const x=q.getContext('2d');x.imageSmoothingQuality='high';if(e.spiegel){x.translate(q.width,0);x.scale(-1,1)}x.drawImage(b,0,0,q.width,q.height);
  c=rahme(q,e.rahmen,{leer:true});fertige.set(k,c);if(fertige.size>8) fertige.delete(fertige.keys().next().value);return c;
}
export const hatHinter=s=>!!s.motiv&&s.ebenen.some(e=>e.hinter&&!e.aus&&e.art!=='gruppe');
// Ebenen, die immer das ganze Foto bedecken
export const istVoll=e=>/^(farbe|flaeche|pinsel)$/.test(e.art);
export const ARTEN={text:'Text',bild:'Bild',farbe:'Einstellung',flaeche:'Farbfläche',pinsel:'Pinsel',gruppe:'Gruppe'};
export const EINSTELLUNG={hell:'Helligkeit',kontrast:'Kontrast',saett:'Sättigung',warm:'Temperatur',toen:'Tönung',farbton:'Farbton'};
export const ebenenname=e=>e.art==='text'?`Text: ${e.text}`:e.art==='bild'?`Bild: ${e.name}`:e.name||ARTEN[e.art];

// ---- Reihenfolge: Gruppen bleiben mit ihren Mitgliedern zusammen
const bloecke=E=>{const B=[],ids=new Set(E.filter(e=>e.art==='gruppe').map(e=>e.id));for(const e of E){if(e.in&&!ids.has(e.in)) delete e.in;if(e.art==='gruppe') B.push([...E.filter(k=>k.in===e.id),e]);else if(!e.in) B.push([e])}return B};
export function ordne(E){E.splice(0,E.length,...bloecke(E).flat());return E}
export function schiebe(E,e,n){ // n: 1 nach vorn, -1 nach hinten; was auf eine Ebene zugeschnitten ist, wandert mit ihr
  const L=e.in?E.filter(k=>k.in===e.in).map(k=>[k]):bloecke(E),fertig=l=>{const neu=l.flat();if(e.in){const ab=E.findIndex(k=>k.in===e.in);E.splice(ab,neu.length,...neu)}else E.splice(0,E.length,...neu);return true};
  if(e.schnitt){const i=L.findIndex(b=>b[0]===e),nb=L[i+n];if(!nb?.[0].schnitt||nb.length>1) delete e.schnitt;if(n>0&&!e.schnitt||!nb) return true;[L[i],L[i+n]]=[nb,L[i]];return fertig(L)}
  const P=[];for(const b of L) if(b[0].schnitt&&b.length===1&&P.length) P.at(-1).push(...b);else P.push([...b]);
  const i=P.findIndex(b=>b.includes(e)),j=i+n;if(!P[j]) return false;[P[i],P[j]]=[P[j],P[i]];return fertig(P);
}
export const mitglieder=(E,e)=>e.art==='gruppe'?E.filter(k=>k.in===e.id):[e];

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
  if(e.art==='text'){x.save();const g=e.gr*B;x.font=`${e.fett?700:400} ${g}px ${e.schrift||'system-ui'}, sans-serif`;const z=(e.text||' ').split('\n'),w=Math.max(...z.map(t=>x.measureText(t).width));x.restore();return [w+g*.3,z.length*g*1.15]}
  const b=bilder.get(e.id),w=e.gr*B,h=b?w*b.height/b.width:w;if(e.rahmen){const m=mass(e.rahmen,w,h);return [m.dw*m.k,m.dh*m.k]}return [w,h];
}
const lage=(x,e,B,H)=>{if(istVoll(e)) x.translate(B/2,H/2);else{x.translate(e.x*B,e.y*H);x.rotate((e.w||0)*Math.PI/180)}};
function inhalt(x,e,bilder,B,H){ // Ebene selbst, ohne Maske; x steht in Fotolage
  x.save();lage(x,e,B,H);
  if(e.art==='text'){const g=e.gr*B;x.font=`${e.fett?700:400} ${g}px ${e.schrift||'system-ui'}, sans-serif`;x.fillStyle=e.farbe||'#fff';x.textAlign='center';x.textBaseline='middle';const z=(e.text||'').split('\n');
    if(e.schatten){x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=g*.15;x.shadowOffsetY=g*.03}
    z.forEach((t,i)=>x.fillText(t,0,(i-(z.length-1)/2)*g*1.15))}
  else if(e.art==='flaeche'){const a=(e.winkel??90)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),l=(Math.abs(c)*B+Math.abs(s)*H)/2;let f=e.farbe;
    if(e.verlauf){f=e.verlauf==='kreis'?x.createRadialGradient(0,0,0,0,0,Math.hypot(B,H)/2):x.createLinearGradient(-c*l,-s*l,c*l,s*l);const klar=e.farbe+'00';f.addColorStop(0,e.farbe);f.addColorStop(1,e.durchsichtig?klar:e.farbe2)}
    x.fillStyle=f;x.fillRect(-B/2,-H/2,B,H)}
  else if(e.art==='pinsel'){x.translate(-B/2,-H/2);for(const z of e.striche||[]) strich(x,z,B,H,z.weg?'destination-out':'source-over',z.farbe||'#fff')}
  else if(e.art==='bild'){const b=bilder.get(e.id);if(b){const w=e.gr*B,h=w*b.height/b.width;x.imageSmoothingQuality='high';if(e.rahmen){const m=mass(e.rahmen,w,h),g=gerahmt(b,e,w);x.drawImage(g,-m.W*m.k/2,-m.H*m.k/2,m.W*m.k,m.H*m.k)}else{x.scale(e.spiegel?-1:1,1);x.drawImage(b,-w/2,-h/2,w,h)}}}
  x.restore();
}
const hatMaske=e=>!!e.maske&&!e.maske.aus;
function maskiere(x,e,bilder,B,H){x.save();x.globalCompositeOperation='destination-in';const [b,h]=ebenenmass(x,e,bilder,B,H);lage(x,e,B,H);if(e.spiegel) x.scale(-1,1);x.imageSmoothingQuality='high';x.drawImage(maske(e,b,h,bilder),-b/2,-h/2,b,h);x.restore()}

// Einstellungsebene: rechnet die Farben einer Leinwand auf der Grafikkarte um
const FFS=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D t,k;uniform bool mitK;uniform float a[6];
void main(){vec4 q=texture(t,v);if(q.a<=0.){o=vec4(0);return;}vec3 c=q.rgb/q.a;
 c*=vec3(1.+a[3]*.22,1.-a[4]*.16,1.-a[3]*.22);c=a[0]>0.?1.-pow(max(1.-c,0.),vec3(1.+a[0]*1.3)):c*(1.+a[0]*.8);c=clamp(c,0.,1.);
 if(a[1]>0.){vec3 s=c*c*(3.-2.*c);c=mix(c,mix(s,s*s*(3.-2.*s),.4),a[1]);}else c=mix(c,vec3(.5),-a[1]*.7);
 float w=a[5]*3.14159265;if(w!=0.){float C=cos(w),S=sin(w);vec3 k=vec3(.57735);c=c*C+cross(k,c)*S+k*dot(k,c)*(1.-C);}
 float y=dot(c,vec3(.2126,.7152,.0722));c=clamp(y+(c-y)*(a[2]>0.?1.+a[2]*1.2:1.+a[2]),0.,1.);
 if(mitK){vec3 q=(c*255.+.5)/256.;c=vec3(texture(k,vec2(q.r,.5)).r,texture(k,vec2(q.g,.5)).g,texture(k,vec2(q.b,.5)).b);}o=vec4(c*q.a,q.a);}`;
let filter;
export const neueKurven=()=>Object.fromEntries(['rgb','r','g','b'].map(k=>[k,[[0,0],[255,255]]]));
const gerade=K=>Object.values(K).every(p=>p.every(q=>q[0]===q[1])&&p[0][0]===0&&p.at(-1)[0]===255);
function bauFilter(){
  const c=document.createElement('canvas'),g=c.getContext('webgl2',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});if(!g) throw new Error('Dieses Gerät bietet kein WebGL 2.');const p=g.createProgram();
  for(const [t,s] of [[g.VERTEX_SHADER,`#version 300 es\nin vec2 p;out vec2 v;void main(){v=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0,1);}`],[g.FRAGMENT_SHADER,FFS]]){const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS)&&!g.isContextLost()) throw new Error(g.getShaderInfoLog(x));g.attachShader(p,x)}
  g.bindAttribLocation(p,0,'p');g.linkProgram(p);g.useProgram(p);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
  const tex=()=>{g.bindTexture(g.TEXTURE_2D,g.createTexture());for(const [k,v] of [[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.NEAREST],[g.TEXTURE_MAG_FILTER,g.NEAREST]]) g.texParameteri(g.TEXTURE_2D,k,v)};g.activeTexture(g.TEXTURE1);tex();g.uniform1i(g.getUniformLocation(p,'k'),1);g.activeTexture(g.TEXTURE0);tex();
  return {c,g,mitK:g.getUniformLocation(p,'mitK'),a:g.getUniformLocation(p,'a')};
}
function faerbe(von,zu,w){ // von und zu: gleich große Leinwände, in Kacheln wegen der Grenzen auf dem iPad
  if(!filter||filter.g.isContextLost()) filter=bauFilter();const {c,g}=filter,K=2048,y=zu.getContext('2d'),t=neueFlaeche(Math.min(K,von.width),Math.min(K,von.height)),x=t.getContext('2d');
  if(c.width!==t.width||c.height!==t.height){c.width=t.width;c.height=t.height}g.viewport(0,0,c.width,c.height);g.uniform1fv(filter.a,Object.keys(EINSTELLUNG).map(k=>(w?.[k]||0)/100));
  const K4=w?.kurven&&!gerade(w.kurven)?w.kurven:null;g.uniform1i(filter.mitK,!!K4);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  if(K4){const M=kurve(K4.rgb),F=['r','g','b'].map(k=>kurve(K4[k])),d=new Uint8Array(1024),kl=v=>Math.max(0,Math.min(255,v));for(let i=0;i<256;i++){F.forEach((f,k)=>d[i*4+k]=Math.round(kl(M(kl(f(i/255))/255))));d[i*4+3]=255}g.activeTexture(g.TEXTURE1);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,256,1,0,g.RGBA,g.UNSIGNED_BYTE,d);g.activeTexture(g.TEXTURE0)}
  g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);y.save();y.setTransform(1,0,0,1,0,0);y.globalCompositeOperation='copy';y.globalAlpha=1;if(von.width>K||von.height>K){y.clearRect(0,0,zu.width,zu.height);y.globalCompositeOperation='source-over'}
  for(let b=0;b<von.height;b+=K)for(let a=0;a<von.width;a+=K){x.globalCompositeOperation='copy';x.drawImage(von,-a,-b);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,t);g.drawArrays(g.TRIANGLE_STRIP,0,4);y.drawImage(c,a,b)}
  y.restore();
}

// Zwischenflächen in der Größe des Ziels; große werden danach wieder freigegeben
const vorrat=[];
function zwischen(x,i){const c=vorrat[i]??=document.createElement('canvas'),q=x.canvas;if(c.width!==q.width||c.height!==q.height){c.width=q.width;c.height=q.height}const y=c.getContext('2d');y.setTransform(1,0,0,1,0,0);y.globalAlpha=1;y.globalCompositeOperation='source-over';y.clearRect(0,0,c.width,c.height);y.setTransform(x.getTransform());return y}
const lege=(x,c,deck,misch)=>{x.save();x.setTransform(1,0,0,1,0,0);x.globalAlpha=deck;x.globalCompositeOperation=misch||'source-over';x.drawImage(c,0,0);x.restore()};
// halb durchsichtige Stellen deckend machen, Farbe bleibt: mehrfach unter sich selbst legen
function deckend(c,y){const x=c.getContext('2d');for(let i=0;i<7;i++){y.save();y.setTransform(1,0,0,1,0,0);y.globalAlpha=1;y.globalCompositeOperation='copy';y.drawImage(c,0,0);y.restore();lege(x,y.canvas,1,'destination-over')}}
// teil: 'hinten' nur Ebenen hinter dem Motiv, 'vorn' nur die davor
export function legeEbenen(x,s,bilder,B,H,teil){
  const E=s.ebenen,gruppe=new Map(E.filter(e=>e.art==='gruppe').map(e=>[e.id,e])),deck=e=>(e.deck??100)/100*(e.in&&gruppe.has(e.in)?(gruppe.get(e.in).deck??100)/100:1),
    an=e=>!e.aus&&!(e.in&&gruppe.get(e.in)?.aus)&&!(teil&&(teil==='hinten')!==!!(e.hinter&&s.motiv));
  for(let i=0;i<E.length;i++){
    const e=E[i];if(e.art==='gruppe') continue;
    // Schnittmasken: alle direkt darüberliegenden Ebenen mit „schnitt“ gehören zu dieser
    const oben=[];let j=i+1;while(e.art!=='farbe'&&E[j]?.schnitt&&E[j].art!=='gruppe'&&E[j].in===e.in) oben.push(E[j++]);i=j-1;if(!an(e)) continue;const o=oben.filter(k=>!k.aus);
    if(e.art==='farbe'){const y=zwischen(x,0);faerbe(x.canvas,y.canvas,e.werte);if(hatMaske(e)) maskiere(y,e,bilder,B,H);lege(x,y.canvas,deck(e),e.misch);continue}
    if(!o.length&&!hatMaske(e)&&!(e.art==='pinsel'&&e.striche?.length)){x.save();x.globalAlpha=deck(e);x.globalCompositeOperation=e.misch||'source-over';inhalt(x,e,bilder,B,H);x.restore();continue}
    const y=zwischen(x,0);inhalt(y,e,bilder,B,H);if(hatMaske(e)) maskiere(y,e,bilder,B,H);
    if(o.length){const form=zwischen(x,1);lege(form,y.canvas,1);deckend(y.canvas,zwischen(x,2));
      for(const k of o){const z=zwischen(x,2);if(k.art==='farbe') faerbe(y.canvas,z.canvas,k.werte);else inhalt(z,k,bilder,B,H);if(hatMaske(k)) maskiere(z,k,bilder,B,H);lege(y,z.canvas,(k.deck??100)/100,k.misch)}
      lege(y,form.canvas,1,'destination-in')}
    lege(x,y.canvas,deck(e),e.misch);
  }
  for(const c of vorrat) if(c&&c.width*c.height>9e6) c.width=c.height=1;if(filter&&x.canvas.width*x.canvas.height>9e6) filter.c.width=filter.c.height=1;
}

// Ebenen einzeln für eine Photoshop-Datei ausgeben und dabei auf x zum Gesamtbild zusammenlegen. nimm({name,c,…}) von unten nach oben.
// Einstellungen ohne Gegenstück in Photoshop gehen als fertig gerechnetes Bild mit, reine Kurven als echte Kurvenebene.
export async function zerlege(x,s,bilder,B,H,teil,nimm){
  const E=s.ebenen,G=E.filter(e=>e.art==='gruppe'),dran=e=>e.art!=='gruppe'&&!(teil&&(teil==='hinten')!==!!(e.hinter&&s.motiv)),leinen=()=>neueFlaeche(B,H),offen=new Set();
  const gib=async(e,c,mehr)=>{let m=null;if(e.maske){m=leinen();const y=m.getContext('2d');y.fillRect(0,0,B,H);maskiere(y,e,bilder,B,H)}await nimm({name:e.art==='text'?e.text.replace(/\n/g,' '):e.name||ARTEN[e.art],c,maske:m,maskeAus:e.maske?.aus,deck:(e.deck??100)/100,misch:e.misch,aus:e.aus,...mehr});if(m) m.width=m.height=1;if(c) c.width=c.height=1};
  const farbe=async(e,von,mehr)=>{const w=e.werte||{},nurKurve=w.kurven&&!Object.keys(EINSTELLUNG).some(k=>w[k]);if(nurKurve) return gib(e,null,{...mehr,kurven:w.kurven});const c=leinen();faerbe(von,c,w);await gib(e,c,mehr)};
  for(let i=0;i<E.length;i++){const e=E[i];
    if(e.art==='gruppe'){if(offen.has(e.id)) await nimm({name:ebenenname(e),teiler:1,deck:(e.deck??100)/100,aus:e.aus});continue}
    const oben=[];let j=i+1;while(e.art!=='farbe'&&E[j]?.schnitt&&E[j].art!=='gruppe'&&E[j].in===e.in) oben.push(E[j++]);i=j-1;if(!dran(e)) continue;
    if(e.in&&!offen.has(e.in)){offen.add(e.in);await nimm({name:'</Layer group>',teiler:3})}
    if(e.art==='farbe') await farbe(e,x.canvas);else{const c=leinen();inhalt(c.getContext('2d'),e,bilder,B,H);await gib(e,c)}
    for(const [n,k] of oben.entries()){if(k.art!=='farbe'){const c=leinen();inhalt(c.getContext('2d'),k,bilder,B,H);await gib(k,c,{schnitt:true});continue}
      const u=leinen(),b={...e,deck:100,aus:false};delete b.in;delete b.misch;legeEbenen(u.getContext('2d'),{ebenen:[b,...oben.slice(0,n).map(({in:_,...q})=>q)]},bilder,B,H);deckend(u,leinen().getContext('2d'));await farbe(k,u,{schnitt:true});u.width=u.height=1}
    legeEbenen(x,{...s,ebenen:[...G,e,...oben]},bilder,B,H,teil);
  }
}

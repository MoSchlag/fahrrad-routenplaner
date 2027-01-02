// Liest TIFF-Dateien, läuft als Worker. Chrome kann dieses Format nicht von sich aus.
// Kann: 1, 8, 16 und 32 Bit, Grau, RGB, Palette, CMYK, Lab; ohne Packung, LZW, ZIP, PackBits und JPEG; Streifen und Kacheln; Farbprofile aus Lightroom und Photoshop.
'use strict';
onmessage=async e=>{try{if(e.data.ebenen){importScripts('./psdlesen.js');return postMessage({ende:await psdEbenen(e.data.f,e.data.ebenen)})}const k=await e.data.f.slice(0,12).text(),r=await (k.startsWith('8BPS')?psd:k.slice(4,8)==='ftyp'?heic:lies)(e.data.f,e.data.max||1e9);postMessage(r,[r.d.buffer])}catch(x){postMessage({fehler:x.message})}};
const GR={1:1,2:1,3:2,4:4,5:8,6:1,7:1,8:2,9:4,10:8,11:4,12:8,13:4,16:8,17:8,18:8};
const teil=async(f,a,n)=>new Uint8Array(await f.slice(a,a+n).arrayBuffer());
async function lies(f,max){
  const k=await teil(f,0,16),le=k[0]===0x49,v0=new DataView(k.buffer),gross=v0.getUint16(2,le)===43;if(!(k[0]===k[1]&&(le||k[0]===0x4d))||!gross&&v0.getUint16(2,le)!==42) throw new Error('kein TIFF');
  const u64=(v,o)=>Number(v.getBigUint64(o,le));let ort=gross?u64(v0,8):v0.getUint32(4,le),T;
  for(let i=0;ort&&i<12;i++){ // das erste Bild, das keine Miniatur ist
    const a=gross?8:2,z=gross?20:12,kopf=new DataView((await teil(f,ort,a)).buffer),n=gross?u64(kopf,0):kopf.getUint16(0,le);if(!n||n>5000) throw new Error('Datei beschädigt');const b=new DataView((await teil(f,ort+a,n*z+8)).buffer),t={};
    for(let j=0;j<n;j++){const o=j*z,tag=b.getUint16(o,le),typ=b.getUint16(o+2,le),zahl=gross?u64(b,o+4):b.getUint32(o+4,le),len=(GR[typ]||1)*zahl,p=o+(gross?12:8);if(![254,256,257,258,259,262,266,273,277,278,279,284,317,320,322,323,324,325,338,339,347,34675].includes(tag)) continue;
      const innen=len<=(gross?8:4),d=innen?new Uint8Array(b.buffer,p,len):await teil(f,gross?u64(b,p):b.getUint32(p,le),len);if(tag===34675||tag===347){t[tag]=d;continue}const v=new DataView(d.buffer,d.byteOffset,d.byteLength),w=[];for(let q=0;q<zahl&&(q+1)*GR[typ]<=d.length;q++) w.push(typ===3?v.getUint16(q*2,le):typ===4||typ===13?v.getUint32(q*4,le):typ===16||typ===18?u64(v,q*8):d[q]);t[tag]=w}
    if(t[256]&&!((t[254]?.[0]||0)&1)){T=t;break}T??=t;ort=gross?u64(b,n*z):b.getUint32(n*z,le)}
  if(!T?.[256]) throw new Error('kein Bild in der Datei');
  const W=T[256][0],H=T[257][0],bits=T[258]?.[0]||1,komp=T[259]?.[0]||1,foto=T[262]?.[0]??1,S=T[277]?.[0]||1,planar=T[284]?.[0]===2&&S>1,vor=T[317]?.[0]||1,fliess=T[339]?.[0]===3,kachel=!!T[322],tw=kachel?T[322][0]:W,th=kachel?T[323][0]:Math.min(H,T[278]?.[0]||H),orte=T[324]||T[273],len=T[325]||T[279]||[],farben=foto===2||foto===6||foto===8?3:foto===5?4:1;
  if(![1,8,16,32].includes(bits)||W*H>4e8||!orte) throw new Error(`${bits} Bit kann die App nicht lesen`);if(![1,5,7,8,32773,32946].includes(komp)) throw new Error(`Packung ${komp} kann die App nicht lesen`);if(bits===32&&!fliess&&komp!==7) throw new Error('32 Bit ohne Komma kann die App nicht lesen');
  const st=Math.max(1,Math.floor(Math.max(W,H)/max/2)),w=Math.ceil(W/st),h=Math.ceil(H/st),aus=new Uint8ClampedArray(w*h*4),farbe=komp===7?null:umrechner(T,foto,bits,fliess,S),by=bits/8,je=planar?1:S,zb=Math.ceil(tw*je*by),quer=Math.ceil(W/tw),hoch=Math.ceil(H/th),ebenen=planar?Math.min(S,farben):1;
  for(let r=0;r<hoch;r++)for(let q=0;q<quer;q++){
    const X0=q*tw,Y0=r*th,rows=kachel?th:Math.min(th,H-Y0),mw=Math.min(tw,W-X0),mh=Math.min(rows,H-Y0);
    if(komp===7){await jpeg(f,T,orte[r*quer+q],len[r*quer+q],foto,X0,Y0,mw,mh,st,w,aus);continue}
    // große ungepackte Streifen in Stücken lesen, das schont den Speicher
    const stueck=komp===1&&!kachel?Math.max(1,Math.min(rows,Math.floor(12e6/zb))):rows;
    for(let y0=0;y0<mh;y0+=stueck){const nr=Math.min(stueck,rows-y0),D=[];for(let p=0;p<ebenen;p++){const i=p*quer*hoch+r*quer+q;let d=komp===1?await teil(f,orte[i]+y0*zb,nr*zb):entpacke(komp,await teil(f,orte[i],len[i]),nr*zb);d=d instanceof Promise?await d:d;if(d.length<nr*zb){const z=new Uint8Array(nr*zb);z.set(d);d=z}D.push(werte(d,bits,fliess,le,vor,tw,nr,je))}
      const px=[0,0,0,0],rgb=[0,0,0],a=D[0],eins=T[266]?.[0]===2;
      for(let y=Math.ceil((Y0+y0)/st)*st;y<Math.min(H,Y0+y0+nr);y+=st){const zl=(y-Y0-y0)*tw*je;for(let x=Math.ceil(X0/st)*st;x<X0+mw;x+=st){const o=zl+(x-X0)*je;if(bits===1){const i=(y-Y0-y0)*zb+(x-X0>>3),b=x-X0&7;px[0]=a[i]>>(eins?b:7-b)&1}else if(planar) for(let c=0;c<ebenen;c++) px[c]=D[c][o];else for(let c=0;c<farben;c++) px[c]=a[o+c];
        farbe(px,rgb);const z=((y/st)*w+x/st)*4;aus[z]=rgb[0];aus[z+1]=rgb[1];aus[z+2]=rgb[2];aus[z+3]=255}}}
  }
  return {w,h,d:aus,W,H};
}
// Der Browser wirft alles weg, wenn hinter den Daten noch Bytes stehen. Dann kürzer versuchen und sich die Länge für den nächsten Streifen merken
let anhang=0;
async function strom(d,art,ziel){
  const teile=[];let n=0;try{const s=new DecompressionStream(art),w=s.writable.getWriter(),r=s.readable.getReader();(async()=>{await w.write(d);await w.close()})().catch(()=>{});for(;;){const {done,value}=await r.read();if(done) break;teile.push(value);n+=value.length;if(ziel&&n>=ziel){r.cancel().catch(()=>{});break}}}catch{}
  const a=new Uint8Array(n);let p=0;for(const t of teile){a.set(t,p);p+=t.length}return a;
}
async function entzippe(d,ziel){
  let best=new Uint8Array(0);for(const k of [anhang,...Array.from({length:17},(_,i)=>i).filter(i=>i!==anhang)]){const a=await strom(k?d.subarray(0,d.length-k):d,'deflate',ziel);if(a.length>best.length) best=a;if(ziel?a.length>=ziel:a.length){anhang=k;return a}}
  if(!best.length) best=await strom(d,'deflate-raw',ziel);if(!best.length) throw new Error('die gepackten Daten sind beschädigt');return best;
}
function entpacke(k,d,ziel){
  if(k===8||k===32946) return entzippe(d,ziel);
  const a=new Uint8Array(ziel);let n=0;
  if(k===32773){for(let i=0;i<d.length&&n<ziel;){const c=d[i++];if(c<128){for(let j=0;j<=c&&n<ziel;j++) a[n++]=d[i++]}else if(c>128){const v=d[i++];for(let j=0;j<257-c&&n<ziel;j++) a[n++]=v}}return a}
  // LZW: die Tabelle merkt sich Stellen in der Ausgabe statt ganzer Zeichenketten
  const wo=new Int32Array(4097),la=new Int32Array(4097);let p=0,b=0,bn=0,br=9,frei=258,altO=0,altL=0;
  while(n<ziel){while(bn<br&&p<d.length){b=(b<<8|d[p++])&0xffffff;bn+=8}if(bn<br) break;const c=b>>(bn-br)&(1<<br)-1;bn-=br;if(c===257) break;if(c===256){br=9;frei=258;altL=0;continue}
    const o=n;let l;if(c<256){a[n++]=c;l=1}else if(c<frei){l=la[c];const q=wo[c];for(let j=0;j<l&&n<ziel;j++) a[n++]=a[q+j]}else{if(!altL) break;l=altL+1;for(let j=0;j<altL&&n<ziel;j++) a[n++]=a[altO+j];if(n<ziel) a[n++]=a[altO]}
    if(altL&&frei<4096){wo[frei]=altO;la[frei]=altL+1;frei++}altO=o;altL=l;if(frei+1>=1<<br&&br<12) br++}
  return a;
}
function werte(d,bits,fl,le,vor,w,h,je){
  if(bits===1) return d;const n=w*h*je;
  if(bits===8){if(vor===2) for(let y=0;y<h;y++){const o=y*w*je;for(let i=je;i<w*je;i++) d[o+i]+=d[o+i-je]}return d}
  if(fl&&vor===3){const by=bits/8,z=w*je*by,a=new Uint8Array(d.length);for(let y=0;y<h;y++){const o=y*z;for(let i=je;i<z;i++) d[o+i]+=d[o+i-je];for(let i=0;i<w*je;i++) for(let b=0;b<by;b++) a[o+i*by+b]=d[o+(by-1-b)*w*je+i]}d=a;le=true}
  else if(!le){const by=bits/8;for(let i=0;i+by<=d.length;i+=by) for(let b=0;b<by>>1;b++){const t=d[i+b];d[i+b]=d[i+by-1-b];d[i+by-1-b]=t}}
  if(d.byteOffset%4) d=d.slice();if(bits===16){const a=new Uint16Array(d.buffer,d.byteOffset,n);if(vor===2) for(let y=0;y<h;y++){const o=y*w*je;for(let i=je;i<w*je;i++) a[o+i]+=a[o+i-je]}if(!fl) return a;const b=new Float32Array(n);for(let i=0;i<n;i++){const s=a[i]>>15?-1:1,e=a[i]>>10&31,m=a[i]&1023;b[i]=s*(e?2**(e-15)*(1+m/1024):m*2**-24)}return b}
  return new Float32Array(d.buffer,d.byteOffset,n);
}
// ---- Farben: aus dem eingebetteten Profil nach sRGB
const LIN=new Uint8ClampedArray(4097);for(let i=0;i<=4096;i++){const v=i/4096;LIN[i]=Math.round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055))}
const fein=new Uint8ClampedArray(1025);for(let i=0;i<=1024;i++){const v=i/1024/16;fein[i]=Math.round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055))}
const srgb=v=>v<=0?0:v<.0625?fein[v*16384+.5|0]:v>=1?255:LIN[v*4096+.5|0];
function profil(p){
  if(!p||p.length<132) return null;const v=new DataView(p.buffer,p.byteOffset,p.byteLength),t={},n=v.getUint32(128);if(n>100) return null;for(let i=0;i<n;i++){const o=132+i*12;t[String.fromCharCode(...p.subarray(o,o+4))]=v.getUint32(o+4)}
  const xyz=o=>[8,12,16].map(d=>v.getInt32(o+d)/65536),s15=o=>v.getInt32(o)/65536,kurve=o=>{const a=String.fromCharCode(...p.subarray(o,o+4));if(a==='curv'){const n=v.getUint32(o+8);if(!n) return x=>x;if(n===1){const g=v.getUint16(o+12)/256;return x=>x**g}return x=>{const q=Math.min(1,Math.max(0,x))*(n-1),i=Math.min(n-2,q|0),u=q-i;return (v.getUint16(o+12+i*2)*(1-u)+v.getUint16(o+14+i*2)*u)/65535}}
    if(a==='para'){const f=v.getUint16(o+8),[g,a=1,b=0,c=0,d=0,e=0,ff=0]=Array.from({length:[1,3,4,5,7][f]||1},(_,i)=>s15(o+12+i*4));return x=>f===0?x**g:f===1?(x>=-b/a?(a*x+b)**g:0):f===2?(x>=-b/a?(a*x+b)**g+c:c):x>=d?(a*x+b)**g+e:c*x+ff}return null};
  if(t.rXYZ&&t.gXYZ&&t.bXYZ&&t.rTRC){const k=[t.rTRC,t.gTRC,t.bTRC].map(kurve);return k.every(Boolean)?{m:[xyz(t.rXYZ),xyz(t.gXYZ),xyz(t.bXYZ)],k}:null}if(t.kTRC){const k=kurve(t.kTRC);return k?{grau:k}:null}return null;
}
const VON50=[[3.1338561,-1.6168667,-.4906146],[-.9787684,1.9161415,.0334540],[.0719453,-.2289914,1.4052427]];
function umrechner(T,foto,bits,fl,S){
  const voll=fl?1:2**bits-1,P=profil(T[34675]),tab=k=>{if(fl) return null;const a=new Float32Array(voll+1);for(let i=0;i<=voll;i++) a[i]=k(i/voll);return a};
  if(foto===3){const c=T[320],n=c.length/3;return (p,r)=>{r[0]=c[p[0]]/257;r[1]=c[p[0]+n]/257;r[2]=c[p[0]+2*n]/257}}
  if(foto===5) return (p,r)=>{const k=1-p[3]/voll;for(let i=0;i<3;i++) r[i]=255*(1-p[i]/voll)*k};
  if(foto===8) return (p,r)=>{const s=bits===16?256:1,g=x=>x>127?x-256:x,L=p[0]/voll*100,a=bits===16?(p[1]>32767?p[1]-65536:p[1])/256:g(p[1]),b=bits===16?(p[2]>32767?p[2]-65536:p[2])/256:g(p[2]),y=(L+16)/116,h=t=>t>6/29?t**3:(t-4/29)*3*(6/29)**2,X=h(y+a/500)*.9642,Y=h(y),Z=h(y-b/200)*.8249;for(let i=0;i<3;i++) r[i]=srgb(VON50[i][0]*X+VON50[i][1]*Y+VON50[i][2]*Z)};
  if(foto===2){
    if(P?.m||fl){const k=(P?.k||[x=>x,x=>x,x=>x]),t=k.map(tab),q=P?.m?VON50.map(z=>[0,1,2].map(j=>z[0]*P.m[j][0]+z[1]*P.m[j][1]+z[2]*P.m[j][2])):[[1,0,0],[0,1,0],[0,0,1]];
      return (p,r)=>{const a=t[0]?t[0][p[0]]:k[0](Math.max(0,p[0])),b=t[1]?t[1][p[1]]:k[1](Math.max(0,p[1])),c=t[2]?t[2][p[2]]:k[2](Math.max(0,p[2]));r[0]=srgb(q[0][0]*a+q[0][1]*b+q[0][2]*c);r[1]=srgb(q[1][0]*a+q[1][1]*b+q[1][2]*c);r[2]=srgb(q[2][0]*a+q[2][1]*b+q[2][2]*c)}}
    const f=255/voll;return (p,r)=>{r[0]=p[0]*f;r[1]=p[1]*f;r[2]=p[2]*f}}
  if(foto===0||foto===1){const k=P?.grau,t=k?tab(k):null;return (p,r)=>{let v=fl?srgb(k?k(Math.max(0,p[0])):p[0]):t?srgb(t[p[0]]):p[0]/voll*255;if(foto===0) v=255-v;r[0]=r[1]=r[2]=v}}
  throw new Error(`Farbart ${foto} kann die App nicht lesen`);
}
// ---- HEIC vom iPhone: libheif entpackt, das Farbprofil (meist Display P3) wird hier umgerechnet
let heif;
async function heic(f,max){
  if(!heif){importScripts('./vendor/heif/libheif.js');heif=libheif({locateFile:()=>new URL('./vendor/heif/libheif.wasm',self.location).href});if(heif.then) heif=await heif;if(heif.ready) await heif.ready}
  const a=new Uint8Array(await f.arrayBuffer()),l=new heif.HeifDecoder().decode(a);if(!l?.length) throw new Error('diese HEIC-Datei kann die App nicht lesen');const b=l.find(x=>x.is_primary?.())||l[0],W=b.get_width(),H=b.get_height();
  const q=await new Promise((ja,nein)=>b.display({data:new Uint8ClampedArray(W*H*4),width:W,height:H},d=>d?ja(d.data):nein(new Error('diese HEIC-Datei kann die App nicht lesen'))));for(const x of l) x.free?.();
  let icc=null;for(let i=0,n=Math.min(a.length-12,3e5);i<n;i++) if(a[i]===0x63&&a[i+1]===0x6f&&a[i+2]===0x6c&&a[i+3]===0x72&&a[i+4]===0x70&&a[i+5]===0x72&&a[i+6]===0x6f&&a[i+7]===0x66){const g=new DataView(a.buffer,i-4,4).getUint32(0);icc=a.slice(i+8,i-4+g);break}
  const um=profil(icc)?.m?umrechner({34675:icc},2,8,false,3):null,st=Math.max(1,Math.floor(Math.max(W,H)/max/2)),w=Math.ceil(W/st),h=Math.ceil(H/st),aus=st===1&&!um?q:new Uint8ClampedArray(w*h*4),p=[0,0,0],r=[0,0,0];
  if(aus!==q) for(let y=0,z=0;y<h;y++)for(let x=0;x<w;x++,z+=4){const i=(y*st*W+x*st)*4;if(um){p[0]=q[i];p[1]=q[i+1];p[2]=q[i+2];um(p,r);aus[z]=r[0];aus[z+1]=r[1];aus[z+2]=r[2]}else{aus[z]=q[i];aus[z+1]=q[i+1];aus[z+2]=q[i+2]}aus[z+3]=255}
  return {w,h,d:aus,W,H};
}
// ---- Photoshop: das fertige Gesamtbild hinter den Ebenen
async function psd(f,max){
  const k=new DataView((await teil(f,0,26)).buffer),gross=k.getUint16(4)===2,K=k.getUint16(12),H=k.getUint32(14),W=k.getUint32(18),bits=k.getUint16(22),art=k.getUint16(24),lang=async(o,n=4)=>{const v=new DataView((await teil(f,o,n)).buffer);return n===8?Number(v.getBigUint64(0)):v.getUint32(0)};
  if(![1,8,16,32].includes(bits)||!W||!H||W*H>4e8) throw new Error('diese Photoshop-Datei kann die App nicht lesen');const T={};let p=26,n=await lang(p);if(art===2){const c=await teil(f,p+4,768);T[320]=Array.from(c,v=>v*257)}p+=4+n;
  const rl=await lang(p),R=await teil(f,p+4,rl),rv=new DataView(R.buffer);let mini=null,echt=true;for(let o=0;o+12<=rl;){if(rv.getUint32(o)!==0x3842494d) break;const id=rv.getUint16(o+4),nl=R[o+6]+1,a=o+6+nl+(nl&1),l=rv.getUint32(a),d=R.subarray(a+4,a+4+l);if(id===1039) T[34675]=d.slice();if(id===1036) mini=d.slice(28);if(id===1057) echt=d[4]!==0;o=a+4+l+(l&1)}
  p+=4+rl;p+=(gross?8:4)+await lang(p,gross?8:4);
  if(!echt||p+2>=f.size){ // ohne „Kompatibilität maximieren“ gespeichert: nur die Miniatur ist da
    if(!mini) throw new Error('ohne Gesamtbild gespeichert');const b=await createImageBitmap(new Blob([mini],{type:'image/jpeg'})),c=new OffscreenCanvas(b.width,b.height),x=c.getContext('2d');x.drawImage(b,0,0);return {w:b.width,h:b.height,d:x.getImageData(0,0,b.width,b.height).data,W,H,nurMini:true}}
  const komp=new DataView((await teil(f,p,2)).buffer).getUint16(0);p+=2;if(komp>3) throw new Error('diese Packung kann die App nicht lesen');
  const foto={0:0,1:1,2:3,3:2,4:5,7:1,8:1,9:8}[art];if(foto===undefined) throw new Error('diese Farben kann die App nicht lesen');const farben=Math.min(K,foto===2||foto===8?3:foto===5?4:1),zb=Math.ceil(W*bits/8),st=Math.max(1,Math.floor(Math.max(W,H)/max/2)),w=Math.ceil(W/st),h=Math.ceil(H/st),je=Math.max(1,Math.floor(8e6/zb)),E=[];
  let len=null,zip=null;if(komp===1){const d=new DataView((await teil(f,p,K*H*(gross?4:2))).buffer);len=new Uint32Array(K*H);for(let i=0;i<len.length;i++) len[i]=gross?d.getUint32(i*4):d.getUint16(i*2);p+=K*H*(gross?4:2)}else if(komp>1) zip=await entpacke(8,await teil(f,p,f.size-p),0);
  let ort=p;for(let c=0;c<farben;c++){const aus=bits===32?new Float32Array(w*h):bits===16?new Uint16Array(w*h):new Uint8Array(w*h);for(let y0=0;y0<H;y0+=je){const nr=Math.min(je,H-y0);let d;
      if(len){let su=0;for(let y=y0;y<y0+nr;y++) su+=len[c*H+y];const q=await teil(f,ort,su);ort+=su;d=new Uint8Array(nr*zb);for(let y=0,o=0;y<nr;y++){const l=len[c*H+y0+y];if((y0+y)%st===0) d.set(entpacke(32773,q.subarray(o,o+l),zb),y*zb);o+=l}}
      else if(zip) d=zip.slice((c*H+y0)*zb,(c*H+y0+nr)*zb);else d=await teil(f,p+(c*H+y0)*zb,nr*zb);
      const v=werte(d,bits,bits===32,false,komp===3?(bits===32?3:2):1,W,nr,1);for(let y=Math.ceil(y0/st)*st;y<y0+nr;y+=st){const z=y/st*w,o=(y-y0)*W;for(let x=0;x<w;x++) aus[z+x]=bits===1?d[(y-y0)*zb+(x*st>>3)]>>(7-(x*st&7))&1:v[o+x*st]}}E.push(aus)}
  const voll=2**bits-1,farbe=foto===8?null:umrechner(T,foto,bits,bits===32,K),px=[0,0,0,0],rgb=[0,0,0],aus=new Uint8ClampedArray(w*h*4),lab=foto===8?umrechner({},8,16,false,3):null;
  for(let i=0,z=0;i<w*h;i++,z+=4){if(lab){px[0]=E[0][i]/voll*65535;for(let c=1;c<3;c++) px[c]=(Math.round((bits===16?E[c][i]/256:E[c][i])*256)-32768)&65535;lab(px,rgb)}else{for(let c=0;c<farben;c++) px[c]=foto===5?voll-E[c][i]:E[c][i];farbe(px,rgb)}aus[z]=rgb[0];aus[z+1]=rgb[1];aus[z+2]=rgb[2];aus[z+3]=255}
  return {w,h,d:aus,W,H};
}
async function jpeg(f,T,ort,len,foto,X0,Y0,mw,mh,st,w,aus){ // JPEG-Kacheln: Tabellen davor setzen und den Browser lesen lassen
  const d=await teil(f,ort,len),t=T[347],teile=[new Uint8Array([0xff,0xd8])];if(foto===2) teile.push(new Uint8Array([0xff,0xee,0,14,65,100,111,98,101,0,100,0,0,0,0,0]));if(t) teile.push(t.subarray(2,t.length-2));teile.push(d.subarray(2));
  const b=await createImageBitmap(new Blob(teile,{type:'image/jpeg'})),c=new OffscreenCanvas(b.width,b.height),x=c.getContext('2d');x.drawImage(b,0,0);const q=x.getImageData(0,0,b.width,b.height).data;
  for(let y=Math.ceil(Y0/st)*st;y<Y0+mh;y+=st)for(let X=Math.ceil(X0/st)*st;X<X0+mw;X+=st){const i=((y-Y0)*b.width+X-X0)*4,z=((y/st)*w+X/st)*4;aus[z]=q[i];aus[z+1]=q[i+1];aus[z+2]=q[i+2];aus[z+3]=255}
}

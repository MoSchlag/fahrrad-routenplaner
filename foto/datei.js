// Fotodateien lesen: Aufnahmedaten, eingebettetes XMP, Vorschaubild. Liest vom NAS nur die nötigen Stücke.
export const RAW=/\.(dng|cr2|cr3|crw|nef|nrw|arw|srf|sr2|orf|rw2|raf|pef|srw|rwl|3fr|iiq|x3f|erf|mrw|kdc|dcr|gpr)$/i;
export const BILD=/\.(jpe?g|png|webp|heic|heif|hif|tiff?|psd|psb|avif)$/i;
export const istFoto=n=>!/^\._/.test(n)&&(RAW.test(n)||BILD.test(n));

class Leser{
  constructor(f){this.f=f;this.stuecke=new Map();this.b=1<<16}
  async bytes(a,n){
    if(a<0||a>=this.f.size||n<=0) return new Uint8Array();
    n=Math.min(n,this.f.size-a);
    if(n>this.b*4) return new Uint8Array(await this.f.slice(a,a+n).arrayBuffer());
    const aus=new Uint8Array(n); let p=0;
    while(p<n){
      const i=Math.floor((a+p)/this.b), o=a+p-i*this.b;
      if(!this.stuecke.has(i)) this.stuecke.set(i,new Uint8Array(await this.f.slice(i*this.b,(i+1)*this.b).arrayBuffer()));
      const t=this.stuecke.get(i).subarray(o,o+n-p); if(!t.length) break; aus.set(t,p); p+=t.length;
    }
    return aus;
  }
}
const ascii=b=>{let s='';for(const c of b){if(!c) break;s+=String.fromCharCode(c)}return s.trim()};
const GR=[0,1,1,2,4,8,1,1,2,4,8,4,8,4];

async function tiff(l,basis,info){
  const k=await l.bytes(basis,16); if(k.length<8) return;
  const le=k[0]===0x49; const u16=(b,o)=>le?b[o]|b[o+1]<<8:b[o]<<8|b[o+1], u32=(b,o)=>(le?b[o]|b[o+1]<<8|b[o+2]<<16|b[o+3]<<24:b[o]<<24|b[o+1]<<16|b[o+2]<<8|b[o+3])>>>0;
  const offen=[[u32(k,4),'ifd0']], gesehen=new Set();
  while(offen.length&&gesehen.size<24){
    const [o,art]=offen.shift(); if(!o||gesehen.has(o)) continue; gesehen.add(o);
    const n=u16(await l.bytes(basis+o,2),0); if(!n||n>600) continue;
    const b=await l.bytes(basis+o+2,n*12+4); if(b.length<n*12) continue;
    const ifd={};
    for(let i=0;i<n;i++){
      const e=i*12,tag=u16(b,e),typ=u16(b,e+2),zahl=u32(b,e+4),len=(GR[typ]||1)*zahl,innen=len<=4;
      const ort=innen?basis+o+2+e+8:basis+u32(b,e+8);
      const lade=async(max=4096)=>l.bytes(ort,Math.min(len,max));
      const z=async()=>{const d=await lade();const r=[];for(let j=0;j<Math.min(zahl,16);j++){
        r.push(typ===3?u16(d,j*2):typ===4||typ===13?u32(d,j*4):typ===5?u32(d,j*8)/(u32(d,j*8+4)||1):typ===10?(u32(d,j*8)|0)/((u32(d,j*8+4)|0)||1):d[j])}return r};
      if(tag===0x112&&art==='ifd0'){info.drehung??=(await z())[0]; if(typ===3) info.drehOrt??={ort,le}}
      else if(tag===0x10f&&art==='ifd0') info.marke??=ascii(await lade());
      else if(tag===0x110&&art==='ifd0') info.kamera??=ascii(await lade());
      else if(tag===0x132&&art==='ifd0') info.geaendert??=ascii(await lade());
      else if(tag===0xc716) info.vorApp??=ascii(await lade()).trim(); // wer die Vorschau gerechnet hat; Kameras lassen das weg
      else if(tag===0xc620){const d=await z();if(d[0]>(info.rw||0)){info.rw=Math.round(d[0]);info.rh=Math.round(d[1])}}
      else if(tag===0x8649&&art==='ifd0'){ // Photoshop legt hier seine kleine Vorschau ab
        for(let p=ort,g=0;p+12<ort+len&&g<120;g++){const h=await l.bytes(p,8);if(h[0]!==0x38||h[1]!==0x42) break;const q=(h[6]+2)&~1,a=p+6+q,z=await l.bytes(a,4),n=((z[0]<<24|z[1]<<16|z[2]<<8|z[3])>>>0);if((h[4]<<8|h[5])===1036&&n>128){info.psMini=(await l.bytes(a+32,n-28)).slice().buffer;break}p=a+4+n+(n&1)}}
      else if(tag===0x131&&art==='ifd0') info.software??=ascii(await lade());
      else if(tag===0x2bc&&len>100) info.xmp??=new TextDecoder().decode(await lade(8e6));
      else if(tag===0x8769) offen.push([(await z())[0],'exif']);
      else if(tag===0x14a) for(const x of await z()) offen.push([x,'sub']);
      else if(tag===0x9003) info.datum??=ascii(await lade());
      else if(tag===0x829a) info.zeit??=(await z())[0];
      else if(tag===0x829d) info.blende??=(await z())[0];
      else if(tag===0x8827) info.iso??=(await z())[0];
      else if(tag===0x920a) info.brennweite??=(await z())[0];
      else if(tag===0xa434) info.objektiv??=ascii(await lade());
      else if(tag===0x100) ifd.w=(await z())[0]; else if(tag===0x101) ifd.h=(await z())[0];
      else if(tag===0x103) ifd.komp=(await z())[0]; else if(tag===0x106) ifd.photo=(await z())[0];
      else if(tag===0x111&&zahl===1) ifd.ort=(await z())[0]; else if(tag===0x117&&zahl===1) ifd.len=(await z())[0];
      else if(tag===0x201) ifd.ort2=(await z())[0]; else if(tag===0x202) ifd.len2=(await z())[0];
      else if(tag===0x2e) info.bilder.push([ort,len]); // Panasonic
    }
    if(ifd.ort2&&ifd.len2) info.bilder.push([basis+ifd.ort2,ifd.len2]);
    // 34892 und 7 mit Farbbild sind Vorschauen, mit Sensordaten (32803/34892) nicht
    if(ifd.ort&&ifd.len&&(ifd.komp===6||ifd.komp===7)&&ifd.photo!==32803&&ifd.photo!==34892) info.bilder.push([basis+ifd.ort,ifd.len]);
    if(art==='ifd0'&&ifd.w&&!info.tw){info.tw=ifd.w;info.th=ifd.h}
    offen.push([u32(b,n*12),art==='ifd0'?'ifd1':'weiter']);
  }
}
async function jpeg(l,info){
  let p=2; const teile=[];
  while(p<l.f.size){
    const h=await l.bytes(p,4); if(h.length<4||h[0]!==0xff) break;
    if(h[1]===0xff){p++;continue} if(h[1]===0xda||h[1]===0xd9) break;
    const n=h[2]<<8|h[3]; 
    if(h[1]===0xe1){
      const k=ascii(await l.bytes(p+4,40));
      if(k.startsWith('Exif')){info.exifOrt??=[p,n+2];await tiff(l,p+10,info)}
      else if(k.startsWith('http://ns.adobe.com/xap/1.0/')) info.xmp=new TextDecoder().decode(await l.bytes(p+33,n-31));
    } else if(h[1]>=0xc0&&h[1]<=0xc3){const m=await l.bytes(p+5,4);info.h=m[0]<<8|m[1];info.w=m[2]<<8|m[3]}
    p+=2+n;
  }
}
// größtes in der RAW-Datei eingebettetes JPEG; ohne Verzeichnis (CR3) werden die Bytes durchsucht
async function suche(l){
  const b=await l.bytes(0,Math.min(l.f.size,24e6)); let bester=null;
  for(let i=0;i<b.length-3;i++) if(b[i]===0xff&&b[i+1]===0xd8&&b[i+2]===0xff&&(b[i+3]===0xdb||b[i+3]===0xe0||b[i+3]===0xe1)){
    let j=i+2; while(j<b.length-9&&b[j]===0xff&&b[j+1]!==0xda) j+=2+(b[j+2]<<8|b[j+3]);
    if(b[j]!==0xff) continue;
    for(;j<b.length-1;j++) if(b[j]===0xff&&b[j+1]===0xd9) break;
    if(!bester||j-i>bester[1]) bester=[i,j+2-i]; i=j;
  }
  return bester;
}
// HEIC: Aufnahmedaten stehen als eigenes Stück in der Datei. Das Bild kommt schon gedreht aus dem Leser
async function heif(l,info){
  const b=await l.bytes(0,Math.min(l.f.size,2e5)),v=new DataView(b.buffer),name=o=>String.fromCharCode(b[o],b[o+1],b[o+2],b[o+3]);let meta=0,ende=0;for(let p=0;p+8<b.length;){const n=v.getUint32(p);if(name(p+4)==='meta'){meta=p+12;ende=Math.min(b.length,p+n);break}if(n<8) break;p+=n}if(!meta) return;
  let exif=-1,ort=0,quer=false;const geh=(a,e)=>{for(let p=a;p+8<=e;){const n=v.getUint32(p),t=name(p+4);if(n<8||p+n>e) break;const o=p+8;
    if(t==='iinf'){const k=b[o],m=k?v.getUint32(o+4):v.getUint16(o+4);let q=o+(k?8:6);for(let i=0;i<m&&q+8<p+n;i++){const g=v.getUint32(q),ver=b[q+8];if(ver>=2){const z=q+12,id=ver===2?v.getUint16(z):v.getUint32(z);if(name(z+(ver===2?4:6))==='Exif') exif=id}if(g<8) break;q+=g}}
    else if(t==='iprp'||t==='ipco') geh(o,p+n);else if(t==='ispe'){const w=v.getUint32(o+4),h=v.getUint32(o+8);if(w*h>(info.tw||0)*(info.th||0)){info.tw=w;info.th=h}}else if(t==='irot') quer||=!!(b[o]&1);p+=n}};geh(meta,ende);
  for(let p=meta;p+8<=ende;){const n=v.getUint32(p);if(n<8) break;if(name(p+4)==='iloc'&&exif>=0){const o=p+8,ver=b[o],os=b[o+4]>>4,ls=b[o+4]&15,bs=b[o+5]>>4,is=b[o+5]&15,z=(q,s)=>s===8?Number(v.getBigUint64(q)):s===4?v.getUint32(q):0;let q=o+6;const m=ver<2?v.getUint16(q):v.getUint32(q);q+=ver<2?2:4;
      for(let i=0;i<m&&q<p+n;i++){const id=ver<2?v.getUint16(q):v.getUint32(q);q+=ver<2?2:4;if(ver) q+=2;q+=2;const basis=z(q,bs);q+=bs;const c=v.getUint16(q);q+=2;for(let j=0;j<c;j++){if(ver) q+=is;const a=z(q,os);q+=os+ls;if(id===exif&&j===0) ort=basis+a}}}p+=n}
  if(ort){const d=await l.bytes(ort,4),vor=(d[0]<<24|d[1]<<16|d[2]<<8|d[3])>>>0;if(vor<64) await tiff(l,ort+4+vor,info)}
  if(quer) [info.tw,info.th]=[info.th,info.tw];info.drehung=1;delete info.drehOrt;
}
// Photoshop: Aufnahmedaten und Lightroom-Angaben stehen in den „Bildressourcen“
async function psd(l,info){
  const v=async(o,n)=>new DataView((await l.bytes(o,n)).buffer),k=await v(0,30);let p=30+k.getUint32(26);const ende=p+4+(await v(p,4)).getUint32(0);p+=4;
  for(let i=0;p+12<ende&&i<200;i++){const b=await v(p,8);if(b.getUint32(0)!==0x3842494d) break;const id=b.getUint16(4),n=b.getUint8(6)+1,a=p+6+n+(n&1),len=(await v(a,4)).getUint32(0);if(id===1058) await tiff(l,a+4,info);if(id===1060) info.xmp=new TextDecoder().decode(await l.bytes(a+4,len));p=a+4+len+(len&1)}
  info.tw=k.getUint32(18);info.th=k.getUint32(14);info.drehung=1;
}
// Maße eines gewöhnlichen JPEG an dieser Stelle; null bei verlustfrei gepackten Sensordaten
async function jpegMass(l,o){
  let b=await l.bytes(o,2),p=o+2;if(b[0]!==0xff||b[1]!==0xd8) return null;
  for(let i=0;i<60;i++){b=await l.bytes(p,10);if(b.length<10||b[0]!==0xff) return null;const t=b[1];if(t===0xff){p++;continue}
    if(t>=0xc0&&t<=0xcf&&t!==0xc4&&t!==0xc8&&t!==0xcc) return t<=0xc2&&b[4]===8&&(b[9]===3||b[9]===1)?{h:b[5]<<8|b[6],w:b[7]<<8|b[8]}:null;
    if(t===0xda||t===0xd9) return null;p+=2+(b[2]<<8|b[3])}
  return null;
}
export async function infos(f){
  const l=new Leser(f), info={bilder:[]}, k=await l.bytes(0,16), t=ascii(k);
  try{
    if(k[0]===0xff&&k[1]===0xd8) await jpeg(l,info);
    else if(t.startsWith('8BPS')) await psd(l,info);
    else if(HEIC.test(f.name)) await heif(l,info);
    else if(t.startsWith('FUJIFILM')){
      const d=await l.bytes(84,8),v=new DataView(d.buffer),o=v.getUint32(0),n=v.getUint32(4); info.bilder.push([o,n]);
      const sub={bilder:[]}; await jpeg(new Leser(f.slice(o,o+n)),sub); delete sub.w;delete sub.h;delete sub.exifOrt;delete sub.drehOrt; Object.assign(info,sub,{bilder:info.bilder});
    }
    else if((k[0]===0x49&&k[1]===0x49)||(k[0]===0x4d&&k[1]===0x4d)) await tiff(l,0,info);
    else if(/\.cr3$/i.test(f.name)){
      const b=await l.bytes(0,200000), s=new TextDecoder('latin1').decode(b);
      for(const m of ['CMT1','CMT2']){const i=s.indexOf(m);if(i>0) await tiff(l,i+4,info)}
      const x=s.indexOf('<x:xmpmeta'); if(x>0) info.xmp=new TextDecoder().decode(b.subarray(x));
      // CMT2 ist ein eigenes Verzeichnis mit den Aufnahmedaten
    }
    // RAW: nur echte Bilder behalten. Canon legt die Sensordaten in derselben Verpackung ab wie die Vorschau, sie gäben ein schwarzes Bild
    if(RAW.test(f.name)){const gut=[];for(const x of info.bilder){const m=await jpegMass(l,x[0]);if(m) gut.push({x,m})}info.bilder=gut.map(g=>g.x);gut.sort((a,b)=>b.m.w-a.m.w);info.vw=gut[0]?.m.w||0;info.vh=gut[0]?.m.h||0;info.w=info.rw||info.vw;info.h=info.rh||info.vh;delete info.rw;delete info.rh;
      const m=gut[gut.length-1]?.x;if(m&&m[1]<60000){const b=await l.bytes(...m);if(b.length===m[1]) info.mini=b.slice().buffer}}
    // kleines Vorschaubild aus dem Kopf der Datei, meist 160 Punkte breit; kostet keinen weiteren Zugriff
    if(k[0]===0xff&&k[1]===0xd8){const m=info.bilder.find(x=>x[1]>900&&x[1]<60000);if(m){const b=await l.bytes(...m);if(b[0]===0xff&&b[1]===0xd8&&b.length===m[1]) info.mini=b.slice().buffer}}
    if(TIF.test(f.name)||HEIC.test(f.name)){info.w=info.tw;info.h=info.th;info.bilder=[];const m=info.psMini&&new Uint8Array(info.psMini);if(m?.[0]===0xff&&m[1]===0xd8) info.mini=info.psMini}
  }catch(e){console.warn('Aufnahmedaten nicht lesbar',f.name,e)}
  delete info.tw;delete info.th;delete info.psMini;return info;
}
export async function vorschau(f,info){
  if(!RAW.test(f.name)) return f;
  let b=info.bilder.filter(x=>x[1]>2000).sort((a,c)=>c[1]-a[1]);
  for(const [o,n] of b){const k=new Uint8Array(await f.slice(o,o+2).arrayBuffer()); if(k[0]===0xff&&k[1]===0xd8) return f.slice(o,o+n,'image/jpeg')}
  const g=await suche(new Leser(f)); return g?f.slice(g[0],g[0]+g[1],'image/jpeg'):null;
}
// Drehvermerk in einer Kopie auf 1 setzen, damit alle Browser das Bild ungedreht liefern
export async function ungedreht(blob){
  const i=await infos(blob instanceof File?blob:new File([blob],'x.jpg')); if(!i.drehOrt||i.drehung===1) return blob;
  const {ort,le}=i.drehOrt; return new Blob([blob.slice(0,ort),new Uint8Array(le?[1,0]:[0,1]),blob.slice(ort+2)],{type:blob.type||'image/jpeg'});
}
export const HEIC=/\.(heic|heif|hif)$/i;
export const TIF=/\.(tiff?|psd|psb)$/i;
// TIFF und Photoshop-Dateien über den eigenen Leser; höchstens zwei zugleich, die Dateien sind oft über 100 MB groß
let tifLauf=0;const tifWarten=[];
async function ausTif(f,max){
  if(tifLauf>=2) await new Promise(r=>tifWarten.push(r));tifLauf++;const w=new Worker(new URL('./tif.js',import.meta.url));
  try{const r=await new Promise((ja,nein)=>{w.onmessage=e=>e.data.fehler?nein(new Error(e.data.fehler)):ja(e.data);w.onerror=e=>nein(new Error(e.message||'Datei nicht lesbar'));w.postMessage({f,max})});
    const c=document.createElement('canvas');c.width=r.w;c.height=r.h;c.getContext('2d').putImageData(new ImageData(r.d,r.w,r.h),0,0);c.nurMini=!!r.nurMini;return c}finally{w.terminate();tifLauf--;tifWarten.shift()?.()}
}
export async function bitmap(blob,optionen,max){
  if(TIF.test(blob.name||'')) try{return await ausTif(blob,max)}catch(e){console.warn(blob.name,e);try{return await createImageBitmap(blob)}catch{throw e}}
  if(HEIC.test(blob.name||'')) try{return await createImageBitmap(blob)}catch{return ausTif(blob,max)} // Safari kann es selbst und schneller
  blob=await ungedreht(blob);
  try{return await createImageBitmap(blob,optionen)}
  catch{ // Safari kann HEIC/TIFF manchmal nur über ein Bildelement
    const u=URL.createObjectURL(blob);
    try{const i=new Image();i.src=u;await i.decode();const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;c.getContext('2d').drawImage(i,0,0);return c}
    finally{URL.revokeObjectURL(u)}
  }
}

// RAW entwickeln: lineare 16-Bit-Daten, auf 10 Bit Wurzelform gepackt
export async function rohdaten(f,halb){
  const {default:LibRaw}=await import('./vendor/libraw/index.js'); const r=new LibRaw();
  const wache=new Promise((_,x)=>{r.worker.onerror=e=>x(new Error(e.message||'RAW-Modul lädt nicht'))});
  try{return await Promise.race([wache,(async()=>{
    await r.open(new Uint8Array(await f.arrayBuffer()),{halfSize:halb,outputBps:16,gamm:[1,1],noAutoBright:true,useCameraWb:true,outputColor:1,userFlip:0,userQual:3});
    const m=await r.metadata(true), d=await r.imageData(); if(!d?.data?.length) throw new Error('keine Bilddaten');
    const n=d.width*d.height, q=d.data, c=d.colors||3, t=new Uint16Array(65536), aus=new Uint32Array(n);
    for(let i=0;i<65536;i++) t[i]=Math.round(Math.sqrt(i/65535)*1023);
    for(let i=0,j=0;i<n;i++,j+=c) aus[i]=(c>2?t[q[j]]|t[q[j+1]]<<10|t[q[j+2]]<<20:t[q[j]]*0x100401)|3<<30;
    return {w:d.width,h:d.height,daten:aus,weiss:aufnahmeweiss(m.color_data)};
  })()])}finally{r.dispose()}
}
// Farbtemperatur der Aufnahme aus Kameramatrix und Weißabgleich schätzen
function aufnahmeweiss(c){
  try{
    let q0=c.cam_xyz;if(!q0?.[0]?.some(v=>v)){const d=(c.dng_color||[]).filter(x=>x.colormatrix?.[0]?.some(v=>v));q0=(d.find(x=>x.illuminant===21)||d[0]).colormatrix}
    const m=q0.slice(0,3).map(z=>z.slice(0,3)), n=[c.cam_mul[1]/c.cam_mul[0],1,c.cam_mul[1]/c.cam_mul[2]];
    const det=(a,b,d)=>a[0]*(b[1]*d[2]-b[2]*d[1])-a[1]*(b[0]*d[2]-b[2]*d[0])+a[2]*(b[0]*d[1]-b[1]*d[0]), D=det(...m);
    if(Math.abs(D)<1e-6) return null;
    const X=[0,1,2].map(k=>det(...m.map((z,i)=>z.map((v,j)=>j===k?n[i]:v)))/D), s=X[0]+X[1]+X[2], x=X[0]/s, y=X[1]/s;
    const q=(x-.332)/(.1858-y), T=449*q**3+3525*q**2+6823.3*q+5520.33;
    if(!(T>1800&&T<15000)) return null;
    const [px,py]=planck(T), uv=(x,y)=>{const d=-2*x+12*y+3;return [4*x/d,6*y/d]}, a=uv(x,y), b=uv(px,py);
    return {T,tint:Math.max(-100,Math.min(100,(b[1]-a[1])*3000))};
  }catch{return null}
}
export function planck(T){ // Tageslicht- bzw. Glühlichtkurve
  let x; if(T>=4000){x=T<=7000?-4.607e9/T**3+2.9678e6/T**2+99.11/T+.244063:-2.0064e9/T**3+1.9018e6/T**2+247.48/T+.23704;return [x,-3*x*x+2.87*x-.275]}
  x=-.2661239e9/T**3-.2343589e6/T**2+877.6956/T+.17991; return [x,T<2222?-1.1063814*x**3-1.3481102*x*x+2.18555832*x-.20219683:-.9549476*x**3-1.37418593*x*x+2.09137015*x-.16748867];
}
// Kleiner Exif-Block, damit Aufnahmedatum und Kameradaten im fertigen JPEG stehen
export function exifBlock(i){
  const e0=[],e1=[],txt=s=>{const a=[...new TextEncoder().encode(s)];a.push(0);return a};
  const r=v=>{const n=v<1?1e6:1000;const b=new DataView(new ArrayBuffer(8));b.setUint32(0,Math.round(v*n));b.setUint32(4,n);return [...new Uint8Array(b.buffer)]};
  const u2=v=>[v>>8&255,v&255,0,0];
  if(i.marke) e0.push([0x10f,2,txt(i.marke)]); if(i.kamera) e0.push([0x110,2,txt(i.kamera)]);
  e0.push([0x112,3,u2(1),1]); e0.push([0x131,2,txt('Fotowerkstatt')]);
  if(i.zeit) e1.push([0x829a,5,r(i.zeit),1]); if(i.blende) e1.push([0x829d,5,r(i.blende),1]); if(i.iso) e1.push([0x8827,3,u2(Math.min(65535,i.iso)),1]);
  if(i.datum) e1.push([0x9003,2,txt(i.datum)]); if(i.brennweite) e1.push([0x920a,5,r(i.brennweite),1]); if(i.objektiv) e1.push([0xa434,2,txt(i.objektiv)]);
  const u4=v=>[v>>>24,v>>16&255,v>>8&255,v&255];
  const bau=(es,ab)=>{let o=ab+2+es.length*12+4,k=[es.length>>8,es.length&255],d=[];
    for(const [t,y,b,n] of es){k.push(t>>8,t&255,0,y,...u4(n||b.length)); if(b.length<=4) k.push(...b,...Array(4-b.length).fill(0)); else{k.push(...u4(o+d.length));d.push(...b);if(d.length&1) d.push(0)}}
    return [...k,0,0,0,0,...d]};
  e0.push([0x8769,4,[0,0,0,0],1]); const l=8+bau(e0,8).length; e0[e0.length-1][2]=u4(l);
  const t=[0x4d,0x4d,0,42,0,0,0,8,...bau(e0,8),...bau(e1,l)], n=t.length+8;
  return new Uint8Array([0xff,0xe1,n>>8,n&255,0x45,0x78,0x69,0x66,0,0,...t]);
}

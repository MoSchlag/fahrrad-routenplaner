// Photoshop-Dateien mit Ebenen: öffnen (rechnet im Worker, siehe psdlesen.js) und schreiben.
export const PSD=/\.(psd|psb)$/i;
export function ebenenLesen(f,grenze,nimm){ // nimm wird für Kopf und jede Ebene der Reihe nach aufgerufen, von unten nach oben
  const w=new Worker(new URL('./tif.js',import.meta.url));let kette=Promise.resolve();
  return new Promise((ja,nein)=>{w.onerror=e=>nein(new Error(e.message||'Datei nicht lesbar'));w.onmessage=({data:m})=>{if(m.fehler) nein(new Error(m.fehler));else if(m.ende) kette.then(()=>ja(m.ende),nein);else kette=kette.then(()=>nimm(m))};w.postMessage({f,ebenen:grenze})}).finally(()=>w.terminate());
}
const KENN={'source-over':'norm',multiply:'mul ',screen:'scrn',overlay:'over','soft-light':'sLit','hard-light':'hLit',darken:'dark',lighten:'lite','color-dodge':'div ','color-burn':'idiv',lighter:'lddg','linear-burn':'lbrn','linear-light':'lLit','vivid-light':'vLit','pin-light':'pLit','hard-mix':'hMix','darker-color':'dkCl','lighter-color':'lgCl',subtract:'fsub',divide:'fdiv',difference:'diff',exclusion:'smud',hue:'hue ',saturation:'sat ',color:'colr',luminosity:'lum '};
const asc=t=>Uint8Array.from(t,c=>c.charCodeAt(0)),u16=(...l)=>{const a=new Uint8Array(l.length*2),v=new DataView(a.buffer);l.forEach((x,i)=>v.setUint16(i*2,x&65535));return a},u32=(...l)=>{const a=new Uint8Array(l.length*4),v=new DataView(a.buffer);l.forEach((x,i)=>v.setUint32(i*4,x>>>0));return a};
const fuege=l=>{const a=new Uint8Array(l.reduce((s,x)=>s+x.length,0));let p=0;for(const x of l){a.set(x,p);p+=x.length}return a};
// PackBits je Zeile. lies: Versatz des Kanals in den RGBA-Daten. Ergebnis: Längen und gepackte Bytes
function packe(d,B,l,t,w,h,k){
  const len=new Uint8Array(h*2);let aus=new Uint8Array(Math.max(1024,w*h>>1)),n=0;const z=new Uint8Array(w);
  for(let y=0;y<h;y++){if(n+w*2+16>aus.length){const g=new Uint8Array(Math.max(aus.length*1.6|0,n+w*2+1024));g.set(aus.subarray(0,n));aus=g}
    for(let x=0,o=((t+y)*B+l)*4+k;x<w;x++,o+=4) z[x]=d[o];const ab=n;let i=0;
    while(i<w){let r=1;while(i+r<w&&r<128&&z[i+r]===z[i]) r++;if(r>2){aus[n++]=257-r;aus[n++]=z[i];i+=r;continue}
      const s=i;i+=r;while(i<w&&i-s<128&&!(i+2<w&&z[i]===z[i+1]&&z[i]===z[i+2])) i++;if(i-s>128) i=s+128;aus[n++]=i-s-1;for(let j=s;j<i;j++) aus[n++]=z[j]}
    const m=n-ab;len[y*2]=m>>8;len[y*2+1]=m&255}
  return [len,aus.slice(0,n)];
}
// kleines sRGB-Profil, damit Photoshop die Farben nicht raten muss
function profil(){
  const s15=v=>Math.round(v*65536),xyz=(...v)=>fuege([asc('XYZ '),u32(0,...v.map(s15))]),n=1024,k=new Uint16Array(n).map((_,i)=>{const v=i/(n-1);return Math.round(65535*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4))}),kurve=fuege([asc('curv'),u32(0,n),u16(...k)]),name='sRGB Fotowerkstatt',desc=fuege([asc('desc'),u32(0,name.length+1),asc(name+'\0'),new Uint8Array(78)]),recht=fuege([asc('text'),u32(0),asc('CC0\0')]);
  const T=[['desc',desc],['cprt',recht],['wtpt',xyz(.9642,1,.8249)],['rXYZ',xyz(.43607,.22249,.01392)],['gXYZ',xyz(.38515,.71687,.09708)],['bXYZ',xyz(.14307,.06061,.7141)],['rTRC',kurve],['gTRC',kurve],['bTRC',kurve]];
  let o=128+4+T.length*12;const tab=[u32(T.length)],dat=[],wo=new Map();for(const [s,d] of T){if(!wo.has(d)){const p=new Uint8Array(Math.ceil(d.length/4)*4);p.set(d);wo.set(d,o);dat.push(p);o+=p.length}tab.push(asc(s),u32(wo.get(d),d.length))}
  const kopf=fuege([u32(o,0,0x02100000),asc('mntrRGB XYZ '),u16(2027,1,1,0,0,0),asc('acsp'),new Uint8Array(28),u32(s15(.9642),s15(1),s15(.8249)),new Uint8Array(48)]);return fuege([kopf,...tab,...dat]);
}
// Treppenkurve der Tontrennung: Zahl der Stufen, sonst 0
function treppe(K){const p=K.rgb,n=p.length/2;if(n<2||n%1||!['r','g','b'].every(k=>K[k].length===2&&K[k][0].join()==='0,0'&&K[k][1].join()==='255,255')) return 0;for(let i=0;i<n;i++){const y=Math.round(i/(n-1)*255);if(p[i*2][1]!==y||p[i*2+1][1]!==y||Math.abs(p[i*2][0]-i*256/n)>1) return 0}return n}
// Photoshop erlaubt je Kurve 19 Punkte; sind es mehr, gleichmäßig auswählen und Anfang und Ende behalten
const hoechstens=(p,n)=>p.length<=n?p:Array.from({length:n},(_,i)=>p[Math.round(i*(p.length-1)/(n-1))]);
export class Schreiber{
  constructor(B,H){this.B=B;this.H=H;this.satz=[];this.daten=[]}
  // o: {name,c,deck,misch,aus,schnitt,maske,teiler,kurven}; c und maske sind Leinwände in voller Bildgröße, von unten nach oben
  async dazu(o){
    const {B,H}=this;let l=0,t=0,r=0,b=0;const K=[];
    if(o.c){const d=o.c.getContext('2d').getImageData(0,0,B,H).data;l=B;t=H;for(let y=0;y<H;y++){let a=-1,e=-1;for(let x=0,i=y*B*4+3;x<B;x++,i+=4) if(d[i]){if(a<0) a=x;e=x}if(a>=0){l=Math.min(l,a);r=Math.max(r,e+1);t=Math.min(t,y);b=y+1}}if(b<=t) l=t=r=b=0;
      for(const [id,k] of [[-1,3],[0,0],[1,1],[2,2]]){K.push([id,[u16(1),...packe(d,B,l,t,r-l,b-t,k)]]);await new Promise(r=>setTimeout(r))}}
    else for(const id of [-1,0,1,2]) K.push([id,[u16(0)]]);
    let m=u32(0);if(o.maske){const d=o.maske.getContext('2d').getImageData(0,0,B,H).data;K.push([-2,[u16(1),...packe(d,B,0,0,B,H,3)]]);m=fuege([u32(20,0,0,H,B),new Uint8Array([0,o.maskeAus?2:0,0,0])])}
    const block=(k,d)=>{const q=new Uint8Array(Math.ceil(d.length/4)*4);q.set(d);return fuege([asc('8BIM'+k),u32(q.length),q])},name=(o.name||'Ebene').slice(0,120),kurz=asc(name.replace(/[^\x20-\x7e]/g,'_').slice(0,60)),pas=new Uint8Array(Math.ceil((kurz.length+1)/4)*4);pas[0]=kurz.length;pas.set(kurz,1);
    const misch=KENN[o.misch||'source-over']||'norm',extra=[m,...(o.wenn?[u32(40),new Uint8Array(o.wenn),new Uint8Array([0,0,255,255,0,0,255,255])]:[u32(0)]),pas,block('luni',fuege([u32(name.length),u16(...[...Array(name.length).keys()].map(i=>name.charCodeAt(i)))]))];
    if(o.teiler) extra.push(block('lsct',o.teiler===3?u32(3):fuege([u32(o.teiler),asc('8BIM'+(o.misch?KENN[o.misch]||'norm':'pass'))])));
    if(o.form){const n=(k,t,...d)=>fuege([u32(0),asc(k+t),...d]),leer=fuege([u32(1),u16(0)]),f64=v=>{const a=new Uint8Array(8);new DataView(a.buffer).setFloat64(0,v);return a},c=[1,3,5].map(i=>parseInt(o.form.farbe.slice(i,i+2),16)),fest=v=>Math.round(v*16777216);
      extra.push(block('SoCo',fuege([u32(16),leer,u32(0),asc('null'),u32(1),n('Clr ','Objc',leer,u32(0),asc('RGBC'),u32(3),n('Rd  ','doub',f64(c[0])),n('Grn ','doub',f64(c[1])),n('Bl  ','doub',f64(c[2])))])));
      const satz=(t,...d)=>{const a=new Uint8Array(26);a.set(fuege([u16(t),...d]));return a};extra.push(block('vmsk',fuege([u32(3,0),satz(6),satz(8),...o.form.teile.flatMap(({zu,k},i)=>[satz(zu?0:3,u16(k.length,i?0:1,o.form.voll?2:1)),...k.map(q=>satz(zu?2:5,u32(...[q[1],q[0],q[3],q[2],q[5],q[4]].map(fest))))])])))}
    const tr=o.kurven&&treppe(o.kurven);if(tr) extra.push(block('post',u16(tr,0)));
    else if(o.kurven){const L=['rgb','r','g','b'].map(k=>hoechstens(o.kurven[k],19)),P=p=>fuege([u16(p.length),...p.map(([x,y])=>u16(Math.round(y),Math.round(x)))]);extra.push(block('curv',fuege([new Uint8Array(1),u16(1),u32(15),...L.map(P),asc('Crv '),u16(4),u32(4),...L.map((p,i)=>fuege([u16(i),P(p)]))])))}
    for(const [k,d] of o.bloecke||[]) extra.push(block(k,d));
    const x=fuege(extra);this.satz.push(fuege([u32(t,l,b,r),u16(K.length),...K.map(([id,d])=>fuege([u16(id),u32(d.reduce((s,a)=>s+a.length,0))])),asc('8BIM'+(o.teiler&&o.teiler!==3&&!o.misch?'pass':misch)),new Uint8Array([Math.round((o.deck??1)*255),o.schnitt?1:0,(o.aus?2:0)|8,0]),u32(x.length),x]));
    this.daten.push(...K.flatMap(k=>k[1]));
  }
  fertig(c,name,{klar=false,anhang=[]}={}){ // c: Gesamtbild, klar: mit Durchsichtigkeit, anhang: Blöcke für die ganze Datei (eingebettete Dateien)
    const {B,H}=this,g=c.getContext('2d').getImageData(0,0,B,H).data,G=(klar?[0,1,2,3]:[0,1,2]).map(k=>packe(g,B,0,0,B,H,k)),saetze=fuege([u16(klar?-this.satz.length:this.satz.length),...this.satz]),n=saetze.length+this.daten.reduce((s,d)=>s+d.length,0),pad=(4-n%4)%4,hinten=anhang.flatMap(([k,d])=>[asc('8BIM'+k),u32(d.length),d,new Uint8Array((4-d.length%4)%4)]),hl=hinten.reduce((s,d)=>s+d.length,0),icc=profil(),quelle=/* Farbprofil, 300 dpi, „Gesamtbild ist echt“ */ fuege([asc('8BIM'),u16(1039,0),u32(icc.length),icc,new Uint8Array(icc.length&1),asc('8BIM'),u16(1005,0),u32(16,300<<16),u16(1,1),u32(300<<16),u16(1,1),asc('8BIM'),u16(1057,0),u32(21,1),new Uint8Array([1]),u32(1),u16(70),u32(1),u16(70),u32(1),new Uint8Array(1)]);
    if(n+hl>1.9e9) throw new Error('Die Datei würde zu groß. Bitte eine kleinere Größe wählen.');
    const teil=[asc('8BPS'),u16(1),new Uint8Array(6),u16(G.length),u32(H,B),u16(8,3),u32(0),u32(quelle.length),quelle,u32(n+pad+8+hl,n+pad),saetze,...this.daten,new Uint8Array(pad),u32(0),...hinten,u16(1),...G.map(x=>x[0]),...G.map(x=>x[1])];
    return new File(teil,name,{type:'image/vnd.adobe.photoshop'});
  }
}

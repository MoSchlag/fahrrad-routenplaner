// Gehört zum Worker tif.js: liest die einzelnen Ebenen einer Photoshop-Datei. Aufbau nach Adobes veröffentlichter Formatbeschreibung.
'use strict';
const PMISCH={'norm':'source-over','pass':'source-over','diss':'source-over','mul ':'multiply','scrn':'screen','over':'overlay','sLit':'soft-light','hLit':'hard-light','dark':'darken','lite':'lighten','div ':'color-dodge','idiv':'color-burn','lddg':'lighter','diff':'difference','smud':'exclusion','hue ':'hue','sat ':'saturation','colr':'color','lum ':'luminosity'};
const PLANG=new Set(['LMsk','Lr16','Lr32','Layr','Mt16','Mt32','Mtrn','Alph','FMsk','lnk2','FEid','FXid','PxSD']);
const ptext=(b,a,n)=>String.fromCharCode(...b.subarray(a,a+n));
const pfinde=(b,t,ab=0)=>{const c=[...t].map(z=>z.charCodeAt(0));aussen:for(let i=ab;i<=b.length-c.length;i++){for(let j=0;j<c.length;j++) if(b[i+j]!==c[j]) continue aussen;return i+c.length}return -1};
const pdoppel=(b,t)=>{const i=pfinde(b,t+'doub');return i<0?null:new DataView(b.buffer,b.byteOffset+i,8).getFloat64(0)},planz=(b,t)=>{const i=pfinde(b,t+'long');return i<0?null:new DataView(b.buffer,b.byteOffset+i,4).getInt32(0)};
// Photoshops „Descriptor“: verschachtelte Angaben mit Namen
function pbeschreibung(b,p){
  const v=new DataView(b.buffer,b.byteOffset,b.byteLength),uni=()=>{const n=v.getUint32(p);p+=4;let t='';for(let i=0;i<n;i++,p+=2) t+=String.fromCharCode(v.getUint16(p));return t.replace(/\0+$/,'')},key=()=>{const n=v.getUint32(p)||4;p+=4;const t=ptext(b,p,n);p+=n;return t},
    eins=t=>{switch(t){case 'long':p+=4;return v.getInt32(p-4);case 'comp':p+=8;return Number(v.getBigInt64(p-8));case 'doub':p+=8;return v.getFloat64(p-8);case 'UntF':p+=12;return v.getFloat64(p-8);case 'UnFl':{p+=4;const n=v.getUint32(p);p+=4;return Array.from({length:n},()=>{p+=8;return v.getFloat64(p-8)})}case 'ObAr':p+=4;return obj();case 'bool':return !!b[p++];case 'TEXT':return uni();case 'enum':key();return key();case 'Objc':case 'GlbO':return obj();case 'VlLs':{const n=v.getUint32(p),l=[];p+=4;for(let i=0;i<n;i++){p+=4;l.push(eins(ptext(b,p-4,4)))}return l}case 'type':case 'GlbC':uni();return key();case 'tdta':case 'alis':case 'Pth ':{const n=v.getUint32(p);p+=4+n;return null}default:throw new Error('unbekannte Angabe '+t)}},
    obj=()=>{uni();key();const n=v.getUint32(p),o={};p+=4;for(let i=0;i<n;i++){const k=key().trim();p+=4;o[k]=eins(ptext(b,p-4,4))}return o};
  const o=obj();return {o,p};
}
const pangaben=(b,ab)=>{try{return pbeschreibung(b,ab).o}catch{return null}};
// Smart Object: Kennung der eingebetteten Datei, wohin ihre vier Ecken kommen und freie Verkrümmung (4×4 Punkte). null bei Filtern oder fertigen Verkrümmungsarten
function psmart(z){
  const d=z.SoLd||z.SoLE;if(d){const o=pangaben(d,16)||pangaben(d,12);if(!o?.Idnt) return null;const t=o.nonAffineTransform||o.Trnf;if(!t||t.length!==8||o.filterFX&&o.filterFX.enab!==false) return null;const w=o.warp?.warpStyle?o.warp:null;let netz=null;
    if(w&&w.warpStyle!=='warpNone'){const q=w.customEnvelopeWarp?.meshPoints,g=w.bounds;if(w.warpStyle!=='warpCustom'||!q||!g||q.Hrzn?.length!==16||q.Vrtc?.length!==16) return null;const b=g.Rght-g.Left,h=g.Btom-g.Top;if(!(b>0&&h>0)) return null;netz=q.Hrzn.map((x,i)=>[(x-g.Left)/b,(q.Vrtc[i]-g.Top)/h]);if(netz.every(([x,y],i)=>Math.abs(x-i%4/3)<.002&&Math.abs(y-(i>>2)/3)<.002)) netz=null}
    return {id:o.Idnt,t,netz}}
  const p=z.PlLd;if(p&&pfinde(p,'warpNone')>=0){const n=p[8],id=ptext(p,9,n),v=new DataView(p.buffer,p.byteOffset,p.byteLength),a=9+n+16;return {id,t:Array.from({length:8},(_,i)=>v.getFloat64(a+i*8))}}return null;
}
async function peingebettet(f,bl){ // Kennung → {ab, n, name}
  const m=new Map();for(const {a,l} of bl){let p=a;while(p+30<a+l){const k=await teil(f,p,2e5),v=new DataView(k.buffer),n=Number(v.getBigUint64(0)),art=ptext(k,8,4);if(!n||!/^li(FD|FE|FA)$/.test(art)) break;
      try{const il=k[16],id=ptext(k,17,il);let q=17+il;const nl=v.getUint32(q);let name='';for(let i=0;i<nl;i++) name+=String.fromCharCode(v.getUint16(q+4+i*2));q+=4+nl*2+8;const g=Number(v.getBigUint64(q));q+=8;if(k[q++]) q=pbeschreibung(k,q+4).p;if(art==='liFD'&&g>0) m.set(id,{ab:p+q,n:g,name:name.replace(/\0+$/,'')})}catch(e){console.warn('Smart Object',e)}
      p+=8+Math.ceil(n/4)*4}}
  return m;
}
const plesbar=k=>k[0]===0xff&&k[1]===0xd8||k[0]===0x89&&k[1]===0x50||ptext(k,0,4)==='8BPS'||ptext(k,0,4)==='GIF8'||ptext(k,8,4)==='WEBP';
function ppfad(vek){ // Vektormaske als Teilpfade in Bildanteilen; null, wenn leer, ausgeschaltet oder umgekehrt
  if(!vek||vek.length<34) return null;const v=new DataView(vek.buffer,vek.byteOffset,vek.byteLength);if(v.getUint32(4)&5) return null;const T=[];for(let o=8;o+26<=vek.length;o+=26){const s=v.getUint16(o),F=i=>v.getInt32(o+i)/16777216;if(s===0||s===3) T.push({zu:s===0,k:[]});else if([1,2,4,5].includes(s)&&T.length) T.at(-1).k.push([F(6),F(2),F(14),F(10),F(22),F(18)])}
  const t=T.filter(t=>t.k.length>1);return t.length?t:null;
}
const phex=c=>c&&'Rd' in c?'#'+[c.Rd,c.Grn,c.Bl].map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join(''):null;
function pform(z){ // Formebene mit einfarbiger Füllung oder Kontur
  const T=ppfad(z.vmsk||z.vsms);if(!T) return null;const st=z.vstk&&pangaben(z.vstk,4),inh=z.SoCo?pangaben(z.SoCo,4):z.vscg&&ptext(z.vscg,0,4)==='SoCo'?pangaben(z.vscg,8):null,f=phex(inh?.Clr);if(!f) return null;const rand=st?.strokeEnabled,rf=phex(st?.strokeStyleContent?.Clr);if(rand&&!rf) return null;
  return {teile:T,farbe:f,fuell:st?st.fillEnabled!==false:true,rand:rand?st.strokeStyleLineWidth||0:0,randfarbe:rf||'#ffffff'};
}
// Einstellungsebenen, soweit die App etwas Entsprechendes hat; ungefaehr: true, wenn nicht genau gleich
function peinstellung(z){
  const dv=k=>new DataView(z[k].buffer,z[k].byteOffset,z[k].byteLength),kl=(v,a=-100,b=100)=>Math.max(a,Math.min(b,Math.round(v))),gerade=()=>[[0,0],[255,255]],namen=['rgb','r','g','b'],leer=()=>({rgb:gerade(),r:gerade(),g:gerade(),b:gerade()});
  if(z.SoCo){const c=['Rd  ','Grn ','Bl  '].map(k=>pdoppel(z.SoCo,k));if(c.includes(null)) return null;return {art:'flaeche',farbe:'#'+c.map(v=>kl(v,0,255).toString(16).padStart(2,'0')).join(''),farbe2:'#ffffff',verlauf:''}}
  if(z.curv){const v=dv('curv'),karte=v.getUint8(0),ver=v.getUint16(1),bits=v.getUint32(3);if(ver!==1&&ver!==4) return null;const K=leer();let o=7;const wo=ver===1?[...Array(32).keys()].filter(i=>bits>>>i&1):[...Array(Math.min(bits,32)).keys()];
    for(const i of wo){let p=[];if(karte){for(let x=0;x<=255;x+=15) p.push([x,v.getUint8(o+x)]);o+=256}else{const n=v.getUint16(o);o+=2;if(n>19) return null;for(let j=0;j<n;j++,o+=4) p.push([v.getUint16(o+2),v.getUint16(o)])}if(namen[i]&&p.length>1) K[namen[i]]=p}return {art:'farbe',werte:{kurven:K}}}
  if(z.levl){const v=dv('levl'),K=leer();namen.forEach((n,i)=>{const [a,b,c,d,g]=[0,1,2,3,4].map(j=>v.getUint16(2+i*10+j*2)),p=new Map();p.set(0,c);for(const t of g===100?[0,1]:[0,.06,.2,.45,.72,1]) p.set(Math.round(a+(b-a)*t),Math.round(c+(d-c)*t**(100/Math.max(10,g))));p.set(255,d);K[n]=[...p].sort((x,y)=>x[0]-y[0])});return {art:'farbe',werte:{kurven:K}}}
  if(z.nvrt) return {art:'farbe',werte:{kurven:{...leer(),rgb:[[0,255],[255,0]]}}};
  if(z.hue2){const v=dv('hue2');return {art:'farbe',ungefaehr:true,werte:{farbton:kl(v.getInt16(10)/1.8),saett:kl(v.getInt16(12)),hell:kl(v.getInt16(14)*.8)}}}
  if(z.brit||z.CgEd){const b=z.CgEd?planz(z.CgEd,'Brgh'):null,c=z.CgEd?planz(z.CgEd,'Cntr'):null,v=z.brit&&dv('brit');return {art:'farbe',ungefaehr:true,werte:{hell:kl((b??v?.getInt16(0)??0)*.5),kontrast:kl((c??v?.getInt16(2)??0)*.7)}}}
  if(z.blwh) return {art:'farbe',ungefaehr:true,werte:{saett:-100}};
  return null;
}
const PNICHT={GdFl:'Verlaufsfüllung',PtFl:'Musterfüllung',blnc:'Farbbalance',expA:'Belichtung',vibA:'Dynamik',mixr:'Kanalmixer',clrL:'Farb-Lookup',phfl:'Fotofilter',post:'Tontrennung',thrs:'Schwellenwert',selc:'Selektive Farbkorrektur',grdm:'Verlaufsumsetzung'};
function psaetze(R,gross){ // Ebenensätze; wirft RangeError, wenn das gelesene Stück zu kurz ist
  const v=new DataView(R.buffer,R.byteOffset,R.byteLength),n=Math.abs(v.getInt16(0));let p=2;const L=[];
  for(let i=0;i<n;i++){const e={t:v.getInt32(p),l:v.getInt32(p+4),b:v.getInt32(p+8),r:v.getInt32(p+12),kan:[],z:{}};const nk=v.getUint16(p+16);p+=18;for(let k=0;k<nk;k++){e.kan.push({id:v.getInt16(p),len:gross?Number(v.getBigUint64(p+2)):v.getUint32(p+2)});p+=gross?10:6}
    if(v.getUint32(p)!==0x3842494d) throw new Error('Datei beschädigt');e.misch=ptext(R,p+4,4);e.deck=v.getUint8(p+8)/255;e.schnitt=v.getUint8(p+9)===1;e.aus=!!(v.getUint8(p+10)&2);const ende=p+16+v.getUint32(p+12);p+=16;v.getUint8(ende-1);
    const ml=v.getUint32(p);if(ml>=18) e.maske={t:v.getInt32(p+4),l:v.getInt32(p+8),b:v.getInt32(p+12),r:v.getInt32(p+16),grund:v.getUint8(p+20),aus:!!(v.getUint8(p+21)&2)};p+=4+ml;p+=4+v.getUint32(p);
    const nl=v.getUint8(p);e.name=new TextDecoder('macintosh').decode(R.subarray(p+1,p+1+nl));p+=Math.ceil((nl+1)/4)*4;
    while(p+12<=ende){const s=ptext(R,p,4);if(s!=='8BIM'&&s!=='8B64') break;const k=ptext(R,p+4,4),lang=gross&&PLANG.has(k),l=lang?Number(v.getBigUint64(p+8)):v.getUint32(p+8),a=p+(lang?16:12);e.z[k]=R.subarray(a,a+l);p=a+l+(l&1)}
    if(e.z.luni){const q=e.z.luni,c=new DataView(q.buffer,q.byteOffset,q.byteLength),m=c.getUint32(0);let t='';for(let j=0;j<m&&4+j*2+2<=q.length;j++) t+=String.fromCharCode(c.getUint16(4+j*2));e.name=t.replace(/\0+$/,'')||e.name}
    const g=e.z.lsct||e.z.lsdk;e.teiler=g?new DataView(g.buffer,g.byteOffset,g.byteLength).getUint32(0):0;if(e.teiler===1||e.teiler===2){if(g.length>=12) e.misch=ptext(g,8,4)}if(e.z.iOpa) e.deck*=e.z.iOpa[0]/255;p=ende;L.push(e)}
  return {L,ende:p};
}
async function psdEbenen(f,grenze){
  const k=new DataView((await teil(f,0,26)).buffer),gross=k.getUint16(4)===2,H=k.getUint32(14),W=k.getUint32(18),bits=k.getUint16(22),art=k.getUint16(24),foto={1:1,3:2,4:5}[art],u=async(o,n=4)=>{const v=new DataView((await teil(f,o,n)).buffer);return n===8?Number(v.getBigUint64(0)):v.getUint32(0)},g=gross?8:4;
  if(foto===undefined||![8,16,32].includes(bits)) throw new Error('Ebenen gehen nur bei RGB, CMYK und Graustufen. Wandle die Datei in Photoshop in RGB um.');
  let p=26;p+=4+await u(p);const T={},rl=await u(p),R=await teil(f,p+4,rl),rv=new DataView(R.buffer);for(let o=0;o+12<=rl;){if(rv.getUint32(o)!==0x3842494d) break;const nl=R[o+6]+1,a=o+6+nl+(nl&1),l=rv.getUint32(a);if(rv.getUint16(o+4)===1039) T[34675]=R.slice(a+4,a+4+l);o=a+4+l+(l&1)}p+=4+rl;
  const ganz=await u(p,g),schluss=p+g+ganz;let ort=p+g,lang=ganz?await u(ort,g):0;ort+=g;
  if(ganz&&!lang){ // 16 und 32 Bit liegen in einem eigenen Abschnitt weiter hinten
    ort+=4+await u(ort);while(ort+12<schluss){const b=await teil(f,ort,16),s=ptext(b,0,4);if(s!=='8BIM'&&s!=='8B64'){ort++;if(ort>schluss-12) break;continue}const key=ptext(b,4,4),z=gross&&PLANG.has(key),l=z?Number(new DataView(b.buffer).getBigUint64(8)):new DataView(b.buffer).getUint32(8),a=ort+(z?16:12);if(/^(Lr16|Lr32|Layr)$/.test(key)){ort=a;lang=l;break}ort=a+Math.ceil(l/4)*4}}
  if(!lang) throw new Error('Diese Datei enthält keine einzelnen Ebenen.');
  const verweise=[];{let o=p+g+g+await u(p+g,g);o+=4+await u(o);while(o+12<schluss){const b=await teil(f,o,16),s=ptext(b,0,4);if(s!=='8BIM'&&s!=='8B64'){o++;continue}const key=ptext(b,4,4),z=gross&&PLANG.has(key)||s==='8B64',v=new DataView(b.buffer),l=z?Number(v.getBigUint64(8)):v.getUint32(8),a=o+(z?16:12);if(/^(lnk[23D]|lnkE)$/.test(key)) verweise.push({a,l});o=a+Math.ceil(l/4)*4}}
  let S;for(let n=Math.min(lang,4e6);;n=Math.min(lang,n*4)){try{S=psaetze(await teil(f,ort,n),gross);break}catch(e){if(!(e instanceof RangeError)||n>=lang) throw e}}
  const L=S.L;let q=ort+S.ende;for(const e of L) for(const c of e.kan){c.ort=q;q+=c.len}
  // Gruppen von oben nach unten auflösen
  const offen=[];for(let i=L.length-1;i>=0;i--){const e=L[i];if(e.teiler===1||e.teiler===2) offen.push(i);else if(e.teiler===3) offen.pop();else e.eltern=[...offen]}
  const bild=e=>e.r>e.l&&e.b>e.t&&e.kan.some(c=>c.id===0&&c.len>2),summe=L.reduce((s,e)=>s+(bild(e)?(e.r-e.l)*(e.b-e.t):0),0),z=Math.min(1,Math.sqrt(grenze/Math.max(1,summe)),8192/Math.max(W,H)),fl=bits===32,nicht=new Set();
  const kanal=async(c,w,h)=>{const d=await teil(f,c.ort,c.len),komp=d[0]<<8|d[1],zb=w*bits/8;let a;
    if(komp===0) a=d.slice(2,2+zb*h);else if(komp===1){const v=new DataView(d.buffer),s=gross?4:2;let o=2+h*s;a=new Uint8Array(zb*h);for(let y=0;y<h;y++){const l=gross?v.getUint32(2+y*4):v.getUint16(2+y*2);a.set(entpacke(32773,d.subarray(o,o+l),zb),y*zb);o+=l}}else a=await entpacke(8,d.subarray(2),zb*h);
    if(a.length<zb*h){const n=new Uint8Array(zb*h);n.set(a);a=n}return werte(a,bits,fl,false,komp===3?(fl?3:2):1,w,h,1)},voll=fl?1:2**bits-1;
  const leinen=(w,h)=>{const c=new OffscreenCanvas(Math.max(1,w),Math.max(1,h)),x=c.getContext('2d');if(!x) throw new Error('zu wenig Speicher');return [c,x]};
  const masken=new Map(),maske=async i=>{ // alle Masken einer Ebene oder Gruppe als Liste {c,l,t,r,b,grund}
    if(masken.has(i)) return masken.get(i);const e=L[i],aus=[],M=e.maske,c=e.kan.find(c=>c.id===-2);
    if(M&&c&&!M.aus){const w=M.r-M.l,h=M.b-M.t;let t=null;if(w>0&&h>0){const a=await kanal(c,w,h),I=new ImageData(w,h);for(let j=0;j<w*h;j++) I.data[j*4+3]=a[j]/voll*255;let x;[t,x]=leinen(w,h);x.putImageData(I,0,0)}aus.push({c:t,l:M.l,t:M.t,r:M.r,b:M.b,grund:M.grund/255})}
    const vek=e.z.vmsk||e.z.vsms;if(vek&&!e.kan.some(c=>c.id===-3)){const v=new DataView(vek.buffer,vek.byteOffset,vek.byteLength),fl=v.getUint32(4);if(!(fl&4)&&vek.length>=34){const f2=Math.min(1,3000/Math.max(W,H)),[t,x]=leinen(Math.round(W*f2),Math.round(H*f2)),weg=new Path2D();let K=[],zu=false;const F=o=>v.getInt32(o)/16777216,los=()=>{if(K.length>1){weg.moveTo(K[0][2],K[0][3]);for(let j=1;j<K.length+(zu?1:0);j++){const a=K[j-1],b=K[j%K.length];weg.bezierCurveTo(a[4],a[5],b[0],b[1],b[2],b[3])}if(zu) weg.closePath()}K=[]};
        for(let o=8;o+26<=vek.length;o+=26){const s=v.getUint16(o);if(s===0||s===3){los();zu=s===0}else if([1,2,4,5].includes(s)) K.push([F(o+6)*t.width,F(o+2)*t.height,F(o+14)*t.width,F(o+10)*t.height,F(o+22)*t.width,F(o+18)*t.height])}los();x.fill(weg,'evenodd');if(fl&1){x.globalCompositeOperation='source-out';x.fillRect(0,0,t.width,t.height)}aus.push({c:t,l:0,t:0,r:W,b:H,grund:0})}}
    masken.set(i,aus);return aus};
  const png=async c=>(await c.convertToBlob({type:'image/png'})).arrayBuffer();
  const drin=verweise.length?await peingebettet(f,verweise):new Map();postMessage({kopf:{W:Math.round(W*z),H:Math.round(H*z),z,zahl:L.filter(e=>!e.teiler).length}});let erste=true;
  for(const [i,e] of L.entries()){
    if(e.teiler) continue;const aussen=e.eltern[0],o={name:e.name,deck:Math.round(e.deck*1000)/10,misch:PMISCH[e.misch],aus:e.aus,schnitt:e.schnitt};
    if(!o.misch){nicht.add('ein Mischmodus bei „'+e.name+'“');o.misch='source-over'}
    for(const j of e.eltern.slice(1)){o.deck*=L[j].deck;o.aus||=L[j].aus}for(const j of e.eltern) if(!['pass','norm'].includes(L[j].misch)) nicht.add('der Mischmodus der Gruppe „'+L[j].name+'“');
    if(aussen!==undefined) o.gruppe=aussen;const fx=e.z.lfx2||e.z.lmfx;if(fx&&pfinde(fx,'enabbool\x01')>=0) nicht.add('Ebeneneffekte bei „'+e.name+'“');
    let R=null;const form=pform(e.z),eigene=form&&!(e.maske&&e.kan.some(c=>c.id===-2&&c.len>2));
    if(eigene){Object.assign(o,{art:'vektor',form:'pfad',x:.5,y:.5,gr:1,hv:H/W,w:0,...form,rand:form.rand/W});R=[0,0,W,H]}else
    if(bild(e)){const w=e.r-e.l,h=e.b-e.t,k=id=>e.kan.find(c=>c.id===id&&c.len>2),n=foto===2?3:foto===5?4:1,E=[];for(let c=0;c<n;c++) E.push(k(c)?await kanal(k(c),w,h):null);const A=k(-1)?await kanal(k(-1),w,h):null,I=new ImageData(w,h),d=I.data,px=[0,0,0,0],rgb=[0,0,0],farbe=umrechner(T,foto,bits,fl,4);let dicht=true;
      for(let j=0,t=0;j<w*h;j++,t+=4){for(let c=0;c<n;c++){const s=E[c]?E[c][j]:0;px[c]=foto===5?voll-s:s}farbe(px,rgb);d[t]=rgb[0];d[t+1]=rgb[1];d[t+2]=rgb[2];d[t+3]=A?A[j]/voll*255:255;if(d[t+3]<255) dicht=false}
      let [c,x]=leinen(w,h);x.putImageData(I,0,0);if(z<1){const [c2,x2]=leinen(Math.max(1,Math.round(w*z)),Math.max(1,Math.round(h*z)));x2.imageSmoothingQuality='high';x2.drawImage(c,0,0,c2.width,c2.height);c=c2}
      const M=await maske(i);if(erste&&dicht&&aussen===undefined&&!o.aus&&o.deck===100&&o.misch==='source-over'&&!M.length&&e.l<=0&&e.t<=0&&e.r>=W&&e.b>=H) o.grund=true;
      Object.assign(o,{art:'bild',bild:await png(c),x:(e.l+w/2)/W,y:(e.t+h/2)/H,gr:w/W});R=[e.l,e.t,w,h];
      const sm=!o.grund&&psmart(e.z),dt=sm&&drin.get(sm.id);if(dt){const k=await teil(f,dt.ab,16);if(plesbar(k)) o.smart={id:sm.id,netz:sm.netz,name:dt.name,psd:ptext(k,0,4)==='8BPS',ecken:[0,1,2,3].map(j=>[sm.t[j*2]/W,sm.t[j*2+1]/H]),datei:f.slice(dt.ab,dt.ab+dt.n)}}if(o.grund) Object.assign(o,{l:e.l*z,t:e.t*z,b:w*z,h:h*z})}
    else{const a=peinstellung(e.z);if(!a){for(const k in PNICHT) if(e.z[k]) nicht.add(`${PNICHT[k]} („${e.name}“)`);postMessage({schritt:1});continue}if(a.ungefaehr) nicht.add(`„${e.name}“ wirkt nur ungefähr gleich`);delete a.ungefaehr;Object.assign(o,a);R=[0,0,W,H]}
    erste=false;const M=[];for(const j of [...(eigene?[]:[i]),...e.eltern]) M.push(...await maske(j));
    if(M.length){const s=Math.min(z,4096/Math.max(R[2],R[3])),[c,x]=leinen(Math.round(R[2]*s),Math.round(R[3]*s));x.fillRect(0,0,c.width,c.height);for(const m of M){const [t,y]=leinen(c.width,c.height);y.globalAlpha=m.grund;y.fillRect(0,0,t.width,t.height);y.globalAlpha=1;if(m.c){const r=[(m.l-R[0])*s,(m.t-R[1])*s,(m.r-m.l)*s,(m.b-m.t)*s];y.clearRect(...r);y.imageSmoothingQuality='high';y.drawImage(m.c,...r)}x.globalCompositeOperation='destination-in';x.drawImage(t,0,0)}o.maske=await png(c)}
    postMessage({ebene:o},[o.bild,o.maske].filter(Boolean));
  }
  return {nicht:[...nicht],gruppen:L.map((e,i)=>e.teiler===1||e.teiler===2?{i,name:e.name,deck:Math.round(e.deck*1000)/10,aus:e.aus}:null).filter(Boolean)};
}

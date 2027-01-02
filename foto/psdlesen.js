// Gehört zum Worker tif.js: liest die einzelnen Ebenen einer Photoshop-Datei. Aufbau nach Adobes veröffentlichter Formatbeschreibung.
'use strict';
const PMISCH={'norm':'source-over','pass':'source-over','diss':'source-over','mul ':'multiply','scrn':'screen','over':'overlay','sLit':'soft-light','hLit':'hard-light','dark':'darken','lite':'lighten','div ':'color-dodge','idiv':'color-burn','lddg':'lighter','lbrn':'linear-burn','lLit':'linear-light','vLit':'vivid-light','pLit':'pin-light','hMix':'hard-mix','dkCl':'darker-color','lgCl':'lighter-color','fsub':'subtract','fdiv':'divide','diff':'difference','smud':'exclusion','hue ':'hue','sat ':'saturation','colr':'color','lum ':'luminosity'};
const PLANG=new Set(['LMsk','Lr16','Lr32','Layr','Mt16','Mt32','Mtrn','Alph','FMsk','lnk2','FEid','FXid','PxSD']);
const ptext=(b,a,n)=>String.fromCharCode(...b.subarray(a,a+n));
const pfinde=(b,t,ab=0)=>{const c=[...t].map(z=>z.charCodeAt(0));aussen:for(let i=ab;i<=b.length-c.length;i++){for(let j=0;j<c.length;j++) if(b[i+j]!==c[j]) continue aussen;return i+c.length}return -1};
const pdoppel=(b,t)=>{const i=pfinde(b,t+'doub');return i<0?null:new DataView(b.buffer,b.byteOffset+i,8).getFloat64(0)},planz=(b,t)=>{const i=pfinde(b,t+'long');return i<0?null:new DataView(b.buffer,b.byteOffset+i,4).getInt32(0)};
// Photoshops „Descriptor“: verschachtelte Angaben mit Namen
function pbeschreibung(b,p){
  const v=new DataView(b.buffer,b.byteOffset,b.byteLength),uni=()=>{const n=v.getUint32(p);p+=4;let t='';for(let i=0;i<n;i++,p+=2) t+=String.fromCharCode(v.getUint16(p));return t.replace(/\0+$/,'')},key=()=>{const n=v.getUint32(p)||4;p+=4;const t=ptext(b,p,n);p+=n;return t},
    eins=t=>{switch(t){case 'long':p+=4;return v.getInt32(p-4);case 'comp':p+=8;return Number(v.getBigInt64(p-8));case 'doub':p+=8;return v.getFloat64(p-8);case 'UntF':p+=12;return v.getFloat64(p-8);case 'UnFl':{p+=4;const n=v.getUint32(p);p+=4;return Array.from({length:n},()=>{p+=8;return v.getFloat64(p-8)})}case 'ObAr':p+=4;return obj();case 'bool':return !!b[p++];case 'TEXT':return uni();case 'enum':key();return key();case 'Objc':case 'GlbO':return obj();case 'VlLs':{const n=v.getUint32(p),l=[];p+=4;for(let i=0;i<n;i++){p+=4;l.push(eins(ptext(b,p-4,4)))}return l}case 'type':case 'GlbC':uni();return key();case 'tdta':{const n=v.getUint32(p);p+=4+n;return b.subarray(p-n,p)}case 'alis':case 'Pth ':{const n=v.getUint32(p);p+=4+n;return null}default:throw new Error('unbekannte Angabe '+t)}},
    obj=()=>{uni();key();const n=v.getUint32(p),o={};p+=4;for(let i=0;i<n;i++){const k=key().trim();p+=4;o[k]=eins(ptext(b,p-4,4))}return o};
  const o=obj();return {o,p};
}
const pangaben=(b,ab)=>{try{return pbeschreibung(b,ab).o}catch{return null}};
// Smart Object: Kennung der eingebetteten Datei, wohin ihre vier Ecken kommen und freie Verkrümmung (4×4 Punkte). null bei Filtern oder fertigen Verkrümmungsarten
// Smartfilter, soweit die App denselben Filter hat; sonst null, dann bleibt die Ebene ein Bild
function pfilter(o,W,melde=()=>{}){
  const f={},folge=[],r=v=>+v.toFixed(6);for(const q of o.filterFXList||[]){if(q.enab===false) continue;const F=q.Fltr||{},b=q.blendOptions||{};const md=(b.Md||'Nrml').trim(),misch=PFXMISCH[md];let k;const nein=()=>{melde(`Smartfilter „${(q.Nm||'unbekannt').replace(/\.{3}$|…$/,'')}“`);return null};if(!misch) return nein();
    switch(q.filterID){case 1198747202:k='weich';f.weich=r(F.Rds/W);break;case 1299476034:k='laenge';f.laenge=r((F.Dstn+1)/W);f.winkel=F.Angl||0;break;case 1299407648:k='mosaik';f.mosaik=r(F.ClSz/W);break;
      case 1433301837:k='scharf';f.scharf=F.Amnt;f.radius=r(F.Rds/W);if(F.Thsh) f.schwelle=F.Thsh;break;case 1097092723:k='rausch';f.rausch=+(F.Nose/24.5*(/^Gsn/.test(F.Dstr)?1:.577)).toFixed(3)*100;if(!F.Mnch) f.bunt=true;break;
      case 697:k='kasten';f.kasten=r(F.Rds/W);break;case 1214736464:k='hochpass';f.hochpass=r(F.Rds/W);break;case 1164796531:k='praeg';f.praeg=r(F.Hght/W);f.praegwinkel=F.Angl;f.praegkraft=F.Amnt;break;case 1382313026:if((F.BlrM||'').trim()!=='Spn') return nein();k='dreh';f.dreh=F.Amnt;break;default:return nein()}
    if(folge.includes(k)||!(f[k]>0)) return nein();folge.push(k);if((b.Opct??100)<100||misch!=='source-over') (f.art??={})[k]={deck:b.Opct??100,...(misch!=='source-over'?{misch}:{})}}
  if(!folge.length) return {};if(folge.join()!==['weich','kasten','laenge','dreh','mosaik','scharf','hochpass','praeg','rausch'].filter(k=>folge.includes(k)).join()) f.folge=folge;return f;
}
// Masken der Smartfilter: Kennung → true, wenn sie ganz weiß ist, der Filter also überall wirkt
async function pfiltermasken(f,bl,W,H){
  const m=new Map();for(const {a,l} of bl){if(l<12||l>1.5e9) continue;let p=a+4;while(p+12<a+l){const k=await teil(f,p,64),v=new DataView(k.buffer),n=Number(v.getBigUint64(0)),il=k[8],id=ptext(k,9,il),s=Number(v.getBigUint64(13+il));if(!n||n>l) break;
      const e=p+8+1+il+4+8+s,r=p+8+n-e;if(r>27){const d=await teil(f,e,r),w=new DataView(d.buffer,d.byteOffset);if(d[0]===1){const h=w.getInt32(9)-w.getInt32(1),b=w.getInt32(13)-w.getInt32(5),art=w.getUint16(25);let weiss=true,o=27;if(art===1){o+=h*4;while(o<d.length&&weiss){const c=d[o++];if(c===128) continue;if(c>128) weiss=d[o++]===255;else for(let i=0;i<=c&&o<d.length;i++) if(d[o++]!==255) weiss=false}}else if(art===0) for(let i=0;i<b*h&&weiss;i++) weiss=d[o+i]===255;else{const t=await entpacke(8,d.subarray(o),b*h);weiss=t.length>=b*h;for(let i=0;i<b*h&&weiss;i++) weiss=t[i]===(art===3&&i%b?0:255)}if(!weiss&&W&&b>0&&h>0&&b*h<1.2e8) try{ // Maske als Bild in voller Größe, außerhalb weiß
            let t=null;if(art===1){t=new Uint8Array(b*h);let o=27+h*4,n=0;while(o<d.length&&n<t.length){const c=d[o++];if(c<128) for(let i=0;i<=c;i++) t[n++]=d[o++];else if(c>128){t.fill(d[o++],n,n+257-c);n+=257-c}}}else if(art===0) t=d.subarray(27,27+b*h);else{t=await entpacke(8,d.subarray(27),b*h);if(art===3) for(let y=0;y<h;y++) for(let i=1;i<b;i++) t[y*b+i]+=t[y*b+i-1]}
            const c=new OffscreenCanvas(W,H),x=c.getContext('2d'),I=new ImageData(b,h);for(let i=0;i<b*h;i++) I.data[i*4+3]=t[i];x.fillRect(0,0,W,H);const X=w.getInt32(5),Y=w.getInt32(1);x.clearRect(X,Y,b,h);x.putImageData(I,X,Y);weiss={png:await (await c.convertToBlob({type:'image/png'})).arrayBuffer()}}catch(e){console.warn('Filtermaske',e)}m.set(id,weiss)}}
      p+=8+Math.ceil(n/4)*4}}return m;
}
function psmart(z,W,masken,melde){
  const d=z.SoLd||z.SoLE;if(d){const o=pangaben(d,16)||pangaben(d,12);if(!o?.Idnt) return null;const t=o.nonAffineTransform||o.Trnf;if(!t||t.length!==8) return null;const fi=o.filterFX&&o.filterFX.enab!==false?pfilter(o.filterFX,W,melde):{};if(!fi) return null;const fm=Object.keys(fi).length&&o.filterFX.filterMaskEnable!==false?masken?.get(o.placed):null;if(fm===false){melde?.('Smartfilter mit besonderer Maske');return null}if(fm?.png) fi.maske=fm;if(o.quiltWarp) return null;const w=o.warp?.warpStyle?o.warp:null;let netz=null;
    if(w&&w.warpStyle!=='warpNone'){const q=w.customEnvelopeWarp?.meshPoints,g=w.bounds;if(o.quiltWarp||w.warpStyle!=='warpCustom'||!q||!g||q.Hrzn?.length!==16||q.Vrtc?.length!==16) return null;const b=g.Rght-g.Left,h=g.Btom-g.Top;if(!(b>0&&h>0)) return null;netz=q.Hrzn.map((x,i)=>[(x-g.Left)/b,(q.Vrtc[i]-g.Top)/h]);if(netz.every(([x,y],i)=>Math.abs(x-i%4/3)<.002&&Math.abs(y-(i>>2)/3)<.002)) netz=null}
    return {id:o.Idnt,t,netz,...(Object.keys(fi).length?{filter:fi}:{})}}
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
  if(!vek||vek.length<34) return null;const v=new DataView(vek.buffer,vek.byteOffset,vek.byteLength);if(v.getUint32(4)&5) return null;const T=[];for(let o=8;o+26<=vek.length;o+=26){const s=v.getUint16(o),F=i=>v.getInt32(o+i)/16777216;if(s===0||s===3) T.push({zu:s===0,k:[],op:v.getInt16(o+4),voll:v.getUint16(o+6)===2});else if([1,2,4,5].includes(s)&&T.length) T.at(-1).k.push([F(6),F(2),F(14),F(10),F(22),F(18)])}
  const t=T.filter(t=>t.k.length>1);if(!t.length) return null;
  // Die App füllt alle Teilpfade auf einmal. Schneiden, Abziehen oder überlappendes Vereinen kann sie so nicht, dann null
  const kasten=t=>{const X=t.k.flatMap(k=>[k[0],k[2],k[4]]),Y=t.k.flatMap(k=>[k[1],k[3],k[5]]);return [Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)]},K=t.map(kasten),frei=(a,b)=>a[2]<=b[0]||b[2]<=a[0]||a[3]<=b[1]||b[3]<=a[1];
  for(let i=1;i<t.length;i++) if(t[i].op>0&&!(t[i].op===1&&K.slice(0,i).every(k=>frei(k,K[i])))) return null;if(t.length>1&&t[0].op>1) return null;
  const voll=t.every(t=>t.voll);if(voll&&t.length>1&&t.slice(1).some(x=>x.op<=0)&&!K.every((k,i)=>K.slice(0,i).every(j=>frei(j,k)))&&t.slice(1).some(x=>x.op===0)) return null;
  return Object.assign(t.map(({zu,k})=>({zu,k})),{voll});
}
// Texte: Inhalt und Schrift stehen in einer eigenen, PostScript-ähnlichen Sprache („EngineData“)
function pmaschine(b){
  let p=0;const leer=c=>c<=32,stop=c=>c<=32||c===47||c===91||c===93||c===60||c===62||c===40;
  const wert=()=>{while(p<b.length&&leer(b[p])) p++;const c=b[p];
    if(c===60&&b[p+1]===60){p+=2;const o={};for(;;){while(p<b.length&&leer(b[p])) p++;if(p>=b.length||b[p]===62){p+=2;return o}if(b[p]!==47){p++;continue}let a=++p;while(p<b.length&&!stop(b[p])) p++;const k=ptext(b,a,p-a);o[k]=wert()}}
    if(c===91){p++;const l=[];for(;;){while(p<b.length&&leer(b[p])) p++;if(p>=b.length||b[p]===93){p++;return l}l.push(wert())}}
    if(c===40){p++;const z=[];while(p<b.length&&b[p]!==41){if(b[p]===92) p++;z.push(b[p++])}p++;if(z[0]===254&&z[1]===255){let t='';for(let i=2;i+1<z.length;i+=2) t+=String.fromCharCode(z[i]<<8|z[i+1]);return t}return String.fromCharCode(...z)}
    if(c===47){const a=++p;while(p<b.length&&!stop(b[p])) p++;return ptext(b,a,p-a)}
    const a=p;while(p<b.length&&!stop(b[p])) p++;if(p===a){p++;return null}const t=ptext(b,a,p-a);return t==='true'?true:t==='false'?false:+t};
  return wert();
}
function pschrift(n){ // PostScript-Name → Familie, fett, kursiv
  n=(n||'').replace(/\0/g,'');const [f,...r]=n.split('-'),art=r.join('-');let s=f.replace(/(PSMT|PS|MT)$/,'').replace(/([a-zäöü])([A-Z])/g,'$1 $2').replace(/([A-Z])([A-Z][a-z])/g,'$1 $2').replace(/_/g,' ').trim();return {schrift:s||'system-ui',fett:/bold|black|heavy|semi|demi/i.test(art)&&!/^light/i.test(art),kursiv:/ital|obli/i.test(art)||/^It$/.test(art)};
}
// Text auf einem Pfad: Die Bahnen aller Texte stehen gemeinsam im Abschnitt „Txt2“, Schlüssel dort sind Ziffern.
function pbahnen(b){try{if(b[0]!==60){const q=new Uint8Array(b.length+6);q.set([60,60,32]);q.set(b,3);q.set([32,62,62],b.length+3);b=q}const o=pmaschine(b),F=(o['0']||o)['8'],l=F&&(F['0']??F);return (Array.isArray(l)?l:[]).map(f=>{f=f?.['0']||f;const P=f?.['1']?.['0'],d=f?.['2']||{};return Array.isArray(P)&&P.length>=8&&P.length%8===0?{P,art:d['0'],lage:Array.isArray(d['2'])&&d['2'].length===6?d['2']:null,bereich:d['6'],um:!!d['11']?.['0']}:null})}catch(e){console.warn('Textbahnen',e);return []}}
function pversatz(S,q,zu,aus){ // Anfang und Ende des beschriebenen Stücks → Verschiebung in % der Länge, je nach Ausrichtung
  const L=S.map(s=>{const l=[0];let a=s[0];for(let i=1;i<=32;i++){const t=i/32,u=1-t,b=[0,1].map(k=>u*u*u*s[0][k]+3*u*u*t*s[1][k]+3*u*t*t*s[2][k]+t*t*t*s[3][k]);l.push(l.at(-1)+Math.hypot(b[0]-a[0],b[1]-a[1]));a=b}return l}),G=L.reduce((a,l)=>a+l[32],0),wo=p=>{p=Math.max(0,Math.min(S.length,p));let g=0;for(const l of L){if(p<=1){const x=p*32,i=Math.min(31,x|0);return g+l[i]+(l[i+1]-l[i])*(x-i)}g+=l[32];p--}return g};
  let a=wo(q.bereich?.[0]??0),b=wo(q.bereich?.[1]??S.length);if(b<=a) b+=G;if(q.um) [a,b]=[G-b,G-a];const v=aus==='links'?a:aus==='rechts'?zu?b:b-G:(a+b)/2-(zu?0:G/2);return zu?((v/G*100)%100+150)%100-50:v/G*100;
}
function pbahn(q,M,W,H,R,links){ // Stützpunkte → Pfad im Rechteck der Bahn; null, wenn die Lage nicht zum Bild des Texts passt
  const n=q.P.length/8,F=q.lage;if(q.art!==undefined&&q.art!==2) return null;for(const T of [...(F?[[M[0]*F[0]+M[2]*F[1],M[1]*F[0]+M[3]*F[1],M[0]*F[2]+M[2]*F[3],M[1]*F[2]+M[3]*F[3],M[0]*F[4]+M[2]*F[5]+M[4],M[1]*F[4]+M[3]*F[5]+M[5]]]:[]),M,[1,0,0,1,0,0],[1,0,0,1,M[4],M[5]]]){const p=i=>[T[0]*q.P[i]+T[2]*q.P[i+1]+T[4],T[1]*q.P[i]+T[3]*q.P[i+1]+T[5]],S=Array.from({length:n},(_,i)=>[p(i*8),p(i*8+2),p(i*8+4),p(i*8+6)]),X=S.flat().map(a=>a[0]),Y=S.flat().map(a=>a[1]),l=Math.min(...X),r=Math.max(...X),o=Math.min(...Y),u=Math.max(...Y),rb=Math.max(R[2],R[3])*.35;
    if(l>R[0]+rb||r<R[0]+R[2]-rb||o>R[1]+R[3]||u<R[1]||Math.max(r-l,u-o)>Math.max(W,H)*4) continue;const w=Math.max(2,r-l),h=Math.max(2,u-o),uv=a=>[(a[0]-l)/w,(a[1]-o)/h],zu=Math.hypot(S[0][0][0]-S[n-1][3][0],S[0][0][1]-S[n-1][3][1])<1,k=S.map((s,i)=>[...uv(i?S[i-1][2]:zu?S[n-1][2]:s[0]),...uv(s[0]),...uv(s[1])]);if(!zu) k.push([...uv(S[n-1][2]),...uv(S[n-1][3]),...uv(S[n-1][3])]);
    return {teile:[{zu,k:k.map(a=>a.map(v=>+v.toFixed(5)))}],bw:w/W,hv:h/w,w:0,...(q.um?{um:true}:{}),versatz:+pversatz(S,q,zu,links).toFixed(2)}}return null;
}
function psdText(z,W,H,R,bahnen){
  const d=z.TySh;if(!d) return null;try{const v=new DataView(d.buffer,d.byteOffset,d.byteLength),M=[0,1,2,3,4,5].map(i=>v.getFloat64(2+i*8)),{o,p:danach}=pbeschreibung(d,56),krumm=(()=>{try{return pkrumm(pbeschreibung(d,danach+6).o)}catch{return null}})(),E=pmaschine(o.EngineData),D=E.EngineDict,Q=E.ResourceDict||E.DocumentResources||{},grund=(Q.StyleSheetSet?.[Q.TheNormalStyleSheet||0]||Q.StyleSheetSet?.[0])?.StyleSheetData||{};let text=(D.Editor.Text||o.Txt||'').replace(/\r\n?|\x03/g,'\n');if(text.endsWith('\n')) text=text.slice(0,-1);if(!text.trim()) return null;
    const mass=Math.hypot(M[2],M[3]),R=D.StyleRun.RunArray.map((r,i)=>{const s={...grund,...r.StyleSheet.StyleSheetData},c=s.FillColor?.Values,f=Q.FontSet?.[s.Font||0],p=pschrift(f?.Name);return {ps:[f?.Name?.replace(/\0/g,''),p.schrift,p.fett||!!s.FauxBold,p.kursiv||!!s.FauxItalic],n:D.StyleRun.RunLengthArray[i],px:(s.FontSize||12)*mass,farbe:c?'#'+(c.length>=4?c.slice(1,4):[c.at(-1),c.at(-1),c.at(-1)]).map(x=>Math.max(0,Math.min(255,Math.round(x*255))).toString(16).padStart(2,'0')).join(''):'#000000',schrift:p.schrift,fett:p.fett||!!s.FauxBold,kursiv:p.kursiv||!!s.FauxItalic,sperr:s.Tracking||0,heb:(s.BaselineShift||0)/(s.FontSize||12),zeile:s.AutoLeading===false&&s.Leading?s.Leading/(s.FontSize||12):1.2,gross:s.FontCaps===2}});
    let n=0,t='';for(const r of R){const a=text.slice(n,n+r.n);t+=r.gross?a.toUpperCase():a;n+=r.n}if(t.length===text.length) text=t;
    const auf=bahnen?.[o.TextIndex],bahn=auf&&pbahn(auf,M,W,H,R,{0:'links',3:'links',1:'rechts',4:'rechts'}[D.ParagraphRun?.RunArray?.[0]?.ParagraphSheet?.Properties?.Justification||0]);const sicht=new Map();let k=0;for(const r of R){const a=[r.px.toFixed(2),r.farbe,r.schrift,r.fett,r.kursiv,r.zeile.toFixed(2)].join('|'),m=Math.max(0,Math.min(r.n,text.length-k));r.n=m;k+=m;sicht.set(a,(sicht.get(a)||0)+m);r.a=a}const haupt=[...sicht].sort((a,b)=>b[1]-a[1])[0][0],h=R.find(r=>r.a===haupt),P=D.ParagraphRun?.RunArray?.[0]?.ParagraphSheet?.Properties?.Justification||0,foto=D.Rendered?.Shapes?.Children?.[0]?.Cookie?.Photoshop;
    const e={text,...(krumm?{verb:krumm}:{}),ps:h.ps,anker:[M[4],M[5]],gr:h.px/W,w:+(Math.atan2(M[1],M[0])*180/Math.PI).toFixed(3),farbe:h.farbe,schrift:h.schrift,fett:h.fett,kursiv:h.kursiv,zeile:+h.zeile.toFixed(3),...(h.sperr?{sperr:h.sperr}:{}),...(P===0||P===3?{ausricht:'links'}:P===1||P===4?{ausricht:'rechts'}:{})};
    if(sicht.size>1) e.laeufe=R.filter(r=>r.n).map(r=>({n:r.n,...(r.a===haupt?{}:{g:+(r.px/h.px).toFixed(4),...(Math.abs(r.zeile-h.zeile)>.004?{z:+r.zeile.toFixed(4)}:{}),farbe:r.farbe,ps:r.ps,schrift:r.schrift,fett:r.fett,kursiv:r.kursiv})}));
    if(bahn){delete e.verb;if(h.heb) bahn.ab=+(h.heb*100).toFixed(1);Object.assign(e,bahn)}else if(foto?.ShapeType===1&&foto.BoxBounds) e.breit=+((foto.BoxBounds[2]-foto.BoxBounds[0])*Math.hypot(M[0],M[1])/h.px).toFixed(4);return e;
  }catch(x){console.warn('Text nicht lesbar',x);return null}
}
const pkrumm=w=>{const a=(w?.warpStyle||'').replace(/^warp/,'');if(!a||a==='None'||a==='Custom') return null;return {art:a[0].toLowerCase()+a.slice(1),wert:Math.round(w.warpValue||0),h:Math.round(w.warpPerspective||0),v:Math.round(w.warpPerspectiveOther||0),...(w.warpRotate==='Vrtc'?{hoch:true}:{})}};
// Musterkacheln der Datei: Kennung → {w, h, png}
async function pmuster(f,bl){
  const m=new Map();for(const {a,l} of bl){let p=a;while(p+30<a+l){const n=(await teil(f,p,4)).reduce((s,b)=>s*256+b,0);if(!n||n>2e8) break;try{const k=await teil(f,p+4,n),v=new DataView(k.buffer),art=v.getUint32(4);let q=12;const nl=v.getUint32(q);q+=4+nl*2;const id=ptext(k,q+1,k[q]);q+=1+k[q];let pal=null;if(art===2){pal=k.subarray(q,q+768);q+=768;if(v.getUint32(q)!==3) q+=4}
        if(v.getUint32(4)&&![1,2,3].includes(art)) throw new Error('Farbart '+art);q+=8;const t=v.getUint32(q),li=v.getUint32(q+4),h=v.getUint32(q+8)-t,w=v.getUint32(q+12)-li,nk=v.getUint32(q+16);q+=20;if(!w||!h||w*h>6e7) throw new Error('Größe');const E=[];
        for(let i=0;i<nk+2&&q+4<=k.length;i++){const da=v.getUint32(q);q+=4;if(!da) continue;const g=v.getUint32(q);q+=4;if(!g) continue;const ende=q+g,tief=v.getUint16(q+20),pack=k[q+22],ct=v.getUint32(q+4)-t,cl=v.getUint32(q+8)-li,ch=v.getUint32(q+12)-v.getUint32(q+4),cw=v.getUint32(q+16)-v.getUint32(q+8),zb=cw*tief/8;let d=k.subarray(q+23,ende);
          if(pack===1){let o=ch*2;const r=new Uint8Array(zb*ch);for(let y=0;y<ch;y++){const z=d[y*2]<<8|d[y*2+1];r.set(entpacke(32773,d.subarray(o,o+z),zb),y*zb);o+=z}d=r}const W=new Uint8Array(w*h).fill(E.length===(art===3?3:1)?0:0);for(let y=0;y<ch;y++)for(let x=0;x<cw;x++) W[(y+ct)*w+x+cl]=d[y*zb+x*tief/8];E.push(W);q=ende}
        const nf=art===3?3:1;if(E.length<nf) throw new Error('unvollständig');const c=new OffscreenCanvas(w,h),x=c.getContext('2d'),I=new ImageData(w,h);for(let i=0;i<w*h;i++){for(let j=0;j<3;j++) I.data[i*4+j]=pal?pal[E[0][i]*3+j]:E[nf===3?j:0][i];I.data[i*4+3]=E[nf]?E[nf][i]:255}x.putImageData(I,0,0);m.set(id,{w,h,png:await (await c.convertToBlob({type:'image/png'})).arrayBuffer()})}catch(e){console.warn('Muster',e)}p+=4+Math.ceil(n/4)*4}}
  return m;
}
// Ebeneneffekte
const PFXMISCH={Nrml:'source-over',Dslv:'source-over',Mltp:'multiply',Scrn:'screen',Ovrl:'overlay',SftL:'soft-light',HrdL:'hard-light',Drkn:'darken',Lghn:'lighten',CDdg:'color-dodge',CBrn:'color-burn',linearDodge:'lighter',Dfrn:'difference',Xclu:'exclusion',H:'hue',Strt:'saturation',Clr:'color',Lmns:'luminosity'};
function psdEffekte(z,W,licht,melde){
  const roh=z.lmfx||z.lfxs||z.lfx2;if(!roh) return null;const o=pangaben(roh,8);if(!o){if(pfinde(roh,'enabbool\x01')>=0) melde('Ebeneneffekte');return null}if(o.masterFXSwitch===false) return null;
  const q=(k,viele)=>[o[k],...(o[viele]||[])].find(f=>f&&f.enab&&f.present!==false),fx={},m=f=>PFXMISCH[(f.Md||'Nrml').trim()]||'source-over',farbe=f=>phex(f)||'#000000',g=f=>(f||0)/W,win=f=>f.uglg&&licht!==null?licht:f.lagl??120,r=v=>+v.toFixed(6);let f;
  if(f=q('DrSh','dropShadowMulti')) fx.schatten={farbe:farbe(f.Clr),deck:f.Opct,misch:m(f),winkel:win(f),abstand:r(g(f.Dstn)),groesse:r(g(f.blur)),dicht:f.Ckmt||0};
  if(f=q('IrSh','innerShadowMulti')) fx.innen={farbe:farbe(f.Clr),deck:f.Opct,misch:m(f),winkel:win(f),abstand:r(g(f.Dstn)),groesse:r(g(f.blur)),dicht:f.Ckmt||0};
  const schein=f=>({farbe:farbe(f.Clr||f.Grad?.Clrs?.[0]?.Clr),deck:f.Opct,misch:m(f),groesse:r(g(f.blur)),dicht:f.Ckmt||0});if(f=q('OrGl')) fx.schein=schein(f);if(f=q('IrGl')) fx.glut=schein(f);
  const viele=k=>(o[k]||[]).filter(f=>f&&f.enab&&f.present!==false),eine=f=>({farbe:farbe(f.Clr),deck:f.Opct,misch:m(f),groesse:r(g(f.Sz)),lage:{OutF:'aussen',InsF:'innen',CtrF:'mitte'}[f.Styl]||'aussen'});
  {const l=viele('frameFXMulti'),K=l.length?l:[o.FrFX].filter(f=>f&&f.enab&&f.present!==false);if(K.some(f=>!f.Clr)) melde('Kontur mit Verlauf oder Muster');const E=K.filter(f=>f.Clr).map(eine);if(E.length) fx.kontur={...E[0],...(E.length>1?{mehr:E.slice(1)}:{})}}
  for(const [k,t] of [['dropShadowMulti','mehrere Schlagschatten'],['innerShadowMulti','mehrere Schatten nach innen'],['solidFillMulti','mehrere Farbüberlagerungen'],['gradientFillMulti','mehrere Verlaufsüberlagerungen']]) if(viele(k).length>1) melde(t+', nur der oberste');
  if(f=q('SoFi','solidFillMulti')) fx.farbe={farbe:farbe(f.Clr),deck:f.Opct,misch:m(f)};
  if(f=q('GrFl','gradientFillMulti')){const S=pstufen(f);if(S){fx.verlauf={farbe:S.at(-1)[1],farbe2:S[0][1],...(S.length>2||S.some(s=>s[2]<1)?{stufen:S}:{}),deck:f.Opct,misch:m(f),winkel:f.Angl??90,...((f.Type||'').trim()==='Rdl'?{kreis:true}:{})};}else melde('Verlaufsüberlagerung')}
  if(f=q('ebbl')){fx.kante={farbe:farbe(f.hglC),farbe2:farbe(f.sdwC),deck:Math.round(((f.hglO??75)+(f.sdwO??75))/2),winkel:win(f),groesse:r(g(f.blur))};melde('abgeflachte Kante, nur ungefähr')}
  if(f=q('ChFX')) fx.glanz={farbe:farbe(f.Clr),deck:f.Opct,misch:m(f),winkel:f.lagl??19,abstand:r(g(f.Dstn)),groesse:r(g(f.blur)),um:f.Invr!==false};
  if(f=q('patternFill')){const id=f.Ptrn?.Idnt;if(id) fx.muster={id,skala:f.Scl??100,deck:f.Opct??100,misch:m(f),an:f.Algn===false?'foto':'ebene',px:r(g(f.phase?.Hrzn)),py:r(g(f.phase?.Vrtc))};else melde('Musterüberlagerung')}return Object.keys(fx).length?fx:null;
}
// Mischfarbe zweier Farben im Farbraum OKLab („Perzeptuell“) oder in linearem Licht
const pmittel=ok=>(a,b,t)=>{const rein=h=>{const c=[1,3,5].map(i=>{const x=parseInt(h.slice(i,i+2),16)/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});if(!ok) return c;const [r,g,b]=c,l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]},x=rein(a),y=rein(b);let q=x.map((v,i)=>v+(y[i]-v)*t);
  if(ok){const [L,A,B]=q,l=(L+.3963377774*A+.2158037573*B)**3,m=(L-.1055613458*A-.0638541728*B)**3,s=(L-.0894841775*A-1.291485548*B)**3;q=[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s]}
  return '#'+q.map(v=>{v=Math.max(0,Math.min(1,v));v=v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055;return Math.round(v*255).toString(16).padStart(2,'0')}).join('')};
function pstufen(f){ // Farb- und Deckungsstufen eines Verlaufs zusammenführen: [[Stelle, Farbe, Deckung]]
  const C=(f.Grad?.Clrs||[]).map(c=>[c.Lctn/4096,phex(c.Clr)]).filter(c=>c[1]).sort((a,b)=>a[0]-b[0]);if(!C.length) return null;const A=(f.Grad.Trns||[]).map(t=>[t.Lctn/4096,(t.Opct??100)/100]).sort((a,b)=>a[0]-b[0]);if(!A.length) A.push([0,1]);
  const an=(l,p,m)=>{if(p<=l[0][0]) return l[0][1];for(let i=1;i<l.length;i++) if(p<=l[i][0]) return m(l[i-1][1],l[i][1],(p-l[i-1][0])/Math.max(1e-6,l[i][0]-l[i-1][0]));return l.at(-1)[1]},hex=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
  const art=(f.gradientsInterpolationMethod||f.gs99||'').trim(),H=/^(Perc|Lnr)$/.test(art)?pmittel(art==='Perc'):hex;
  let l=[...new Set([0,1,...C.map(c=>c[0]),...A.map(a=>a[0]),...(H!==hex?C.slice(1).flatMap((c,i)=>[1,2,3,4,5,6,7].map(k=>C[i][0]+(c[0]-C[i][0])*k/8)):[])])].sort((a,b)=>a-b).map(p=>[+p.toFixed(4),an(C,p,H),+an(A,p,(a,b,t)=>a+(b-a)*t).toFixed(3)]);if(f.Rvrs) l=l.map(([p,c,a])=>[+(1-p).toFixed(4),c,a]).reverse();return l;
}
const phsb=(h,s,b)=>{s/=100;b*=2.55;const k=n=>{const t=(n+h/60)%6;return b*(1-s*Math.max(0,Math.min(t,4-t,1)))};return {Rd:k(5),Grn:k(3),Bl:k(1)}};
const phex=c=>c&&'Strt' in c?phex(phsb(c.H||0,c.Strt,c.Brgh)):c&&'Gry' in c?phex({Rd:255-c.Gry*2.55,Grn:255-c.Gry*2.55,Bl:255-c.Gry*2.55}):c&&'redFloat' in c?phex({Rd:c.redFloat*255,Grn:c.greenFloat*255,Bl:c.blueFloat*255}):c&&'Rd' in c?'#'+[c.Rd,c.Grn,c.Bl].map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join(''):null;
function pform(z){ // Formebene mit einfarbiger Füllung oder Kontur
  const T=ppfad(z.vmsk||z.vsms);if(!T) return null;const st=z.vstk&&pangaben(z.vstk,4),inh=z.SoCo?pangaben(z.SoCo,4):z.vscg&&ptext(z.vscg,0,4)==='SoCo'?pangaben(z.vscg,8):null,f=phex(inh?.Clr);if(!f) return null;const rand=st?.strokeEnabled,rf=phex(st?.strokeStyleContent?.Clr);if(rand&&!rf) return null;
  return {teile:[...T],...(T.voll?{regel:'voll'}:{}),farbe:f,fuell:st?st.fillEnabled!==false:true,rand:rand?st.strokeStyleLineWidth||0:0,randfarbe:rf||'#ffffff'};
}
// Einstellungsebenen, soweit die App etwas Entsprechendes hat; ungefaehr: true, wenn nicht genau gleich
function peinstellung(z){
  const dv=k=>new DataView(z[k].buffer,z[k].byteOffset,z[k].byteLength),kl=(v,a=-100,b=100)=>Math.max(a,Math.min(b,Math.round(v))),gerade=()=>[[0,0],[255,255]],namen=['rgb','r','g','b'],leer=()=>({rgb:gerade(),r:gerade(),g:gerade(),b:gerade()});
  if(z.SoCo){const c=['Rd  ','Grn ','Bl  '].map(k=>pdoppel(z.SoCo,k));if(c.includes(null)) return null;return {art:'flaeche',farbe:'#'+c.map(v=>kl(v,0,255).toString(16).padStart(2,'0')).join(''),farbe2:'#ffffff',verlauf:''}}
  if(z.selc){const v=dv('selc');return {art:'farbe',werte:{selektiv:{...(v.getUint16(2)?{abs:true}:{}),l:Array.from({length:9},(_,i)=>[0,1,2,3].map(j=>kl(v.getInt16(12+i*8+j*2))))}}}}
  if(z.clrL){const o=pangaben(z.clrL,6);if(o?.profile) return {art:'farbe',werte:{lut:{profil:true,roh:o.profile.slice(),name:(o.Nm||'Farb-Lookup').split('/').pop()}}};return o?.LUT3DFileData?{art:'farbe',werte:{lut:{roh:o.LUT3DFileData.slice(),name:o.LUT3DFileName||o.Nm||'Farb-Lookup'}}}:null}
  if(z.PtFl){const o=pangaben(z.PtFl,4);if(!o?.Ptrn?.Idnt) return null;return {art:'flaeche',farbe:'#808080',farbe2:'#ffffff',verlauf:'muster',muster:{id:o.Ptrn.Idnt,skala:o.Scl??100},...(o.Angl?{ungefaehr:true}:{})}}
  if(z.GdFl){const o=pangaben(z.GdFl,4),S=o&&pstufen(o);if(!S) return null;const t=(o.Type||'').trim();return {art:'flaeche',farbe:S[0][1],farbe2:S.at(-1)[1],verlauf:t==='Rdl'?'kreis':'gerade',winkel:((-(o.Angl??90))%360+360)%360,...(S.length>2||S.some(s=>s[2]<1)?{stufen:S}:{}),...(t!=='Lnr'&&t!=='Rdl'||(o.Scl??100)!==100?{ungefaehr:true}:{})}}
  const punkte=(f,n=16)=>Array.from({length:n+1},(_,i)=>{const x=Math.min(255,Math.round(i*256/n));return [x,kl(f(x/255)*255,0,255)]}),GRAU=[.3,.59,.11],grau=[...GRAU,...GRAU,...GRAU,0,0,0];
  if(z.mixr){const v=dv('mixr'),mono=v.getUint16(2),K=i=>[0,1,2,4].map(j=>v.getInt16(4+i*10+j*2)/100),Z=mono?[K(0),K(0),K(0)]:[K(0),K(1),K(2)];return {art:'farbe',werte:{matrix:[...Z.flatMap(k=>k.slice(0,3)),...Z.map(k=>k[3])]}}}
  if(z.expA){const v=dv('expA'),e=2**v.getFloat32(2),o=v.getFloat32(6),g=v.getFloat32(10)||1;return {art:'farbe',werte:{kurven:{...leer(),rgb:punkte(x=>Math.max(0,x**2.2*e+o)**(1/g/2.2))}}}}
  if(z.grdm){const b=z.grdm,v=dv('grdm'),ver=v.getUint16(0),um=b[2];let p=4+(ver===3?4:0);p+=4+v.getUint32(p)*2;const n=v.getUint16(p);p+=2;const l=[];for(let i=0;i<n;i++,p+=20){if(v.getUint16(p+8)!==0) return null;l.push([v.getUint32(p)/4096,[0,1,2].map(j=>v.getUint16(p+10+j*2)/65535)])}if(!l.length) return null;const f=c=>x=>{if(um) x=1-x;if(x<=l[0][0]) return l[0][1][c];for(let i=1;i<n;i++) if(x<=l[i][0]) return l[i-1][1][c]+(l[i][1][c]-l[i-1][1][c])*(x-l[i-1][0])/Math.max(1e-6,l[i][0]-l[i-1][0]);return l[n-1][1][c]};return {art:'farbe',werte:{matrix:grau,kurven:{rgb:gerade(),r:punkte(f(0)),g:punkte(f(1)),b:punkte(f(2))}}}}
  if(z.thrs){const t=Math.max(2,Math.min(254,dv('thrs').getUint16(0)));return {art:'farbe',werte:{matrix:grau,kurven:{...leer(),rgb:[[0,0],[t-1,0],[t,255],[255,255]]}}}}
  if(z.post){const n=Math.max(2,dv('post').getUint16(0)),l=[];if(n>16) return null;for(let i=0;i<n;i++){const y=Math.round(i/(n-1)*255);l.push([Math.round(i*256/n),y],[Math.round((i+1)*256/n)-1,y])}return {art:'farbe',werte:{kurven:{...leer(),rgb:l}}}}
  if(z.blnc){const v=dv('blnc'),G=[0,1,2].map(i=>[0,1,2].map(j=>v.getInt16(i*6+j*2)/100)),f=c=>x=>x+.3*(G[0][c]*(1-x)**2*Math.min(1,x*6)+G[1][c]*4*x*(1-x)*.5+G[2][c]*x*x*Math.min(1,(1-x)*6));return {art:'farbe',ungefaehr:true,werte:{kurven:{rgb:gerade(),r:punkte(f(0)),g:punkte(f(1)),b:punkte(f(2))}}}}
  if(z.phfl){const v=dv('phfl');if(v.getUint16(0)!==2||v.getUint16(2)!==0) return null;const c=[0,1,2].map(j=>v.getUint16(4+j*2)/65535),d=v.getUint32(12)/100,m=c.map(x=>1-d+d*x),y=m[0]*.3+m[1]*.59+m[2]*.11,h=z.phfl[16]?1/y:1;return {art:'farbe',ungefaehr:true,werte:{matrix:[m[0]*h,0,0,0,m[1]*h,0,0,0,m[2]*h,0,0,0]}}}
  if(z.vibA){const o=pangaben(z.vibA,4);if(!o) return null;return {art:'farbe',ungefaehr:true,werte:{saett:kl((o.Strt||0)+(o.vibrance||0)*.5)}}}
  if(z.curv){const v=dv('curv'),karte=v.getUint8(0),ver=v.getUint16(1),bits=v.getUint32(3);if(ver!==1&&ver!==4) return null;const K=leer();let o=7;const wo=ver===1?[...Array(32).keys()].filter(i=>bits>>>i&1):[...Array(Math.min(bits,32)).keys()];
    for(const i of wo){let p=[];if(karte){for(let x=0;x<=255;x+=15) p.push([x,v.getUint8(o+x)]);o+=256}else{const n=v.getUint16(o);o+=2;if(n>19) return null;for(let j=0;j<n;j++,o+=4) p.push([v.getUint16(o+2),v.getUint16(o)])}if(namen[i]&&p.length>1) K[namen[i]]=p}return {art:'farbe',werte:{kurven:K}}}
  if(z.levl){const v=dv('levl'),K=leer();namen.forEach((n,i)=>{const [a,b,c,d,g]=[0,1,2,3,4].map(j=>v.getUint16(2+i*10+j*2)),p=new Map();p.set(0,c);for(const t of g===100?[0,1]:[0,.06,.2,.45,.72,1]) p.set(Math.round(a+(b-a)*t),Math.round(c+(d-c)*t**(100/Math.max(10,g))));p.set(255,d);K[n]=[...p].sort((x,y)=>x[0]-y[0])});return {art:'farbe',werte:{kurven:K}}}
  if(z.nvrt) return {art:'farbe',werte:{kurven:{...leer(),rgb:[[0,255],[255,0]]}}};
  if(z.hue2){const v=dv('hue2');return {art:'farbe',ungefaehr:true,werte:{farbton:kl(v.getInt16(10)/1.8),saett:kl(v.getInt16(12)),hell:kl(v.getInt16(14)*.8)}}}
  if(z.brit||z.CgEd){const b=z.CgEd?planz(z.CgEd,'Brgh'):null,c=z.CgEd?planz(z.CgEd,'Cntr'):null,v=z.brit&&dv('brit');return {art:'farbe',ungefaehr:true,werte:{hell:kl((b??v?.getInt16(0)??0)*.5),kontrast:kl((c??v?.getInt16(2)??0)*.7)}}}
  if(z.blwh) return {art:'farbe',ungefaehr:true,werte:{saett:-100}};
  return null;
}
const PNICHT={GdFl:'Verlaufsfüllung',mixr:'Kanalmixer',clrL:'Farb-Lookup',phfl:'Fotofilter',post:'Tontrennung',grdm:'Verlaufsumsetzung'};
function psaetze(R,gross){ // Ebenensätze; wirft RangeError, wenn das gelesene Stück zu kurz ist
  const v=new DataView(R.buffer,R.byteOffset,R.byteLength),n=Math.abs(v.getInt16(0));let p=2;const L=[];
  for(let i=0;i<n;i++){const e={t:v.getInt32(p),l:v.getInt32(p+4),b:v.getInt32(p+8),r:v.getInt32(p+12),kan:[],z:{}};const nk=v.getUint16(p+16);p+=18;for(let k=0;k<nk;k++){e.kan.push({id:v.getInt16(p),len:gross?Number(v.getBigUint64(p+2)):v.getUint32(p+2)});p+=gross?10:6}
    if(v.getUint32(p)!==0x3842494d) throw new Error('Datei beschädigt');e.misch=ptext(R,p+4,4);e.deck=v.getUint8(p+8)/255;e.schnitt=v.getUint8(p+9)===1;e.aus=!!(v.getUint8(p+10)&2);const ende=p+16+v.getUint32(p+12);p+=16;v.getUint8(ende-1);
    const ml=v.getUint32(p);if(ml>=18) e.maske={t:v.getInt32(p+4),l:v.getInt32(p+8),b:v.getInt32(p+12),r:v.getInt32(p+16),grund:v.getUint8(p+20),aus:!!(v.getUint8(p+21)&2)};p+=4+ml;{const l=v.getUint32(p);for(let j=0;j+8<=l;j++) if(v.getUint8(p+4+j)!==(j%4<2?0:255)) e.wenn=true;p+=4+l}
    const nl=v.getUint8(p);e.name=new TextDecoder('macintosh').decode(R.subarray(p+1,p+1+nl));p+=Math.ceil((nl+1)/4)*4;
    while(p+12<=ende){const s=ptext(R,p,4);if(s!=='8BIM'&&s!=='8B64') break;const k=ptext(R,p+4,4),lang=gross&&PLANG.has(k),l=lang?Number(v.getBigUint64(p+8)):v.getUint32(p+8),a=p+(lang?16:12);e.z[k]=R.subarray(a,a+l);p=a+l+(l&1)}
    if(e.z.luni){const q=e.z.luni,c=new DataView(q.buffer,q.byteOffset,q.byteLength),m=c.getUint32(0);let t='';for(let j=0;j<m&&4+j*2+2<=q.length;j++) t+=String.fromCharCode(c.getUint16(4+j*2));e.name=t.replace(/\0+$/,'')||e.name}
    const g=e.z.lsct||e.z.lsdk;e.teiler=g?new DataView(g.buffer,g.byteOffset,g.byteLength).getUint32(0):0;if(e.teiler===1||e.teiler===2){if(g.length>=12) e.misch=ptext(g,8,4)}e.fuellung=e.z.iOpa?Math.round(e.z.iOpa[0]/2.55):100;p=ende;L.push(e)}
  return {L,ende:p};
}
async function psdEbenen(f,grenze){
  const k=new DataView((await teil(f,0,26)).buffer),gross=k.getUint16(4)===2,H=k.getUint32(14),W=k.getUint32(18),bits=k.getUint16(22),art=k.getUint16(24),foto={1:1,3:2,4:5}[art],u=async(o,n=4)=>{const v=new DataView((await teil(f,o,n)).buffer);return n===8?Number(v.getBigUint64(0)):v.getUint32(0)},g=gross?8:4;
  if(foto===undefined||![8,16,32].includes(bits)) throw new Error('Ebenen gehen nur bei RGB, CMYK und Graustufen. Wandle die Datei in Photoshop in RGB um.');
  let p=26;p+=4+await u(p);let licht=null;const T={},rl=await u(p),R=await teil(f,p+4,rl),rv=new DataView(R.buffer);for(let o=0;o+12<=rl;){if(rv.getUint32(o)!==0x3842494d) break;const nl=R[o+6]+1,a=o+6+nl+(nl&1),l=rv.getUint32(a);if(rv.getUint16(o+4)===1037) licht=rv.getInt32(a+4);if(rv.getUint16(o+4)===1039) T[34675]=R.slice(a+4,a+4+l);o=a+4+l+(l&1)}p+=4+rl;
  const ganz=await u(p,g),schluss=p+g+ganz;let ort=p+g,lang=ganz?await u(ort,g):0;ort+=g;
  if(ganz&&!lang){ // 16 und 32 Bit liegen in einem eigenen Abschnitt weiter hinten
    ort+=4+await u(ort);while(ort+12<schluss){const b=await teil(f,ort,16),s=ptext(b,0,4);if(s!=='8BIM'&&s!=='8B64'){ort++;if(ort>schluss-12) break;continue}const key=ptext(b,4,4),z=gross&&PLANG.has(key),l=z?Number(new DataView(b.buffer).getBigUint64(8)):new DataView(b.buffer).getUint32(8),a=ort+(z?16:12);if(/^(Lr16|Lr32|Layr)$/.test(key)){ort=a;lang=l;break}ort=a+Math.ceil(l/4)*4}}
  if(!lang) throw new Error('Diese Datei enthält keine einzelnen Ebenen.');
  const verweise=[],kacheln=[],fxbl=[];let bahnen=null,fxmasken=null;{let o=p+g+g+await u(p+g,g);o+=4+await u(o);while(o+12<schluss){const b=await teil(f,o,16),s=ptext(b,0,4);if(s!=='8BIM'&&s!=='8B64'){o++;continue}const key=ptext(b,4,4),z=gross&&PLANG.has(key)||s==='8B64',v=new DataView(b.buffer),l=z?Number(v.getBigUint64(8)):v.getUint32(8),a=o+(z?16:12);if(/^(lnk[23D]|lnkE)$/.test(key)) verweise.push({a,l});if(/^Pat[t23]$/.test(key)) kacheln.push({a,l});if(key==='FEid'||key==='FXid') fxbl.push({a,l});if(key==='Txt2'&&l<4e7) bahnen=pbahnen(await teil(f,a,l));o=a+Math.ceil(l/4)*4}}
  let S;for(let n=Math.min(lang,4e6);;n=Math.min(lang,n*4)){try{S=psaetze(await teil(f,ort,n),gross);break}catch(e){if(!(e instanceof RangeError)||n>=lang) throw e}}
  const L=S.L;let q=ort+S.ende;for(const e of L) for(const c of e.kan){c.ort=q;q+=c.len}
  // Gruppen von oben nach unten auflösen
  const offen=[];for(let i=L.length-1;i>=0;i--){const e=L[i];if(e.teiler===1||e.teiler===2) offen.push(i);else if(e.teiler===3) e.gruppe=offen.pop();else e.eltern=[...offen]}
  const bild=e=>e.r>e.l&&e.b>e.t&&e.kan.some(c=>c.id===0&&c.len>2),summe=L.reduce((s,e)=>s+(bild(e)?(e.r-e.l)*(e.b-e.t):0),0),z=Math.min(1,Math.sqrt(grenze/Math.max(1,summe)),8192/Math.max(W,H)),fl=bits===32,nicht=new Set();
  const kanal=async(c,w,h)=>{const d=await teil(f,c.ort,c.len),komp=d[0]<<8|d[1],zb=w*bits/8;let a;
    if(komp===0) a=d.slice(2,2+zb*h);else if(komp===1){const v=new DataView(d.buffer),s=gross?4:2;let o=2+h*s;a=new Uint8Array(zb*h);for(let y=0;y<h;y++){const l=gross?v.getUint32(2+y*4):v.getUint16(2+y*2);a.set(entpacke(32773,d.subarray(o,o+l),zb),y*zb);o+=l}}else a=await entpacke(8,d.subarray(2),zb*h);
    if(a.length<zb*h){const n=new Uint8Array(zb*h);n.set(a);a=n}return werte(a,bits,fl,false,komp===3?(fl?3:2):1,w,h,1)},voll=fl?1:2**bits-1;
  const leinen=(w,h)=>{const c=new OffscreenCanvas(Math.max(1,w),Math.max(1,h)),x=c.getContext('2d');if(!x) throw new Error('zu wenig Speicher');return [c,x]};
  const masken=new Map(),maske=async i=>{ // alle Masken einer Ebene oder Gruppe als Liste {c,l,t,r,b,grund}
    if(masken.has(i)) return masken.get(i);const e=L[i],aus=[],M=e.maske,c=e.kan.find(c=>c.id===-2);
    if(M&&c&&!M.aus){const w=M.r-M.l,h=M.b-M.t;let t=null;if(w>0&&h>0){const a=await kanal(c,w,h),I=new ImageData(w,h);for(let j=0;j<w*h;j++) I.data[j*4+3]=a[j]/voll*255;let x;[t,x]=leinen(w,h);x.putImageData(I,0,0)}aus.push({c:t,l:M.l,t:M.t,r:M.r,b:M.b,grund:M.grund/255})}
    const vek=e.z.vmsk||e.z.vsms;if(vek&&!e.kan.some(c=>c.id===-3)){const v=new DataView(vek.buffer,vek.byteOffset,vek.byteLength),fl=v.getUint32(4);if(!(fl&4)&&vek.length>=34){const f2=Math.min(1,3000/Math.max(W,H)),[t,x]=leinen(Math.round(W*f2),Math.round(H*f2)),weg0=()=>new Path2D();let weg=weg0(),K=[],zu=false,op=1,voll=false,Z=[];const F=o=>v.getInt32(o)/16777216,los=()=>{if(K.length>1){weg.moveTo(K[0][2],K[0][3]);for(let j=1;j<K.length+(zu?1:0);j++){const a=K[j-1],b=K[j%K.length];weg.bezierCurveTo(a[4],a[5],b[0],b[1],b[2],b[3])}if(zu) weg.closePath();Z.push({weg,op,voll});weg=weg0()}K=[]};
        for(let o=8;o+26<=vek.length;o+=26){const s=v.getUint16(o);if(s===0||s===3){los();zu=s===0;op=v.getInt16(o+4);voll=v.getUint16(o+6)===2}else if([1,2,4,5].includes(s)) K.push([F(o+6)*t.width,F(o+2)*t.height,F(o+14)*t.width,F(o+10)*t.height,F(o+22)*t.width,F(o+18)*t.height])}los();if(Z.slice(1).every(q=>q.op<=0)){for(const q of Z) weg.addPath(q.weg);x.fill(weg,Z.length===1&&Z[0].voll?'nonzero':'evenodd')}else for(const [i,q] of Z.entries()){x.globalCompositeOperation=i?({0:'xor',1:'source-over',2:'destination-out',3:'destination-in'}[q.op]||'xor'):'source-over';x.fill(q.weg,q.voll?'nonzero':'evenodd')}x.globalCompositeOperation='source-over';if(fl&1){x.globalCompositeOperation='source-out';x.fillRect(0,0,t.width,t.height)}aus.push({c:t,l:0,t:0,r:W,b:H,grund:0})}}
    masken.set(i,aus);return aus};
  const png=async c=>(await c.convertToBlob({type:'image/png'})).arrayBuffer();
  if(fxbl.length) fxmasken=await pfiltermasken(f,fxbl,W,H).catch(e=>{console.warn('Filtermasken',e);return null});const drin=verweise.length?await peingebettet(f,verweise):new Map();const muster=kacheln.length?await pmuster(f,kacheln):new Map();postMessage({kopf:{W:Math.round(W*z),H:Math.round(H*z),z,zahl:L.filter(e=>!e.teiler).length}});if(muster.size) postMessage({muster:[...muster].map(([id,m])=>({id,...m}))});let erste=true;
  for(const [i,e] of L.entries()){
    if(e.teiler===3&&e.gruppe!==undefined){const z=L[e.gruppe].z,b=z.artb||z.artd||z.abdd,a=b&&pangaben(b,4),q=a?.artboardRect;if(q&&a.artboardBackgroundType!==3){const c=a.artboardBackgroundType===2?'#000000':a.artboardBackgroundType===4||!a.artboardBackgroundType?phex(a.Clr)||'#ffffff':'#ffffff',w=q.Rght-q.Left,h=q.Btom-q.Top;if(w>0&&h>0) postMessage({ebene:{name:'Fläche von '+L[e.gruppe].name,deck:100,misch:'source-over',gruppe:e.gruppe,art:'vektor',form:'rechteck',fuell:true,rand:0,randfarbe:'#ffffff',farbe:c,x:(q.Left+w/2)/W,y:(q.Top+h/2)/H,gr:w/W,hv:h/w,w:0}})}}
    if(e.teiler) continue;const aussen=e.eltern[0],o={name:e.name,deck:Math.round(e.deck*1000)/10,misch:PMISCH[e.misch],aus:e.aus,schnitt:e.schnitt};
    if(e.wenn) nicht.add('„Mischen, wenn“ bei „'+e.name+'“');
    if(!o.misch){nicht.add('ein Mischmodus bei „'+e.name+'“');o.misch='source-over'}
    for(const j of e.eltern.slice(1)){o.deck*=L[j].deck;o.aus||=L[j].aus}for(const j of e.eltern.slice(1)) if(psdEffekte(L[j].z,W,licht,()=>{})) nicht.add('Ebeneneffekte der Gruppe „'+L[j].name+'“');for(const j of e.eltern.slice(1)) if(!['pass','norm'].includes(L[j].misch)) nicht.add('der Mischmodus der Gruppe „'+L[j].name+'“');
    if(aussen!==undefined) o.gruppe=aussen;const fx=psdEffekte(e.z,W,licht,t=>nicht.add(`${t} („${e.name}“)`));if(fx){o.fx=fx;if(e.z.infx?.[0]) o.fxgruppe=true}if(e.fuellung<100){if(fx) o.fuellung=e.fuellung;else o.deck=Math.round(o.deck*e.fuellung)/100}
    let R=null;const form=pform(e.z),eigene=form&&!(e.maske&&e.kan.some(c=>c.id===-2&&c.len>2));
    if(eigene){Object.assign(o,{art:'vektor',form:'pfad',x:.5,y:.5,gr:1,hv:H/W,w:0,...form,rand:form.rand/W});R=[0,0,W,H]}else
    if(bild(e)){const w=e.r-e.l,h=e.b-e.t,k=id=>e.kan.find(c=>c.id===id&&c.len>2),n=foto===2?3:foto===5?4:1,E=[];for(let c=0;c<n;c++) E.push(k(c)?await kanal(k(c),w,h):null);const A=k(-1)?await kanal(k(-1),w,h):null,I=new ImageData(w,h),d=I.data,px=[0,0,0,0],rgb=[0,0,0],farbe=umrechner(T,foto,bits,fl,4);let dicht=true;
      for(let j=0,t=0;j<w*h;j++,t+=4){for(let c=0;c<n;c++){const s=E[c]?E[c][j]:0;px[c]=foto===5?voll-s:s}farbe(px,rgb);d[t]=rgb[0];d[t+1]=rgb[1];d[t+2]=rgb[2];d[t+3]=A?A[j]/voll*255:255;if(d[t+3]<255) dicht=false}
      let [c,x]=leinen(w,h);x.putImageData(I,0,0);if(z<1){const [c2,x2]=leinen(Math.max(1,Math.round(w*z)),Math.max(1,Math.round(h*z)));x2.imageSmoothingQuality='high';x2.drawImage(c,0,0,c2.width,c2.height);c=c2}
      const M=await maske(i);if(erste&&dicht&&aussen===undefined&&!o.aus&&o.deck===100&&!o.fx&&o.misch==='source-over'&&!M.length&&e.l<=0&&e.t<=0&&e.r>=W&&e.b>=H) o.grund=true;
      Object.assign(o,{art:'bild',bild:await png(c),x:(e.l+w/2)/W,y:(e.t+h/2)/H,gr:w/W});R=[e.l,e.t,w,h];const tx=!o.grund&&psdText(e.z,W,H,R,bahnen);if(tx){tx.anker=[tx.anker[0]/W,tx.anker[1]/H,o.x,o.y,H/W];o.ptext=tx}
      const sm=!o.grund&&psmart(e.z,W,fxmasken,t=>nicht.add(`${t} („${e.name}“), die Ebene bleibt ein Bild`)),dt=sm&&drin.get(sm.id);if(dt){const k=await teil(f,dt.ab,16);if(plesbar(k)) o.smart={id:sm.id,netz:sm.netz,filter:sm.filter,name:dt.name,psd:ptext(k,0,4)==='8BPS',ecken:[0,1,2,3].map(j=>[sm.t[j*2]/W,sm.t[j*2+1]/H]),datei:f.slice(dt.ab,dt.ab+dt.n)}}if(o.grund) Object.assign(o,{l:e.l*z,t:e.t*z,b:w*z,h:h*z})}
    else{const a=peinstellung(e.z);if(!a){for(const k in PNICHT) if(e.z[k]) nicht.add(`${PNICHT[k]} („${e.name}“)`);postMessage({schritt:1});continue}if(a.ungefaehr) nicht.add(`„${e.name}“ wirkt nur ungefähr gleich`);delete a.ungefaehr;Object.assign(o,a);R=[0,0,W,H]}
    erste=false;const M=[];for(const j of [...(eigene?[]:[i]),...e.eltern]) M.push(...await maske(j));
    if(M.length){const s=Math.min(z,4096/Math.max(R[2],R[3])),[c,x]=leinen(Math.round(R[2]*s),Math.round(R[3]*s));x.fillRect(0,0,c.width,c.height);for(const m of M){const [t,y]=leinen(c.width,c.height);y.globalAlpha=m.grund;y.fillRect(0,0,t.width,t.height);y.globalAlpha=1;if(m.c){const r=[(m.l-R[0])*s,(m.t-R[1])*s,(m.r-m.l)*s,(m.b-m.t)*s];y.clearRect(...r);y.imageSmoothingQuality='high';y.drawImage(m.c,...r)}x.globalCompositeOperation='destination-in';x.drawImage(t,0,0)}o.maske=await png(c)}
    postMessage({ebene:o},[o.bild,o.maske].filter(Boolean));
  }
  const gr=L.map((e,i)=>e.teiler===1||e.teiler===2?{i,name:e.name,deck:Math.round(e.deck*1000)/10,aus:e.aus,...(!['pass','norm'].includes(e.misch)&&PMISCH[e.misch]?{misch:PMISCH[e.misch]}:{}),fx:psdEffekte(e.z,W,licht,t=>nicht.add(`${t} („${e.name}“)`))}:null).filter(Boolean);return {nicht:[...nicht],gruppen:gr};
}

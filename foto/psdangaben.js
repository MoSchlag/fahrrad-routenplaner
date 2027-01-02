// Angaben für Photoshop, mit denen Texte, Effekte und Smart Objects dort bearbeitbar bleiben.
// Die Blöcke schreibt ag-psd in eine winzige Hilfsdatei, hier werden sie herausgenommen und an die echten Ebenen gehängt (psd.js).
import {zerlege,ebenenmass,istVoll,umfang} from './ebenen.js';
import {Schreiber} from './psd.js';
import {satz,grundlinien,kachel,istBahn} from './effekte.js';
import {alsCube} from './lut.js';
import {filterDa,hatFilter,schaerfeR,RAUSCHEN} from './filter.js';
import {bahnFuer,grenzenVon,txt2} from './textbahn.js';
import {verzerrt,abbildung,durch} from './formen.js';
const MISCH={'source-over':'normal','soft-light':'soft light','hard-light':'hard light','color-dodge':'color dodge','color-burn':'color burn',lighter:'linear dodge'};
const rgb=f=>({r:parseInt(f.slice(1,3),16),g:parseInt(f.slice(3,5),16),b:parseInt(f.slice(5,7),16)}),px=v=>({units:'Pixels',value:Math.max(0,+v.toFixed(2))});
// PostScript-Namen der mitgelieferten Schriften: [normal, fett, kursiv, fett kursiv]
const SCHRIFT={'system-ui':['HelveticaNeue','HelveticaNeue-Bold','HelveticaNeue-Italic','HelveticaNeue-BoldItalic'],'Helvetica Neue':['HelveticaNeue','HelveticaNeue-Bold','HelveticaNeue-Italic','HelveticaNeue-BoldItalic'],Georgia:['Georgia','Georgia-Bold','Georgia-Italic','Georgia-BoldItalic'],Futura:['Futura-Medium','Futura-Bold','Futura-MediumItalic','Futura-Bold'],'Snell Roundhand':['SnellRoundhand','SnellRoundhand-Bold','SnellRoundhand','SnellRoundhand-Bold'],'American Typewriter':['AmericanTypewriter','AmericanTypewriter-Bold','AmericanTypewriter','AmericanTypewriter-Bold'],Arial:['ArialMT','Arial-BoldMT','Arial-ItalicMT','Arial-BoldItalicMT'],'Times New Roman':['TimesNewRomanPSMT','TimesNewRomanPS-BoldMT','TimesNewRomanPS-ItalicMT','TimesNewRomanPS-BoldItalicMT']};
function psName(e,l){
  const s=l?.schrift||e.schrift||'system-ui',f=!!(l?.fett??e.fett),k=!!(l?.kursiv??e.kursiv),p=l?.ps||e.ps,eng=t=>t.replace(/ /g,'');if(p&&eng(p[1])===eng(s)&&!!p[2]===f&&!!p[3]===k) return p[0];
  return SCHRIFT[s]?.[(f?1:0)+(k?2:0)]||eng(s)+(f||k?'-'+(f?'Bold':'')+(k?'Italic':''):'');
}
// Blöcke aus der Hilfsdatei holen
function bloecke(a,nr=0){
  const b=new Uint8Array(a),v=new DataView(a),t=(o,n)=>String.fromCharCode(...b.subarray(o,o+n)),lauf=(p,ende)=>{const l=[];while(p+12<=ende&&t(p,4)==='8BIM'){const n=v.getUint32(p+8);l.push([t(p+4,4),b.slice(p+12,p+12+n)]);p+=12+n+(n&1)}return l};
  let p=26;p+=4+v.getUint32(p);p+=4+v.getUint32(p);const ende=p+4+v.getUint32(p),info=p+8;let q=info+2+16;q+=2+v.getUint16(q)*6+12;for(;nr;nr--){q+=4+v.getUint32(q)+16;q+=2+v.getUint16(q)*6+12}const ex=q+4+v.getUint32(q);q+=4;q+=4+v.getUint32(q);q+=4+v.getUint32(q);q+=Math.ceil((b[q]+1)/4)*4;const ebene=lauf(q,ex);
  let g=info+v.getUint32(p+4);g+=4+v.getUint32(g);while(g<ende&&t(g,4)!=='8BIM') g++;return {ebene,global:lauf(g,ende)};
}
const stops=l=>({colorStops:l.map(([p,f])=>({color:rgb(f),location:p,midpoint:.5})),opacityStops:l.map(([p,,a=1])=>({opacity:a,location:p,midpoint:.5}))});
const verkruemmt=q=>({style:q.art,value:q.wert||0,perspective:q.h||0,perspectiveOther:q.v||0,rotate:q.hoch?'vertical':'horizontal'});
function effekte(e,B,A,O=[0,0]){ // O: linke obere Ecke der Ebene, dort beginnen Muster
  const F=Object.fromEntries(Object.entries(e.fx||{}).filter(([,f])=>f&&!f.aus)),da={enabled:true,present:true,showInDialog:true},m=f=>MISCH[f.misch]||f.misch||'normal',o=f=>f.deck/100,w={},kurve={name:'Linear',curve:[{x:0,y:0},{x:255,y:255}]};
  // der einfache Schatten von Texten und Formen ist in Photoshop ein Schlagschatten
  if(e.schatten&&!F.schatten){const g=e.art==='text'?e.gr:0;F.schatten={farbe:'#000000',deck:e.art==='text'?60:55,misch:'source-over',winkel:90,abstand:g?g*.03:.005,groesse:g?g*.15:.015,dicht:0}}
  const sch=f=>({...da,blendMode:m(f),color:rgb(f.farbe),opacity:o(f),useGlobalLight:false,angle:Math.round(f.winkel??120),distance:px((f.abstand||0)*B),choke:px(f.dicht||0),size:px(f.groesse*B),noise:0,antialiased:false,contour:kurve});
  if(F.schatten) w.dropShadow=[{...sch(F.schatten),layerConceals:true}];if(F.innen) w.innerShadow=[sch(F.innen)];
  const sn=f=>({...da,blendMode:m(f),color:rgb(f.farbe),opacity:o(f),noise:0,technique:'softer',choke:px(f.dicht||0),size:px(f.groesse*B),antialiased:false,contour:kurve,range:.5,jitter:0});if(F.schein) w.outerGlow=sn(F.schein);if(F.glut) w.innerGlow={...sn(F.glut),source:'edge'};
  if(F.kontur) w.stroke=[F.kontur,...(F.kontur.mehr||[])].map(k=>({...da,position:{aussen:'outside',innen:'inside',mitte:'center'}[k.lage]||'outside',fillType:'color',blendMode:m(k),opacity:o(k),size:px(Math.max(1,k.groesse*B)),color:rgb(k.farbe),overprint:false}));
  if(F.farbe) w.solidFill=[{...da,blendMode:m(F.farbe),opacity:o(F.farbe),color:rgb(F.farbe.farbe)}];
  if(F.verlauf){const f=F.verlauf;w.gradientOverlay=[{...da,blendMode:m(f),opacity:o(f),align:true,scale:1,dither:false,reverse:false,type:f.kreis?'radial':'linear',angle:Math.round(f.winkel??90),offset:{x:0,y:0},gradient:{name:'Verlauf',type:'solid',smoothness:1,...stops(f.stufen||[[0,f.farbe2],[1,f.farbe]])}}]}
  if(F.kante){const f=F.kante;w.bevel={...da,style:'inner bevel',technique:'smooth',direction:'up',strength:1,size:px(f.groesse*B),soften:px(0),angle:Math.round(f.winkel??120),altitude:30,useGlobalLight:false,highlightBlendMode:'screen',highlightColor:rgb(f.farbe),highlightOpacity:o(f),shadowBlendMode:'multiply',shadowColor:rgb(f.farbe2),shadowOpacity:o(f),contour:kurve,antialiasGloss:false,useShape:false,useTexture:false}}
  if(F.glanz){const f=F.glanz;w.satin={...da,blendMode:m(f),color:rgb(f.farbe),opacity:o(f),angle:Math.round(f.winkel??19),distance:px(f.abstand*B),size:px(f.groesse*B),invert:!!f.um,antialiased:true,contour:kurve}}
  if(F.muster){const f=F.muster,M=A.kachel(f,B);if(M) w.patternOverlay={...da,blendMode:m(f),opacity:o(f),pattern:{name:M.name,id:M.id},scale:M.skala,angle:0,align:false,phase:{x:(f.px||0)*B+(f.an==='foto'?0:O[0]),y:(f.py||0)*B+(f.an==='foto'?0:O[1])}}}
  return Object.keys(w).length?{disabled:false,scale:1,...w}:null;
}
function text(x,e,B,H){
  const g=e.gr*B,S=satz(x,e,g),L=grundlinien(x,e,g,S),w=(e.w||0)*Math.PI/180,C=Math.cos(w),N=Math.sin(w),T=e.text.split('\n'),laeufe=e.laeufe||[{n:e.text.length}],runs=[],hart=L.filter(l=>l.hart);
  // Läufe an Absätzen teilen: der Zeilenabstand gehört in Photoshop zu den Buchstaben der Zeile
  let i=0,a=0,rest=laeufe[0]?.n??0;T.forEach((t,z)=>{let n=t.length+1;const ab=z?hart[z].y-L[L.indexOf(hart[z])-1].y:S.Z[0].h;while(n>0){if(!rest){if(i<laeufe.length-1){i++;rest=laeufe[i].n}else rest=1e9}const m=Math.min(n,rest),l=laeufe[i]||{};runs.push({length:m,style:{font:{name:psName(e,l)},fontSize:+(g*(l.g||1)).toFixed(3),autoLeading:false,leading:+(e.breit?g*(l.g||1)*(l.z||e.zeile||1.15):ab).toFixed(3),tracking:Math.round(e.sperr||0),fillColor:rgb(l.farbe||e.farbe||'#ffffff'),fauxBold:false,fauxItalic:false}});n-=m;rest-=m}a++});
  runs.at(-1).length=Math.max(1,runs.at(-1).length-1);
  const X=e.breit?-S.w/2:e.ausricht==='links'?-S.w/2:e.ausricht==='rechts'?S.w/2:0,Y=e.breit?-S.h/2:L[0].y,ob=-S.h/2-Y,box={left:-S.w/2-X,top:ob,right:S.w/2-X,bottom:ob+S.h},b4=q=>Object.fromEntries(Object.entries(q).map(([k,v])=>[k,{units:'Points',value:v}]));
  return {text:e.text,...(e.verb?{warp:verkruemmt(e.verb)}:{}),transform:[C,N,-N,C,e.x*B+X*C-Y*N,e.y*H+X*N+Y*C],antiAlias:'smooth',orientation:'horizontal',gridding:'none',style:{...runs[0].style},styleRuns:runs,paragraphStyle:{justification:e.ausricht==='links'?'left':e.ausricht==='rechts'?'right':'center'},...(e.breit?{shapeType:'box',boxBounds:[0,0,S.w,S.h]}:{shapeType:'point',pointBase:[0,0]}),bounds:b4(box),boundingBox:b4(box),...box};
}
function textAusBild(x,e,B,H){ // noch ungeänderter Text aus Photoshop: gleiche Angaben, mitsamt Verschieben, Drehen und Vergrößern seither
  const {g0,anker:A,...T}=e.ptext,f=e.gr/g0,w=(e.w||0)*Math.PI/180,t=text(x,{...T,x:0,y:0,gr:T.gr*f,w:(T.w||0)+(e.w||0)},B,H),dx=(A[0]-A[2])*B*f,dy=(A[1]-A[3])*H0(A,B,H)*f;t.transform[4]=e.x*B+dx*Math.cos(w)-dy*Math.sin(w);t.transform[5]=e.y*H+dx*Math.sin(w)+dy*Math.cos(w);return t;
}
function textAufBahn(x,e,B,H){ // Photoshop führt Text auf einem Pfad als Textkasten in der Größe der Bahn
  const bahn=bahnFuer(e,B);if(!bahn) return null;const {teile:_,verb:_v,netz:_n,breit:_b,ecken:_e,...p}=e,t=text(x,{...p,text:e.text.replace(/\n/g,' ')},B,H),w=(e.w||0)*Math.PI/180,C=Math.cos(w),N=Math.sin(w),G=grenzenVon(bahn),g=e.gr*B,b4=([left,top,right,bottom])=>Object.fromEntries(Object.entries({left,top,right,bottom}).map(([k,v])=>[k,{units:'Points',value:v}])),weit=[G[0]-g,G[1]-g,G[2]+g,G[3]+g];
  for(const r of [t,...t.styleRuns]){const s=r.style;s.baselineShift=(e.ab||0)/100*s.fontSize}delete t.pointBase;
  return {bahn,t:{...t,transform:[C,N,-N,C,e.x*B,e.y*H],shapeType:'box',boxBounds:G,bounds:b4(weit),boundingBox:b4(weit),left:weit[0],top:weit[1],right:weit[2],bottom:weit[3],textOnPath:{type:'TxTo',direction:'TxCW',mirror:false}}};
}
function smartfilter(f,B){ // Filter der App als Smartfilter von Photoshop
  const w={r:255,g:255,b:255},s={r:0,g:0,b:0},A={weich:()=>['Gaussian Blur...','gaussian blur',{radius:px(f.weich*B)}],laenge:()=>['Motion Blur...','motion blur',{angle:Math.round(f.winkel||0),distance:px(Math.max(1,Math.round(f.laenge*B-1)))}],mosaik:()=>['Mosaic...','mosaic',{cellSize:px(Math.max(2,Math.round(f.mosaik*B)))}],
    scharf:()=>['Unsharp Mask...','unsharp mask',{amount:f.scharf/100,radius:px(Math.max(.1,+schaerfeR(f,B).toFixed(1))),threshold:f.schwelle||0}],kurven:()=>{const L=[['composite','rgb'],['red','r'],['green','g'],['blue','b']].filter(([,k])=>f.kurven[k].some(([x,y])=>x!==y)||f.kurven[k].length>2);return ['Curves...','curves',{presetKind:'custom',adjustments:(L.length?L:[['composite','rgb']]).map(([c,k])=>({channels:[c],curve:f.kurven[k].slice(0,19).map(([x,y])=>({x:Math.round(x),y:Math.round(y)}))}))}]},
    kasten:()=>['Box Blur...','box blur',{radius:px(Math.max(1,Math.round(f.kasten*B)))}],dreh:()=>['Radial Blur...','radial blur',{amount:Math.max(1,Math.min(100,Math.round(f.dreh))),method:'spin',quality:'good'}],hochpass:()=>['High Pass...','high pass',{radius:px(Math.max(.1,+(f.hochpass*B).toFixed(1)))}],praeg:()=>['Emboss...','emboss',{angle:Math.round(f.praegwinkel??135),height:Math.max(1,Math.min(100,Math.round(f.praeg*B))),amount:Math.round(f.praegkraft??100)}],rausch:()=>['Add Noise...','add noise',{amount:f.rausch/100*RAUSCHEN,distribution:'gaussian',monochromatic:!f.bunt,randomSeed:1}]};
  return {enabled:!f.aus,validAtPosition:true,maskEnabled:true,maskLinked:false,maskExtendWithWhite:true,list:(f.folge||['kurven','weich','kasten','laenge','dreh','mosaik','scharf','hochpass','praeg','rausch']).filter(k=>k==='kurven'?f.kurven:f[k]>0).map(k=>{const [name,type,filter]=A[k]();const a=f.art?.[k]||{};return {name,opacity:(a.deck??100)/100,blendMode:MISCH[a.misch]||a.misch||'normal',enabled:true,hasOptions:true,foregroundColor:s,backgroundColor:w,type,filter}})};
}
const H0=(A,B,H)=>A[4]?A[4]*B:H;
const png=async(c)=>new Uint8Array(await(await new Promise(r=>c.toBlob(r,'image/png'))).arrayBuffer());
const nurKrumm=e=>!e.teile&&e.art==='text'&&!!e.verb&&!e.ecken&&!e.netz; // das kann ein Photoshop-Text selbst
function packbits(z){const a=new Uint8Array(z.length+(z.length>>6)+8);let n=0,i=0;const w=z.length;while(i<w){let r=1;while(i+r<w&&r<128&&z[i+r]===z[i]) r++;if(r>2){a[n++]=257-r;a[n++]=z[i];i+=r;continue}const s=i;while(i<w&&i-s<128&&!(i+2<w&&z[i]===z[i+1]&&z[i]===z[i+2])) i++;a[n++]=i-s-1;for(let j=s;j<i;j++) a[n++]=z[j]}return a.slice(0,n)}
export class Angaben{
  // holeDatei(id): ursprüngliche Bytes eines eingefügten Bilds
  static async neu(s,bilder,holeDatei,bahnen=true){const {writePsd}=await import('./vendor/agpsd/agpsd.js');return Object.assign(new Angaben(),{writePsd,s,bilder,holeDatei,dateien:new Map(),muster:new Map(),texte:[],ungefiltert:[],tiefe:0,bahnen})}
  kachel(f,B){ // Muster in der Größe dieser Datei ablegen
    const q=kachel(f,this.bilder);if(!q) return null;const w=f.kachel*B,z=Math.min(1,2000/w),W=Math.max(1,Math.round(w*z)),H=Math.max(1,Math.round(w*z*q.height/q.width)),k=(f.bild||f.art+f.farbe)+W;let M=this.muster.get(k);if(!M){const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(q,0,0,W,H);this.muster.set(k,M={id:crypto.randomUUID(),name:'Muster '+(this.muster.size+1),x:0,y:0,bounds:{x:0,y:0,w:W,h:H},data:new Uint8Array(x.getImageData(0,0,W,H).data.buffer)})}return {...M,skala:+(1/z).toFixed(4)}}
  hilfsdatei(ebene,mehr={}){return bloecke(this.writePsd({width:1,height:1,children:[{name:'x',...ebene}],...mehr},{invalidateTextLayers:false,generateThumbnail:false}))}
  gruppe(e,B){return bloecke(this.writePsd({width:1,height:1,children:[{name:'x',opened:true,children:[],effects:effekte(e,B,this)}]},{generateThumbnail:false}),1).ebene.filter(([k])=>/^(lfxs|lfx2|lmfx)$/.test(k))}
  schritt(q){ // ein Schritt aus alsSchritte() als Einstellungsebene
    if(q.matrix) return this.mixer(q.matrix);
    if(q.selektiv){const N=['reds','yellows','greens','cyans','blues','magentas','whites','neutrals','blacks'];return this.hilfsdatei({adjustment:{type:'selective color',mode:q.selektiv.abs?'absolute':'relative',...Object.fromEntries(N.map((n,i)=>{const [c,m,y,k]=q.selektiv.l[i].map(Math.round);return [n,{c,m,y,k}]}))}}).ebene.filter(([k])=>k==='selc')}
    const b=this.bilder.get(q.lut.bild);if(!b) return [];const name=(q.lut.name||'Farb-Lookup').replace(/\.\w+$/,'')+'.cube';return this.hilfsdatei({adjustment:{type:'color lookup',lookupType:'3dlut',name,dither:true,lutFormat:'cube',dataOrder:'rgb',tableOrder:'bgr',lut3DFileData:new TextEncoder().encode(alsCube(b,q.lut.name)),lut3DFileName:name}}).ebene.filter(([k])=>k==='clrL');
  }
  mixer(M){const z=v=>Math.max(-200,Math.min(200,Math.round(v*100))),k=i=>({red:z(M[i*3]),green:z(M[i*3+1]),blue:z(M[i*3+2]),constant:z(M[9+i])});return this.hilfsdatei({adjustment:{type:'channel mixer',monochrome:false,red:k(0),green:k(1),blue:k(2)}}).ebene.filter(([k])=>k==='mixr')}
  alsSmart(e){const f=filterDa(e);return (e.art==='bild'&&!e.rahmen&&(f||!!e.smart||verzerrt(e))||/^(text|vektor)$/.test(e.art)&&!(e.art==='text'&&e.teile)&&(f||verzerrt(e)&&!nurKrumm(e)))&&this.tiefe<4}
  // Zu jedem Smartfilter legt Photoshop das ungefilterte Bild und eine weiße Filtermaske ab
  merkeUngefiltert(c,e){
    if(!this.placed) return;const {width:w,height:h}=c,d=c.getContext('2d').getImageData(0,0,w,h).data,u=(...l)=>{const a=new Uint8Array(l.length*4),v=new DataView(a.buffer);l.forEach((x,i)=>v.setUint32(i*4,x));return a},
      kanal=k=>{const len=new DataView(new ArrayBuffer(h*4)),T=[];for(let y=0;y<h;y++){const z=new Uint8Array(w);if(k<0) z.fill(255);else for(let x=0,i=y*w*4+k;x<w;x++,i+=4) z[x]=d[i];const p=packbits(z);len.setUint32(y*4,p.length);T.push(p)}const D=[new Uint8Array(len.buffer),...T],n=D.reduce((s,a)=>s+a.length,0)+2;return [u(0,n),new Uint8Array([0,1]),...D]};
    const fm=e.filter.maske&&this.bilder.get(e.filter.maske.bild),maske=()=>{if(!fm) return kanal(-1);const q=document.createElement('canvas');q.width=w;q.height=h;const x=q.getContext('2d');x.drawImage(fm,0,0,w,h);d.set(x.getImageData(0,0,w,h).data);q.width=1;return kanal(3)};
    const K=[0,1,2].flatMap(k=>[u(1),...kanal(k)]);for(let i=3;i<25;i++) K.push(u(0));K.push(u(1),...kanal(3));const innen=[u(0,0,h,w,8,24),...K],n=innen.reduce((s,a)=>s+a.length,0),id=Uint8Array.from(this.placed,z=>z.charCodeAt(0)),satz=[new Uint8Array([id.length]),id,u(1),u(0,n),...innen,new Uint8Array([1]),u(0,0,h,w),...maske()],g=satz.reduce((s,a)=>s+a.length,0);
    this.ungefiltert.push(new Blob([u(0,g),...satz,new Uint8Array((4-g%4)%4)]));this.placed=null;
  }
  async inhalt(e,x,bb,hh){ // eingebettete Datei: das Originalbild, sonst eine eigene Photoshop-Datei mit den Ebenen des Smart Objects
    const eigen=/^(text|vektor)$/.test(e.art),k=eigen?'t'+JSON.stringify([e.text,e.form,e.teile,e.gr,e.farbe,e.netz,e.verb,e.x,e.y]):e.smart||'b'+e.id;if(this.dateien.has(k)) return this.dateien.get(k);let S=e.smart?this.s.smart?.[e.smart]:null;if(eigen){const [b,h]=ebenenmass(x,e,this.bilder,bb,hh),q={...e,x:.5,y:.5,w:0,gr:e.gr*bb/b,deck:100};for(const k of ['netz','ecken','verb','fx','fuellung','maske','misch','in','schnitt','hinter','aus','filter','schatten']) delete q[k];if(q.rand) q.rand*=bb/b;S={name:e.art==='text'?e.text.split('\n')[0].slice(0,40):e.name||'Form',W:Math.round(b),H:Math.round(h),ebenen:[q]}}const nur=S?S.ebenen.length===1&&S.ebenen[0]:e;let d=null,W,H,name=(S?.name||e.name||'Inhalt').replace(/[\\/:]/g,' ');
    const glatt=!S||nur&&nur.art==='bild'&&nur.id&&nur.x===.5&&nur.y===.5&&nur.gr===1&&!nur.w&&(nur.deck??100)===100&&!nur.misch&&!nur.maske&&!nur.rahmen&&!nur.spiegel&&!nur.fx&&!nur.aus&&!verzerrt(nur),b=glatt&&this.bilder.get(nur.id);
    if(b){W=b.width;H=b.height;const a=await this.holeDatei(nur.id);d=a&&new Uint8Array(a);const art=d&&(d[0]===0x89&&d[1]===0x50?'.png':d[0]===0xff&&d[1]===0xd8?'.jpg':'');if(!art){const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(b,0,0);d=await png(c);c.width=1;name=name.replace(/\.\w{2,5}$/,'')+'.png'}else name=name.replace(/\.\w{2,5}$/,'')+art}
    else if(S){const z=Math.min(1,4096/Math.max(S.W,S.H));W=Math.max(1,Math.round(S.W*z));H=Math.max(1,Math.round(S.H*z));const c=document.createElement('canvas');c.width=W;c.height=H;const P=new Schreiber(W,H),A=Object.assign(new Angaben(),this,{dateien:new Map(),muster:new Map(),texte:[],ungefiltert:[],tiefe:this.tiefe+1});name=name.replace(/\.\w{2,5}$/,'')+'.psb';await zerlege(c.getContext('2d'),{ebenen:S.ebenen,smart:this.s.smart},this.bilder,W,H,null,o=>P.dazu(o),A);d=new Uint8Array(await P.fertig(c,name,{klar:true,anhang:[...A.anhang(),...await A.filterblock()]}).arrayBuffer());c.width=c.height=1}
    else return null;const r={id:crypto.randomUUID(),name,W,H,d};this.dateien.set(k,r);return r;
  }
  // alle Zusatzblöcke einer Ebene; B,H: Größe der Datei in Pixeln
  async fuer(x,e,B,H){
    this.placed=null;if(hatFilter(e)&&!this.alsSmart(e)){const fx=effekte(e,B,this),l=fx?this.hilfsdatei({effects:fx}).ebene.filter(([k])=>k==='lfx2'||k==='lmfx'):[];if((e.fuellung??100)<100) l.push(['iOpa',new Uint8Array([Math.round(e.fuellung*2.55),0,0,0])]);return l} // mit Filter als fertiges Bild
    const sf=filterDa(e)&&this.alsSmart(e);
    const q={},U=e.fx?.muster?umfang(x,e,this.bilder,B,H):null,fx=effekte(e,B,this,U?[U.l,U.o]:undefined);if(fx) q.effects=fx;let T=null;if(!sf&&this.bahnen&&!verzerrt(e)){if(istBahn(e)&&e.text.trim()) T=textAufBahn(x,e,B,H);else if(e.ptext?.teile&&!e.spiegel&&!e.rahmen&&!e.maske){const {g0,anker:_a,...p}=e.ptext,f=e.gr/g0;T=textAufBahn(x,{art:'text',...p,x:e.x,y:e.y,gr:p.gr*f,bw:p.bw*f,w:(p.w||0)+(e.w||0)},B,H)}}
    const text_=T?T.t:sf||istBahn(e)||e.ptext?.teile?null:e.art==='text'&&(!verzerrt(e)||nurKrumm(e))&&e.text.trim()?text(x,e,B,H):e.ptext?.anker&&!verzerrt(e)&&!e.spiegel&&!e.rahmen&&!e.maske?textAusBild(x,e,B,H):null;if(text_){text_.index=this.texte.length;this.texte.push({t:text_,bahn:T?.bahn});q.text=text_}
    else if(this.alsSmart(e)){const D=await this.inhalt(e,x,B,H);if(D){const [b,h]=ebenenmass(x,e,this.bilder,B,H),w=(e.w||0)*Math.PI/180,M=e.ecken&&abbildung(e.ecken),P=(u,v)=>{if(e.spiegel) u=1-u;const [a,c]=M?durch(M,u,v):[u,v],X=(a-.5)*b,Y=(c-.5)*h;return [e.x*B+X*Math.cos(w)-Y*Math.sin(w),e.y*H+X*Math.sin(w)+Y*Math.cos(w)]};
      const N=e.netz&&[...Array(16).keys()].map(i=>{const [u,v]=e.netz[e.spiegel?(i&12)+3-(i&3):i];return {x:(e.spiegel?1-u:u)*D.W,y:v*D.H}}),bounds={top:px(0),left:px(0),bottom:px(D.H),right:px(D.W)};
      const placed=crypto.randomUUID();if(sf) this.placed=placed;q.placedLayer={id:D.id,placed,...(sf?{filter:smartfilter(e.filter,B)}:{}),type:'raster',transform:[P(0,0),P(1,0),P(1,1),P(0,1)].flat(),width:D.W,height:D.H,warp:{style:N?'custom':'none',value:0,perspective:0,perspectiveOther:0,rotate:'horizontal',...(e.verb?verkruemmt(e.verb):{}),bounds,uOrder:4,vOrder:4,...(N?{customEnvelopeWarp:{meshPoints:N}}:{})}}}}
    if(e.art==='vektor'&&!sf&&!verzerrt(e)&&(e.rand||!e.fuell)) q.vectorStroke={strokeEnabled:!!e.rand,fillEnabled:!!e.fuell,lineWidth:px((e.rand||0)*B),lineDashOffset:px(0),miterLimit:100,lineCapType:'round',lineJoinType:e.form==='rechteck'&&!e.rund?'miter':'round',lineAlignment:'center',scaleLock:false,strokeAdjust:false,lineDashSet:[],blendMode:'normal',opacity:1,content:{type:'color',color:rgb(e.randfarbe||'#ffffff')},resolution:72};
    if(e.art==='flaeche'){const r=(-(e.winkel??90)%360+540)%360-180,l=e.stufen||[[0,e.farbe],[1,e.durchsichtig?e.farbe:e.farbe2,e.durchsichtig?0:1]];const M=e.verlauf==='muster'&&this.kachel(e.muster,B);q.vectorFill=M?{type:'pattern',name:M.name,id:M.id,scale:M.skala,angle:0,align:true,linked:true,phase:{x:0,y:0}}:e.verlauf?{type:'solid',name:'Verlauf',smoothness:1,...stops(l),style:e.verlauf==='kreis'?'radial':'linear',angle:e.verlauf==='kreis'?0:r,scale:1,align:false,dither:false,reverse:false}:{type:'color',color:rgb(e.farbe)}}
    const l=Object.keys(q).length?this.hilfsdatei(q).ebene.filter(([k])=>/^(TySh|lfx2|lmfx|PlLd|SoLd|vstk|vscg|SoCo|GdFl|PtFl)$/.test(k)):[];if((e.fuellung??100)<100) l.push(['iOpa',new Uint8Array([Math.round(e.fuellung*2.55),0,0,0])]);return l;
  }
  async filterblock(){if(!this.ungefiltert.length) return [];const b=new Uint8Array(await new Blob([new Uint8Array([0,0,0,3]),...this.ungefiltert]).arrayBuffer());return [['FEid',b]]}
  anhang(){const m=this.muster.size?this.hilfsdatei(null,{patterns:[...this.muster.values()]}).global.filter(([k])=>k==='Patt'):[];return [...m,...this.texte.some(t=>t.bahn)?[['Txt2',txt2(this.texte)]]:[],...this.dateien.size?this.hilfsdatei(null,{linkedFiles:[...this.dateien.values()].map(d=>({id:d.id,name:d.name,type:/\.png$/.test(d.name)?'png ':/\.jpg$/.test(d.name)?'JPEG':'8BPB',data:d.d}))}).global.filter(([k])=>k==='lnk2'):[]]}
}

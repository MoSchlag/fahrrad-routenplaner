// Lightroom-/Camera-Raw-Einstellungen (XMP) lesen und schreiben.
// Die Regler heißen intern genau wie in Lightroom, deshalb ist keine Umrechnung nötig.
const CRS='http://ns.adobe.com/camera-raw-settings/1.0/', XMP='http://ns.adobe.com/xap/1.0/',
  DC='http://purl.org/dc/elements/1.1/', TIFF='http://ns.adobe.com/tiff/1.0/', EXIF='http://ns.adobe.com/exif/1.0/',
  RDF='http://www.w3.org/1999/02/22-rdf-syntax-ns#', FW='https://moschlag.github.io/fotowerkstatt/1.0/';
const PREFIX={[CRS]:'crs',[XMP]:'xmp',[DC]:'dc',[TIFF]:'tiff',[RDF]:'rdf',[FW]:'fw'};

export const FARBEN=['Red','Orange','Yellow','Green','Aqua','Blue','Purple','Magenta'];
export const ZAHLEN={ // Name: Ausgangswert
  Exposure2012:0,Contrast2012:0,Highlights2012:0,Shadows2012:0,Whites2012:0,Blacks2012:0,
  Texture:0,Clarity2012:0,Dehaze:0,Vibrance:0,Saturation:0,IncrementalTemperature:0,IncrementalTint:0,
  ParametricShadows:0,ParametricDarks:0,ParametricLights:0,ParametricHighlights:0,
  ParametricShadowSplit:25,ParametricMidtoneSplit:50,ParametricHighlightSplit:75,
  Sharpness:0,SharpenRadius:1,LuminanceSmoothing:0,ColorNoiseReduction:0,
  PostCropVignetteAmount:0,PostCropVignetteMidpoint:50,PostCropVignetteFeather:50,GrainAmount:0,GrainSize:25,
  SplitToningShadowHue:0,SplitToningShadowSaturation:0,SplitToningHighlightHue:0,SplitToningHighlightSaturation:0,SplitToningBalance:0,
  ColorGradeMidtoneHue:0,ColorGradeMidtoneSat:0,ColorGradeShadowLum:0,ColorGradeMidtoneLum:0,ColorGradeHighlightLum:0,
};
for(const f of FARBEN){ZAHLEN['HueAdjustment'+f]=0;ZAHLEN['SaturationAdjustment'+f]=0;ZAHLEN['LuminanceAdjustment'+f]=0;ZAHLEN['GrayMixer'+f]=0}
const KURVEN={ToneCurvePV2012:'rgb',ToneCurvePV2012Red:'r',ToneCurvePV2012Green:'g',ToneCurvePV2012Blue:'b'};
const LINEAR=()=>[[0,0],[255,255]];
// alles, was zum Reiter „Allerlei“ gehört
export const WIRKUNG=['effekt','puzzle','marke','karte','streifen','plakat','zeitung','zeichnung','steckbrief','comic','kugel','magazin','sammel','gemaelde','kalender','platte','fenster'];
export const neu=()=>({...ZAHLEN,Temperature:null,Tint:null,ConvertToGrayscale:false,
  kurven:{rgb:LINEAR(),r:LINEAR(),g:LINEAR(),b:LINEAR()},crop:null,form:null,objektiv:null,motiv:null,rahmen:null,alter:null,gesicht:null,ruht:null,...Object.fromEntries(WIRKUNG.map(k=>[k,null])),masken:[],entfernt:[],flecken:[],ebenen:[],smart:null});
export const MASKENREGLER={Exposure2012:4,Contrast2012:100,Highlights2012:100,Shadows2012:100,Temperature:100,Tint:100,Saturation:100,Texture:100,Clarity2012:100,Dehaze:100};

export const MAXSTELLEN=48; // Retuschestellen je Foto, siehe Shader in entwickeln.js
const zahl=v=>{const n=parseFloat(v);return Number.isFinite(n)?n:null};
// Ein Wert kann als Attribut oder als eigenes Element geschrieben sein.
function wert(d,ns,name){
  if(d.hasAttributeNS(ns,name)) return d.getAttributeNS(ns,name);
  const e=[...d.children].find(c=>c.namespaceURI===ns&&c.localName===name);
  return e?e.textContent.trim():null;
}
const kind=(d,ns,name)=>[...d.children].find(c=>c.namespaceURI===ns&&c.localName===name);
const eintraege=e=>e?[...e.getElementsByTagNameNS(RDF,'li')].filter(l=>l.parentNode.parentNode===e):[];
// <li><Description …/></li> und <li …/> kommen beide vor
const inhalt=li=>kind(li,RDF,'Description')||li;
function dokument(text){
  const a=text.indexOf('<x:xmpmeta'), r=text.indexOf('<rdf:RDF'); const s=a>=0?a:r; if(s<0) return null;
  const ende=a>=0?'</x:xmpmeta>':'</rdf:RDF>', z=text.lastIndexOf(ende); if(z<0) return null;
  const doc=new DOMParser().parseFromString(text.slice(s,z+ende.length),'application/xml');
  return doc.getElementsByTagName('parsererror').length?null:doc;
}
const beschreibungen=doc=>{const r=doc.getElementsByTagNameNS(RDF,'RDF')[0];return r?[...r.children].filter(c=>c.localName==='Description'):[]};

export function lies(text){
  const doc=dokument(text); if(!doc) return null;
  const ds=beschreibungen(doc), hole=(ns,n)=>{for(const d of ds){const v=wert(d,ns,n);if(v!==null&&v!=='') return v}return null};
  const knoten=(ns,n)=>{for(const d of ds){const k=kind(d,ns,n);if(k) return k}};
  const s=neu(), fehlt=[]; let hat=false;
  for(const k in ZAHLEN){const v=zahl(hole(CRS,k)); if(v!==null){s[k]=v; if(v!==ZAHLEN[k]) hat=true}}
  // Bilder aus alten Lightroom-Versionen (Prozess 2003/2010)
  if(hole(CRS,'Exposure2012')===null){
    const alt={Exposure:'Exposure2012',Clarity:'Clarity2012'};
    for(const k in alt){const v=zahl(hole(CRS,k)); if(v){s[alt[k]]=v;hat=true;if(!fehlt.includes('alter Lightroom-Prozess')) fehlt.push('alter Lightroom-Prozess')}}
  }
  const wb=hole(CRS,'WhiteBalance');
  if(wb&&wb!=='As Shot'){const t=zahl(hole(CRS,'Temperature')), n=zahl(hole(CRS,'Tint')); if(t>=1500){s.Temperature=t;s.Tint=n||0;hat=true}}
  const grau=/^true$/i.test(hole(CRS,'ConvertToGrayscale')||'')||/Monochrome|B&W/i.test(hole(CRS,'Treatment')||'');
  if(grau){s.ConvertToGrayscale=true;hat=true}
  for(const k in KURVEN){
    const p=eintraege(knoten(CRS,k)).map(l=>l.textContent.split(',').map(Number)).filter(x=>x.length===2&&x.every(Number.isFinite));
    if(p.length>1){s.kurven[KURVEN[k]]=p; if(p.some(q=>q[0]!==q[1])) hat=true}
  }
  if(/^true$/i.test(hole(CRS,'HasCrop')||'')){
    const [l,t,r,b]=['CropLeft','CropTop','CropRight','CropBottom'].map(k=>zahl(hole(CRS,k)));
    if([l,t,r,b].every(v=>v!==null)&&r>l&&b>t){s.crop={l,t,r,b,w:zahl(hole(CRS,'CropAngle'))||0};hat=true}
  }
  // eigene Angaben dieser App (gehen vor)
  let eigen=null; try{eigen=JSON.parse(hole(FW,'Arbeit')||'null')}catch{}
  if(eigen){s.flecken=eigen.flecken||[];s.entfernt=eigen.entfernt||[];s.ebenen=eigen.ebenen||[];s.form=eigen.form||null;s.objektiv=eigen.objektiv||null;s.motiv=eigen.motiv||null;s.rahmen=eigen.rahmen||null;for(const k of ['alter','gesicht','ruht',...WIRKUNG]) s[k]=eigen[k]||null;hat=true;
    // wurde inzwischen in Lightroom etwas eingestellt, gilt das
    const V=eigen.verwahrt,R=s.ruht;if(V&&R){const n=neu(),q={...R},licht=LICHT().some(k=>JSON.stringify(s[k])!==JSON.stringify(n[k]));if(R.licht){if(licht) delete q.licht;else for(const k of LICHT()) if(k in V) s[k]=V[k]}if(R.crop){if(s.crop) delete q.crop;else s.crop=V.crop||null}s.ruht=Object.keys(q).length?q:null}}
  if(eigen?.masken) s.masken=eigen.masken; else masken(knoten,s,fehlt);
  if(s.masken.length) hat=true;
  if(!eigen){retusche(knoten,s,fehlt);if(s.flecken.length) hat=true}
  const profil=hole(CRS,'LensProfileEnable'); if(profil==='1') fehlt.push('Objektivprofil (unter „Details“ nachholen)');
  if(['PerspectiveUpright','PerspectiveVertical','PerspectiveHorizontal','PerspectiveRotate'].some(k=>zahl(hole(CRS,k)))) fehlt.push('Perspektivkorrektur');
  const look=knoten(CRS,'Look'); if(look){const li=kind(look,RDF,'Description')||look;const n=wert(li,CRS,'Name'); if(n&&!/^Adobe /.test(n)) fehlt.push('Profil „'+n+'“')}
  const stern=zahl(hole(XMP,'Rating')), o=zahl(hole(TIFF,'Orientation'));
  const bag=knoten(DC,'subject');
  // In fertig exportierten JPEG stehen die Einstellungen nur noch zur Erinnerung, im Bild sind sie schon enthalten
  const schon=!eigen&&/^true$/i.test(hole(CRS,'AlreadyApplied')||'')?s:null,aus={settings:s,hat,fehlt,sterne:stern===null?null:Math.max(-1,Math.min(5,stern)),farbe:hole(XMP,'Label')||'',
    woerter:bag?[...bag.getElementsByTagNameNS(RDF,'li')].map(l=>l.textContent.trim()).filter(Boolean):[],
    drehung:o,datum:hole(EXIF,'DateTimeOriginal')||hole(XMP,'CreateDate')||null};
  return schon?{...aus,settings:neu(),hat:false,fehlt:[],schon}:aus;
}

// Masken aus Lightroom übernehmen, auch gemalte und zusammengesetzte; KI-Masken werden als fehlend gemeldet.
function masken(knoten,s,fehlt){
  const melde=t=>{if(!fehlt.includes(t)) fehlt.push(t)};
  const gruppen=[];
  for(const n of ['MaskGroupBasedCorrections','GradientBasedCorrections','CircularGradientBasedCorrections']){
    gruppen.push(...eintraege(knoten(CRS,n)).map(inhalt)); if(gruppen.length&&n==='MaskGroupBasedCorrections') break;
  }
  if(!eintraege(knoten(CRS,'MaskGroupBasedCorrections')).length) gruppen.push(...eintraege(knoten(CRS,'PaintBasedCorrections')).map(inhalt));
  for(const g of gruppen){
    if(/^false$/i.test(wert(g,CRS,'CorrectionActive')||'')) continue;
    const menge=zahl(wert(g,CRS,'CorrectionAmount'))??1,werte={};for(const k in MASKENREGLER){const v=zahl(wert(g,CRS,'Local'+k));if(v) werte[k]=v*MASKENREGLER[k]*menge}
    if(!Object.keys(werte).length) continue;
    const teile=[],gn=wert(g,CRS,'CorrectionName')||'';let fehler='';for(const m of eintraege(kind(g,CRS,'CorrectionMasks')).map(inhalt)){const t=maskenteil(m,gn);if(typeof t==='string') fehler=t;else if(t) teile.push(t)}
    // fehlt ein Teil, wäre die Fläche falsch; dann lieber die ganze Maske weglassen und es sagen
    if(fehler){melde(fehler);continue}if(!teile.length) continue;const name=wert(g,CRS,'CorrectionName')||'',{modus,...eins}=teile[0];
    const offen=l=>l.some(t=>t.suche||t.teile&&offen(t.teile)),ki=offen(teile);if(ki) melde('KI-Masken (unter „Masken“ neu suchen)');
    s.masken.push({...(teile.length===1?{...eins,name:name||eins.name}:{art:'gruppe',name:name||'Zusammengesetzt',teile}),werte,...(ki?{aus:true}:{})});
  }
}
// Pinseltupfer: „d x y“ setzt einen Punkt, „r“ ändert den Radius
function tupfer(m,weg){
  const r0=zahl(wert(m,CRS,'Radius'))||.02,weich=Math.max(0,Math.min(1,1-(zahl(wert(m,CRS,'CenterWeight'))??0))),L=[];let r=r0,z=null;
  for(const l of eintraege(kind(m,CRS,'Dabs'))){const [k,a,b]=l.textContent.trim().split(/\s+/),x=parseFloat(a),y=parseFloat(b);if(k==='r'&&x>0){r=x;z=null}else if(k==='d'&&Number.isFinite(y)){const v=z?.p.at(-1);if(!z||Math.hypot(v[0]-x,v[1]-y)>r*3.2) L.push(z={r,lang:true,weich,weg,p:[]});z.p.push([x,y])}}
  return L;
}
function maskenteil(m,gn=''){ // ein Baustein einer Maske; Text = was fehlt
  const was=wert(m,CRS,'What')||'',z=k=>zahl(wert(m,CRS,k))??0,inv=/^true$/i.test(wert(m,CRS,'MaskInverted')||''),modus=z('MaskBlendMode')===1?'schnitt':'dazu',name=wert(m,CRS,'MaskName')||'';if(/^false$/i.test(wert(m,CRS,'MaskActive')||'')) return null;
  if(was==='Mask/Gradient') return {art:'linear',name:name||'Verlauf',um:inv,x0:z('ZeroX'),y0:z('ZeroY'),x1:z('FullX'),y1:z('FullY'),modus};
  // Flipped=true bedeutet: Wirkung innen
  if(was==='Mask/CircularGradient') return {art:'radial',name:name||'Ellipse',um:inv!==!/^true$/i.test(wert(m,CRS,'Flipped')||''),x:(z('Left')+z('Right'))/2,y:(z('Top')+z('Bottom'))/2,rx:Math.abs(z('Right')-z('Left'))/2,ry:Math.abs(z('Bottom')-z('Top'))/2,w:z('Angle'),weich:z('Feather')/100||.5,modus};
  if(was==='Mask/Paint'){const v=zahl(wert(m,CRS,'MaskValue')),l=tupfer(m,v!==null&&v<=0);return l.length?{art:'pinsel',name:name||'Pinsel',um:inv,striche:l,modus}:null}
  const innen=eintraege(kind(m,CRS,'Masks')).map(inhalt);if(innen.length){const t=innen.map(x=>maskenteil(x,gn)),f=t.find(x=>typeof x==='string');if(f) return f;const l=t.filter(Boolean);return l.length?{art:'gruppe',name:name||'Zusammengesetzt',um:inv,teile:l,modus}:null}
  if(/Image/.test(was)){ // nur Art und Name stehen in der Datei; die Fläche sucht die App auf Wunsch neu
    const n=name||gn,suche=/himmel|sky|ciel|cielo/i.test(n)?'himmel':/hintergrund|background|arri[eè]re/i.test(n)?'hintergrund':/motiv|subject|sujet|sogg/i.test(n)?'motiv':null;return suche?{art:'ki',name:name||'KI-Maske',um:inv,suche,modus}:'KI-Masken'}
  return 'einzelne Masken';
}
// Bereichsreparatur: Kreise direkt, gepinselte Stellen als Reihe von Kreisen
function retusche(knoten,s,fehlt){
  const melde=t=>{if(!fehlt.includes(t)) fehlt.push(t)},rund=v=>+v.toFixed(5),F=[],dazu=(x,y,r,qx,qy,o)=>F.push({x:rund(x),y:rund(y),r:rund(r),qx:rund(qx),qy:rund(qy),weich:o.weich,deck:o.deck,art:o.art,lang:true});
  const neu=eintraege(knoten(CRS,'RetouchAreas')).map(inhalt);
  for(const a of neu){const art=(wert(a,CRS,'SpotType')||'heal').toLowerCase();if(!/heal|clone/.test(art)){melde('Entfernen mit KI');continue}const qx=zahl(wert(a,CRS,'SourceX')),qy=zahl(wert(a,CRS,'OffsetY')),o={art:/clone/.test(art)?'kopie':'reparatur',deck:zahl(wert(a,CRS,'Opacity'))??1,weich:zahl(wert(a,CRS,'Feather'))??.5};if(qx===null||qy===null){melde('einzelne Reparaturstellen');continue}
    for(const m of eintraege(kind(a,CRS,'Masks')).map(inhalt)){if(wert(m,CRS,'What')==='Mask/Paint'){const L=tupfer(m,false),p0=L[0]?.p[0];for(const z of L){let v=null;for(const p of z.p) if(!v||Math.hypot(p[0]-v[0],p[1]-v[1])>z.r*.9){dazu(p[0],p[1],z.r,qx+p[0]-p0[0],qy+p[1]-p0[1],o);v=p}}}
      else{const x=zahl(wert(m,CRS,'X')),y=zahl(wert(m,CRS,'Y')),r=zahl(wert(m,CRS,'SizeX'));x===null||!r?melde('einzelne Reparaturstellen'):dazu(x,y,r,qx,qy,o)}}}
  if(!neu.length) for(const l of eintraege(knoten(CRS,'RetouchInfo'))){const w=Object.fromEntries(l.textContent.split(',').map(t=>t.split('=').map(x=>x.trim()))),[x,y,r,qx,qy]=['centerX','centerY','radius','sourceX','sourceY'].map(k=>parseFloat(w[k]));if([x,y,r,qx,qy].every(Number.isFinite)) dazu(x,y,r,qx,qy,{art:w.spotType==='clone'?'kopie':'reparatur',deck:1,weich:.5})}
  if(F.length>MAXSTELLEN) melde(`${F.length-MAXSTELLEN} weitere Reparaturstellen`);s.flecken=F.slice(0,MAXSTELLEN);
}

const LEER=`<x:xmpmeta xmlns:x="adobe:ns:meta/" x:xmptk="Fotowerkstatt"><rdf:RDF xmlns:rdf="${RDF}"><rdf:Description rdf:about="" xmlns:crs="${CRS}" xmlns:xmp="${XMP}" xmlns:dc="${DC}" xmlns:tiff="${TIFF}"/></rdf:RDF></x:xmpmeta>`;
const vz=(v,k)=>k==='Exposure2012'?(v>0?'+':'')+v.toFixed(2):(v>0&&!/Split|Hue$|Radius|Gray/.test(k)?'+':'')+String(+v.toFixed(2));
// Schreibt in eine vorhandene XMP-Datei hinein. Alles, was die App nicht kennt, bleibt dort unverändert stehen.
// Ausgeschaltetes Licht und ausgeschalteter Zuschnitt dürfen in Lightroom nicht wirken. Die Werte gehen in den eigenen Angaben mit
const LICHT=()=>['kurven','ConvertToGrayscale','Temperature','Tint',...Object.keys(ZAHLEN)];
function verwahre(s){const R=s.ruht||{};if(!R.licht&&!R.crop) return {s};const n=neu(),o={...s},w={};if(R.licht) for(const k of LICHT()){if(JSON.stringify(s[k])!==JSON.stringify(n[k])) w[k]=s[k];o[k]=n[k]}if(R.crop){w.crop=s.crop;o.crop=null}return {s:o,w}}
export function schreibe(alt,foto,ausgang){
  const doc=(alt&&dokument(alt))||dokument(LEER), ds=beschreibungen(doc), d=ds[0], v=verwahre(foto.settings),s=v.s;
  const weg=(ns,n)=>{for(const x of ds){x.removeAttributeNS(ns,n);const k=kind(x,ns,n);if(k) k.remove()}};
  const setze=(ns,n,v)=>{weg(ns,n);if(v!==null&&v!==undefined) d.setAttributeNS(ns,PREFIX[ns]+':'+n,String(v))};
  const liste=(ns,n,art,ws)=>{weg(ns,n);if(!ws.length) return;
    const e=doc.createElementNS(ns,PREFIX[ns]+':'+n),b=doc.createElementNS(RDF,'rdf:'+art);e.append(b);d.append(e);
    for(const w of ws){const l=doc.createElementNS(RDF,'rdf:li');l.textContent=w;b.append(l)}};
  if(ds.some(x=>/^true$/i.test(wert(x,CRS,'AlreadyApplied')||''))) for(const x of ds){for(const a of [...x.attributes]) if(a.namespaceURI===CRS) x.removeAttributeNode(a);for(const c of [...x.children]) if(c.namespaceURI===CRS) c.remove()}
  const steht=(ns,n)=>ds.some(x=>wert(x,ns,n)!==null);
  for(const k in ZAHLEN){
    if(/^Incremental/.test(k)&&foto.raw) continue;
    if(/^GrayMixer/.test(k)&&!s.ConvertToGrayscale) continue;
    if(s[k]!==ZAHLEN[k]||steht(CRS,k)) setze(CRS,k,vz(s[k],k));
  }
  if(foto.raw){
    if(s.Temperature){setze(CRS,'WhiteBalance','Custom');setze(CRS,'Temperature',Math.round(s.Temperature));setze(CRS,'Tint',vz(Math.round(s.Tint||0),'Tint'))}
    else if(steht(CRS,'WhiteBalance')) setze(CRS,'WhiteBalance','As Shot');
  } else if(s.IncrementalTemperature||s.IncrementalTint) setze(CRS,'WhiteBalance','Custom');
  setze(CRS,'ConvertToGrayscale',s.ConvertToGrayscale?'True':'False');
  for(const k in KURVEN){const p=s.kurven[KURVEN[k]]; if(p.some(q=>q[0]!==q[1])||p.length>2||ds.some(x=>kind(x,CRS,k))) liste(CRS,k,'Seq',p.map(q=>q.map(Math.round).join(', ')))}
  setze(CRS,'HasCrop',s.crop?'True':'False');
  if(s.crop) for(const [k,f] of [['CropLeft','l'],['CropTop','t'],['CropRight','r'],['CropBottom','b'],['CropAngle','w']]) setze(CRS,k,+s.crop[f].toFixed(6));
  if(!steht(CRS,'ProcessVersion')||steht(CRS,'Exposure')&&!steht(CRS,'Exposure2012')) setze(CRS,'ProcessVersion','11.0');
  setze(CRS,'HasSettings','True');
  setze(XMP,'Rating',foto.sterne||0); if(foto.farbe) setze(XMP,'Label',foto.farbe); else weg(XMP,'Label');
  liste(DC,'subject','Bag',foto.woerter||[]);
  if(foto.drehung) setze(TIFF,'Orientation',foto.drehung);
  // unveränderte Reparaturstellen aus Lightroom stehen dort schon
  const alteStellen={flecken:[]};retusche((ns,n)=>{for(const x of ds){const k=kind(x,ns,n);if(k) return k}},alteStellen,[]);const gleichF=JSON.stringify(alteStellen.flecken)===JSON.stringify(s.flecken);
  const eigen={...(v.w?{verwahrt:v.w}:{}),masken:s.masken,flecken:s.flecken,ebenen:s.ebenen.filter(e=>e.art!=='bild'),...(s.entfernt?.length?{entfernt:s.entfernt}:{}),...Object.fromEntries(['form','objektiv','motiv','rahmen','alter','gesicht','ruht',...WIRKUNG].filter(k=>s[k]).map(k=>[k,s[k]]))};
  // unveränderte Lightroom-Masken nicht doppelt ablegen, sonst gingen spätere Änderungen in Lightroom verloren
  const lr={masken:[]};masken((ns,n)=>{for(const x of ds){const k=kind(x,ns,n);if(k) return k}},lr,[]);
  const gleich=JSON.stringify(lr.masken)===JSON.stringify(s.masken);if(gleich) delete eigen.masken;
  if(!gleich||!gleichF||eigen.entfernt||eigen.ebenen.length||s.form||s.objektiv||s.motiv||s.rahmen||s.alter||s.gesicht||s.ruht||WIRKUNG.some(k=>s[k])||steht(FW,'Arbeit')) setze(FW,'Arbeit',JSON.stringify(eigen));
  const text=new XMLSerializer().serializeToString(doc.documentElement);
  return '<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?>\n'+text+'\n<?xpacket end="w"?>\n';
}

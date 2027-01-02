// Entwickeln-Ansicht: Bühne mit Zoom, Regler, Zuschnitt, Masken, Retusche und Ebenen.
import {FARBEN,ZAHLEN,neu,MASKENREGLER} from './xmp.js';
import {wirksam,Werkbank,geometrie,punkt,umkehr,kurve,ohneBearbeitung,MAXMASKEN,MAXFLECKEN} from './entwickeln.js';
import {PSD} from './psd.js';
import {BAHNEN,KRUMM,FORMEN,neueForm as neueGestalt,knoten,normiere,verzerrt,geradesNetz,geradeEcken,gueltig,hin,her,NETZE,netzAus,abbildung,umkehrung,durch} from './formen.js';
import {istBahn,MUSTER,EFFEKT,satz,setze,aendereText,gibts,findeSchrift,hatFx,fxRand,skaliereFx} from './effekte.js';
import {Palette,gesichtname,lichtstand} from './palette.js';
import {gesichterIn,kasten as gkasten,VORGABE as GVORGABE} from './gesicht.js';
import {FILTER,FARBFILTER,neuerTonwert,neueBalance,neuesSW,schaerfeR,hatFilter} from './filter.js';
import {kette,brauchtFrei,umfang,neueKurven,legeEbenen,hatHinter,ebenenmass,MISCHEN,MISCHEN_MEHR,ARTEN,EINSTELLUNG,istVoll,ebenenname,ordne,schiebe,mitglieder,raeumeSmart} from './ebenen.js';
import {entferne} from './entfernen.js';
import {mitStil,istStil} from './ordnung.js';
import {istMensch,dinge,tippe,motiv,himmel,packe,entpacke} from './auswahl.js';
import {form,neueForm,ohneForm,schrumpfe,groesster,strecken,aufrichten} from './linien.js';
import {RAHMEN,GRUND,NADELN,neuerRahmen,bildRahmen,ecke,mass,rahme} from './rahmen.js';
import {neuesPuzzle,puzzlemass,puzzle,treffer,streue,teile as puzzleteile,EFFEKTE,GRUPPEN,aktiv,effektmass,effekt,brauchtMotiv} from './allerlei.js';
import {neuerStreifen,neuesPlakat,TOENE,PLAKATE} from './film.js';
import {EXTRA} from './extra.js';
import {finde,suche,werte} from './objektiv.js';
import {neuerSteckbrief,neuerComic,STECK} from './spass.js';
import {neueZeitung,neueZeichnung,STIFTE,vorgabe} from './papier.js';
import {neueMarke,neueKarte,SEITEN,stempelradius} from './post.js';
const $=q=>document.querySelector(q), el=(t,a={},...k)=>{const e=document.createElement(t);for(const n in a) n in e&&n!=='style'&&n!=='list'?e[n]=a[n]:e.setAttribute(n,a[n]);e.append(...k);return e};
const klemm=(v,a,b)=>Math.max(a,Math.min(b,v)), kopie=x=>JSON.parse(JSON.stringify(x));
const NAMEN={Red:'Rot',Orange:'Orange',Yellow:'Gelb',Green:'Grün',Aqua:'Türkis',Blue:'Blau',Purple:'Lila',Magenta:'Magenta'};
const FARBE={Red:'#e5483f',Orange:'#ef8b2c',Yellow:'#e9cf35',Green:'#4cae4f',Aqua:'#36b7b7',Blue:'#3f6fe0',Purple:'#8a55d6',Magenta:'#d24bb0'};
const TITEL={Exposure2012:'Belichtung',Contrast2012:'Kontrast',Highlights2012:'Lichter',Shadows2012:'Tiefen',Whites2012:'Weiß',Blacks2012:'Schwarz',Texture:'Struktur',Clarity2012:'Klarheit',Dehaze:'Dunst entfernen',Vibrance:'Dynamik',Saturation:'Sättigung',Temperature:'Temperatur',Tint:'Tönung'};
const WARM='linear-gradient(90deg,#4a7fd0,#777,#e2b23c)',TOEN='linear-gradient(90deg,#4fa65a,#777,#c757b0)';

export class Labor{
  constructor(rufe){
    this.rufe=rufe;this.w=new Werkbank();this.w.neuLaden=()=>this.rufe.neuLaden();this.c=$('#bild');this.x=this.c.getContext('2d');this.reiter='licht';this.bilder=new Map();this.zoom=1;this.m=[.5,.5];
    this.wahl={maske:-1,fleck:-1,ebene:-1};this.pinsel={r:.05,weich:.6,weg:false};this.kimodus='dazu';this.fleckart={r:.02,art:'reparatur'};this.weg={striche:[]};this.wegart='malen';this.wegpinsel={r:.02,weg:false};this.strich={r:.04,weich:.5,weg:false,farbe:'#ffffff'};this.verh='frei';this.farbreiter='Hue';this.kanal='rgb';
    for(const [k,t] of [['grund','Entwickeln'],['licht','Licht'],['farbe','Farbe'],['detail','Details'],['schnitt','Zuschnitt'],['masken','Masken'],['retusche','Retusche'],['ebenen','Ebenen'],['rahmen','Rahmen'],['allerlei','Allerlei'],['info','Info']]) $('#reiter').append(el('button',{textContent:t,'data-r':k,onclick:()=>{this.reiter=k;this.nachWahl=null;this.alterPunkte=null;if(this.motivAn&&this.kimodus==='nur'&&this.bereit){this.nachWahl=null;this.reiter='ebenen';this.motivFertig();this.reiter=k}this.ebmal=null;this.innen=[];this.verform=null;this.einpassen();this.panel()}},));
    new ResizeObserver(()=>this.mal()).observe($('#buehne'));this.zeiger();this.palette=new Palette(this);
    $('#undo').onclick=()=>this.zurueck(-1);$('#redo').onclick=()=>this.zurueck(1);
    const v=$('#vergleich');v.onpointerdown=e=>{v.setPointerCapture(e.pointerId);this.vorher=true;this.mal()};v.onpointerup=v.onpointercancel=()=>{this.vorher=false;this.mal()};
    v.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){this.vorher=true;this.mal()}};v.onkeyup=v.onblur=()=>{if(this.vorher){this.vorher=false;this.mal()}};
    $('#zoomleiste').onclick=e=>{const z=e.target.dataset.z;if(z==='ein') this.einpassen();else if(z){this.zoom=this.einsZuEins();this.mal()}};
  }
  get s(){return this.foto.settings}
  get sw(){return wirksam(this.foto.settings)} // ohne das, was in der Palette ausgeschaltet ist
  // gerade bearbeitete Ebenenliste: die des Fotos oder die eines Smart Objects
  get S(){const k=this.innen?.at(-1);return k?this.s.smart?.[k]:null}
  get E(){if(this.innen?.length&&!this.S) this.innen=[];return this.S?.ebenen||this.s.ebenen}
  oeffne(foto){this.foto=foto;this.innen=[];this.objtext=undefined;this.objliste=null;this.verform=null;this.weg={striche:[]};this.ebmal=null;this.motivAn=false;this.motivFuer=null;this.teil=-1;this.schiebt=false;this.alterPunkte=null;this.wahl={maske:-1,fleck:-1,ebene:-1};this.folge=[JSON.stringify(foto.settings)];this.stand=0;this.bereit=false;this.einpassen();this.panel();this.x.clearRect(0,0,this.c.width,this.c.height)}
  lade(q){this.w.lade(q);this.bereit=true;if(this.reiter!=='info') this.panel();this.mal()}
  einpassen(){this.zoom=1;this.m=[.5,.5];this.mal()}
  // was man verstellt, will man auch sehen: dann geht es von selbst wieder an
  weckt(){const R=this.s.ruht,alt=this.folge[this.stand]&&JSON.parse(this.folge[this.stand]);if(!R||!alt) return;const q={...R},eff=s=>JSON.stringify([s.effekt,s[aktiv(s)]]);if(lichtstand(alt)!==lichtstand(this.s)) delete q.licht;for(const k of ['crop','rahmen']) if(JSON.stringify(alt[k])!==JSON.stringify(this.s[k])) delete q[k];if(eff(alt)!==eff(this.s)) delete q.effekt;this.s.ruht=Object.keys(q).length?q:null}
  ruhend(k,t){return this.s.ruht?.[k]&&(this.s[k]||k==='effekt')?[el('p',{className:'warn',textContent:t+' ist gerade ausgeblendet.'}),this.reihe(Object.assign(this.knopf('Wieder einblenden',()=>{const {[k]:_,...q}=this.s.ruht;this.s.ruht=Object.keys(q).length?q:null;this.fest();this.panel();this.mal()}),{className:'go'}))]:[]}
  fest(){this.weckt();if(this.s.smart) raeumeSmart(this.s);const j=JSON.stringify(this.s);if(j===this.folge[this.stand]) return;this.folge=this.folge.slice(Math.max(0,this.stand-60),this.stand+1);this.folge.push(j);this.stand=this.folge.length-1;this.knoepfe();this.rufe.geaendert(this.foto)}
  zurueck(n){const k=this.stand+n;if(!(k in this.folge)) return;this.stand=k;this.foto.settings=JSON.parse(this.folge[k]);this.wahl={maske:-1,fleck:-1,ebene:-1};this.panel();this.mal();this.rufe.geaendert(this.foto)}
  ersetze(s){this.foto.settings=s;this.wahl={maske:-1,fleck:-1,ebene:-1};this.fest();this.panel();this.mal()}
  // dasselbe Foto wurde auf einem anderen Gerät geändert; Rückgängig führt zum hiesigen Stand zurück
  vonAussen(){this.folge=this.folge.slice(0,this.stand+1);const j=JSON.stringify(this.s);if(j!==this.folge[this.stand]){this.folge.push(j);this.stand++}this.wahl={maske:-1,fleck:-1,ebene:-1};this.panel();this.mal()}
  knoepfe(){this.palette?.melde();this.rufe.schritt?.();$('#undo').disabled=this.stand<1;$('#redo').disabled=this.stand>=this.folge.length-1}

  // ---- Bühne
  geo(){
    if(this.S) return {m:[1,0,0,0,1,0,0,0,1],w:this.S.W,h:this.S.H};
    if(this.reiter!=='schnitt') return geometrie(this.sw.crop,this.w.w,this.w.h,this.foto.drehung);
    // beim Zuschneiden das ganze, um den Winkel gedrehte Bild zeigen
    const W=this.w.w,H=this.w.h,a=(this.s.crop?.w||0)*Math.PI/180,C=Math.cos(a),S=Math.sin(a),b=W*Math.abs(C)+H*Math.abs(S),h=W*Math.abs(S)+H*Math.abs(C);
    const dx=b*C-h*S,dy=b*S+h*C;return geometrie({l:.5-dx/2/W,r:.5+dx/2/W,t:.5-dy/2/H,b:.5+dy/2/H,w:this.s.crop?.w||0},W,H,this.foto.drehung);
  }
  mass(){const r=$('#buehne').getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2,2800/Math.max(r.width,r.height,1));return {b:Math.max(2,Math.round(r.width*d)),h:Math.max(2,Math.round(r.height*d)),d,r}}
  passt(G,m){const rand=this.reiter==='schnitt'?40:12;return Math.min((m.b-rand*m.d)/G.w,(m.h-rand*m.d)/G.h)}
  einsZuEins(){const G=this.geo(),m=this.mass();return Math.max(1,1/this.passt(G,m))}
  mal(){if(!this.bestellt){this.bestellt=true;requestAnimationFrame(()=>{this.bestellt=false;this.jetzt()})}}
  jetzt(){
    if(!this.bereit||$('#labor').hidden) return;
    if(this.reiter==='rahmen'&&!this.vorher) return this.rahmenbild();
    if(this.reiter==='allerlei'&&!this.vorher) return this.puzzlebild();
    const m=this.mass(),G=this.G=this.geo(),k=this.passt(G,m)*this.zoom,sb=m.b/(G.w*k),sh=m.h/(G.h*k);
    this.m=[sb>=1?.5:klemm(this.m[0],sb/2,1-sb/2),sh>=1?.5:klemm(this.m[1],sh/2,1-sh/2)];
    const V=this.V={x:this.m[0]-sb/2,y:this.m[1]-sh/2,w:sb,h:sh,...{b:m.b,h2:m.h,d:m.d}};
    if(this.S) return this.innenbild(m,V,sb,sh);
    const s=this.vorher?ohneBearbeitung(this.s):this.reiter==='schnitt'?{...this.s,PostCropVignetteAmount:0}:this.s;
    this.w.zeichne(s,{breite:m.b,hoehe:m.h,sicht:V,geo:G,warn:this.warn,zeig:this.reiter==='masken'&&this.maskeZeigen&&!this.vorher?this.wahl.maske:-1});
    if(this.c.width!==m.b||this.c.height!==m.h){this.c.width=m.b;this.c.height=m.h}
    const x=this.x;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,m.b,m.h);x.drawImage(this.w.c,0,0);
    const B=m.b/sb,H=m.h/sh;this.B=B;this.H=H;
    if(!this.vorher&&this.reiter!=='schnitt'){x.save();x.translate(-V.x*B,-V.y*H);x.beginPath();x.rect(0,0,B,H);x.clip();const hin=hatHinter(this.s);this.hinten=hin;if(hin){let fr=null;if(brauchtFrei(this.s)){this.w.zeichne(s,{breite:m.b,hoehe:m.h,sicht:V,geo:G,frei:1});fr=this.freib??=document.createElement('canvas');fr.width=m.b;fr.height=m.h;fr.getContext('2d').drawImage(this.w.c,0,0)}legeEbenen(x,this.s,this.bilder,B,H,'hinten',fr);x.restore();this.w.zeichne(s,{breite:m.b,hoehe:m.h,sicht:V,geo:G,frei:1});x.drawImage(this.w.c,0,0);x.save();x.translate(-V.x*B,-V.y*H);x.beginPath();x.rect(0,0,B,H);x.clip()}legeEbenen(x,this.s,this.bilder,B,H,'vorn');x.restore();
      if(this.reiter==='ebenen'&&this.motivAn&&!this.motivNeu&&this.s.motiv){this.w.zeichne(s,{breite:m.b,hoehe:m.h,sicht:V,geo:G,frei:2});x.drawImage(this.w.c,0,0)}}else this.hinten=false;
    clearTimeout(this.hz);this.hz=setTimeout(()=>this.histogramm(),60);
    if(!this.vorher) this.hilfen();
  }
  innenbild(m,V,sb,sh){ // Inhalt eines Smart Objects vor Karomuster
    const x=this.x,B=this.B=m.b/sb,H=this.H=m.h/sh;if(this.c.width!==m.b||this.c.height!==m.h){this.c.width=m.b;this.c.height=m.h}x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,m.b,m.h);
    const o=this.kunst??=document.createElement('canvas');o.width=m.b;o.height=m.h;const y=o.getContext('2d');y.translate(-V.x*B,-V.y*H);y.beginPath();y.rect(0,0,B,H);y.clip();legeEbenen(y,{ebenen:this.E,smart:this.s.smart},this.bilder,B,H);
    const k=document.createElement('canvas'),g=9*m.d;k.width=k.height=g*2;const z=k.getContext('2d');z.fillStyle='#8b8b8f';z.fillRect(0,0,g*2,g*2);z.fillStyle='#a3a3a7';z.fillRect(0,0,g,g);z.fillRect(g,g,g,g);x.save();x.beginPath();x.rect(-V.x*B,-V.y*H,B,H);x.clip();x.fillStyle=x.createPattern(k,'repeat');x.fillRect(0,0,m.b,m.h);x.drawImage(o,0,0);x.restore();this.hinten=true;
    clearTimeout(this.hz);this.hz=setTimeout(()=>this.histogramm(),60);if(!this.vorher) this.hilfen();
  }
  fotofertig(G,z){ // Foto mit Ebenen, z: Bildpunkte je Originalpunkt
    const b=Math.max(2,Math.round(G.w*z)),h=Math.max(2,Math.round(G.h*z)),o=this.zwischen??=document.createElement('canvas');o.width=b;o.height=h;const y=o.getContext('2d'),male=frei=>{this.w.zeichne(this.s,{breite:b,hoehe:h,geo:G,frei});y.drawImage(this.w.c,0,0)};
    male(0);if(hatHinter(this.s)){let fr=null;if(brauchtFrei(this.s)){fr=document.createElement('canvas');fr.width=b;fr.height=h;this.w.zeichne(this.s,{breite:b,hoehe:h,geo:G,frei:1});fr.getContext('2d').drawImage(this.w.c,0,0)}legeEbenen(y,this.s,this.bilder,b,h,'hinten',fr);male(1)}legeEbenen(y,this.s,this.bilder,b,h,'vorn');return o;
  }
  zutaten(G,z){ // Bilder und freigestelltes Motiv für Streifen und Plakat
    if(!brauchtMotiv(this.sw)) return {bilder:this.bilder};if(!(this.schiebt&&this.motivbild)) this.motivbild=this.motivfrei(G,z);return {bilder:this.bilder,motiv:this.motivbild}}
  motivfrei(G,z){const b=Math.max(2,Math.round(G.w*z)),h=Math.max(2,Math.round(G.h*z)),c=el('canvas',{width:b,height:h});this.w.zeichne(this.s,{breite:b,hoehe:h,geo:G,frei:1});c.getContext('2d').drawImage(this.w.c,0,0);return c}
  async kopiereMotiv(still){ // Motiv ohne Hintergrund in die Ablage legen
    if(!this.bereit||!this.s.motiv) return;const G=geometrie(this.sw.crop,this.w.w,this.w.h,this.foto.drehung),c=this.motivfrei(G,Math.min(1,2200/Math.max(G.w,G.h))),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let l=c.width,r=0,o=c.height,u=0;for(let y=0;y<c.height;y+=2)for(let x=0;x<c.width;x+=2) if(d[(y*c.width+x)*4+3]>60){l=Math.min(l,x);r=Math.max(r,x);o=Math.min(o,y);u=Math.max(u,y)}this.mal();if(r<=l) return this.rufe.melde('Das Motiv ist leer.');
    l=Math.max(0,l-4);o=Math.max(0,o-4);const k=el('canvas',{width:Math.min(c.width,r+5)-l,height:Math.min(c.height,u+5)-o});k.getContext('2d').drawImage(c,-l,-o);try{const id=await this.rufe.motivAblegen(await new Promise(j=>k.toBlob(j,'image/png')),this.foto.name);if(still) return {id,x:(l+k.width/2)/c.width,y:(o+k.height/2)/c.height,gr:k.width/c.width};this.rufe.melde('Motiv kopiert. Öffne ein anderes Foto und tippe unter „Ebenen“ auf „+ Kopiertes Motiv“.',6500);this.panel()}catch(e){this.rufe.fehler('Kopieren klappt nicht.',e)}
  }
  puzzlebild(){
    const m=this.mass(),G=this.G=geometrie(this.sw.crop,this.w.w,this.w.h,this.foto.drehung),S=this.sw,A=aktiv(S),p=effektmass(S,G.w,G.h),z=Math.min((m.b-24*m.d)/p.W,(m.h-24*m.d)/p.H);
    // beim Schieben eines Teils bleibt das Foto gleich und wird nicht neu gerechnet
    const o=this.schiebt&&this.zwischen?this.zwischen:this.fotofertig(G,z),e=A==='puzzle'?puzzle(o,S.puzzle,{leer:true,gewaehlt:this.teil??-1}):A?effekt(o,S,{leer:true,...this.zutaten(G,z)}):o;
    if(this.c.width!==m.b||this.c.height!==m.h){this.c.width=m.b;this.c.height=m.h}const x=this.x,X=Math.round((m.b-e.width)/2),Y=Math.round((m.h-e.height)/2);x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,m.b,m.h);x.drawImage(e,X,Y);this.V={x:0,y:0,w:1,h:1,b:m.b,h2:m.h,d:m.d};this.B=m.b;this.H=m.h;this.griffe=[];this.pz={X,Y,B:o.width,H:o.height,W:e.width,G:e.height};
    clearTimeout(this.hz);this.hz=setTimeout(()=>this.histogramm(),60);
  }
  rahmenbild(){ // fertiges Bild mit Rand, eingepasst
    const m=this.mass(),G=this.G=geometrie(this.sw.crop,this.w.w,this.w.h,this.foto.drehung),S=this.sw,R=S.rahmen,p=effektmass(S,G.w,G.h),f=R?mass(R,p.W,p.H):null,W=f?f.W*f.k:p.W,H=f?f.H*f.k:p.H,z=Math.min((m.b-24*m.d)/W,(m.h-24*m.d)/H);
    let o=this.fotofertig(G,z);if(aktiv(S)) o=effekt(o,S,{leer:!R,...this.zutaten(G,z)});
    let e=o;if(R) try{e=rahme(o,R,{leer:true})}catch(x){if(!this.rahmenfehler) this.rufe.fehler('Der Rahmen klappt auf diesem Gerät nicht.',x);this.rahmenfehler=true}
    if(this.c.width!==m.b||this.c.height!==m.h){this.c.width=m.b;this.c.height=m.h}const x=this.x,X=(m.b-e.width)/2,Y=(m.h-e.height)/2;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,m.b,m.h);x.drawImage(e,X,Y);this.V={x:0,y:0,w:1,h:1,b:m.b,h2:m.h,d:m.d};this.B=m.b;this.H=m.h;this.griffe=[];
    clearTimeout(this.hz);this.hz=setTimeout(()=>this.histogramm(),60);if(!R) return;
    const k=e.width/f.W;for(let n=0;n<4;n++){const [px,py]=ecke(R,f,n,-.02),p=[m.b/2+px*k,m.h/2+py*k],i=n%2?1:-1,j=n<2?-1:1,l=15*m.d;
      for(const [fa,br] of [['#000a',6],['#fff',3]]){x.beginPath();x.moveTo(p[0]-i*l,p[1]);x.lineTo(...p);x.lineTo(p[0],p[1]-j*l);x.strokeStyle=fa;x.lineWidth=br*m.d;x.lineCap=x.lineJoin='round';x.stroke()}this.griffe.push({p:[p[0]-i*l*.4,p[1]-j*l*.4],was:n,r:30*m.d})}this.rk=k;
  }
  aufBild(e){const r=this.c.getBoundingClientRect(),V=this.V;return [V.x+(e.clientX-r.left)/r.width*V.w,V.y+(e.clientY-r.top)/r.height*V.h]}
  anzeige(a){return [(a[0]-this.V.x)*this.B,(a[1]-this.V.y)*this.H]}
  pinselkreis(r=this.pinsel.r*this.w.w/this.G.w*this.B){const x=this.x,d=this.V.d;for(const [f,b] of [['#0009',3.5],['#fff',1.5]]){x.beginPath();x.arc(...this.zeigt,r,0,7);x.strokeStyle=f;x.lineWidth=b*d;x.stroke()}}
  get F(){return form(this.s.form,this.w.w,this.w.h,this.s.objektiv)}
  ausQuelle(x,y){return this.anzeige(punkt(umkehr(this.G.m),...this.F.her(x,y)))}
  histogramm(){
    if(!this.G) return;const c=$('#histogramm');if(!c.offsetParent) return;const t=this.ht??=document.createElement('canvas');t.width=200;t.height=150;const y=t.getContext('2d',{willReadFrequently:true});y.clearRect(0,0,200,150);y.drawImage(this.hinten||this.reiter==='rahmen'||this.reiter==='allerlei'?this.c:this.w.c,0,0,200,150);
    const d=y.getImageData(0,0,200,150).data,h=[0,1,2].map(()=>new Float32Array(128));for(let i=0;i<d.length;i+=4) if(d[i+3]>250) for(let k=0;k<3;k++) h[k][d[i+k]>>1]++;
    const g=c.getContext('2d');g.globalCompositeOperation='source-over';g.clearRect(0,0,256,70);g.globalCompositeOperation='lighter';const mx=Math.max(1,...h.map(a=>[...a].slice(2,126).sort((p,q)=>q-p)[3]));
    h.forEach((a,k)=>{g.fillStyle=['#a33','#383','#35a'][k];g.beginPath();g.moveTo(0,70);a.forEach((v,i)=>g.lineTo(i*2+1,70-Math.min(1,v/mx)*64));g.lineTo(256,70);g.fill()});
  }
  // Hilfslinien und Anfasser
  hilfen(){
    const x=this.x,d=this.V.d;x.lineWidth=1.5*d;this.griffe=[];
    const strich=f=>{x.beginPath();f();x.strokeStyle='#0009';x.lineWidth=3.5*d;x.stroke();x.strokeStyle='#fff';x.lineWidth=1.5*d;x.stroke()};
    const griff=(p,was,voll)=>{x.beginPath();x.arc(...p,7*d,0,7);x.fillStyle=voll?'#f0b429':'#fff';x.fill();x.strokeStyle='#000a';x.stroke();this.griffe.push({p,was})};
    if(this.reiter==='schnitt'){
      const q=this.schnittRect(),[a,b]=this.anzeige([q.x,q.y]),[c,e]=this.anzeige([q.x+q.w,q.y+q.h]);
      x.fillStyle='#000a';x.beginPath();x.rect(0,0,this.c.width,this.c.height);x.rect(a,b,c-a,e-b);x.fill('evenodd');strich(()=>x.rect(a,b,c-a,e-b));
      x.strokeStyle='#fff6';x.lineWidth=d;x.beginPath();for(const t of this.gitter?[1,2,3,4,5,6,7,8,9,10,11].map(i=>i/12):[1/3,2/3]){x.moveTo(a+(c-a)*t,b);x.lineTo(a+(c-a)*t,e);x.moveTo(a,b+(e-b)*t);x.lineTo(c,b+(e-b)*t)}x.stroke();
      for(const [i,j] of [[0,0],[1,0],[0,1],[1,1],[.5,0],[.5,1],[0,.5],[1,.5]]) griff([a+(c-a)*i,b+(e-b)*j],[i,j]);
    }
    if(this.reiter==='masken'){
      const M=this.s.masken[this.wahl.maske];if(!M) return;
      if(M.art==='linear'){const a=this.ausQuelle(M.x0,M.y0),b=this.ausQuelle(M.x1,M.y1),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=[-(b[1]-a[1])/l*3000,(b[0]-a[0])/l*3000];for(const p of [a,b]) strich(()=>{x.moveTo(p[0]-n[0],p[1]-n[1]);x.lineTo(p[0]+n[0],p[1]+n[1])});strich(()=>{x.moveTo(...a);x.lineTo(...b)});griff([(a[0]+b[0])/2,(a[1]+b[1])/2],'alles');griff(a,'0');griff(b,'1',true)}
      if(M.art==='radial'){const A=(M.w||0)*Math.PI/180,W=this.w.w,H=this.w.h,P=t=>{const u=Math.cos(t)*M.rx*this.w.w,v=Math.sin(t)*M.ry*this.w.h;return this.ausQuelle(M.x+(u*Math.cos(A)-v*Math.sin(A))/W,M.y+(u*Math.sin(A)+v*Math.cos(A))/H)};
        strich(()=>{for(let i=0;i<=60;i++){const p=P(i/60*6.28319);i?x.lineTo(...p):x.moveTo(...p)}});griff(this.ausQuelle(M.x,M.y),'alles',true);griff(P(0),'rx');griff(P(Math.PI/2),'ry')}
      if(this.malt(M)&&this.zeigt) this.pinselkreis();}
    if(this.reiter==='ebenen'&&this.motivAn&&this.malt(this.s.motiv)&&this.zeigt){this.pinselkreis();return}
    if(this.reiter==='retusche'&&this.s.gesicht?.l[this.wahl.gesicht]){const K=gkasten(this.s.gesicht.l[this.wahl.gesicht]),P=[[0,0],[1,0],[1,1],[0,1]].map(([a,b])=>this.ausQuelle(K.x+K.w*a,K.y+K.h*b));strich(()=>{P.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath()})}
    if(this.reiter==='retusche'&&this.wegart!=='kreis'){this.wegzeigen();if(this.wegart==='malen'&&this.zeigt) this.pinselkreis(this.wegpinsel.r*this.w.w/this.G.w*this.B);return}
    if(this.reiter==='retusche') this.s.flecken.forEach((f,i)=>{const r=this.w.radius(f)*this.w.w/this.G.w*this.B,a=this.ausQuelle(f.x,f.y),b=this.ausQuelle(f.qx,f.qy),an=i===this.wahl.fleck;
      if(an){strich(()=>{x.moveTo(...a);x.lineTo(...b)});x.setLineDash([5*d,4*d]);strich(()=>x.arc(...b,r,0,7));x.setLineDash([]);this.griffe.push({p:b,was:[i,'q'],r})}
      strich(()=>x.arc(...a,r,0,7));this.griffe.push({p:a,was:[i,'z'],r})});
    if(this.reiter==='ebenen'&&this.alterPunkte){for(const q of this.alterPunkte){const p=this.ausQuelle(...q);strich(()=>x.arc(...p,9*d,0,7))}return}
    if(this.reiter==='ebenen'){const e=this.E[this.wahl.ebene];if(!e) return;if(this.malEbene()){if(this.zeigt) this.pinselkreis(this.strich.r*this.B);return}if(istVoll(e)||e.art==='gruppe') return;if(this.formhilfen(e,strich,griff)) return;const [b,h]=ebenenmass(x,e,this.bilder,this.B),p=this.anzeige([e.x,e.y]),w=(e.w||0)*Math.PI/180,P=(i,j)=>[p[0]+b/2*i*Math.cos(w)-h/2*j*Math.sin(w),p[1]+b/2*i*Math.sin(w)+h/2*j*Math.cos(w)];
      strich(()=>{x.moveTo(...P(-1,-1));x.lineTo(...P(1,-1));x.lineTo(...P(1,1));x.lineTo(...P(-1,1));x.closePath()});griff(P(1,1),'gr',true)}
  }
  // Stelle im Rechteck der Ebene (0..1) → Bühne, samt Verzerrung
  ebenenpunkt(e,q,roh){const [b,h]=ebenenmass(this.x,e,this.bilder,this.B,this.H),c=this.anzeige([e.x,e.y]),w=(e.w||0)*Math.PI/180;if(!roh&&verzerrt(e)) q=hin(e,h/b)(...q);const X=(q[0]-.5)*b,Y=(q[1]-.5)*h;return [c[0]+X*Math.cos(w)-Y*Math.sin(w),c[1]+X*Math.sin(w)+Y*Math.cos(w)]}
  formhilfen(e,strich,griff){
    const x=this.x,d=this.V.d,P=q=>this.ebenenpunkt(e,q);
    if(this.ebmal==='pfad'||this.ebmal==='punkte'){const roh=q=>this.ebenenpunkt(e,q);(e.teile||[]).forEach((t,ti)=>{strich(()=>{t.k.forEach((q,i)=>{const p=roh([q[2],q[3]]);if(!i) return x.moveTo(...p);const a=t.k[i-1];x.bezierCurveTo(...roh([a[4],a[5]]),...roh([q[0],q[1]]),...p)})});
        t.k.forEach((q,i)=>{const an=this.punkt?.t===ti&&this.punkt?.i===i;if(an) for(const [a,b,n] of [[q[0],q[1],0],[q[4],q[5],2]]) if(Math.hypot(a-q[2],b-q[3])>1e-4){strich(()=>{x.moveTo(...roh([q[2],q[3]]));x.lineTo(...roh([a,b]))});griff(roh([a,b]),{t:ti,i,n})}griff(roh([q[2],q[3]]),{t:ti,i,n:1},an)})});return true}
    if(!this.verform&&!verzerrt(e)) return false;
    strich(()=>{for(const [a,b] of [[[0,0],[1,0]],[[1,0],[1,1]],[[1,1],[0,1]],[[0,1],[0,0]]]) for(let i=0;i<=16;i++){const t=i/16,p=P([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);i||a[0]+a[1]?x.lineTo(...p):x.moveTo(...p)}});
    if(this.verform==='ecken') (e.ecken||geradeEcken()).forEach((q,i)=>griff(this.ebenenpunkt(e,q,true),{ecke:i},true));
    else if(this.verform==='netz'){const M=e.ecken&&abbildung(e.ecken),N=(e.netz||geradesNetz()).map(q=>this.ebenenpunkt(e,M?durch(M,...q):q,true));x.strokeStyle='#fff8';x.lineWidth=d;x.beginPath();for(let j=0;j<4;j++)for(let i=0;i<4;i++){if(i<3){x.moveTo(...N[j*4+i]);x.lineTo(...N[j*4+i+1])}if(j<3){x.moveTo(...N[j*4+i]);x.lineTo(...N[j*4+i+4])}}x.stroke();N.forEach((p,i)=>griff(p,{netz:i},i%3===0&&(i<4||i>11)))}
    else griff(P([1,1]),'gr',true);return true;
  }
  rohort(e,p){const [b,h]=ebenenmass(this.x,e,this.bilder,this.B,this.H),c=this.anzeige([e.x,e.y]),w=-(e.w||0)*Math.PI/180,X=p[0]-c[0],Y=p[1]-c[1];return [(X*Math.cos(w)-Y*Math.sin(w))/b+.5,(X*Math.sin(w)+Y*Math.cos(w))/h+.5]}
  greifForm(e,g,p,abbruch){ // Ecken, Netz und Pfadpunkte; undefined = nicht zuständig
    const rund=q=>q.map(v=>+v.toFixed(5));
    if(this.ebmal==='pfad'){const t=e.teile[0],q=rund(this.rohort(e,p));if(t.k.length>2&&g?.was.i===0){t.zu=true;return {abbruch,zieh(){},ende:()=>this.pfadFertig(e)}}
      const n=[...q,...q,...q];t.k.push(n);this.punkt={t:0,i:t.k.length-1};return {abbruch,zieh:(_,m)=>{if(Math.hypot(m[0]-p[0],m[1]-p[1])<6*this.V.d) return;const z=rund(this.rohort(e,m));n[4]=z[0];n[5]=z[1];n[0]=2*q[0]-z[0];n[1]=2*q[1]-z[1]},ende:()=>this.panel()}}
    if(this.ebmal==='punkte'){if(!g) return null;const {t,i,n}=g.was,k=e.teile[t].k[i],k0=[...k],o=this.rohort(e,p),glatt=Math.abs((k[4]-k[2])*(k[1]-k[3])-(k[5]-k[3])*(k[0]-k[2]))<1e-4;this.punkt={t,i};return {abbruch,zieh:(_,m)=>{const z=this.rohort(e,m),dx=z[0]-o[0],dy=z[1]-o[1];if(n===1) for(let j=0;j<6;j++) k[j]=+(k0[j]+(j%2?dy:dx)).toFixed(5);else{const a=n*2,b=4-a;k[a]=+(k0[a]+dx).toFixed(5);k[a+1]=+(k0[a+1]+dy).toFixed(5);if(glatt){k[b]=+(2*k[2]-k[a]).toFixed(5);k[b+1]=+(2*k[3]-k[a+1]).toFixed(5)}}},ende:()=>{normiere(e,this.B,this.H);this.panel()}}}
    if(!this.verform||!g||g.was==='gr') return;
    if('ecke' in g.was){const i=g.was.ecke;e.ecken??=geradeEcken();const q0=e.ecken[i],o=this.rohort(e,p);return {abbruch,zieh:(_,m)=>{const z=this.rohort(e,m),n=e.ecken.map((q,j)=>j===i?rund([q0[0]+z[0]-o[0],q0[1]+z[1]-o[1]]):q);if(gueltig(n)) e.ecken=n}}}
    const i=g.was.netz;delete e.verb;e.netz??=geradesNetz();const M=e.ecken&&umkehrung(abbildung(e.ecken)),in_=m=>{const q=this.rohort(e,m);return M?durch(M,...q):q},N0=e.netz.map(q=>[...q]),o=in_(p),ecke=[0,3,12,15].includes(i);return {abbruch,zieh:(_,m)=>{const z=in_(m),dx=z[0]-o[0],dy=z[1]-o[1];e.netz=N0.map((q,j)=>{ // Ecken nehmen ihre Nachbarn mit
      const nah=j===i||ecke&&Math.abs((j%4)-(i%4))<2&&Math.abs((j>>2)-(i>>2))<2;return nah?rund([q[0]+dx,q[1]+dy]):q})}};
  }
  pfadFertig(e){this.ebmal=null;this.punkt=null;const t=e.teile[0];if(istBahn(e)){if(!t||t.k.length<2){for(const k of ['teile','bw','hv']) delete e[k]}else normiere(e,this.B,this.H)}else if(!t||t.k.length<2){this.E.splice(this.E.indexOf(e),1);this.wahl.ebene=-1}else{if(!t.zu&&!e.rand){e.rand=.006;e.fuell=false}normiere(e,this.B,this.H)}this.fest();this.panel()}
  // Text aus Photoshop: fertiges Bild durch echten Text an derselben Stelle ersetzen
  machText(e){
    const E=this.E,s=this.s,i=E.indexOf(e),{g0,anker,...T}=kopie(e.ptext),huelle=!!(e.maske||e.netz||e.ecken||e.verb||e.spiegel),q=this.bilder.get(e.id);if(!q) return;for(const t of [T,...(T.laeufe||[])]) if(t.schrift) t.schrift=findeSchrift(t.schrift);let n,G,alt;
    // sichtbare Farbe des neuen Texts genau dorthin rücken, wo das Bild sie hatte
    const rahmen=p=>{const B=Math.min(1600,Math.max(400,G.w)),H=B*G.h/G.w,c=el('canvas',{width:Math.round(B*1.5),height:Math.round(H+B*.5)}),x=c.getContext('2d',{willReadFrequently:true});x.translate(B*.25,B*.25);legeEbenen(x,{ebenen:[p]},this.bilder,B,H);const d=x.getImageData(0,0,c.width,c.height).data;let l=1e9,r=-1,o=1e9,u=-1;for(let y=0;y<c.height;y++)for(let X=0;X<c.width;X++) if(d[(y*c.width+X)*4+3]>40){l=Math.min(l,X);r=Math.max(r,X);o=Math.min(o,y);u=Math.max(u,y)}return r<0?null:{l:l/B,r:r/B,o:o/H,u:u/H}};
    const rueck=()=>{const a=rahmen(alt),b=rahmen(n);if(!a||!b) return;n.x+=n.ausricht==='links'?a.l-b.l:n.ausricht==='rechts'?a.r-b.r:(a.l+a.r-b.l-b.r)/2;n.y+=a.o-b.o};
    if(huelle){ // Maske und Verformung gehören zum Rechteck des Bildes, darum kommt der Text in ein Smart Object derselben Größe
      G={w:q.width,h:q.height};n={art:'text',...T,x:.5,y:.5,gr:T.gr/(g0||e.gr),deck:100};if(T.bw) n.bw=T.bw/(g0||e.gr);alt={art:'bild',id:e.id,x:.5,y:.5,gr:1,w:0,deck:100};rueck();const k='o'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);(s.smart??={})[k]={name:e.name,W:G.w,H:G.h,ebenen:[n]};e.smart=k;e.hv=G.h/G.w;delete e.id;delete e.ptext;this.hinein(e);this.wahl.ebene=0;
    }else{
      G=this.geo();const f=e.gr/(g0||e.gr);n={art:'text',...T,x:e.x,y:e.y,gr:T.gr*f,w:(T.w||0)+(e.w||0),deck:100};if(T.bw) n.bw=T.bw*f;alt={art:'bild',id:e.id,x:e.x,y:e.y,gr:e.gr,w:e.w||0,deck:100};rueck();n.deck=e.deck??100;for(const k of ['misch','in','schnitt','aus','hinter','fx','fuellung']) if(e[k]!==undefined&&e[k]!==null) n[k]=e[k];E[i]=n;this.verform=this.ebmal=null;
    }
    this.fest();this.panel();const fehlt=[...new Set([n.schrift,...(n.laeufe||[]).map(l=>l.schrift)])].filter(s=>s&&!gibts(s));if(fehlt.length) this.rufe.melde(`Die Schrift ${fehlt.map(s=>`„${s}“`).join(', ')} ist auf diesem Gerät nicht installiert. Der Text erscheint in einer ähnlichen.`,8000);
  }
  musterwahl(f,neu){return [this.waehl([...Object.entries(MUSTER),['bild',f.bild?'Eigenes Bild':'Eigenes Bild …']],f.bild?'bild':f.art,async v=>{if(v==='bild'){const foto=this.foto,n=await this.rufe.bildEbene();if(this.foto!==foto) return;if(n){f.bild=n.id;f.kachel=Math.max(f.kachel,.1)}}else{delete f.bild;f.art=v}neu()},'Muster')]}
  // ---- Text auf einer Bahn
  bahnregler(e,neu){
    const F=this.E.filter(k=>k.art==='vektor'&&knoten(k)[0]?.k.length>1),an=istBahn(e),setz=q=>{for(const k of ['netz','ecken','verb','breit']) delete e[k];this.verform=null;Object.assign(e,q);neu()};
    return [this.kopf('Bahn',an?()=>{for(const k of ['teile','bw','hv','versatz','ab','um']) delete e[k];this.ebmal=null}:null),this.reihe(this.waehl([['',an?'Andere Bahn …':'Gerade'],...Object.entries(BAHNEN).map(([k,[t]])=>[k,t]),['zeichnen','Bahn zeichnen …'],...F.map((k,i)=>['f'+i,'An: '+ebenenname(k)])],'',v=>{if(!v) return;
        if(v==='zeichnen'){const G=this.geo();this.punkt=null;this.ebmal='pfad';setz({teile:[{zu:false,k:[]}],bw:1,hv:G.h/G.w,x:.5,y:.5,w:0});return}
        if(v[0]==='f'&&F[+v.slice(1)]){const k=F[+v.slice(1)];return setz({teile:kopie(knoten(k).slice(0,1)),bw:k.gr,hv:k.hv,x:k.x,y:k.y,w:k.w||0})}
        const [,hv,f]=BAHNEN[v];setz({teile:f(),bw:Math.max(.25,Math.min(.8,(e.text||'').length*e.gr*(v==='kreis'?.25:.55))),hv,w:0})},'Bahn für den Text'),...(an?[this.knopf('Punkte bearbeiten',()=>{this.ebmal=this.ebmal==='punkte'?null:'punkte';this.punkt=null;this.panel()},{an:this.ebmal==='punkte'}),this.knopf('Andere Seite',()=>{e.um=!e.um;neu()},{an:!!e.um})]:[])),
      ...(an?[this.schieber('Größe der Bahn',e.bw*100,3,300,.5,50,v=>e.bw=v/100),this.schieber('Entlang schieben',e.versatz||0,-100,100,.5,0,v=>e.versatz=v),this.schieber('Abstand zur Bahn',e.ab||0,-150,150,1,0,v=>e.ab=v)]:[])];
  }
  // ---- Farbkorrekturen, die nur diese Ebene ändern
  farbfilter(e){
    const F=e.filter||{},schalt=(k,bau)=>()=>{if(F[k]) delete e.filter[k];else (e.filter??={})[k]=bau();this.fest();this.panel()},kanaele=()=>this.reihe(...[['rgb','Alle'],['r','Rot'],['g','Grün'],['b','Blau']].map(([k,t])=>this.knopf(t,()=>{this.kanal=k;this.panel()},{an:this.kanal===k}))),
      r=[el('p',{className:'klein gruppe',textContent:'Farbe, nur diese Ebene'}),this.reihe(this.knopf('Tonwertkorrektur als Filter',schalt('tonwert',neuerTonwert),{an:!!F.tonwert}),this.knopf('Gradationskurve als Filter',schalt('kurven',neueKurven),{an:!!F.kurven}),this.knopf('Farbton/Sättigung als Filter',schalt('farbton',()=>({h:0,s:0,l:0})),{an:!!F.farbton}),this.knopf('Farbbalance als Filter',schalt('balance',neueBalance),{an:!!F.balance}),this.knopf('Schwarzweiß als Filter',schalt('sw',neuesSW),{an:!!F.sw}))];
    if(F.tonwert||F.kurven) r.push(kanaele());
    if(F.tonwert){const T=F.tonwert[this.kanal],z=(t,i,a,b,s,g)=>this.schieber(t,T[i],a,b,s,g,v=>{T[i]=v;if(i===0) T[2]=Math.max(T[2],v+2);if(i===2) T[0]=Math.min(T[0],v-2)});r.push(z('Schwarz',0,0,253,1,0),z('Mitten',1,.1,5,.01,1),z('Weiß',2,2,255,1,255),z('Ausgabe dunkel',3,0,255,1,0),z('Ausgabe hell',4,0,255,1,255))}
    if(F.kurven) r.push(this.kurvenfeld(()=>e.filter.kurven));
    if(F.farbton){const t=F.farbton;r.push(this.reihe(this.knopf('Einfärben',()=>{if(t.farb){delete t.farb;t.h=t.s=0}else Object.assign(t,{farb:true,h:35,s:25});this.fest();this.panel()},{an:!!t.farb})),this.schieber('Farbton',t.h,t.farb?0:-180,t.farb?360:180,1,t.farb?35:0,v=>t.h=v),this.schieber('Sättigung',t.s,t.farb?0:-100,100,1,t.farb?25:0,v=>t.s=v),this.schieber('Helligkeit',t.l,-100,100,1,0,v=>t.l=v))}
    if(F.balance){const t=F.balance,b=this.balteil??='m',q=t[b];r.push(this.reihe(...[['s','Tiefen'],['m','Mitten'],['h','Lichter']].map(([k,n])=>this.knopf(n,()=>{this.balteil=k;this.panel()},{an:b===k})),this.knopf('Helligkeit erhalten',()=>{t.l=!t.l;this.fest();this.panel()},{an:!!t.l})),...['Cyan – Rot','Magenta – Grün','Gelb – Blau'].map((n,i)=>this.schieber(n,q[i],-100,100,1,0,v=>q[i]=v)))}
    if(F.sw){const t=F.sw,w=neuesSW().w,f=this.farbfeld(t,'ton','Farbe der Tönung');r.push(...['Rottöne','Gelbtöne','Grüntöne','Cyantöne','Blautöne','Magentatöne'].map((n,i)=>this.schieber(n,t.w[i],-200,300,1,w[i],v=>t.w[i]=v)),this.reihe(this.knopf('Tönen',()=>{if(t.ton) delete t.ton;else t.ton='#e1d3b3';this.fest();this.panel()},{an:!!t.ton}),...(t.ton?[f]:[])))}
    return r;
  }
  // ---- Selektive Farbkorrektur und Farb-Lookup in einer Einstellungsebene
  farbzusatz(e,neu){
    const T=['Rottöne','Gelbtöne','Grüntöne','Cyantöne','Blautöne','Magentatöne','Weiß','Grautöne','Schwarz'],W=e.werte,i=this.selton??=0,S=W.selektiv,r=[this.kopf('Selektive Farbkorrektur',S?()=>{delete W.selektiv}:null),this.reihe(this.waehl(T.map((t,n)=>[n,t+(S?.l[n].some(v=>v)?' ✓':'')]),i,v=>{this.selton=+v;this.panel()},'Farbbereich'),this.knopf('Absolut',()=>{(W.selektiv??={l:T.map(()=>[0,0,0,0])}).abs=!S?.abs;neu()},{an:!!S?.abs}))];
    ['Cyan','Magenta','Gelb','Schwarz'].forEach((t,k)=>r.push(this.schieber(t,S?.l[i][k]||0,-100,100,1,0,v=>{(W.selektiv??={l:T.map(()=>[0,0,0,0])}).l[i][k]=v})));
    r.push(this.kopf('Farb-Lookup',W.lut?()=>{delete W.lut}:null),W.lut?el('p',{className:'klein',textContent:W.lut.name+(this.bilder.has(W.lut.bild)?'':' (wird noch geladen)')}):el('p',{className:'klein',textContent:'Fertige Farbstimmung aus einer Datei (.cube oder .3dl). Die Stärke regelt die Deckkraft der Ebene.'}),this.reihe(this.knopf(W.lut?'Anderen laden':'Farb-Lookup laden',async()=>{const foto=this.foto,q=await this.rufe.lutLaden();if(q&&this.foto===foto&&this.E.includes(e)){W.lut=q;neu()}})));return r;
  }
  // ---- Effekte einer Ebene
  fxregler(e,neu){
    const F=e.fx||{},k=this.fxwahl,f=F[k],r=[this.kopf('Effekte',e.fx?()=>{delete e.fx;delete e.fuellung}:null),this.reihe(...Object.entries(EFFEKT).map(([n,[t]])=>this.knopf(t+(F[n]&&!F[n].aus?' ✓':''),()=>{if(k===n&&F[n]) this.fxwahl=null;else{this.fxwahl=n;if(!F[n]){(e.fx??={})[n]={...EFFEKT[n][1]};this.fest()}}this.panel()},{an:k===n&&!!F[n]})),...(this.fxAblage&&JSON.stringify(this.fxAblage)!==JSON.stringify(e.fx)?[this.knopf('Effekte einfügen',()=>{e.fx=kopie(this.fxAblage);neu()})]:[]),...(e.fx?[this.knopf('Effekte kopieren',()=>{this.fxAblage=kopie(e.fx);this.rufe.melde('Effekte kopiert. Wähle eine andere Ebene und tippe auf „Effekte einfügen“.');this.panel()})]:[]))];
    if(f){const g=EFFEKT[k][1],feld=(n,t)=>{const q=this.farbfeld(f,n,t),alt=q.oninput;q.oninput=()=>{delete f.stufen;alt()};return q},p=(n,t,max)=>this.schieber(t,f[n]*100,0,max,.05,g[n]*100,v=>f[n]=v/100);
      r.push(this.kopf(EFFEKT[k][0]),this.reihe(...(k==='muster'?this.musterwahl(f,neu):[]),...(k==='muster'&&f.bild?[]:[feld('farbe','Farbe')]),...('farbe2' in f?[feld('farbe2',k==='kante'?'Farbe der Schattenseite':'Zweite Farbe')]:[]),...(k==='kontur'?[this.waehl([['aussen','Außen'],['mitte','Mitte'],['innen','Innen']],f.lage,v=>{f.lage=v;neu()},'Lage der Kontur')]:[]),...(k==='kante'?[]:[this.waehl(Object.entries(MISCHEN),f.misch||'source-over',v=>{f.misch=v;neu()},'Mischmodus des Effekts')]),this.knopf(f.aus?'Ein':'Aus',()=>{f.aus=!f.aus;neu()}),this.knopf('Entfernen',()=>{delete F[k];if(!Object.keys(F).length) delete e.fx;this.fxwahl=null;neu()})),
        ...('um' in f?[this.reihe(this.knopf('Umkehren',()=>{f.um=!f.um;neu()},{an:!!f.um}))]:[]),...('kachel' in f?[p('kachel','Größe des Musters',50)]:[]),...('groesse' in f?[p('groesse','Größe',k==='kontur'?5:12)]:[]),...('abstand' in f?[p('abstand','Abstand',12)]:[]),...('winkel' in f?[this.schieber('Winkel',f.winkel,-180,180,1,g.winkel,v=>f.winkel=v)]:[]),...('dicht' in f?[this.schieber('Dichte',f.dicht,0,100,1,g.dicht,v=>f.dicht=v)]:[]),this.schieber('Deckkraft des Effekts',f.deck,0,100,1,g.deck,v=>f.deck=v))}
    if(e.art!=='gruppe'&&(e.fx||e.fuellung!==undefined)) r.push(this.schieber('Füllung der Ebene',e.fuellung??100,0,100,1,100,v=>{if(v<100) e.fuellung=v;else delete e.fuellung}));return r;
  }
  // ---- Smart Objects
  umwandeln(e){ // Ebene oder ganze Gruppe samt Zugeschnittenem in ein Smart Object legen
    const E=this.E,s=this.s,G=this.geo(),i0=E.indexOf(e);let l;if(e.art==='gruppe') l=mitglieder(E,e);else{l=[e];for(let j=i0+1;E[j]?.schnitt&&E[j].in===e.in;j++) l.push(E[j])}if(!l.some(k=>k.art!=='gruppe')) return;
    const gr=e.art==='gruppe',voll=l.some(istVoll),B=this.B,H=this.H;let x0=0,y0=0,bw=B,bh=H;
    if(!voll){let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const k of l.filter(k=>k.art!=='gruppe')){const U=umfang(this.x,k,this.bilder,B,H),R=fxRand(k)*B;a=Math.min(a,U.l-R);b=Math.max(b,U.r+R);c=Math.min(c,U.o-R);d=Math.max(d,U.u+R)}x0=a-1;y0=c-1;bw=Math.max(4,b-a+2);bh=Math.max(4,d-c+2)}
    const innen=l.map(k=>{const n=kopie(k);if(!gr||n.in===e.id) delete n.in;delete n.hinter;if(!voll&&n.art!=='gruppe'){n.x=(k.x*B-x0)/bw;n.y=(k.y*H-y0)/bh;n.gr=k.gr*B/bw;if(n.bw) n.bw*=B/bw;if(n.rand) n.rand=n.rand*B/bw;skaliereFx(n,B/bw)}return n}),sid='o'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),z=G.w/B;
    // Mischmodus und Deckkraft einer einzelnen Ebene bleiben außen
    const neu={art:'bild',smart:sid,name:e.name||(e.art==='text'?e.text.split('\n')[0]:FORMEN[e.form]||ARTEN[e.art]),x:+((x0+bw/2)/B).toFixed(6),y:+((y0+bh/2)/H).toFixed(6),gr:+(bw/B).toFixed(6),hv:bh/bw,w:0,deck:e.deck??100,...(!gr&&e.misch?{misch:e.misch}:{}),...(e.aus?{aus:true}:{}),...(e.in?{in:e.in}:{}),...(l[0].hinter?{hinter:true}:{})};if(!gr){innen[0].deck=100;delete innen[0].misch;delete innen[0].aus}delete innen[0].schnitt;
    (s.smart??={})[sid]={name:neu.name,W:Math.max(2,Math.round(bw*z)),H:Math.max(2,Math.round(bh*z)),ebenen:innen};const ab=E.indexOf(l[0]);if(!gr&&e.schnitt) neu.schnitt=true;E.splice(ab,l.length+(gr?1:0),neu);ordne(E);this.wahl.ebene=E.indexOf(neu);this.verform=this.ebmal=null;this.fest();this.panel();this.rufe.melde('Jetzt ein Smart Object. Mit „Verdoppeln“ gibt es Kopien, die sich gemeinsam ändern.',5000);
  }
  hinein(e){this.innen=[...(this.innen||[]),e.smart];this.wahl.ebene=-1;this.verform=this.ebmal=null;this.motivAn=false;this.einpassen();this.panel()}
  hinaus(){this.innen=this.innen.slice(0,-1);this.wahl.ebene=-1;this.verform=this.ebmal=null;this.einpassen();this.fest();this.panel()}
  async ersetzeInhalt(e){ // anderes Bild an dieselbe Stelle; Lage, Maske und Verzerrung bleiben
    const foto=this.foto,n=await this.rufe.bildEbene();if(!n||this.foto!==foto||!this.E.includes(e)) return;const b=this.bilder.get(n.id),s=this.s;
    if(e.smart&&s.smart?.[e.smart]){const S=s.smart[e.smart],alt=S.H/S.W,neu=b.height/b.width;s.smart[e.smart]={name:n.name,W:b.width,H:b.height,ebenen:[{art:'bild',id:n.id,name:n.name,x:.5,y:.5,gr:1,w:0,deck:100}]};const alle=E=>{for(const k of E) if(k.smart===e.smart){k.hv*=neu/alt;k.name=n.name}};alle(s.ebenen);for(const k in s.smart) alle(s.smart[k].ebenen)}
    else{e.id=n.id;e.name=n.name;delete e.hv}this.fest();this.panel();
  }
  zeiger(){
    const c=this.c,finger=new Map();let zug=null,alt=null,tip=0;
    const px=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)/r.width*c.width,(e.clientY-r.top)/r.height*c.height]};
    c.addEventListener('pointerdown',e=>{if(!this.bereit||!this.V) return;e.preventDefault();document.activeElement?.blur?.();c.setPointerCapture(e.pointerId);finger.set(e.pointerId,[e.clientX,e.clientY]);
      if(finger.size===2){if(zug?.abbruch) zug.abbruch();zug=null;alt=this.zwei(finger);return} if(finger.size>2) return;
      const jetzt=performance.now();if(jetzt-tip<300&&!['masken','retusche','ebenen','schnitt','rahmen','allerlei'].includes(this.reiter)){const a=this.aufBild(e);this.zoom=this.zoom>1.01?1:Math.max(2,this.einsZuEins());this.m=a;this.mal();tip=0;return}tip=jetzt;
      zug=this.greif(e,px(e))});
    c.addEventListener('pointermove',e=>{this.zeigt=px(e);if(finger.has(e.pointerId)) finger.set(e.pointerId,[e.clientX,e.clientY]);
      if(finger.size===2&&alt){const n=this.zwei(finger),r=c.getBoundingClientRect(),z=this.zoom;const vorher=[this.V.x+(alt.x-r.left)/r.width*this.V.w,this.V.y+(alt.y-r.top)/r.height*this.V.h];
        this.zoom=klemm(z*n.d/alt.d,1,24);const f=z/this.zoom;this.m=[vorher[0]-((n.x-r.left)/r.width-.5)*this.V.w*f,vorher[1]-((n.y-r.top)/r.height-.5)*this.V.h*f];alt=n;this.jetzt();return}
      if(zug){zug.zieh(e,px(e));this.mal()}else if(this.reiter==='masken'&&this.malt(this.s?.masken[this.wahl.maske])||this.reiter==='ebenen'&&this.motivAn&&this.malt(this.s?.motiv)||this.malEbene()||this.reiter==='retusche'&&this.wegart==='malen') this.mal()});
    const ende=e=>{finger.delete(e.pointerId);if(finger.size<2) alt=null;if(zug&&!finger.size){zug.ende?.();zug=null;this.fest()}this.mal()};
    c.addEventListener('pointerup',ende);c.addEventListener('pointercancel',ende);c.addEventListener('pointerleave',()=>{this.zeigt=null;this.mal()});
    c.addEventListener('wheel',e=>{if(!this.bereit||!this.V) return;e.preventDefault();const a=this.aufBild(e);if(!e.ctrlKey&&this.zoom>1&&!e.metaKey&&Math.abs(e.deltaX)+Math.abs(e.deltaY)<60&&e.deltaMode===0){this.m=[this.m[0]+e.deltaX/c.clientWidth*this.V.w,this.m[1]+e.deltaY/c.clientHeight*this.V.h];this.mal();return}
      const z=this.zoom;this.zoom=klemm(z*Math.exp(-e.deltaY*(e.ctrlKey?.01:.002)),1,24);const f=z/this.zoom;this.m=[a[0]+(this.m[0]-a[0])*f,a[1]+(this.m[1]-a[1])*f];this.jetzt()},{passive:false});
    c.addEventListener('gesturestart',e=>e.preventDefault());
  }
  zwei(f){const [a,b]=[...f.values()];return {x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,d:Math.max(20,Math.hypot(a[0]-b[0],a[1]-b[1]))}}
  nah(p,weite=22){let b=null;for(const g of this.griffe||[]){const d=Math.hypot(g.p[0]-p[0],g.p[1]-p[1]),z=Math.max(weite*this.V.d,g.r||0);if(d<z&&(!b||d<b.d)) b={...g,d}}return b}
  greif(e,p){
    const a0=this.aufBild(e),q0=this.F.hin(...punkt(this.G.m,...a0)),s=this.s,vor=JSON.stringify(s),abbruch=()=>{this.foto.settings=JSON.parse(vor);this.panel()},g=this.nah(p);
    const q=e=>this.F.hin(...punkt(this.G.m,...this.aufBild(e)));
    if(this.reiter==='schnitt'){const r0=this.schnittRect(),innen=a0[0]>r0.x&&a0[0]<r0.x+r0.w&&a0[1]>r0.y&&a0[1]<r0.y+r0.h;if(!g&&!innen) return null;
      return {abbruch,zieh:e=>{const a=this.aufBild(e),dx=a[0]-a0[0],dy=a[1]-a0[1];if(g) this.zieheEcke(r0,g.was,dx,dy);else{for(const [x,y] of [[dx,dy],[dx,0],[0,dy]]) if(this.setzeSchnitt({...r0,x:r0.x+x,y:r0.y+y})) break}}}}
    if(this.reiter==='allerlei'&&s.ruht?.effekt) return null;
    if(this.reiter==='allerlei'&&/marke|karte/.test(aktiv(s))){const q=this.pz,K=aktiv(s)==='karte',P=s[aktiv(s)];if(!q||(K?P.seite==='hinten':!P.stempel)) return null;const R=stempelradius(q.B,q.H);
      if(!K&&Math.hypot(p[0]-q.X-P.sx*q.W,p[1]-q.Y-P.sy*q.G)>R*1.5) return null;const a=K?[P.gx,P.gy]:[P.sx,P.sy];this.schiebt=true;
      return {abbruch:()=>{this.schiebt=false;abbruch()},zieh:(_,n)=>{const x=a[0]+(n[0]-p[0])/(K?q.B:q.W),y=a[1]+(n[1]-p[1])/(K?q.H:q.G);if(K){P.gx=klemm(x,0,1);P.gy=klemm(y,.05,.95)}else{P.sx=klemm(x,.02,.98);P.sy=klemm(y,.02,.98)}},ende:()=>{this.schiebt=false}}}
    if(this.reiter==='allerlei'&&aktiv(s)==='comic'){const P=s.comic,q=this.pz;if(!q) return null;const u=(p[0]-q.X-(q.W-q.B)/2)/q.B,v=(p[1]-q.Y-(q.G-q.H)/2)/q.H,l=[...(P.blase?[['bx','by']]:[]),...(P.knall?[['kx','ky']]:[])].map(n=>({n,d:Math.hypot(u-P[n[0]],v-P[n[1]])})).sort((a,b)=>a.d-b.d)[0];if(!l||l.d>.35) return null;const [X,Y]=l.n,a=[P[X],P[Y]];this.schiebt=true;return {abbruch:()=>{this.schiebt=false;abbruch()},zieh:(_,n)=>{P[X]=klemm(a[0]+(n[0]-p[0])/q.B,.05,.95);P[Y]=klemm(a[1]+(n[1]-p[1])/q.H,.05,.95)},ende:()=>{this.schiebt=false}}}
    if(this.reiter==='allerlei'&&aktiv(s)==='plakat'){const P=s.plakat,q=this.pz;if(!q) return null;const h=Math.max(q.B,q.H)*1.2,a=[P.mx,P.my];this.schiebt=true;return {abbruch:()=>{this.schiebt=false;abbruch()},zieh:(_,n)=>{P.mx=klemm(a[0]+(n[0]-p[0])/(h*.69),0,1);P.my=klemm(a[1]+(n[1]-p[1])/h,.1,.95)},ende:()=>{this.schiebt=false}}}
    if(this.reiter==='allerlei'){const P=aktiv(s)==='puzzle'&&s.puzzle,q=this.pz;if(!P||!q) return null;const t=treffer(P,q.B,q.H,p[0]-q.X,p[1]-q.Y);if(!t){if(this.teil>=0){this.teil=-1;this.panel()}return null}
      const T=puzzleteile(P,q.B,q.H),heim=T.l[t.i];let l=t.lose>=0?P.lose[t.lose]:null,weit=false;const x0=l?l.x:heim.x/q.B,y0=l?l.y:heim.y/q.H,M=puzzlemass(P,q.B,q.H);this.schiebt=true;
      const fertig=()=>{this.schiebt=false};return {abbruch:()=>{fertig();abbruch()},zieh:(_,n)=>{const dx=n[0]-p[0],dy=n[1]-p[1];if(!weit&&Math.hypot(dx,dy)<7*this.V.d) return;weit=true;if(l) P.lose.splice(P.lose.indexOf(l),1);else l={i:t.i,x:x0,y:y0,w:0};P.lose.push(l);this.teil=t.i;
          const halb=Math.max(T.w,T.h)*.72,ux=Math.max(0,M.m-halb)/q.B,uy=Math.max(0,M.m-halb)/q.H;l.x=klemm(x0+dx/q.B,-ux,1+ux);l.y=klemm(y0+dy/q.H,-uy,1+uy)},
        ende:()=>{fertig();if(weit&&Math.hypot(l.x*q.B-heim.x,l.y*q.H-heim.y)<Math.min(T.w,T.h)*.28){P.lose.splice(P.lose.indexOf(l),1);this.teil=-1}else if(!weit) this.teil=l?(this.teil===t.i?-1:t.i):-1;this.panel()}}}
    if(this.reiter==='rahmen'){const R=s.rahmen;if(!R||!g) return null;const n=g.was,e0=R.ecken[n],i=n%2?1:-1,j=n<2?-1:1;return {abbruch,zieh:(_,q)=>{R.ecken[n]=Math.round(klemm(e0+((p[0]-q[0])*i+(p[1]-q[1])*j)*.7071/this.rk*330,0,100))},ende:()=>this.panel()}}
    if(this.reiter==='ebenen'&&this.alterPunkte){let weit=false;const pan=this.schwenk(e);return {zieh:n=>{if(Math.hypot(n.clientX-e.clientX,n.clientY-e.clientY)>9) weit=true;if(weit) pan?.zieh(n)},ende:()=>{if(!weit) this.alterTipp(q0)}}}
    if(this.reiter==='masken'||this.reiter==='ebenen'&&this.motivAn){const M=this.reiter==='masken'?s.masken[this.wahl.maske]:s.motiv||{art:'ki',neu:true};
      if(M&&(this.pipette||M.art==='ki'&&!this.malt(M))){let weit=false;const pan=this.schwenk(e);return {zieh:n=>{if(Math.hypot(n.clientX-e.clientX,n.clientY-e.clientY)>9) weit=true;if(weit) pan?.zieh(n)},ende:()=>{if(!weit) this.pipette?this.nimmFarbe(M,q0):this.tippeAn(M,q0)}}}
      if(this.malt(M)){const z={r:this.pinsel.r,weich:this.pinsel.weich,weg:M.art==='ki'?this.kimodus==='radieren':this.pinsel.weg,p:[q0]};(M.striche??=[]).push(z);this.mal();return {abbruch,zieh:e=>{const n=q(e),l=z.p[z.p.length-1];if(Math.hypot(n[0]-l[0],n[1]-l[1])>z.r*.12) z.p.push(n.map(v=>+v.toFixed(4)))}}}
      if(M&&g){const m0=kopie(M);return {abbruch,zieh:e=>{const n=q(e),dx=n[0]-q0[0],dy=n[1]-q0[1];
        if(g.was==='alles'){if(M.art==='linear'){M.x0=m0.x0+dx;M.x1=m0.x1+dx;M.y0=m0.y0+dy;M.y1=m0.y1+dy}else{M.x=m0.x+dx;M.y=m0.y+dy}}
        else if(g.was==='0'||g.was==='1'){M['x'+g.was]=n[0];M['y'+g.was]=n[1]}
        else{const X=(n[0]-M.x)*this.w.w,Y=(n[1]-M.y)*this.w.h,l=Math.max(8,Math.hypot(X,Y)),A=Math.atan2(Y,X)*180/Math.PI;if(g.was==='rx'){M.rx=l/this.w.w;M.w=A}else{M.ry=l/this.w.h;M.w=A-90}}}}}
    }
    if(this.reiter==='retusche'&&this.wegart!=='kreis'){if(this.fuellt) return this.schwenk(e);
      if(this.wegart==='tippen'){let weit=false;const pan=this.schwenk(e);return {zieh:n=>{if(Math.hypot(n.clientX-e.clientX,n.clientY-e.clientY)>9) weit=true;if(weit) pan?.zieh(n)},ende:()=>{if(!weit) this.wegTipp(q0)}}}
      const A=this.weg={...this.weg,striche:[...this.weg.striche]},z={r:this.wegpinsel.r,weg:this.wegpinsel.weg,p:[q0]};A.striche.push(z);this.mal();return {abbruch:()=>{A.striche.splice(A.striche.indexOf(z),1)},zieh:e=>{const n=q(e),l=z.p[z.p.length-1];if(Math.hypot(n[0]-l[0],n[1]-l[1])>z.r*.12) z.p.push(n)},ende:()=>this.panel()}}
    if(this.reiter==='retusche'){
      let f,teil='z';if(g){f=s.flecken[g.was[0]];teil=g.was[1];this.wahl.fleck=g.was[0]}
      else{if(s.flecken.length>=MAXFLECKEN){this.rufe.melde(`Mehr als ${MAXFLECKEN} Stellen gehen pro Foto noch nicht.`);return null}
        const r=this.fleckart.r,rechts=q0[0]+r*2.6<1-r?1:-1;f={x:q0[0],y:q0[1],qx:q0[0]+rechts*r*2.6,qy:q0[1],r,weich:.5,deck:1,art:this.fleckart.art};s.flecken.push(f);this.wahl.fleck=s.flecken.length-1}
      this.panel();const f0=kopie(f);return {abbruch,zieh:e=>{const n=q(e),dx=n[0]-q0[0],dy=n[1]-q0[1];if(teil==='q'||!g){f.qx=f0.qx+dx;f.qy=f0.qy+dy}else{f.x=f0.x+dx;f.y=f0.y+dy;f.qx=f0.qx+dx;f.qy=f0.qy+dy}}}}
    if(this.reiter==='ebenen'){
      let e1=this.E[this.wahl.ebene];const M=this.malEbene();
      if(M){const L=this.ebmal==='maske'?M.maske.striche??=[]:M.striche??=[],P=this.strich,o=this.ebenenort(M,p),z={r:+(P.r*this.B/o.b).toFixed(5),weich:P.weich,weg:P.weg,p:[o.p],...(this.ebmal==='pinsel'&&!P.weg?{farbe:P.farbe}:{})};L.push(z);this.mal();
        return {abbruch,zieh:(_,n)=>{const q=this.ebenenort(M,n).p,l=z.p[z.p.length-1];if(Math.hypot(q[0]-l[0],q[1]-l[1])>z.r*.12) z.p.push(q)}}}
      if(e1&&!istVoll(e1)&&e1.art!=='gruppe'){const z=this.greifForm(e1,g,p,abbruch);if(z!==undefined) return z}
      if(e1?.art==='gruppe'){const l=mitglieder(this.E,e1).filter(k=>!istVoll(k)&&k.art!=='gruppe').map(k=>[k,k.x,k.y]);if(l.length) return {abbruch,zieh:e=>{const a=this.aufBild(e);for(const [k,x,y] of l){k.x=x+a[0]-a0[0];k.y=y+a[1]-a0[1]}}}}
      if(g?.was==='gr'&&e1){const c=this.anzeige([e1.x,e1.y]),l=Math.hypot(p[0]-c[0],p[1]-c[1]),gr=e1.gr;const bw=e1.bw;return {abbruch,zieh:(_,n)=>{e1.gr=klemm(gr*Math.hypot(n[0]-c[0],n[1]-c[1])/l,.005,4);if(istBahn(e1)) e1.bw=bw*e1.gr/gr},ende:()=>this.panel()}}
      for(let i=this.E.length-1;i>=0;i--){const k=this.E[i];if(k.aus||istVoll(k)||k.art==='gruppe'||kette(this.E,k).some(g=>g.aus)) continue;const u=this.rohort(k,p),[kb,kh]=ebenenmass(this.x,k,this.bilder,this.B,this.H),q=verzerrt(k)?her(k,u,kh/kb):u,rb=8*this.V.d/Math.max(1,kb);
        if(q[0]>-rb&&q[0]<1+rb&&q[1]>-.01&&q[1]<1.01){if(this.wahl.ebene!==i){this.wahl.ebene=i;this.verform=null;this.panel()}e1=k;const o=[k.x,k.y];return {abbruch,zieh:e=>{const a=this.aufBild(e);e1.x=o[0]+a[0]-a0[0];e1.y=o[1]+a[1]-a0[1]}}}}
      if(!e1||!istVoll(e1)){this.wahl.ebene=-1;this.verform=null;this.panel()}
    }
    return this.schwenk(e);
  }
  schwenk(e){
    if(this.zoom>1){const m0=[...this.m],r=this.c.getBoundingClientRect(),V={...this.V};return {zieh:n=>{this.m=[m0[0]-(n.clientX-e.clientX)/r.width*V.w,m0[1]-(n.clientY-e.clientY)/r.height*V.h]}}}
    return null;
  }
  malt(M){return M?.art==='pinsel'||M?.art==='ki'&&/malen|radieren/.test(this.kimodus)}
  // ---- Motiv, Himmel, Farbe
  aufrecht(f,gr=768){ // ganzes Foto aufrecht, ausgewogen belichtet und ohne Bearbeitung
    const W=this.w.w,H=this.w.h,G=geometrie(null,W,H,this.foto.drehung),z=Math.min(1,gr/Math.max(W,H)),c=el('canvas',{width:Math.round(G.w*z),height:Math.round(G.h*z)}),n=neu(),a=this.w.auto();n.Exposure2012=Math.max(0,a.Exposure2012);n.Shadows2012=20;n.form=f||null;
    this.w.zeichne(n,{breite:c.width,hoehe:c.height,dreh:this.foto.drehung});c.getContext('2d',{willReadFrequently:true}).drawImage(this.w.c,0,0);this.mal();return {c,G};
  }
  inLage(m,c,G){ // aufrechte Maske in die Lage des Originals bringen
    const quer=this.foto.drehung>=5,w=quer?c.height:c.width,h=quer?c.width:c.height;if((this.foto.drehung||1)===1) return {m,w,h};const u=umkehr(G.m),a=new Float32Array(w*h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=punkt(u,(x+.5)/w,(y+.5)/h);a[y*w+x]=m[klemm(Math.floor(p[1]*c.height),0,c.height-1)*c.width+klemm(Math.floor(p[0]*c.width),0,c.width-1)]}return {m:a,w,h};
  }
  async suche(text,f,{roh,form,gr,nichts='Hier habe ich nichts Passendes gefunden.'}={}){
    if(this.sucht||!this.bereit) return null;this.sucht=true;const foto=this.foto;this.rufe.melde(text,120000);
    try{await new Promise(r=>setTimeout(r,30));const {c,G}=this.aufrecht(form,gr),m=await f(c,G);if(this.foto!==foto) return null;this.rufe.melde(m?'Fertig.':nichts,m?900:3500);return roh?m:m&&this.inLage(m,c,G)}
    catch(e){this.rufe.fehler(navigator.onLine?'Die Erkennung klappt auf diesem Gerät nicht.':'Beim ersten Mal braucht die Erkennung Internet.',e);return null}finally{this.sucht=false}
  }
  async findeMotiv(){const a=await this.suche('Sucht das Motiv … Beim ersten Mal dauert es etwas länger.',motiv);if(a){this.kimodus='dazu';this.neueMaske({art:'ki',name:'Motiv',ki:packe(a.m,a.w,a.h)})}}
  async findeHimmel(){const a=await this.suche('Sucht den Himmel … Beim ersten Mal dauert es etwas länger.',himmel);if(a){this.kimodus='dazu';this.neueMaske({art:'ki',name:'Himmel',ki:packe(a.m,a.w,a.h)})}}
  async tippeAn(M,q){
    const nur=M.neu||this.reiter==='ebenen'&&this.kimodus==='nur',weg=this.kimodus==='weg',fuer=this.motivFuer,a=await this.suche('Sucht das angetippte Motiv …',(c,G)=>{const p=punkt(umkehr(G.m),...q);return p.every(v=>v>=0&&v<=1)?tippe(c,...p):null});if(!a||!nur&&!this.s.masken.includes(M)&&this.s.motiv!==M) return;
    if(nur){ // erste Person oder Sache neu, jede weitere kommt dazu; noch einmal angetippt fällt sie wieder weg
      const S=this.s,da=!this.motivNeu&&S.motiv?.ki?this.w.maskenbild(S.motiv):null,w=this.w.mw,h=this.w.mh,drauf=da&&da[klemm(Math.floor(q[1]*h),0,h-1)*w+klemm(Math.floor(q[0]*w),0,w-1)]>127;
      if(!da) S.motiv={art:'ki',ki:packe(a.m,a.w,a.h)};else{let n=0;const m=a.m.map((v,i)=>{const x=da[Math.floor(((i/a.w|0)+.5)/a.h*h)*w+Math.floor((i%a.w+.5)/a.w*w)]/255,z=drauf?Math.min(x,1-v):Math.max(x,v);if(z>.5) n++;return z});S.motiv=n>m.length*.0005?{art:'ki',ki:packe(m,a.w,a.h)}:null}
      this.motivNeu=!S.motiv;if(S.motiv&&fuer&&!fuer.wartet&&this.S===null&&S.ebenen.includes(fuer)) fuer.hinter=true;this.fest();this.panel();this.rufe.melde(!S.motiv?'Jetzt ist nichts mehr ausgewählt. Tippe an, wer vorn stehen soll.':drauf?'Wieder weggenommen.':'Ausgewählt ist, was rot ist. Tippe weitere Personen an oder auf „Fertig“.',5000);return}
    const alt=entpacke(M.ki);if(M.ki.w!==a.w||M.ki.h!==a.h){const {w,h}=M.ki,n=new Uint8Array(a.w*a.h);for(let y=0;y<a.h;y++)for(let x=0;x<a.w;x++) n[y*a.w+x]=alt[Math.floor(y/a.h*h)*w+Math.floor(x/a.w*w)];M.ki=packe(a.m.map((v,i)=>weg?Math.min(n[i]/255,1-v):Math.max(n[i]/255,v)),a.w,a.h)}
    else M.ki=packe(a.m.map((v,i)=>weg?Math.min(alt[i]/255,1-v):Math.max(alt[i]/255,v)),a.w,a.h);
    if(M!==this.s.motiv) this.maskeZeigen=true;this.fest();this.panel();
  }
  waehleMotiv(e){this.motivFuer=e||null;this.motivAn=true;this.motivNeu=true;this.kimodus='nur';this.panel();$('#regler').scrollTop=0;this.rufe.melde('Tippe jetzt im Foto nacheinander alle an, die vorn stehen sollen.',6000)}
  motivFertig(){ // Auswahl abschließen und dorthin zurück, wo sie begonnen hat
    const da=!!this.s.motiv;if(da) for(const e of this.s.ebenen) if(e.wartet) this.hinter(e);this.motivFuer=null;this.motivAn=this.motivNeu=false;this.kimodus='dazu';if(this.nachWahl){this.reiter=this.nachWahl;this.nachWahl=null}this.fest();this.panel();if(da) this.rufe.melde('Steht jetzt vorn. Feinheiten gehen mit „Motiv verbessern“.',4000)}
  hinter(e){e.hinter=true;if(e.wartet){delete e.wartet;e.aus=false}}
  vonMaske(M){ // gute Maske aus „Masken“ übernehmen, samt gemalter Stellen; eine Umkehrung zählt dabei nicht
    this.s.motiv=kopie({art:'ki',ki:M.ki,...(M.striche?{striche:M.striche}:{})});if(this.E.includes(this.motivFuer)) this.hinter(this.motivFuer);this.motivFuer=null;this.motivAn=false;this.kimodus='dazu';this.fest();this.panel();this.rufe.melde('Maske übernommen.')}
  hinterMotiv(e){ // Ebene hinter das Motiv legen; welches, tippt man selbst an
    if(e.hinter&&this.s.motiv) e.hinter=false;else if(!this.s.motiv) return this.motivFuer===e&&this.motivAn?(this.motivFuer=null,this.motivAn=false,this.panel()):this.waehleMotiv(e);else this.hinter(e);this.fest();this.panel();
  }
  nimmFarbe(M,q){if(q.some(v=>v<0||v>1)) return;M.bereich={art:'farbe',tol:M.bereich?.tol||.22,c:this.w.farbe(...q)};this.pipette=false;this.maskeZeigen=true;this.fest();this.panel()}
  neueMaske(m){const s=this.s;if(s.masken.length>=MAXMASKEN){this.rufe.melde(`Mehr als ${MAXMASKEN} Masken gehen pro Foto noch nicht.`);return}s.masken.push({werte:{},...m});this.wahl.maske=s.masken.length-1;this.maskeZeigen=true;this.pipette=false;this.fest();this.panel()}
  // ---- Zuschnitt: Rechteck in der gedrehten Gesamtansicht
  schnittRect(){const G=this.geo(),c=geometrie(this.s.crop,this.w.w,this.w.h,this.foto.drehung),m=umkehr(G.m),a=punkt(m,...punkt(c.m,0,0)),b=punkt(m,...punkt(c.m,1,1));return {x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),w:Math.abs(b[0]-a[0]),h:Math.abs(b[1]-a[1])}}
  setzeSchnitt(r){
    const G=this.geo();if(r.w*G.w<30||r.h*G.h<30) return false;
    const F=this.F;for(const [i,j] of F.leer?[[0,0],[1,0],[0,1],[1,1]]:[0,.25,.5,.75,1].flatMap(t=>[[t,0],[t,1],[0,t],[1,t]])){const p=punkt(G.m,r.x+i*r.w,r.y+j*r.h);if(!F.gut(...p)) return false}
    const quer=this.foto.drehung>=5,W=this.w.w,H=this.w.h,a=(this.s.crop?.w||0)*Math.PI/180,C=Math.cos(a),S=Math.sin(a),m=punkt(G.m,r.x+r.w/2,r.y+r.h/2);
    let w=r.w*G.w,h=r.h*G.h;if(quer) [w,h]=[h,w];const dx=(w*C-h*S)/2/W,dy=(w*S+h*C)/2/H;
    this.s.crop={l:m[0]-dx,r:m[0]+dx,t:m[1]-dy,b:m[1]+dy,w:this.s.crop?.w||0};return true;
  }
  verhaeltnis(){const G=this.geo();if(this.verh==='frei') return 0;if(this.verh==='original') return geometrie(null,this.w.w,this.w.h,this.foto.drehung).w/geometrie(null,this.w.w,this.w.h,this.foto.drehung).h;const [a,b]=this.verh.split(':').map(Number),v=a/b;return this.hoch?1/v:v}
  zieheEcke(r,[i,j],dx,dy){
    const G=this.geo(),v=this.verhaeltnis();
    for(let t=1;t>0;t-=.1){ // stößt eine Ecke an den Bildrand, so weit wie möglich gehen
      let {x,y,w,h}=r;if(i===0){x+=dx*t;w-=dx*t}if(i===1) w+=dx*t;if(j===0){y+=dy*t;h-=dy*t}if(j===1) h+=dy*t;
      if(v){if(i===.5){const n=h*G.h*v/G.w;x+=(w-n)/2;w=n}else{const n=w*G.w/v/G.h;if(j===0) y+=h-n;else if(j===.5) y+=(h-n)/2;h=n}}
      if(this.setzeSchnitt({x,y,w,h})) return;
    }
  }
  winkel(w){ // Ausschnitt mitdrehen und nur so weit verkleinern, dass keine leeren Ecken entstehen
    const s=this.s,c=this.winkelAb??=kopie(s.crop||{l:0,t:0,r:1,b:1,w:0}),g=geometrie(c,this.w.w,this.w.h),W=this.w.w,H=this.w.h,a=w*Math.PI/180,C=Math.cos(a),S=Math.sin(a),mx=(c.l+c.r)/2,my=(c.t+c.b)/2,F=this.F;
    for(let f=1;f>.05;f-=.005){const b=g.w*f/2,h=g.h*f/2,ok=[[-1,-1],[1,-1],[1,1],[-1,1]].every(([i,j])=>{const x=mx+(b*i*C-h*j*S)/W,y=my+(b*i*S+h*j*C)/H;return F.gut(x,y)});
      if(ok){const dx=(b*C-h*S)/W,dy=(b*S+h*C)/H;s.crop={l:mx-dx,r:mx+dx,t:my-dy,b:my+dy,w};return}}
  }
  setzeVerhaeltnis(){const v=this.verhaeltnis();if(!v) return;const G=this.geo(),r=this.schnittRect();let w=r.w*G.w,h=r.h*G.h;if(w/h>v) w=h*v;else h=w/v;w/=G.w;h/=G.h;this.setzeSchnitt({x:r.x+(r.w-w)/2,y:r.y+(r.h-h)/2,w,h});this.mal();this.fest()}

  // ---- Bedienfeld
  schieber(titel,wert,min,max,schritt,grund,setz,{bahn,fertig}={}){
    const r=el('input',{type:'range',min,max,step:schritt,value:wert,'aria-label':titel}),n=el('input',{type:'number',min,max,step:schritt,value:+(+wert).toFixed(2),'aria-label':titel+', Wert'});if(bahn) r.style.setProperty('--bahn',bahn);
    const tu=(v,aus)=>{if(!Number.isFinite(v)) return;v=klemm(v,min,max);if(aus!==r) r.value=v;if(aus!==n) n.value=+v.toFixed(2);setz(v);this.mal()},ende=()=>{fertig?.();this.fest()};
    r.oninput=()=>tu(+r.value,r);r.onchange=ende;n.onchange=()=>{tu(+n.value);ende()};const null0=()=>{tu(grund);ende()};r.ondblclick=null0;
    const t=el('span',{textContent:titel,title:'Doppelt tippen setzt zurück'});let z=0;t.onclick=()=>{const j=Date.now();if(j-z<400) null0();z=j};
    return el('label',{className:'r',onclick:e=>{if(e.target===t) e.preventDefault()}},t,n,r);
  }
  reg(k,min=-100,max=100,schritt=1,titel=TITEL[k],o){return this.schieber(titel,this.s[k],min,max,schritt,ZAHLEN[k],v=>this.s[k]=v,o)}
  kopf(t,zurueck){const h=el('h3',{},t);if(zurueck) h.append(el('button',{textContent:'Zurücksetzen',onclick:()=>{zurueck();this.fest();this.panel();this.mal()}}));return h}
  nullen(...k){return ()=>{for(const n of k) this.s[n]=ZAHLEN[n]}}
  knopf(t,f,o={}){const b=el('button',{textContent:t,onclick:f});if('an' in o) b.setAttribute('aria-pressed',o.an);return b}
  reihe(...k){return el('div',{className:'knoepfe'},...k)}
  waehl(opt,wert,f,name){const s=el('select',{'aria-label':name});for(const [v,t] of opt) s.append(el('option',{value:v,textContent:t}));s.value=wert;s.onchange=()=>f(s.value);return s}
  panel(){
    const p=$('#regler'),y=this.altReiter===this.reiter?p.scrollTop:0;this.altReiter=this.reiter;this.winkelAb=null;this.formAb=undefined;[...$('#reiter').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.r===this.reiter));
    this.knoepfe();p.replaceChildren(...this['p_'+this.reiter]().filter(Boolean));p.classList.toggle('gruppen',this.reiter==='grund');p.scrollTop=y;this.mal();
  }
  // große Ansicht: Licht, Farbe und Details untereinander, jeder Abschnitt zum Zuklappen
  p_grund(){
    const g=[];for(const k of [...this.p_licht(),...this.p_farbe(),...this.p_detail()].filter(Boolean)){if(k.matches('h3')||!g.length) g.push([]);g[g.length-1].push(k)}
    const name=a=>a[0].firstChild.textContent,auto=g[0].pop(),folge=['Weißabgleich','Licht','Präsenz','Farbe','Gradationskurve'];g.shift();g.sort((a,b)=>{const i=folge.indexOf(name(a)),j=folge.indexOf(name(b));return (i<0?9:i)-(j<0?9:j)});
    const zu=this.rufe.zu();return [auto,...g.map(a=>{const n=name(a),s=el('section',{className:zu.has(n)?'zu':''},...a);a[0].onclick=e=>{if(e.target!==a[0]) return;zu.has(n)?zu.delete(n):zu.add(n);s.classList.toggle('zu');this.rufe.zuGeaendert()};return s})];
  }
  umstellen(an){const r=this.reiter;if(an&&/^(licht|farbe|detail)$/.test(r)) this.reiter='grund';else if(!an&&r==='grund') this.reiter='licht';if(r!==this.reiter&&this.foto) this.panel();else if(this.foto) this.mal()}
  stilliste(){return this.rufe.stile().map(t=>({name:t.name,an:istStil(this.s,t.w),f:()=>this.ersetze(mitStil(this.s,t.w))}))}
  schritte(){ // Verlauf, neueste zuerst
    const N={crop:'Zuschnitt',form:'Gerade Linien',objektiv:'Objektiv',motiv:'Motiv',entfernt:'Entfernt',smart:'Smart Object',rahmen:'Rahmen',alter:'Alter',gesicht:'Gesicht',ruht:'Ein- oder ausgeblendet',effekt:'Effekt',masken:'Maske',flecken:'Retusche',ebenen:'Ebene',kurven:'Gradationskurve',ConvertToGrayscale:'Schwarzweiß',IncrementalTemperature:'Temperatur',IncrementalTint:'Tönung',Sharpness:'Schärfen',LuminanceSmoothing:'Rauschen verringern',ColorNoiseReduction:'Farbrauschen verringern'},art=k=>N[k]||TITEL[k]||EFFEKTE[k]||(/Adjustment|GrayMixer/.test(k)?'Farben einzeln':/SplitToning|ColorGrade/.test(k)?'Color-Grading':/Vignette/.test(k)?'Vignette':/Grain/.test(k)?'Körnung':/Parametric/.test(k)?'Gradationskurve':'Änderung'),o=this.folge.map(j=>JSON.parse(j));
    return o.map((s,i)=>{let text='Geöffnet';if(i){const a=o[i-1],k=Object.keys(s).filter(k=>JSON.stringify(s[k])!==JSON.stringify(a[k])),n=[...new Set(k.map(art))],st=n.length>2&&this.rufe.stile().find(t=>istStil(s,t.w));text=st?`Stil: ${st.name}`:n.length>2?'Mehrere Einstellungen':n.join(', ');if(k.length===1&&typeof s[k[0]]==='number') text+=`  ${s[k[0]]>0?'+':''}${String(+s[k[0]].toFixed(2)).replace('.',',')}`}return {text,an:i===this.stand,f:()=>this.zurueck(i-this.stand)}}).reverse();
  }
  p_licht(){
    const L=['Exposure2012','Contrast2012','Highlights2012','Shadows2012','Whites2012','Blacks2012'];
    return [this.kopf('Stile'),this.reihe(...this.rufe.stile().map(t=>this.knopf(t.name,()=>this.ersetze(mitStil(this.s,t.w)),{an:istStil(this.s,t.w)})),this.knopf('+ Stil merken',()=>this.rufe.stilMerken(this.foto))),
      this.reihe(this.knopf('Automatisch',()=>{if(!this.bereit) return;Object.assign(this.s,this.w.auto());this.fest();this.panel()}),this.knopf('Über-/Unterbelichtung zeigen',()=>{this.warn=!this.warn;this.panel()},{an:!!this.warn})),
      this.kopf('Licht',this.nullen(...L)),this.reg('Exposure2012',-5,5,.01),...L.slice(1).map(k=>this.reg(k)),
      this.kopf('Präsenz',this.nullen('Texture','Clarity2012','Dehaze')),this.reg('Texture'),this.reg('Clarity2012'),this.reg('Dehaze'),
      this.kopf('Gradationskurve',()=>{this.s.kurven=neu().kurven;this.nullen('ParametricShadows','ParametricDarks','ParametricLights','ParametricHighlights')()}),
      this.reihe(...[['rgb','Alle'],['r','Rot'],['g','Grün'],['b','Blau']].map(([k,t])=>this.knopf(t,()=>{this.kanal=k;this.panel()},{an:this.kanal===k}))),this.kurvenfeld(),
      el('p',{className:'klein',textContent:'Tippen setzt einen Punkt, zum Entfernen aus dem Feld ziehen.'}),
      this.reg('ParametricHighlights',-100,100,1,'Lichter (Kurve)'),this.reg('ParametricLights',-100,100,1,'Helle Töne'),this.reg('ParametricDarks',-100,100,1,'Dunkle Töne'),this.reg('ParametricShadows',-100,100,1,'Tiefen (Kurve)')];
  }
  kurvenfeld(K=()=>this.s.kurven){
    const c=el('canvas',{id:'kurve',width:512,height:512,'aria-label':'Gradationskurve'}),x=c.getContext('2d'),P=()=>K()[this.kanal];let i=-1;
    const mal=()=>{x.clearRect(0,0,512,512);x.strokeStyle='#626266';x.lineWidth=2;x.beginPath();for(let k=1;k<4;k++){x.moveTo(k*128,0);x.lineTo(k*128,512);x.moveTo(0,k*128);x.lineTo(512,k*128)}x.moveTo(0,512);x.lineTo(512,0);x.stroke();
      const f=kurve(P());x.strokeStyle=x.fillStyle={rgb:'#eee',r:'#f2655c',g:'#62c466',b:'#6a93ff'}[this.kanal];x.lineWidth=4;x.beginPath();for(let k=0;k<=128;k++) x.lineTo(k*4,512-klemm(f(k/128),0,255)*2.008);x.stroke();for(const q of P()){x.beginPath();x.arc(q[0]*2.008,512-q[1]*2.008,10,0,7);x.fill()}};
    const ort=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)/r.width*255,255-(e.clientY-r.top)/r.height*255]};
    c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);const q=ort(e),p=P();i=p.findIndex(a=>Math.hypot(a[0]-q[0],a[1]-q[1])<20);if(i<0){const n=q.map(v=>klemm(Math.round(v),0,255));if(p.some(a=>Math.abs(a[0]-n[0])<4)) return;p.push(n);p.sort((a,b)=>a[0]-b[0]);i=p.indexOf(n)}mal();this.mal()};
    c.onpointermove=e=>{if(i<0) return;const q=ort(e),p=P();if(p.length>2&&i>0&&i<p.length-1&&(q[1]<-30||q[1]>285)){p.splice(i,1);i=-1}else{const a=i?p[i-1][0]+4:0,b=i<p.length-1?p[i+1][0]-4:255;p[i][0]=klemm(Math.round(q[0]),a,b);p[i][1]=klemm(Math.round(q[1]),0,255)}mal();this.mal()};
    c.onpointerup=c.onpointercancel=()=>{i=-1;this.fest()};mal();return c;
  }
  p_farbe(){
    const s=this.s,roh=this.w.roh&&this.bereit,wb=this.w.weiss||{T:5500,tint:0},T=s.Temperature||Math.round(wb.T),N=s.Tint??Math.round(wb.tint);
    const weiss=roh?[this.schieber('Temperatur (Kelvin)',T,2000,12000,50,Math.round(wb.T),v=>{s.Temperature=v;s.Tint??=Math.round(wb.tint)},{bahn:WARM}),this.schieber('Tönung',N,-150,150,1,Math.round(wb.tint),v=>{s.Tint=v;s.Temperature??=Math.round(wb.T)},{bahn:TOEN})]
      :[this.reg('IncrementalTemperature',-100,100,1,'Temperatur',{bahn:WARM}),this.reg('IncrementalTint',-100,100,1,'Tönung',{bahn:TOEN})];
    const r=[this.kopf('Weißabgleich',()=>{s.Temperature=s.Tint=null;s.IncrementalTemperature=s.IncrementalTint=0}),...weiss,this.kopf('Farbe',this.nullen('Vibrance','Saturation')),this.reg('Vibrance'),this.reg('Saturation'),
      this.reihe(this.knopf('Schwarzweiß',()=>{s.ConvertToGrayscale=!s.ConvertToGrayscale;this.fest();this.panel()},{an:s.ConvertToGrayscale}))];
    if(s.ConvertToGrayscale) r.push(this.kopf('Helligkeit je Farbe',this.nullen(...FARBEN.map(f=>'GrayMixer'+f))),...FARBEN.map(f=>this.reg('GrayMixer'+f,-100,100,1,NAMEN[f],{bahn:FARBE[f]})));
    else r.push(this.kopf('Farben einzeln',this.nullen(...FARBEN.map(f=>this.farbreiter+'Adjustment'+f))),this.reihe(...[['Hue','Farbton'],['Saturation','Sättigung'],['Luminance','Luminanz']].map(([k,t])=>this.knopf(t,()=>{this.farbreiter=k;this.panel()},{an:this.farbreiter===k}))),...FARBEN.map(f=>this.reg(this.farbreiter+'Adjustment'+f,-100,100,1,NAMEN[f],{bahn:FARBE[f]})));
    const bunt='linear-gradient(90deg,red,#ff0,lime,cyan,blue,#f0f,red)';
    r.push(this.kopf('Color-Grading',this.nullen('SplitToningShadowHue','SplitToningShadowSaturation','SplitToningHighlightHue','SplitToningHighlightSaturation','ColorGradeMidtoneHue','ColorGradeMidtoneSat','ColorGradeShadowLum','ColorGradeMidtoneLum','ColorGradeHighlightLum')));
    for(const [t,h,sa,l] of [['Tiefen','SplitToningShadowHue','SplitToningShadowSaturation','ColorGradeShadowLum'],['Mitten','ColorGradeMidtoneHue','ColorGradeMidtoneSat','ColorGradeMidtoneLum'],['Lichter','SplitToningHighlightHue','SplitToningHighlightSaturation','ColorGradeHighlightLum']]) r.push(this.reg(h,0,360,1,t+': Farbton',{bahn:bunt}),this.reg(sa,0,100,1,t+': Sättigung'),this.reg(l,-100,100,1,t+': Helligkeit'));
    return r;
  }
  p_detail(){return [this.kopf('Schärfen',this.nullen('Sharpness','SharpenRadius')),this.reg('Sharpness',0,150,1,'Betrag'),this.reg('SharpenRadius',.5,3,.1,'Radius'),this.kopf('Rauschen verringern',this.nullen('LuminanceSmoothing','ColorNoiseReduction')),this.reg('LuminanceSmoothing',0,100,1,'Helligkeit'),this.reg('ColorNoiseReduction',0,100,1,'Farbe'),el('p',{className:'klein',textContent:'Schärfe und Rauschen am besten bei 100 % beurteilen.'}),
    this.kopf('Vignette',this.nullen('PostCropVignetteAmount','PostCropVignetteMidpoint','PostCropVignetteFeather')),this.reg('PostCropVignetteAmount',-100,100,1,'Betrag'),this.reg('PostCropVignetteMidpoint',0,100,1,'Mittelpunkt'),this.reg('PostCropVignetteFeather',0,100,1,'Weiche Kante'),this.kopf('Körnung',this.nullen('GrainAmount','GrainSize')),this.reg('GrainAmount',0,100,1,'Stärke'),this.reg('GrainSize',0,100,1,'Größe'),...this.objektivregler()]}
  // ---- Objektiv
  objektivregler(){
    const O=this.s.objektiv,i=this.foto.info||{},neu=()=>{this.fest();this.panel()},wahl=async o=>{try{const {crop}=await finde(i);this.s.objektiv=werte(o,i,crop);this.objliste=null;neu()}catch(e){this.rufe.fehler('Die Objektivdaten lassen sich nicht laden.',e)}},r=[this.kopf('Objektiv',O?()=>{this.s.objektiv=null}:null)];
    if(O) r.push(el('p',{className:'klein',textContent:`${O.n}${O.d||O.v||O.t?'':': ohne Messwerte'}`}),...(O.d?[this.schieber('Verzeichnung',O.sv,0,150,1,100,v=>O.sv=v)]:[]),...(O.v?[this.schieber('Randabschattung',O.sr,0,150,1,100,v=>O.sr=v)]:[]),...(O.t?[this.reihe(this.knopf('Farbsäume entfernen',()=>{O.farb=!O.farb;neu()},{an:!!O.farb}))]:[]));
    else r.push(el('p',{className:'klein',textContent:i.objektiv?`Aufgenommen mit ${i.objektiv}.`:'In der Datei steht kein Objektiv.'}),...(this.foto.raw?[]:[el('p',{className:'klein',textContent:'Viele Kameras korrigieren JPEG schon selbst. Dann bitte nicht noch einmal.'})]),this.reihe(this.knopf('Objektiv korrigieren',async()=>{try{const {o,crop}=await finde(i);if(!o) return this.rufe.melde('Dieses Objektiv steht nicht in der Liste. Mit „Objektiv wählen“ kannst du ein ähnliches suchen.',6000);this.s.objektiv=werte(o,i,crop);neu()}catch(e){this.rufe.fehler('Die Objektivdaten lassen sich nicht laden. Beim ersten Mal braucht es Internet.',e)}})));
    const f=el('input',{type:'text',className:'voll',placeholder:'Zum Beispiel: Sigma 35mm','aria-label':'Objektiv suchen',value:this.objtext??=(i.objektiv||'').replace(/(\d+)\.0\b/g,'$1').match(/\d+(-\d+)?\s?mm|\d+-\d+/)?.[0]?.replace(/\s?mm/,'')||''}),liste=el('div',{className:'reihen'}),such=async()=>{this.objtext=f.value;if(f.value.trim().length<2) return liste.replaceChildren();try{const l=await suche(f.value);liste.replaceChildren(...l.map(o=>this.knopf(`${o.n}${o.c>1.05?` (Crop ${o.c})`:''}`,()=>wahl(o))));if(!l.length) liste.textContent='Nichts gefunden.'}catch(e){this.rufe.fehler('Die Objektivdaten lassen sich nicht laden.',e)}};f.oninput=()=>{clearTimeout(this.oz);this.oz=setTimeout(such,250)};
    r.push(this.reihe(this.knopf('Objektiv wählen',()=>{this.objliste=!this.objliste;this.panel()},{an:!!this.objliste})),...(this.objliste?[f,liste]:[]));if(this.objliste&&this.objtext) such();return r;
  }
  p_schnitt(){
    const dreh=n=>{const R={1:[6,8],6:[3,1],3:[8,6],8:[1,3],2:[7,5],7:[4,2],4:[5,7],5:[2,4]};this.foto.drehung=R[this.foto.drehung||1][n];this.rufe.geaendert(this.foto);this.panel()};
    const spiegel=()=>{const R={1:2,2:1,3:4,4:3,5:6,6:5,7:8,8:7};this.foto.drehung=R[this.foto.drehung||1];this.rufe.geaendert(this.foto);this.panel()};
    return [...this.ruhend('crop','Der Zuschnitt'),this.kopf('Zuschnitt',()=>{this.s.crop=null;this.verh='frei';this.beschneide()}),this.reihe(this.waehl([['frei','Frei'],['original','Wie Original'],['1:1','1 : 1'],['3:2','3 : 2'],['4:3','4 : 3'],['5:4','5 : 4'],['16:9','16 : 9']],this.verh,v=>{this.verh=v;if(this.bereit) this.setzeVerhaeltnis()},'Seitenverhältnis'),this.knopf('Hochformat',()=>{this.hoch=!this.hoch;this.panel();if(this.bereit) this.setzeVerhaeltnis()},{an:!!this.hoch})),
      this.schieber('Gerade ausrichten',-(this.s.crop?.w||0),-45,45,.1,0,v=>{if(this.bereit) this.winkel(-v)},{fertig:()=>this.winkelAb=null}),this.reihe(this.knopf('Links drehen',()=>dreh(1)),this.knopf('Rechts drehen',()=>dreh(0)),this.knopf('Spiegeln',spiegel)),
      this.kopf('Gerade Linien',()=>{this.s.form=null;this.beschneide()}),el('p',{className:'klein',textContent:'Richtet schiefe Hauswände auf und begradigt gewölbte Linien. Leere Ecken schneidet die App weg.'}),
      this.reihe(this.knopf('Senkrechte aufrichten',()=>this.richteAuf('senkrecht')),this.knopf('Senkrecht und waagerecht',()=>this.richteAuf('voll')),this.knopf('Raster',()=>{this.gitter=!this.gitter;this.panel()},{an:!!this.gitter})),
      this.formregler('v','Senkrecht kippen',-100,100,1,0),this.formregler('h','Waagerecht kippen',-100,100,1,0),this.formregler('d','Drehen',-12,12,.1,0),this.formregler('w','Wölbung ausgleichen',-100,100,1,0),this.formregler('g','Größe',60,140,1,100)];
  }
  formregler(k,t,a,b,schritt,grund){return this.schieber(t,(this.s.form||neueForm())[k],a,b,schritt,grund,v=>{if(!this.bereit) return;const f=this.s.form||neueForm(this.foto.drehung);this.s.form={...f,[k]:v};if(ohneForm(this.s.form)) this.s.form=null;this.beschneide()},{fertig:()=>this.formAb=undefined})}
  // Ausschnitt an die neue Form anpassen: selbst gewählter wird höchstens kleiner, sonst der größtmögliche genommen
  beschneide(){
    if(!this.bereit) return;const s=this.s,F=this.F,W=this.w.w,H=this.w.h;if(this.formAb===undefined) this.formAb=s.crop&&!s.crop.auto?kopie(s.crop):null;
    s.crop=this.formAb?schrumpfe(F,this.formAb,W,H)||groesster(F,W,H):F.leer?null:groesster(F,W,H);
  }
  async richteAuf(art){
    if(!this.bereit) return;const alt=this.s.form,r=await this.suche('Sucht gerade Linien …',c=>{const e=aufrichten(strecken(c),art);return e},{roh:true,nichts:'Hier sind zu wenige klare Linien. Mit den Reglern darunter geht es von Hand.',form:alt?.w?{...neueForm(alt.o),w:alt.w}:null});if(!r) return;
    if(r.schon&&ohneForm(alt&&{...alt,w:0,g:100})) return this.rufe.melde('Die Linien sind schon gerade.');
    this.formAb=undefined;const f={...neueForm(this.foto.drehung),w:alt?.w||0,g:alt?.g||100,v:r.v,h:r.h,d:r.d,...(r.b?{b:r.b}:{})};this.s.form=ohneForm(f)?null:f;this.beschneide();this.formAb=undefined;this.fest();this.panel();
  }
  p_masken(){
    const s=this.s,w=this.wahl,M=s.masken[w.maske],neuM=m=>this.neueMaske(m);if(!M) this.pipette=false;
    const r=[this.kopf('Masken'),el('p',{className:'klein',textContent:'Nur einen Teil des Fotos bearbeiten. Motiv und Himmel findet die App selbst, der Rest geht von Hand.'}),this.reihe(this.knopf('+ Motiv',()=>this.findeMotiv()),this.knopf('+ Himmel',()=>this.findeHimmel()),this.knopf('+ Farbe',()=>{neuM({art:'alles',name:'Farbe',bereich:{art:'farbe',tol:.22,c:this.w.farbe(...this.F.hin(...punkt(this.geo().m,.5,.5)))}});this.pipette=true;this.panel()}),this.knopf('+ Helligkeit',()=>neuM({art:'alles',name:'Helligkeit',bereich:{art:'hell',a:.65,b:1,s:.15}}))),this.reihe(this.knopf('+ Verlauf',()=>neuM({art:'linear',name:'Verlauf',...this.quer([.5,.5],[.5,.15])})),this.knopf('+ Ellipse',()=>neuM({art:'radial',name:'Ellipse',x:.5,y:.5,rx:.2,ry:.2*this.w.w/this.w.h,w:0,weich:.6})),this.knopf('+ Pinsel',()=>neuM({art:'pinsel',name:'Pinsel',striche:[]})))];
    const P=(name,werte)=>this.knopf(name,()=>{this.pinsel.weg=false;neuM({art:'pinsel',name,striche:[],werte})});r.push(el('p',{className:'klein gruppe',textContent:'Porträt: auswählen und über die Stelle malen'}),this.reihe(P('Haut weicher',{Texture:-70,Clarity2012:-20}),P('Zähne heller',{Exposure2012:.35,Saturation:-40,Temperature:-6}),P('Augen klarer',{Exposure2012:.35,Texture:30,Clarity2012:25,Saturation:10})));
    if(!this.palette.offen) s.masken.forEach((m,i)=>r.push(el('div',{className:'eintrag'},this.knopf(`${i+1}. ${m.name}`,()=>{w.maske=w.maske===i?-1:i;this.pipette=false;this.panel()},{an:w.maske===i}),this.knopf(m.aus?'Ein':'Aus',()=>{m.aus=!m.aus;this.fest();this.panel()}),this.knopf('Löschen',()=>{s.masken.splice(i,1);w.maske=-1;this.fest();this.panel()}))));
    if(M&&this.offeneTeile(M).length) return [...r,el('p',{className:'warn',textContent:`Diese Maske hat Lightroom mit KI gefunden (${this.offeneTeile(M).map(t=>({himmel:'Himmel',motiv:'Motiv',hintergrund:'Hintergrund'})[t.suche]).join(', ')}). Ihre genaue Form steht nicht in der Datei. Die App kann sie hier neu suchen, das Ergebnis ist ähnlich, aber nicht gleich.`}),this.reihe(Object.assign(this.knopf('Neu suchen',()=>this.sucheTeile(M)),{className:'go'}))];
    if(M){r.push(this.reihe(this.knopf('Maske rot zeigen',()=>{this.maskeZeigen=!this.maskeZeigen;this.panel()},{an:!!this.maskeZeigen}),this.knopf('Umkehren',()=>{M.um=!M.um;this.fest();this.panel()},{an:!!M.um})));
      if(M.art==='ki') r.push(el('p',{className:'klein',textContent:'Tippe im Foto auf weitere Personen oder Dinge, um sie dazuzunehmen oder wegzunehmen. Feinheiten gehen mit Malen und Radieren.'}),this.reihe(...[['dazu','Dazu tippen'],['weg','Weg tippen'],['malen','Malen'],['radieren','Radieren']].map(([k,t])=>this.knopf(t,()=>{this.kimodus=k;this.panel()},{an:this.kimodus===k}))));
      if(M.art==='gruppe') r.push(el('p',{className:'klein',textContent:`Aus ${M.teile.length} Teilen zusammengesetzt, übernommen aus Lightroom. Die Wirkung lässt sich ändern, die Form nicht.`}));
      if(M.art!=='alles') r.push(this.reihe(this.waehl([['','Überall in der Maske'],['hell','Nur bestimmte Helligkeit'],['farbe','Nur eine Farbe']],M.bereich?.art||'',v=>{if(v==='hell') M.bereich={art:'hell',a:.5,b:1,s:.15};else if(v==='farbe') M.bereich={art:'farbe',tol:.22,c:this.w.farbe(.5,.5)};else delete M.bereich;this.pipette=v==='farbe';this.maskeZeigen=true;this.fest();this.panel()},'Maske begrenzen')));
      const B=M.bereich;if(B?.art==='hell') r.push(this.schieber('Helligkeit von',B.a*100,0,100,1,50,v=>{B.a=Math.min(v/100,B.b)}),this.schieber('Helligkeit bis',B.b*100,0,100,1,100,v=>{B.b=Math.max(v/100,B.a)}),this.schieber('Weicher Übergang',B.s*100,1,50,1,15,v=>B.s=v/100));
      if(B?.art==='farbe') r.push(this.reihe(el('span',{className:'farbfeld',style:`background:rgb(${B.c.map(v=>Math.round(v*255))})`,title:'Gewählte Farbe'}),this.knopf(this.pipette?'Jetzt ins Foto tippen':'Farbe im Foto antippen',()=>{this.pipette=!this.pipette;this.panel()},{an:!!this.pipette})),this.schieber('Ähnliche Farben',B.tol*100,3,60,1,22,v=>B.tol=v/100));
      if(M.art==='pinsel') r.push(this.reihe(this.knopf('Malen',()=>{this.pinsel.weg=false;this.panel()},{an:!this.pinsel.weg}),this.knopf('Radieren',()=>{this.pinsel.weg=true;this.panel()},{an:this.pinsel.weg})));
      if(this.malt(M)) r.push(this.schieber('Pinselgröße',this.pinsel.r*100,.5,30,.1,5,v=>this.pinsel.r=v/100),this.schieber('Weiche Kante',this.pinsel.weich*100,0,100,1,60,v=>this.pinsel.weich=v/100));
      if(M.art==='radial') r.push(this.schieber('Weiche Kante',M.weich*100,0,100,1,60,v=>M.weich=v/100));
      r.push(this.kopf('Wirkung',()=>M.werte={}));for(const k in MASKENREGLER) r.push(this.schieber(TITEL[k],M.werte[k]||0,k==='Exposure2012'?-4:-100,k==='Exposure2012'?4:100,k==='Exposure2012'?.01:1,0,v=>{M.werte[k]=v;if(this.maskeZeigen){this.maskeZeigen=false;this.maskenknopf()}},k==='Temperature'?{bahn:WARM}:k==='Tint'?{bahn:TOEN}:{}))}
    return r;
  }
  offeneTeile(M){return (M.teile||[M]).flatMap(t=>t.teile?this.offeneTeile(t):t.suche&&!t.ki?[t]:[])}
  async sucheTeile(M){
    const fund={};for(const t of this.offeneTeile(M)){const k=t.suche==='himmel'?'himmel':'motiv',a=fund[k]??=await this.suche(k==='himmel'?'Sucht den Himmel …':'Sucht das Motiv …',k==='himmel'?himmel:motiv);if(!a||!this.s.masken.includes(M)) return;const m=t.suche==='hintergrund'?a.m.map(v=>1-v):a.m;t.ki=packe(m,a.w,a.h)}
    delete M.aus;this.kimodus='dazu';this.maskeZeigen=true;this.fest();this.panel();
  }
  maskenknopf(){[...$('#regler').querySelectorAll('button')].find(b=>b.textContent==='Maske rot zeigen')?.setAttribute('aria-pressed','false')}
  quer(a,b){if(!this.bereit) return {x0:a[0],y0:a[1],x1:b[0],y1:b[1]};const G=this.geo(),p=this.F.hin(...punkt(G.m,...a)),q=this.F.hin(...punkt(G.m,...b));return {x0:p[0],y0:p[1],x1:q[0],y1:q[1]}}
  // ---- Gesicht auffrischen
  async frischeAuf(){
    const a=await this.suche('Sucht Gesichter … Beim ersten Mal dauert es etwas länger.',(c,G)=>gesichterIn(c,G),{roh:true,gr:2400,nichts:'Hier habe ich kein Gesicht gefunden. Es sollte von vorn oder leicht von der Seite zu sehen sein.'});
    if(!a) return;const alt=this.s.gesicht;this.s.gesicht={...GVORGABE,...(alt?{falten:alt.falten,haut:alt.haut,augen:alt.augen,hals:alt.hals??0}:{}),l:a};this.fest();this.panel();this.rufe.melde(a.length===1?'Ein Gesicht aufgefrischt.':`${a.length} Gesichter aufgefrischt. Darunter wählst du, welche.`,3500);
  }
  gesichtregler(){
    const A=this.s.gesicht,r=[this.kopf('Gesicht',A?()=>{this.s.gesicht=null}:null)];
    if(!A) return [...r,this.reihe(Object.assign(this.knopf('Gesicht auffrischen',()=>this.frischeAuf()),{className:'go'})),el('p',{className:'klein',textContent:'Mildert tiefe Falten und beruhigt die Haut. Poren und Gesichtszüge bleiben.'})];
    const n=A.l.length,i=this.wahl.gesicht??-1,f=A.l[i],W=k=>(f?f[k]??A[k]:A[k])??0,setz=(k,v)=>{if(f) f[k]=v;else{A[k]=v;for(const g of A.l) delete g[k]}},regler=(t,k)=>this.schieber(t,W(k),0,100,1,GVORGABE[k],v=>setz(k,v)),alle=o=>{for(const k in o) setz(k,o[k]);this.fest();this.panel()};
    if(n>1) r.push(this.reihe(this.knopf('Alle',()=>{this.wahl.gesicht=-1;this.panel()},{an:!f}),...A.l.map((_,k)=>this.knopf(gesichtname(n,k),()=>{this.wahl.gesicht=k;this.panel()},{an:k===i}))));
    const schalter=f&&n>1?[this.reihe(this.knopf(f.aus?'Dieses Gesicht bearbeiten':'Dieses Gesicht nicht bearbeiten',()=>{f.aus=!f.aus;this.fest();this.panel()}))]:[];
    return [...r,regler('Falten mildern','falten'),regler('Haut ausgleichen','haut'),regler('Schatten unter den Augen','augen'),regler('Hals mitnehmen','hals'),this.reihe(this.knopf('Natürlich',()=>alle(GVORGABE)),this.knopf('Stärker',()=>alle({falten:80,haut:60,augen:60,hals:100}))),...schalter,el('p',{className:'klein',textContent:(n>1?f?'Die Regler gelten nur für das umrahmte Gesicht. ':'Wähle ein Gesicht, um es einzeln einzustellen. ':'')+'„Vorher“ oben zeigt den Unterschied.'})];
  }
  p_retusche(){return [...this.gesichtregler(),...this.p_entfernen()]}
  p_entfernen(){
    const F=this.s.flecken,f=F[this.wahl.fleck],z=f||this.fleckart,art=a=>{z.art=this.fleckart.art=a;this.fest();this.panel()};
    const art0=this.reihe(...[['malen','Übermalen'],['tippen','Antippen'],['kreis','Stempel']].map(([k,t])=>this.knopf(t,()=>{this.wegart=k;this.wahl.fleck=-1;this.panel()},{an:this.wegart===k})));
    if(this.wegart!=='kreis'){const A=this.weg,P=this.wegpinsel,L=this.s.entfernt||[],da=A.striche.length||A.m,los=this.knopf(this.fuellt?'Rechnet …':'Entfernen',()=>this.wegDamit());los.className='go';los.disabled=!da||!!this.fuellt;
      return [this.kopf('Aus dem Foto entfernen',L.length?()=>{this.s.entfernt=[]}:null),art0,el('p',{className:'klein',textContent:this.wegart==='malen'?'Übermale Personen, Schilder oder Flecken mit etwas Rand, am besten samt Schatten. Die App füllt die Stelle aus der Umgebung auf.':'Tippe an, was weg soll. Mit „Übermalen“ kannst du danach ergänzen, zum Beispiel den Schatten.'}),
        ...(this.wegart==='malen'?[this.reihe(this.knopf('Malen',()=>{P.weg=false;this.panel()},{an:!P.weg}),this.knopf('Radieren',()=>{P.weg=true;this.panel()},{an:P.weg})),this.schieber('Pinselgröße',P.r*100,.2,20,.1,2,v=>P.r=v/100)]:[]),this.reihe(los,...(da&&!this.fuellt?[this.knopf('Auswahl verwerfen',()=>{this.weg={striche:[]};this.panel()})]:[])),
        ...(L.length?[this.kopf('Entfernt'),el('p',{className:'klein',textContent:'„Anders füllen“ probiert eine andere Lösung für dieselbe Stelle.'})]:[]),...L.map((S,i)=>{const r=el('div',{className:'eintrag'},el('span',{textContent:`Stelle ${i+1}`}),this.knopf('Anders füllen',()=>this.entferne({stellen:[S]},L.filter(k=>k!==S),(S.saat||1)+1)),this.knopf('Zurückholen',()=>{this.s.entfernt=L.filter(k=>k!==S);this.fest();this.panel()}));if(this.fuellt) r.querySelectorAll('button').forEach(b=>b.disabled=true);return r})]}
    return [this.kopf('Aus dem Foto entfernen',F.length?()=>{this.s.flecken=[];this.wahl.fleck=-1}:null),art0,el('p',{className:'klein',textContent:'Auf die Stelle tippen. Der gestrichelte Kreis zeigt, woher der Ersatz kommt, und lässt sich verschieben.'}),
      this.reihe(this.knopf('Reparieren',()=>art('reparatur'),{an:z.art!=='kopie'}),this.knopf('Kopieren',()=>art('kopie'),{an:z.art==='kopie'})),this.schieber('Größe',z.r*100,.2,20,.1,2,v=>{z.r=v/100;this.fleckart.r=v/100}),
      ...(f?[this.schieber('Weiche Kante',f.weich*100,0,100,1,50,v=>f.weich=v/100),this.schieber('Deckkraft',f.deck*100,0,100,1,100,v=>f.deck=v/100),this.reihe(this.knopf('Stelle löschen',()=>{F.splice(this.wahl.fleck,1);this.wahl.fleck=-1;this.fest();this.panel()}))]:[]),el('p',{className:'klein',textContent:`${F.length} von ${MAXFLECKEN} Stellen benutzt.`})];
  }
  p_ebenen(){
    if(this.alterPunkte) return [this.kopf('Tier jünger oder älter'),el('p',{className:'warn',textContent:['Tippe jetzt auf das eine Auge.','Jetzt auf das andere Auge.','Und jetzt auf die Nase.'][this.alterPunkte.length]}),this.reihe(this.knopf('Abbrechen',()=>{this.alterPunkte=null;this.reiter='allerlei';this.panel()}))];
    const E=this.E,w=this.wahl,e=E[w.ebene],dazu=(k,mal)=>this.neueEbene(k,mal);if(/maske|pinsel/.test(this.ebmal||'')&&!this.malEbene()||/pfad|punkte/.test(this.ebmal||'')&&e?.form!=='pfad'&&!(e&&istBahn(e))) this.ebmal=null;if(!e) this.verform=null;
    const S=this.S,r=[this.kopf(S?`Inhalt von „${S.name}“`:'Ebenen'),...(S?[this.reihe(Object.assign(this.knopf('Fertig, zurück',()=>this.hinaus()),{className:'go'})),el('p',{className:'klein',textContent:'Änderungen gelten für alle Kopien dieses Smart Objects.'})]:[]),this.reihe(this.knopf('+ Text',()=>dazu({art:'text',text:'Dein Text',x:.5,y:.5,gr:.07,w:0,farbe:'#ffffff',deck:100,fett:true,schatten:true})),this.knopf('+ Bild',async()=>{const n=await this.rufe.bildEbene();if(n) dazu({art:'bild',id:n.id,name:n.name,x:.5,y:.5,gr:.4,w:0,deck:100})}),
      this.knopf('+ Einstellung',()=>dazu({art:'farbe',deck:100,werte:{}})),this.knopf('+ Pinsel',()=>dazu({art:'pinsel',deck:100,striche:[]},'pinsel')),this.knopf('+ Farbfläche',()=>dazu({art:'flaeche',farbe:'#e08a3c',farbe2:'#24408e',deck:50,misch:'soft-light',verlauf:'gerade',winkel:90})),
      ...(this.rufe.motivAblage()?[this.knopf('+ Kopiertes Motiv',async()=>{const a=this.rufe.motivAblage();await this.ladeAblage(a);dazu({art:'bild',id:a.id,name:'Motiv aus '+a.name,x:.5,y:.6,gr:.4,w:0,deck:100})})]:[]),this.waehl([['','+ Form …'],...Object.entries(FORMEN),['pfad','Pfad zeichnen']],'',v=>{if(!v) return;if(v==='pfad'){const G=this.geo();dazu({...neueGestalt('pfad'),gr:1,hv:G.h/G.w,teile:[{zu:false,k:[]}]},'pfad');this.punkt=null}else dazu(neueGestalt(v))},'Form einfügen'),...(S?[]:[this.knopf('Hintergrund austauschen',()=>this.neuerHintergrund()),this.knopf('Hintergrund unscharf',()=>this.unscharf())]))];
    if(!S&&PSD.test(this.foto.name)) r.splice(1,0,el('p',{className:'klein',textContent:'Das ist eine Photoshop-Datei. Hier siehst du das fertige Gesamtbild. Mit ihren einzelnen Ebenen öffnet sie sich als neues Foto, die Datei selbst bleibt unverändert.'}),this.reihe(Object.assign(this.knopf('Photoshop-Ebenen öffnen',()=>this.rufe.psdOeffnen(this.foto)),{className:'go'})));
    if(!E.length) r.push(el('p',{className:'klein',textContent:'Ebenen liegen über dem Foto oder hinter dem Motiv. Jede lässt sich ausblenden, mischen und mit einer Maske teilweise verdecken. Das Foto selbst bleibt unverändert.'}));
    if(!this.palette.offen) for(let i=E.length-1;i>=0;i--){const k=E[i];r.push(el('div',{className:'eintrag'+(k.in?' innen':'')+(k.schnitt?' schnitt':'')},this.knopf(ebenenname(k)+(k.maske?' (Maske)':''),()=>{w.ebene=w.ebene===i?-1:i;this.ebmal=this.verform=null;this.panel()},{an:w.ebene===i}),this.knopf(k.aus?'Ein':'Aus',()=>{k.aus=!k.aus;this.fest();this.panel()})))}
    if(e) r.push(...this.ebenenregler(e));
    if(!this.s.motiv&&this.motivAn&&!E.includes(this.motivFuer)&&!this.nachWahl) this.motivAn=false;
    if(this.motivAn&&this.kimodus==='nur') r.splice(1,1,el('p',{className:'warn',textContent:this.motivNeu?'Tippe im Foto auf die Person oder Sache, die vorn stehen soll. Danach kannst du weitere antippen.':'Rot bleibt vorn. Tippe weitere Personen an, um sie dazuzunehmen, oder noch einmal auf dieselbe, um sie wegzunehmen.'}),this.reihe(Object.assign(this.knopf(this.motivNeu?'Abbrechen':'Fertig',()=>this.motivFertig()),{className:this.motivNeu?'':'go'})));
    const fertig=this.s.masken.filter(m=>m.art==='ki'&&m.ki&&m.name!=='Himmel').map(m=>this.knopf(`Maske „${m.name}“ nehmen`,()=>this.vonMaske(m)));
    if(this.motivAn&&this.kimodus==='nur'&&!this.s.motiv&&fertig.length) r.splice(2,0,this.reihe(...fertig));
    if(this.s.motiv&&!S){r.push(this.kopf('Freigestelltes Motiv'),this.reihe(this.knopf('Andere auswählen',()=>this.waehleMotiv(),{an:!!(this.motivAn&&this.kimodus==='nur'&&this.motivNeu)}),this.knopf('Noch jemanden dazu',()=>{this.motivAn=true;this.motivNeu=false;this.motivFuer=null;this.kimodus='nur';this.panel();$('#regler').scrollTop=0},{an:!!(this.motivAn&&this.kimodus==='nur'&&!this.motivNeu)}),this.knopf('Motiv kopieren',()=>this.kopiereMotiv()),this.knopf('Motiv versetzen',()=>this.versetzeMotiv()),...fertig,this.knopf('Motiv verbessern',()=>{const an=this.motivAn&&this.kimodus!=='nur';this.motivAn=!an;if(this.kimodus==='nur') this.kimodus='dazu';this.panel()},{an:!!(this.motivAn&&this.kimodus!=='nur')})));
      if(this.motivAn&&this.kimodus!=='nur'){r.push(el('p',{className:'klein',textContent:'Rot ist, was vorn bleibt. Mit „Weg tippen“ nimmst du Störendes heraus, Reste gehen mit „Radieren“. Zum Verschieben der Ebenen danach wieder ausschalten.'}),this.reihe(...[['dazu','Dazu tippen'],['weg','Weg tippen'],['malen','Malen'],['radieren','Radieren']].map(([k,t])=>this.knopf(t,()=>{this.kimodus=k;this.panel()},{an:this.kimodus===k}))));
        if(this.malt(this.s.motiv)) r.push(this.schieber('Pinselgröße',this.pinsel.r*100,.5,30,.1,5,v=>this.pinsel.r=v/100),this.schieber('Weiche Kante',this.pinsel.weich*100,0,100,1,60,v=>this.pinsel.weich=v/100))}}
    return r;
  }
  // ---- Ebenen
  neueEbene(k,mal){const E=this.E,da=E[this.wahl.ebene];if(da){E.splice(E.indexOf(da)+1,0,k);if(da.in) k.in=da.in}else E.push(k);while(E[E.indexOf(k)+1]?.schnitt){const i=E.indexOf(k);[E[i],E[i+1]]=[E[i+1],E[i]]}ordne(E);this.wahl.ebene=E.indexOf(k);this.verform=null;this.ebmal=mal||null;if(mal) this.strich.weg=false;this.fest();this.panel()}
  loescheEbene(e){const E=this.E,i=E.indexOf(e);if(i<0) return;if(e.art==='gruppe') for(const k of [...mitglieder(E,e),e]) E.splice(E.indexOf(k),1);else{E.splice(i,1);if(E[i]?.schnitt&&!e.schnitt) for(let j=i;E[j]?.schnitt;j++) delete E[j].schnitt}this.wahl.ebene=-1;this.ebmal=this.verform=null;ordne(E)}
  unscharf(){ // Einstellungsebene mit Weichzeichner, die nur hinter dem Motiv wirkt
    const e={art:'farbe',name:'Hintergrund unscharf',deck:100,werte:{},filter:{weich:.012}},E=this.s.ebenen;E.unshift(e);ordne(E);this.wahl.ebene=E.indexOf(e);if(this.s.motiv) e.hinter=true;else{e.aus=e.wartet=true;this.waehleMotiv(e)}this.fest();this.panel();
  }
  async neuerHintergrund(){
    if(!this.bereit) return;const foto=this.foto,n=await this.rufe.bildEbene();if(!n||this.foto!==foto) return;const b=this.bilder.get(n.id),G=this.geo(),E=this.E,e={art:'bild',id:n.id,name:n.name,x:.5,y:.5,gr:+Math.max(1,G.h/G.w*b.width/b.height).toFixed(4),w:0,deck:100};E.unshift(e);ordne(E);this.wahl.ebene=E.indexOf(e);
    if(this.s.motiv) e.hinter=true;else{e.aus=e.wartet=true;this.waehleMotiv(e)}this.fest();this.panel();
  }
  malEbene(){const e=this.reiter==='ebenen'&&!this.motivAn&&this.E[this.wahl.ebene];return e&&(this.ebmal==='pinsel'&&e.art==='pinsel'||this.ebmal==='maske'&&e.maske)?e:null}
  ebenenort(e,p){ // Punkt auf der Bühne → Lage im Rechteck der Ebene, dazu deren Breite
    const [b,h]=ebenenmass(this.x,e,this.bilder,this.B,this.H),c=this.anzeige(istVoll(e)?[.5,.5]:[e.x,e.y]),w=istVoll(e)?0:-(e.w||0)*Math.PI/180,X=p[0]-c[0],Y=p[1]-c[1],x=(X*Math.cos(w)-Y*Math.sin(w))*(e.spiegel?-1:1);let q=[x/b+.5,(X*Math.sin(w)+Y*Math.cos(w))/h+.5];if(!istVoll(e)&&verzerrt(e)){if(e.spiegel) q[0]=1-q[0];q=her(e,q,h/b);if(e.spiegel) q[0]=1-q[0]}return {p:q.map(v=>+v.toFixed(4)),b}}
  async freistellen(e){ // Motiv im eingefügten Bild suchen und den Rest per Maske verdecken
    const b=this.bilder.get(e.id),foto=this.foto;if(!b||this.sucht) return;this.sucht=true;this.rufe.melde('Sucht das Motiv … Beim ersten Mal dauert es etwas länger.',120000);
    try{await new Promise(r=>setTimeout(r,30));const z=Math.min(1,768/Math.max(b.width,b.height)),c=el('canvas',{width:Math.max(1,Math.round(b.width*z)),height:Math.max(1,Math.round(b.height*z))});c.getContext('2d',{willReadFrequently:true}).drawImage(b,0,0,c.width,c.height);const m=await motiv(c);if(this.foto!==foto||!this.E.includes(e)) return;e.maske={ki:packe(m,c.width,c.height)};this.ebmal=null;this.fest();this.panel();this.rufe.melde('Freigestellt. Feinheiten gehen mit „Maske malen“.',4000)}
    catch(x){this.rufe.fehler(navigator.onLine?'Die Erkennung klappt auf diesem Gerät nicht.':'Beim ersten Mal braucht die Erkennung Internet.',x)}finally{this.sucht=false}
  }
  ebenenregler(e){
    const E=this.E,w=this.wahl,i=E.indexOf(e),r=[],gr=e.art==='gruppe',voll=istVoll(e),traeger=E.slice(0,i).findLast(k=>!k.schnitt),neu=()=>{this.fest();this.panel()},tausch=n=>{if(!schiebe(E,e,n)) return;w.ebene=E.indexOf(e);neu()},farbe=(k,t)=>{const f=el('input',{type:'color',value:e[k],'aria-label':t});f.oninput=()=>{e[k]=f.value;if(/^farbe2?$/.test(k)) delete e.stufen;if(k==='farbe'&&e.muster) e.muster.farbe=f.value;this.mal()};f.onchange=()=>this.fest();return f};
    if(this.ebmal==='pfad') return [this.kopf(istBahn(e)?'Bahn zeichnen':'Pfad zeichnen'),el('p',{className:'warn',textContent:'Tippe Punkt für Punkt ins Bild. Mit gedrücktem Finger oder Stift ziehen macht eine Kurve. Tippe zum Schließen wieder auf den ersten Punkt.'}),this.reihe(Object.assign(this.knopf('Fertig',()=>this.pfadFertig(e)),{className:'go'}),this.knopf('Letzten Punkt löschen',()=>{e.teile[0].k.pop();this.punkt=null;this.fest();this.panel()}))];
    r.push(this.kopf(e.smart?'Smart Object':ARTEN[e.art]));if(gr||voll||e.art==='vektor'){const f=this.feld(e,'name','Name',ARTEN[e.art]),n=f.querySelector('input'),alt=n.onchange;n.onchange=()=>{alt();this.panel()};r.push(f)}
    if(e.art==='text'){const t=el('textarea',{value:e.text,'aria-label':'Text'});t.oninput=()=>{aendereText(e,t.value);this.mal()};t.onchange=()=>{this.fest();const k=$('#regler .eintrag button[aria-pressed=true]');if(k) k.textContent=ebenenname(e);this.palette.melde()};
      r.push(t,this.reihe((()=>{const f=farbe('farbe','Textfarbe'),alt=f.oninput;f.oninput=()=>{for(const l of e.laeufe||[]) delete l.farbe;alt()};return f})(),this.waehl([['system-ui','Standard'],['Georgia','Georgia'],['Helvetica Neue','Helvetica'],['Futura','Futura'],['Snell Roundhand','Schreibschrift'],['American Typewriter','Schreibmaschine'],...(e.schrift&&!/^(system-ui|Georgia|Helvetica Neue|Futura|Snell Roundhand|American Typewriter)$/.test(e.schrift)?[[e.schrift,e.schrift+(gibts(e.schrift)?'':' (fehlt hier)')]]:[])],e.schrift||'system-ui',v=>{for(const l of e.laeufe||[]) delete l.schrift;e.schrift=v;this.fest();this.mal()},'Schrift'),this.knopf('Fett',()=>{e.fett=!e.fett;for(const l of e.laeufe||[]) delete l.fett;neu()},{an:!!e.fett}),this.knopf('Kursiv',()=>{e.kursiv=!e.kursiv;for(const l of e.laeufe||[]) delete l.kursiv;neu()},{an:!!e.kursiv}),this.knopf('Schatten',()=>{e.schatten=!e.schatten;neu()},{an:!!e.schatten})),this.reihe(...[['links','Links'],['','Mitte'],['rechts','Rechts']].map(([v,t])=>this.knopf(t,()=>{if(v) e.ausricht=v;else delete e.ausricht;neu()},{an:(e.ausricht||'')===v}))),this.schieber('Zeilenabstand',(e.zeile||1.15)*100,60,250,1,115,v=>{e.zeile=v/100;for(const l of e.laeufe||[]) delete l.z}),this.schieber('Buchstabenabstand',e.sperr||0,-100,600,5,0,v=>{if(v) e.sperr=v;else delete e.sperr}),...(e.breit?[this.schieber('Breite des Textfelds',e.breit,2,80,.5,20,v=>e.breit=v),this.reihe(this.knopf('Ohne Umbruch',()=>{delete e.breit;neu()}))]:[]))}
    if(e.ptext) r.push(el('p',{className:'klein',textContent:'Ein Text aus Photoshop. Bis du ihn änderst, siehst du ihn genau wie dort.'}),this.reihe(Object.assign(this.knopf('Text ändern',()=>this.machText(e)),{className:'go'})));
    if(e.art==='text') r.push(...this.bahnregler(e,neu));
    if(e.smart) r.push(this.reihe(Object.assign(this.knopf('Inhalt bearbeiten',()=>this.hinein(e)),{className:'go'}),this.knopf('Inhalt ersetzen',()=>this.ersetzeInhalt(e)),this.knopf('Eigenständig machen',()=>{const k='o'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);this.s.smart[k]=kopie(this.s.smart[e.smart]);e.smart=k;neu();this.rufe.melde('Diese Ebene ändert sich jetzt nicht mehr mit den anderen Kopien.')})));
    else if(e.art==='bild') r.push(this.reihe(this.knopf('Bild ersetzen',()=>this.ersetzeInhalt(e))));
    if(e.art==='vektor'){const linie=e.form==='linie';r.push(this.reihe(...(linie?[]:[this.knopf('Füllung',()=>{e.fuell=!e.fuell;if(!e.fuell&&!e.rand) e.rand=.006;neu()},{an:!!e.fuell}),...(e.fuell?[farbe('farbe','Füllfarbe')]:[])]),this.knopf('Kontur',()=>{e.rand=e.rand?0:.006;if(!e.rand) e.fuell=true;neu()},{an:!!e.rand}),...(e.rand?[farbe('randfarbe','Konturfarbe')]:[]),this.knopf('Schatten',()=>{e.schatten=!e.schatten;neu()},{an:!!e.schatten})),...(e.rand?[this.schieber('Konturbreite',e.rand*100,.1,8,.1,.6,v=>e.rand=v/100)]:[]),
        ...(/stern|vieleck/.test(e.form)?[this.schieber(e.form==='stern'?'Zacken':'Ecken',e.zahl,3,24,1,e.form==='stern'?5:6,v=>e.zahl=v)]:[]),...(e.form==='stern'?[this.schieber('Tiefe der Zacken',100-e.spitz,5,90,1,55,v=>e.spitz=100-v)]:[]),...(/rechteck|blase/.test(e.form)?[this.schieber('Runde Ecken',e.rund,0,50,1,0,v=>e.rund=v)]:[]),
        this.schieber('Höhe im Verhältnis',e.hv*100,2,400,1,100,v=>e.hv=v/100));
      if(e.form==='pfad'){const P=this.punkt&&e.teile[this.punkt.t]?.k[this.punkt.i],an=this.ebmal==='punkte';r.push(this.reihe(this.knopf('Punkte bearbeiten',()=>{this.ebmal=an?null:'punkte';this.verform=null;this.punkt=null;this.panel()},{an}),...(an&&P?[this.knopf('Ecke',()=>{P[0]=P[4]=P[2];P[1]=P[5]=P[3];neu()}),this.knopf('Kurve',()=>{const k=e.teile[this.punkt.t].k,n=k.length,i=this.punkt.i,a=k[(i+n-1)%n],b=k[(i+1)%n],dx=(b[2]-a[2])/6,dy=(b[3]-a[3])/6;P[0]=P[2]-dx;P[1]=P[3]-dy;P[4]=P[2]+dx;P[5]=P[3]+dy;neu()}),this.knopf('Punkt löschen',()=>{const t=e.teile[this.punkt.t];if(t.k.length<3) return;t.k.splice(this.punkt.i,1);this.punkt=null;neu()})]:[]),this.knopf(e.teile[0]?.zu?'Öffnen':'Schließen',()=>{for(const t of e.teile) t.zu=!e.teile[0].zu||t!==e.teile[0]&&!t.zu;neu()})))}
      else if(!linie) r.push(this.reihe(this.knopf('In Pfad umwandeln',()=>{e.teile=kopie(knoten(e));e.form='pfad';this.ebmal='punkte';this.verform=null;neu()})))}
    if(e.art==='farbe') for(const [k,t] of Object.entries(EINSTELLUNG)) r.push(this.schieber(t,e.werte[k]||0,-100,100,1,0,v=>e.werte[k]=v,k==='warm'?{bahn:WARM}:k==='toen'?{bahn:TOEN}:{}));
    if(e.art==='farbe') r.push(...this.farbzusatz(e,neu));
    if(e.art==='farbe') r.push(this.kopf('Gradationskurve',()=>{delete e.werte.kurven}),this.reihe(...[['rgb','Alle'],['r','Rot'],['g','Grün'],['b','Blau']].map(([k,t])=>this.knopf(t,()=>{this.kanal=k;this.panel()},{an:this.kanal===k}))),this.kurvenfeld(()=>e.werte.kurven??=neueKurven()));
    if(e.stufen||e.fx?.verlauf?.stufen) r.push(el('p',{className:'klein',textContent:'Der Verlauf hat mehrere Farben aus Photoshop. Änderst du hier eine Farbe, bleiben nur zwei.'}));
    if(e.werte?.matrix) r.push(this.reihe(el('span',{className:'klein',textContent:'Mit Farbmischung aus Photoshop.'}),this.knopf('Farbmischung entfernen',()=>{delete e.werte.matrix;neu()})));
    if(e.art==='flaeche'&&e.verlauf==='muster') r.push(this.schieber('Größe des Musters',e.muster.kachel*100,.2,50,.1,3,v=>e.muster.kachel=v/100));
    if(e.art==='flaeche') r.push(this.reihe(farbe('farbe','Farbe'),...(e.verlauf&&e.verlauf!=='muster'&&!e.durchsichtig?[farbe('farbe2','Zweite Farbe')]:[]),this.waehl([['','Eine Farbe'],['gerade','Verlauf'],['kreis','Verlauf im Kreis'],['muster','Muster']],e.verlauf||'',v=>{e.verlauf=v;if(v==='muster') e.muster??={art:'punkte',farbe:e.farbe,kachel:.03};neu()},'Füllung'),...(e.verlauf==='muster'?this.musterwahl(e.muster,neu):[]),...(e.verlauf&&e.verlauf!=='muster'?[this.knopf('Ins Durchsichtige',()=>{e.durchsichtig=!e.durchsichtig;neu()},{an:!!e.durchsichtig})]:[])),...(e.verlauf==='gerade'?[this.schieber('Richtung',e.winkel??90,0,360,1,90,v=>e.winkel=v)]:[]));
    const malregler=()=>{const P=this.strich;return [this.schieber('Pinselgröße',P.r*100,.1,30,.1,4,v=>P.r=v/100),this.schieber('Weiche Kante',P.weich*100,0,100,1,50,v=>P.weich=v/100)]},malt=this.ebmal;
    if(e.art==='pinsel'){const P=this.strich;r.push(this.reihe(this.knopf('Malen',()=>{this.ebmal=malt==='pinsel'&&!P.weg?null:'pinsel';P.weg=false;this.panel()},{an:malt==='pinsel'&&!P.weg}),this.knopf('Radieren',()=>{this.ebmal=malt==='pinsel'&&P.weg?null:'pinsel';P.weg=true;this.panel()},{an:malt==='pinsel'&&P.weg}),this.farbfeld(P,'farbe','Pinselfarbe')),...(malt==='pinsel'?malregler():[]))}
    if(!gr){ // „Mischen, wenn“: je Zeile dunkle und helle Stellen ausblenden, weicher Übergang
      if(!e.wenn&&!this.wennAuf) r.push(this.reihe(this.knopf('Mischen, wenn …',()=>{this.wennAuf=true;this.panel()})));
      else{const grund=()=>Array.from({length:32},(_,i)=>i%4<2?0:255),W=e.wenn||grund(),P=o=>({d:W[o+1],h:255-W[o+2]}),A=P(0),U=P(4),weich0=(()=>{for(const o of [0,4]){if(W[o+1]>0) return Math.round(100-W[o]/W[o+1]*100);if(W[o+2]<255) return Math.round((W[o+3]-W[o+2])/(255-W[o+2])*100)}return this.wennWeich??50})();
        const setz=(o,k,v,weich=weich0)=>{const Z=e.wenn?[...e.wenn]:grund(),alle=[[0,A],[4,U]];if(k) (o?U:A)[k]=v;for(const [o,q] of alle){Z[o+1]=Math.round(q.d);Z[o]=Math.round(q.d*(1-weich/100));Z[o+2]=Math.round(255-q.h);Z[o+3]=Math.round(255-q.h*(1-weich/100))}if(Z.every((x,i)=>x===(i%4<2?0:255))) delete e.wenn;else e.wenn=Z};let w=weich0;const s=(t,o,k)=>this.schieber(t,(o?U:A)[k]/2.55,0,100,1,0,v=>setz(o,k,v*2.55,w));
        r.push(this.kopf('Mischen, wenn',()=>{delete e.wenn;this.wennAuf=false}),el('p',{className:'klein',textContent:'Blendet die Ebene je nach Helligkeit aus.'}),s('Dunkles der Ebene',0,'d'),s('Helles der Ebene',0,'h'),s('Wo darunter dunkel',4,'d'),s('Wo darunter hell',4,'h'),this.schieber('Weicher Übergang',weich0,0,100,1,50,v=>{w=this.wennWeich=v;setz(0,null,0,v)}))}}
    if(gr) r.push(this.reihe(this.waehl([['','Gruppe normal'],...Object.entries({...MISCHEN,...MISCHEN_MEHR}).slice(1)],e.misch||'',v=>{if(v) e.misch=v;else delete e.misch;this.fest();this.mal()},'Mischmodus der Gruppe')));
    if(gr) r.push(el('p',{className:'klein',textContent:'Ziehen im Foto verschiebt alles in dieser Gruppe gemeinsam.'}));
    else r.push(this.reihe(...(this.S?[]:[this.knopf('Hinter Personen oder Motive',()=>this.hinterMotiv(e),{an:!!(e.hinter&&this.s.motiv)||this.motivFuer===e&&!!this.motivAn})]),...(traeger&&traeger.in===e.in&&!/^(gruppe|farbe)$/.test(traeger.art)?[this.knopf('Nur auf Ebene darunter',()=>{e.schnitt=!e.schnitt;neu()},{an:!!e.schnitt})]:[])));
    if(!gr&&!voll) r.push(this.schieber('Größe',e.gr*100,.5,e.art==='text'?40:200,.5,e.art==='text'?7:40,v=>e.gr=v/100),this.schieber('Drehung',e.w||0,-180,180,1,0,v=>e.w=v));
    if(!gr&&!voll&&!e.rahmen&&!istBahn(e)){const V=this.verform,w0=a=>this.knopf(a==='ecken'?'Ecken ziehen':'Netz ziehen',()=>{this.verform=V===a?null:a;this.ebmal=null;this.panel()},{an:V===a});
      r.push(this.kopf('Verformen',verzerrt(e)?()=>{delete e.netz;delete e.ecken;delete e.verb}:null),this.reihe(w0('ecken'),w0('netz'),this.waehl([['','Vorlage …'],...Object.entries(NETZE).map(([k,[t]])=>[k,t])],'',v=>{if(v){delete e.verb;e.netz=netzAus(NETZE[v][1]);this.verform='netz';this.ebmal=null;neu()}},'Vorlage zum Verformen')),...(V?[el('p',{className:'klein',textContent:V==='ecken'?'Zieh die vier Ecken, zum Beispiel um ein Bild auf ein Schild oder einen Bildschirm zu legen.':'Zieh an den Punkten, das Bild folgt wie ein Gummituch.'})]:[]),this.reihe(el('span',{className:'klein',textContent:'Verkrümmen'}),this.waehl([['','Ohne'],...Object.entries(KRUMM)],e.verb?.art||'',v=>{if(v){e.verb={wert:50,h:0,v:0,...e.verb,art:v};delete e.netz;if(this.verform==='netz') this.verform=null}else delete e.verb;neu()},'Verkrümmen'),...(e.verb?[this.knopf('Senkrecht',()=>{e.verb.hoch=!e.verb.hoch;neu()},{an:!!e.verb.hoch})]:[])),
        ...(e.verb?[this.schieber('Biegung',e.verb.wert,-100,100,1,50,v=>e.verb.wert=v),this.schieber('Verzerrung waagerecht',e.verb.h||0,-100,100,1,0,v=>e.verb.h=v),this.schieber('Verzerrung senkrecht',e.verb.v||0,-100,100,1,0,v=>e.verb.v=v)]:[]))}
    r.push(this.schieber('Deckkraft',e.deck??100,0,100,1,100,v=>e.deck=v));
    {const eigen=gr?mitglieder(E,e):[],g=E.filter(k=>k.art==='gruppe'&&k!==e&&!eigen.includes(k));r.push(this.reihe(...(gr?[]:[this.waehl(Object.entries({...MISCHEN,...MISCHEN_MEHR}),e.misch||'source-over',v=>{e.misch=v;this.fest();this.mal()},'Mischmodus')]),this.waehl([['','Ohne Gruppe'],...g.map(k=>[k.id,'In: '+ebenenname(k)]),['+','+ Neue Gruppe']],e.in||'',v=>{delete e.schnitt;if(v==='+'){const n={art:'gruppe',id:'g'+Math.random().toString(36).slice(2,8),name:'Gruppe '+(E.filter(k=>k.art==='gruppe').length+1),deck:100,...(e.in?{in:e.in}:{})};E.splice(E.indexOf(e)+1,0,n);e.in=n.id}else if(v) e.in=v;else delete e.in;ordne(E);w.ebene=E.indexOf(e);neu()},'Gruppe')))}
    if(!gr){const F=e.filter||{},da=FARBFILTER.some(k=>F[k])||Object.keys(FILTER).some(k=>F[k]>0),zeig=this.filterAuf||da;r.push(this.kopf('Filter',e.filter?()=>{delete e.filter}:null));if(!zeig) r.push(this.reihe(this.knopf('Filter zeigen',()=>{this.filterAuf=true;this.panel()})));
      else{for(const [k,[t,a,b,sch]] of Object.entries(FILTER)){const z=/scharf|rausch|dreh/.test(k)?1:100;r.push(this.schieber(t,(F[k]||0)*z,a,b,sch,0,v=>{(e.filter??={})[k]=v/z}));if(k==='laenge'&&F.laenge>0) r.push(this.schieber('Winkel der Bewegung',F.winkel||0,-90,90,1,0,v=>e.filter.winkel=v));if(k==='praeg'&&F.praeg>0) r.push(this.schieber('Winkel der Prägung',F.praegwinkel??135,-180,180,1,135,v=>e.filter.praegwinkel=v),this.schieber('Stärke der Prägung',F.praegkraft??100,1,500,1,100,v=>e.filter.praegkraft=v));if(k==='scharf'&&F.scharf>0) r.push(this.schieber('Radius der Schärfe',schaerfeR(F,this.B)/this.B*100,.02,1,.01,0,v=>e.filter.radius=v/100));if(k==='rausch'&&F.rausch>0) r.push(this.reihe(this.knopf('Farbiges Rauschen',()=>{e.filter.bunt=!F.bunt;neu()},{an:!!F.bunt})))}r.push(...this.farbfilter(e));if(F.maske||F.art) r.push(el('p',{className:'klein',textContent:F.maske?'Der Filter hat eine Maske aus Photoshop und wirkt nicht überall.':'Einzelne Filter haben eine eigene Deckkraft oder einen Mischmodus aus Photoshop.'}),this.reihe(this.knopf('Überall voll wirken',()=>{delete F.maske;delete F.art;neu()})));if(e.art==='farbe') r.push(el('p',{className:'klein',textContent:'Wirkt auf alles darunter. Mit „Hinter Personen oder Motive“ nur auf den Hintergrund.'}))}}
    if(e.art!=='farbe') r.push(...this.fxregler(e,neu));
    const fort=()=>{w.ebene=-1;this.ebmal=null;ordne(E);neu()};
    r.push(this.reihe(...(e.art==='bild'?[this.knopf('Spiegeln',()=>{e.spiegel=!e.spiegel;this.fest();this.mal()})]:[]),this.knopf('Nach vorn',()=>tausch(1)),this.knopf('Nach hinten',()=>tausch(-1)),...(gr?[this.knopf('In Smart Object',()=>this.umwandeln(e)),this.knopf('Gruppe auflösen',()=>{for(const k of E) if(k.in===e.id){if(e.in) k.in=e.in;else delete k.in}E.splice(i,1);fort()}),this.knopf('Gruppe löschen',()=>{for(const k of [...mitglieder(E,e),e]) E.splice(E.indexOf(k),1);fort()})]:[...(e.art!=='farbe'&&!e.smart?[this.knopf('In Smart Object',()=>this.umwandeln(e))]:[]),this.knopf('Verdoppeln',()=>{const k=kopie(e);if(!voll){k.x+=.03;k.y+=.03}E.splice(i+1,0,k);ordne(E);w.ebene=E.indexOf(k);neu()}),this.knopf('Löschen',()=>{E.splice(i,1);if(E[i]?.schnitt&&!e.schnitt) for(let j=i;E[j]?.schnitt;j++) delete E[j].schnitt;fort()})])));
    if(!gr&&!e.rahmen){const M=e.maske,P=this.strich,modus=(t,weg)=>this.knopf(t,()=>{this.ebmal=malt==='maske'&&P.weg===weg?null:'maske';P.weg=weg;this.verform=null;this.panel()},{an:malt==='maske'&&P.weg===weg}),neue=m=>{e.maske=m;this.ebmal='maske';this.verform=null;P.weg=!m.leer;neu()};
      r.push(this.kopf('Maske',M?()=>{delete e.maske;this.ebmal=null}:null));
      if(!M) r.push(el('p',{className:'klein',textContent:'Verdeckt Teile dieser Ebene, ohne etwas zu löschen.'}),this.reihe(...(e.art==='bild'&&!e.smart?[this.knopf('Motiv freistellen',()=>this.freistellen(e))]:[]),this.knopf('Teile verdecken',()=>neue({})),this.knopf('Nur Gemaltes zeigen',()=>neue({leer:true}))));
      else r.push(this.reihe(modus('Verdecken',true),modus('Wieder zeigen',false),this.knopf('Maske aus',()=>{M.aus=!M.aus;neu()},{an:!!M.aus})),...(malt==='maske'?malregler():[el('p',{className:'klein',textContent:'„Verdecken“ oder „Wieder zeigen“ wählen und im Foto malen.'})]))}
    if(e.art==='bild'&&!e.maske){const setz=a=>{e.rahmen=a?{...bildRahmen(a),...(e.rahmen?{text:e.rahmen.text,saat:e.rahmen.saat,nadel:e.rahmen.nadel,nadelfarbe:e.rahmen.nadelfarbe}:{})}:null;neu()};
      r.push(this.kopf('Rand um dieses Bild'),this.reihe(this.knopf('Ohne',()=>setz(null),{an:!e.rahmen}),...Object.entries(RAHMEN).map(([k,[t]])=>this.knopf(t,()=>setz(k),{an:e.rahmen?.art===k}))));if(e.rahmen) r.push(...this.rahmenregler(e.rahmen,true))}
    return r;
  }
  // ---- Entfernen
  wegbild(stellen){return (b,h)=>{this.w.zeichne({...neu(),entfernt:stellen},{breite:b,hoehe:h,geo:{m:[1,0,0,0,1,0,0,0,1],w:this.w.w,h:this.w.h}});const c=el('canvas',{width:b,height:h});c.getContext('2d',{willReadFrequently:true}).drawImage(this.w.c,0,0);this.mal();return c}}
  async entferne(auswahl,bleibt=this.s.entfernt||[],saat=1){ // rechnet und trägt das Ergebnis ein; true, wenn es geklappt hat
    if(!this.bereit||this.fuellt) return false;const foto=this.foto,lage=JSON.stringify(foto.settings.entfernt||[]);this.fuellt=true;this.panel();this.rufe.melde('Füllt die Stelle auf …',600000);
    try{if(this.dingeFuer!==foto) try{await new Promise(r=>setTimeout(r,30));const {c,G}=this.aufrecht(),m=await dinge(c);if(this.foto===foto){this.dinge=this.inLage(m,c,G);this.dingeFuer=foto}}catch(e){console.warn('Motive nicht erkannt',e)}
      if(this.foto!==foto) return false;const n=await entferne({B:this.w.w,H:this.w.h,bild:this.wegbild(bleibt),fertig:bleibt,saat,dinge:this.dingeFuer===foto?this.dinge:null,...auswahl},t=>{if(this.foto===foto) this.rufe.melde(`Füllt die Stelle auf … ${Math.round(t*100)} %`,600000)});
      if(this.foto!==foto||JSON.stringify(this.s.entfernt||[])!==lage){this.rufe.melde('Abgebrochen, weil sich das Foto inzwischen geändert hat.');return false}if(!n.length){this.rufe.melde('Übermale zuerst, was weg soll.');return false}
      this.s.entfernt=[...bleibt,...n];this.fest();this.rufe.melde('Fertig.',900);return true}
    catch(e){this.rufe.fehler('Das Entfernen klappt hier nicht.',e);return false}finally{this.fuellt=false;this.panel()}
  }
  async wegDamit(){const A=this.weg;if(!A.striche.length&&!A.m) return this.rufe.melde('Übermale zuerst, was weg soll.');if(await this.entferne(A)&&this.weg===A){this.weg={striche:[]};this.panel()}}
  async wegTipp(q){const a=await this.suche('Sucht das angetippte Ding …',(c,G)=>{const p=punkt(umkehr(G.m),...q);return p.every(v=>v>=0&&v<=1)?tippe(c,...p):null});if(!a||this.reiter!=='retusche') return;const A=this.weg;this.weg={striche:A.striche,m:A.m?{...a,m:a.m.map((v,i)=>Math.max(v,A.m.m[i]||0))}:a};this.panel()}
  wegzeigen(){ // blau, was verschwinden soll
    const A=this.weg;if(!A||!A.striche.length&&!A.m) return;const c=this.wegc??=document.createElement('canvas');c.width=this.c.width;c.height=this.c.height;const y=c.getContext('2d'),o=this.ausQuelle(0,0),a=this.ausQuelle(1,0),b=this.ausQuelle(0,1);
    if(A.m){const t=A.bild??=(()=>{const t=el('canvas',{width:A.m.w,height:A.m.h}),I=new ImageData(A.m.w,A.m.h);for(let i=0;i<A.m.m.length;i++){I.data[i*4]=60;I.data[i*4+1]=90;I.data[i*4+2]=255;I.data[i*4+3]=A.m.m[i]*255}t.getContext('2d').putImageData(I,0,0);return t})();y.setTransform(a[0]-o[0],a[1]-o[1],b[0]-o[0],b[1]-o[1],...o);y.drawImage(t,0,0,1,1);y.setTransform(1,0,0,1,0,0)}
    y.lineCap=y.lineJoin='round';y.strokeStyle='#3c5aff';for(const z of A.striche){y.globalCompositeOperation=z.weg?'destination-out':'source-over';y.lineWidth=2*z.r*this.w.w/this.G.w*this.B;y.beginPath();z.p.forEach((q,i)=>{const p=this.ausQuelle(...q);i?y.lineTo(...p):y.moveTo(...p);if(z.p.length===1) y.lineTo(p[0]+.1,p[1])});y.stroke()}
    this.x.globalAlpha=.55;this.x.drawImage(c,0,0);this.x.globalAlpha=1;
  }
  async versetzeMotiv(){ // Motiv ausschneiden, Lücke füllen, Motiv als Ebene an dieselbe Stelle legen
    const M=this.s.motiv,foto=this.foto;if(!M||!this.bereit||this.fuellt) return;const k=await this.kopiereMotiv(true);if(!k||this.foto!==foto) return;const m=this.w.maskenbild(M),f=Float32Array.from(m,v=>v/255);
    if(!await this.entferne({m:{m:f,w:this.w.mw,h:this.w.mh},striche:[]})) return;this.s.motiv=null;for(const e of this.E) delete e.hinter;this.wahl.ebene=-1;this.neueEbene({art:'bild',id:k.id,name:'Motiv',x:k.x,y:k.y,gr:k.gr,w:0,deck:100});this.rufe.melde('Das Motiv liegt jetzt als Ebene da. Zieh es, wohin du willst.',5000);
  }
  p_allerlei(){
    const a=aktiv(this.s),bau={puzzle:neuesPuzzle,marke:neueMarke,karte:neueKarte,streifen:neuerStreifen,plakat:neuesPlakat,zeitung:neueZeitung,zeichnung:neueZeichnung,steckbrief:neuerSteckbrief,comic:neuerComic,...Object.fromEntries(Object.entries(EXTRA).map(([k,x])=>[k,x.neu]))},nimm=k=>{this.s.effekt=k||'ohne';if(k) this.s[k]??=bau[k]();this.teil=-1;this.fest();this.panel()};
    const r=[...(a?this.ruhend('effekt','Der Effekt'):[]),this.kopf('Allerlei'),this.reihe(this.knopf('Ohne',()=>nimm(null),{an:!a})),...Object.entries(GRUPPEN).flatMap(([t,l])=>[el('p',{className:'klein gruppe',textContent:t}),this.reihe(...l.map(k=>this.knopf(EFFEKTE[k],()=>nimm(k),{an:a===k})))])];
    if(!a) return [...r,el('p',{className:'klein',textContent:'Macht aus deinem fertigen Foto etwas Neues. Dein Foto und deine Bearbeitung bleiben dabei erhalten.'}),...this.altersregler()];
    return [...r,this.kopf(EFFEKTE[a],()=>{this.s[a]=bau[a]();this.teil=-1}),...(EXTRA[a]?this.a_extra(a):this['a_'+a]()),...this.altersregler()];
  }
  a_extra(a){ // Regler nach der Beschreibung in extra.js
    const P=this.s[a],X=EXTRA[a],l=X.regler.map(([art,k,t,...w])=>art==='feld'?this.feld(P,k,t,w[0],w[1]>60?w[1]:undefined):art==='zahl'?this.schieber(t,P[k],w[0],w[1],w[2],w[3],v=>P[k]=v):art==='farbe'?this.reihe(el('span',{className:'klein',textContent:t}),this.farbfeld(P,k,t)):art==='an'?this.reihe(this.knopf(t,()=>{P[k]=!P[k];this.fest();this.panel()},{an:!!P[k]})):this.reihe(this.waehl(Object.entries(t),String(P[k]),v=>{P[k]=v;this.fest();this.panel()},k)));
    if(X.motiv) l.push(el('p',{className:'klein',textContent:this.s.motiv?'Dein freigestelltes Motiv liegt vor dem Namen.':'Tippe dein Motiv an, dann liegt sein Kopf vor dem Namen.'}),this.reihe(this.knopf(this.s.motiv?'Anderes Motiv antippen':'Motiv antippen',()=>{this.nachWahl='allerlei';this.reiter='ebenen';this.einpassen();this.waehleMotiv()})));
    const T=this.tisch(P);return [...l,...(X.ohneSchief?T.slice(0,-1):T)];
  }
  // ---- Tier jünger oder älter
  altersregler(){
    const A=this.s.alter,w=()=>{this.alterPunkte=[];this.reiter='ebenen';this.motivAn=false;this.einpassen();this.panel()};
    return [this.kopf('Tier jünger oder älter',A?()=>{this.s.alter=null}:null),...(A?[this.schieber('Jünger ← → Älter',A.wert,-100,100,1,0,v=>A.wert=v),el('p',{className:'klein',textContent:'Nach links große Welpenaugen und kurze Schnauze, nach rechts graue Schnauze und müder Blick.'}),this.reihe(this.knopf('Augen und Nase neu antippen',w))]:[el('p',{className:'klein',textContent:'Für Hund, Katze und andere Tiere: einmal Augen und Nase antippen, dann lässt sich das Alter schieben. Gesichter von Menschen verändert die App nicht.'}),this.reihe(this.knopf('Augen und Nase antippen',w))])];
  }
  async alterTipp(q){
    if(q.some(v=>v<0||v>1)||this.sucht) return;this.alterPunkte.push(q);if(this.alterPunkte.length<3) return this.panel();
    const P=this.alterPunkte,foto=this.foto;this.alterPunkte=null;const e=await this.suche('Schaut sich das Gesicht an …',async(c,G)=>{const u=umkehr(G.m),l=P.map(q=>punkt(u,...q));if(await istMensch(c,l)) return {mensch:true};const m=this.s.motiv?null:await tippe(c,(l[0][0]+l[1][0])/2,(l[0][1]+l[1][1])/2);return {m:m&&this.inLage(m,c,G)}},{roh:true});if(this.foto!==foto) return;this.reiter='allerlei';
    if(!e||e.mensch){this.panel();if(e?.mensch) this.rufe.melde('Das sieht nach einem Menschen aus. Das Alter lässt sich nur bei Tieren schieben.',6000);return}
    if(e.m) this.s.motiv={art:'ki',ki:packe(e.m.m,e.m.w,e.m.h)};const r=v=>v.map(a=>+a.toFixed(4));this.s.alter={wert:this.s.alter?.wert||60,l:r(P[0]),r:r(P[1]),n:r(P[2])};this.fest();this.panel();
  }
  feld(P,k,t,platz='',lang){const i=el(lang?'textarea':'input',{...(lang?{}:{type:'text',className:'voll'}),maxLength:lang||60,value:P[k]||'',placeholder:platz});i.oninput=()=>{P[k]=i.value;this.mal()};i.onchange=()=>this.fest();return el('label',{className:'feld'},t,i)}
  farbfeld(P,k,t){const f=el('input',{type:'color',value:P[k],'aria-label':t});f.oninput=()=>{P[k]=f.value;this.mal()};f.onchange=()=>this.fest();return f}
  tisch(P){return [this.kopf('Untergrund'),this.reihe(this.waehl(Object.entries(GRUND),P.grund,x=>{P.grund=x;this.fest();this.panel()},'Untergrund'),...(P.grund==='farbe'?[this.farbfeld(P,'grundfarbe','Farbe des Untergrunds')]:[])),this.schieber('Platz rundherum',P.rand,0,60,1,12,v=>P.rand=v),this.schieber('Schief liegen',P.schief,-15,15,.5,0,v=>P.schief=v)]}
  a_marke(){
    const P=this.s.marke;return [this.feld(P,'wert','Wert','80'),this.feld(P,'land','Schrift unten links','FOTOPOST'),this.feld(P,'text','Schrift unten rechts','Zum Beispiel: Pepi 2027'),this.reihe(el('span',{className:'klein',textContent:'Schriftfarbe'}),this.farbfeld(P,'farbe','Schriftfarbe')),
      this.kopf('Poststempel'),this.reihe(this.knopf('Stempel',()=>{P.stempel=!P.stempel;this.fest();this.panel()},{an:P.stempel}),...(P.stempel?[...[['#15151c','Schwarz'],['#9c1f1f','Rot'],['#1c3f8f','Blau'],['#f2f2f2','Weiß']].map(([f,n])=>el('button',{type:'button',className:'tupfer',title:n,'aria-label':'Stempelfarbe '+n,'aria-pressed':P.tinte===f,style:'--f:'+f,onclick:()=>{P.tinte=f;this.fest();this.panel()}}))]:[])),
      ...(P.stempel?[el('p',{className:'klein',textContent:'Den Stempel kannst du im Bild mit dem Finger verschieben.'}),this.feld(P,'ort','Ort im Stempel','FOTOWERKSTATT'),this.feld(P,'datum','Datum im Stempel')]:[]),...this.tisch(P)];
  }
  a_karte(){
    const P=this.s.karte,v=P.seite!=='hinten',h=P.seite!=='vorn';return [this.reihe(...Object.entries(SEITEN).map(([k,t])=>this.knopf(t,()=>{P.seite=k;this.fest();this.panel()},{an:P.seite===k}))),
      this.feld(P,'gruss','Gruß','Grüße aus'),this.feld(P,'ort','Ort oder Name','Zum Beispiel: Oberhausen'),...(v?[this.reihe(el('span',{className:'klein',textContent:'Schriftfarbe'}),this.farbfeld(P,'farbe','Schriftfarbe')),this.schieber('Schriftgröße',P.gr,40,200,1,100,x=>P.gr=x),el('p',{className:'klein',textContent:'Die Schrift kannst du im Bild mit dem Finger verschieben.'}),this.schieber('Weißer Rand',P.weiss,0,12,.5,4,x=>P.weiss=x)]:[]),
      ...(h?[this.kopf('Rückseite'),this.feld(P,'text','Deine Nachricht','Liebe Grüße!',600),this.feld(P,'adresse','Anschrift, eine Zeile je Angabe','Name',200),this.feld(P,'wert','Wert der Briefmarke','95'),this.reihe(this.knopf('Poststempel',()=>{P.stempel=!P.stempel;this.fest();this.panel()},{an:P.stempel})),...(P.stempel?[this.feld(P,'datum','Datum im Stempel')]:[])]:[]),...this.tisch(P)];
  }
  async holeBild(f){const n=await this.rufe.bildEbene();if(!n) return;f(n.id);this.fest();this.panel()}
  a_streifen(){
    const P=this.s.streifen;return [this.schieber('Anzahl der Bilder',P.n,2,8,1,3,v=>P.n=Math.round(v)),this.reihe(this.knopf('+ Weiteres Foto',()=>this.holeBild(id=>{P.bilder.push(id);P.n=Math.min(8,Math.max(P.n,P.bilder.length+1))})),...(P.bilder.length?[this.knopf('Nur dieses Foto',()=>{P.bilder=[];this.fest();this.panel()})]:[])),
      el('p',{className:'klein',textContent:P.bilder.length?`Mit ${P.bilder.length+1} verschiedenen Fotos.`:'Ohne weitere Fotos läuft dieses Foto über den ganzen Streifen.'}),this.reihe(...Object.entries(TOENE).map(([k,t])=>this.knopf(t,()=>{P.ton=k;this.fest();this.panel()},{an:P.ton===k}))),
      this.reihe(this.knopf('Hochkant',()=>{P.hoch=!P.hoch;this.fest();this.panel()},{an:P.hoch})),this.schieber('Gewellt',P.welle,0,100,1,35,v=>P.welle=v),this.schieber('Kratzer und Staub',P.kratzer,0,100,1,45,v=>P.kratzer=v),this.reihe(this.knopf('Andere Kratzer',()=>{P.saat=P.saat%97+1;this.fest();this.mal()})),...this.tisch(P)];
  }
  a_plakat(){
    const P=this.s.plakat,A=PLAKATE[P.art],ab=this.rufe.motivAblage(),stern=!!(this.s.motiv||P.motivId);
    return [el('p',{className:'klein',textContent:'Such dir eine Filmart aus. Die Plakate sind eigene Zeichnungen im Stil alter Filme.'}),this.reihe(...Object.entries(PLAKATE).map(([k,v])=>this.knopf(v.n,()=>{P.art=k;P.bild=null;this.fest();this.panel()},{an:!P.bild&&P.art===k})),this.knopf('Eigenes Plakat laden',()=>this.holeBild(id=>P.bild=id),{an:!!P.bild})),
      this.kopf('Der Star'),...(stern?[]:[el('p',{className:'warn',textContent:'Noch ist das ganze Foto auf dem Plakat. Tippe auf den Knopf und dann im Foto auf deinen Star, dann wird nur er ausgeschnitten.'})]),
      this.reihe(this.knopf(this.s.motiv?'Anderen Star antippen':'Star im Foto antippen',()=>{P.motivId=null;this.nachWahl='allerlei';this.reiter='ebenen';this.einpassen();this.waehleMotiv()}),...(ab&&P.motivId!==ab.id?[this.knopf('Kopiertes Motiv nehmen',async()=>{await this.ladeAblage(ab);P.motivId=ab.id;this.fest();this.panel()})]:[]),...(P.motivId?[this.knopf('Star aus diesem Foto',()=>{P.motivId=null;this.fest();this.panel()})]:[])),
      this.schieber('Größe',P.mg,30,220,1,100,v=>P.mg=v),el('p',{className:'klein',textContent:'Den Star kannst du im Bild mit dem Finger verschieben.'}),
      this.kopf('Schrift'),this.feld(P,'titel','Filmtitel',P.bild?'Ohne Titel':A.titel),this.feld(P,'oben','Zeile oben',P.bild?'':A.oben),this.feld(P,'unten','Zeile unten',P.bild?'':'Ein Film der FOTOWERKSTATT …'),this.schieber('Alter',P.alter,0,100,1,45,v=>P.alter=v),...this.tisch(P)];
  }
  a_zeitung(){
    const P=this.s.zeitung,V=vorgabe(P);return [this.feld(P,'held','Wer ist der Star?','Zum Beispiel: Pepi'),this.feld(P,'titel','Schlagzeile',V.titel),this.feld(P,'unter','Zeile darunter',V.unter,160),this.feld(P,'bildtext','Text unter dem Bild',V.bildtext,160),this.feld(P,'text','Dein Artikel','Leer lassen, dann schreibt die Redaktion einen lustigen Artikel.',4000),
      this.feld(P,'kasten','Kasten unten rechts (ein - lässt ihn weg)',V.kasten,300),this.feld(P,'name','Name der Zeitung'),this.feld(P,'datum','Datum'),this.reihe(this.knopf('Bild in Farbe',()=>{P.farbig=!P.farbig;this.fest();this.panel()},{an:P.farbig})),this.schieber('Vergilbt',P.alter,0,100,1,40,v=>P.alter=v),...this.spuren(P,true),...this.tisch(P)];
  }
  spuren(P,kaffee){ // gemeinsame Regler für benutztes Papier
    P.spuren??=50;P.kaffee??=kaffee;return [this.kopf('Gebrauchsspuren'),this.schieber('Knitter, Risse und Flecken',P.spuren,0,100,1,50,v=>P.spuren=v),this.reihe(this.knopf('Kaffeefleck',()=>{P.kaffee=!P.kaffee;this.fest();this.panel()},{an:!!P.kaffee}),this.knopf('Pfotenabdrücke',()=>{P.pfoten=!P.pfoten;this.fest();this.panel()},{an:!!P.pfoten}),this.knopf('Andere Spuren',()=>{P.saat=P.saat%97+1;this.fest();this.mal()}))]}
  a_steckbrief(){
    const P=this.s.steckbrief;return [this.feld(P,'kopf','Überschrift','GESUCHT'),this.feld(P,'name','Name',STECK.name),this.feld(P,'grund1','Weswegen?',STECK.grund1),this.feld(P,'lohn','Belohnung',STECK.lohn),this.feld(P,'unten','Kleine Zeile unten',STECK.unten,120),
      this.reihe(this.knopf(this.s.motiv?'Anderen Gesuchten antippen':'Gesuchten im Foto antippen',()=>{this.nachWahl='allerlei';this.reiter='ebenen';this.einpassen();this.waehleMotiv()}),this.knopf('Nagel',()=>{P.nagel=!P.nagel;this.fest();this.panel()},{an:P.nagel})),...this.spuren(P,false),...this.tisch(P)];
  }
  a_comic(){
    const P=this.s.comic;return [this.feld(P,'oben','Kasten oben links'),this.feld(P,'blase','Sprechblase','Leer lassen für keine',120),this.feld(P,'knall','Knall-Wort','Zum Beispiel: WUFF!'),el('p',{className:'klein',textContent:'Sprechblase und Knall-Wort kannst du im Bild mit dem Finger verschieben.'}),this.schieber('Druckpunkte',P.punkte,0,100,1,55,v=>P.punkte=v),...this.tisch(P)];
  }
  a_zeichnung(){
    const P=this.s.zeichnung;return [this.reihe(...Object.entries(STIFTE).map(([k,t])=>this.knopf(t,()=>{P.art=k;this.fest();this.panel()},{an:P.art===k}))),
      this.reihe(this.knopf('Nur das Motiv zeichnen',()=>{if(this.s.motiv) P.nur=!P.nur;else{P.nur=true;this.nachWahl='allerlei';this.reiter='ebenen';this.einpassen();return this.waehleMotiv()}this.fest();this.panel()},{an:P.nur&&!!this.s.motiv}),...(this.s.motiv?[this.knopf('Anderes Motiv antippen',()=>{this.nachWahl='allerlei';this.reiter='ebenen';this.einpassen();this.waehleMotiv()})]:[])),
      this.schieber('Kräftiger Strich',P.kraft,0,100,1,55,v=>P.kraft=v),this.schieber('Heller oder dunkler',P.hell,-60,60,1,0,v=>P.hell=v),...(P.nur&&this.s.motiv?[]:[this.schieber('Auslaufende Ränder',P.auslauf,0,100,1,40,v=>P.auslauf=v)]),this.schieber('Papierrand',P.rand2,0,25,.5,7,v=>P.rand2=v),this.feld(P,'name','Unterschrift','Dein Name'),this.reihe(this.knopf('Anders schraffieren',()=>{P.saat=P.saat%97+1;this.fest();this.mal()})),...this.tisch(P)];
  }
  async ladeAblage(ab){if(!this.bilder.has(ab.id)) await this.rufe.ladeBild(ab.id)}
  a_puzzle(){
    const P=this.s.puzzle,r=[];
    const G=this.bereit?geometrie(this.sw.crop,this.w.w,this.w.h,this.foto.drehung):null,T=G?puzzleteile(P,G.w,G.h):null,l=P.lose.find(t=>t.i===this.teil);
    const zahl=el('p',{className:'klein',textContent:T?`${T.l.length} Teile (${T.c} × ${T.r})${P.lose.length?`, ${P.lose.length} herausgenommen`:''}.`:''});
    r.push(el('p',{className:'klein',textContent:'Zieh ein Teil im Bild heraus und leg es ab, wo du willst. Nah an seinem Platz rastet es wieder ein.'}),
      this.schieber('Anzahl der Teile',P.teile,6,500,1,48,v=>{if(v===P.teile) return;P.teile=Math.round(v);P.lose=[];this.teil=-1;if(G){const t=puzzleteile(P,G.w,G.h);zahl.textContent=`${t.l.length} Teile (${t.c} × ${t.r}).`}},{fertig:()=>this.panel()}),zahl);
    if(l) r.push(this.kopf('Gewähltes Teil'),this.schieber('Drehung',l.w||0,-180,180,1,0,v=>l.w=v),this.reihe(this.knopf('Zurücklegen',()=>{P.lose.splice(P.lose.indexOf(l),1);this.teil=-1;this.fest();this.panel()})));
    r.push(this.kopf('Teile herausnehmen'),this.reihe(...[1,5,10].map(n=>this.knopf(n===1?'Eins zufällig':`${n} zufällig`,()=>{if(!G) return;streue(P,G.w,G.h,n);this.teil=-1;this.fest();this.panel()})),...(P.lose.length?[this.knopf('Alle zurücklegen',()=>{P.lose=[];this.teil=-1;this.fest();this.panel()})]:[])),
      this.kopf('Aussehen'),this.schieber('Platz rundherum',P.rand,0,100,1,25,v=>P.rand=v),this.schieber('Plastisch (3D)',P.fuge,0,100,1,50,v=>P.fuge=v));
    const f=el('input',{type:'color',value:P.farbe,'aria-label':'Farbe des Untergrunds'});f.oninput=()=>{P.farbe=f.value;this.mal()};f.onchange=()=>this.fest();
    r.push(this.reihe(this.waehl(Object.entries(GRUND),P.grund,x=>{P.grund=x;this.fest();this.panel()},'Untergrund'),...(P.grund==='farbe'?[f]:[])),this.reihe(this.knopf('Teile anders schneiden',()=>{P.saat=P.saat%97+1;this.fest();this.mal()})));
    return r;
  }
  rahmenregler(R,ebene){ // gleiche Regler für das ganze Foto und für eingefügte Bilder
    const v=RAHMEN[R.art][1],reg=(k,t,a,b,g,sch=1)=>this.schieber(t,R[k],a,b,sch,g,x=>R[k]=x),farbwahl=(k,t)=>{const f=el('input',{type:'color',value:R[k]||'#d32f2f','aria-label':t});f.oninput=()=>{R[k]=f.value;this.mal()};f.onchange=()=>this.fest();return f};
    const t=el('input',{type:'text',className:'voll',maxLength:60,value:R.text||'',placeholder:'Zum Beispiel: Sommer 1974','aria-label':'Text auf dem Rand'});t.oninput=()=>{R.text=t.value;this.mal()};t.onchange=()=>this.fest();
    return [this.kopf('Reißnadel'),this.reihe(this.waehl(Object.entries(NADELN),R.nadel||'',x=>{R.nadel=x;this.fest();this.panel()},'Reißnadel'),...(R.nadel?[farbwahl('nadelfarbe','Farbe der Reißnadel'),...[['#d32f2f','Rot'],['#1e63c4','Blau'],['#2e8b46','Grün'],['#f2c319','Gelb'],['#f4f4f4','Weiß'],['#222222','Schwarz']].map(([f,n])=>el('button',{type:'button',className:'tupfer',title:n,'aria-label':'Reißnadel '+n,'aria-pressed':R.nadelfarbe===f,style:'--f:'+f,onclick:()=>{R.nadelfarbe=f;this.fest();this.panel()}}))]:[])),
      this.kopf('Ecken anheben',()=>R.ecken=[0,0,0,0]),...['Oben links','Oben rechts','Unten links','Unten rechts'].map((n,i)=>this.schieber(n,R.ecken[i],0,100,1,0,x=>R.ecken[i]=x)),
      this.kopf('Papier'),reg('breite','Randbreite',0,20,v.breite,.5),reg('alter','Alter',0,100,v.alter),reg('welle','Wellig',0,100,v.welle),...(ebene?[]:[reg('schief','Schief liegen',-12,12,v.schief,.5)]),this.reihe(this.knopf('Andere Flecken und Kratzer',()=>{R.saat=(R.saat||1)%97+1;this.fest();this.mal()})),
      this.kopf('Text auf dem Rand'),t,...(ebene?[]:[this.kopf('Untergrund'),this.reihe(this.waehl(Object.entries(GRUND),R.grund,x=>{R.grund=x;this.fest();this.panel()},'Untergrund'),...(R.grund==='farbe'?[farbwahl('farbe','Farbe des Untergrunds')]:[])),reg('luft','Platz rundherum',0,40,v.luft)])];
  }
  p_rahmen(){
    const R=this.s.rahmen,setz=a=>{this.s.rahmen=a?{...neuerRahmen(a),...(R?{text:R.text,farbe:R.farbe,saat:R.saat,nadel:R.nadel,nadelfarbe:R.nadelfarbe}:{})}:null;this.fest();this.panel()};
    const r=[...this.ruhend('rahmen','Der Rahmen'),this.kopf('Rahmen'),this.reihe(this.knopf('Ohne',()=>setz(null),{an:!R}),...Object.entries(RAHMEN).map(([k,[t]])=>this.knopf(t,()=>setz(k),{an:R?.art===k})))];
    if(!R) return [...r,el('p',{className:'klein',textContent:'Macht aus dem Foto einen Papierabzug, auf Wunsch alt, gerissen oder mit hochgebogenen Ecken.'})];
    r.push(el('p',{className:'klein',textContent:'Zieh an den weißen Winkeln nach innen, um eine Ecke anzuheben. Die Winkel sind nur zum Anfassen da und nicht im fertigen Bild. Den Rahmen siehst du hier, in der Übersicht und im Export.'}),...this.rahmenregler(R));
    return r;
  }
  p_info(){return this.rufe.info(this.foto,{el,knopf:this.knopf.bind(this),reihe:this.reihe.bind(this),kopf:this.kopf.bind(this)})}
}
export {$,el,kopie};

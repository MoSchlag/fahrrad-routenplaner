// Große Ansicht für breite Bildschirme, aufgebaut wie ein Fotostudio-Programm: links Navigator, Katalog, Ordner und Sammlungen,
// in der Mitte Raster oder Lupe, rechts Histogramm, Stichwörter und Metadaten, unten der Filmstreifen.
// Auf schmalen Bildschirmen bleibt alles wie in index.html; die Zustände der Filter liegen immer in den dortigen Auswahlfeldern.
import {$,el} from './werkzeuge.js';
import {FARBMARKEN,farbmarke} from './ordnung.js';
const BREIT=matchMedia('(min-width:1200px) and (min-height:560px)'),ZELLE=84,SCHRIFT=[[1,'normal'],[1.25,'groß'],[1.5,'sehr groß']];
export class Ansicht{
  constructor(r){
    this.r=r;this.an=false;this.aktiv=null;this.art='raster';this.zu=new Set(['Color-Grading','Rauschen verringern','Vignette','Körnung','Farben']);this.auf=new Set();this.gross=new Map();this.zellen=new Map();
    for(const k of document.querySelectorAll('.module')) for(const [t,f] of [['Bibliothek',()=>{if(r.offen()) r.schliesse();else this.stelle('raster')}],['Entwickeln',()=>{const f=r.offen()||this.aktiv||r.liste()[0];if(f&&!r.offen()) r.oeffne(f)}],['Buch',()=>r.buch(this.gemeint())],['Diashow',()=>r.dia(this.gemeint())]]) k.append(el('button',{textContent:t,onclick:f}));
    // rechte Seite der Bibliothek einmal anlegen, danach nur füllen
    this.hi=el('canvas',{width:256,height:90,className:'lrhisto','aria-label':'Histogramm'});this.hd=el('p',{className:'lrdaten'});
    this.stil=el('select',{'aria-label':'Stil'});this.stil.onchange=()=>{const t=r.stile().find(t=>t.name===this.stil.value);if(t) r.wendeAn(this.gewaehlt(),t)};
    const dreh=(t,k,n,g)=>el('div',{className:'adhoc'},el('span',{textContent:t}),...[[-3,'«'],[-1,'‹'],[1,'›'],[3,'»']].map(([m,z])=>el('button',{textContent:z,'aria-label':`${t} ${m<0?'verringern':'erhöhen'}${Math.abs(m)>1?', stark':''}`,onclick:()=>r.regle(this.gewaehlt(),k,m*n,g)})));
    this.woerter=el('textarea',{placeholder:'Stichwörter, mit Komma getrennt','aria-label':'Stichwörter'});this.woerter.onchange=()=>this.setzeWoerter(this.woerter.value);
    this.vor=el('div',{className:'vorschlag'});this.wsuche=el('input',{type:'search',placeholder:'Stichwörter filtern','aria-label':'Stichwörter filtern'});this.wsuche.oninput=()=>this.wortliste();this.wl=el('div',{className:'baum wortliste'});this.meta=el('dl');
    $('#rechts').append(...this.tafel([['Histogramm',this.hi,this.hd],['Mit der Auswahl',this.aktionen=el('div')],['Ad-hoc-Entwicklung',el('div',{className:'adhoc eins'},el('span',{textContent:'Stil'}),this.stil),dreh('Belichtung','Exposure2012',1/3,5),dreh('Kontrast','Contrast2012',5,100),dreh('Lichter','Highlights2012',10,100),dreh('Tiefen','Shadows2012',10,100),dreh('Dynamik','Vibrance',5,100)],['Stichwörter festlegen',this.woerter,el('p',{className:'klein',textContent:'Vorschläge'}),this.vor],['Stichwortliste',this.wsuche,this.wl],['Metadaten',this.meta]]));
    for(const b of document.querySelectorAll('.schrift')) b.onclick=()=>{const i=(SCHRIFT.findIndex(s=>s[0]===this.z)+1)%SCHRIFT.length;this.schrift(SCHRIFT[i][0]);r.merkeSchrift(this.z);r.melde('Schrift: '+SCHRIFT[i][1])};this.schrift(1.25);
    this.leiste();
    $('#links').addEventListener('pointerdown',()=>this.haelt=true,true);for(const a of ['pointerup','pointercancel']) addEventListener(a,()=>{if(this.haelt) setTimeout(()=>{this.haelt=false;if(this.nachher){this.nachher=false;this.links()}},0)},true);
    $('#film').onscroll=()=>this.streifen();$('#film').onclick=e=>{const k=e.target.closest('button')?.dataset.k,f=k&&r.fotos.get(k);if(f) this.klick(f,e)};
    $('#film').addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();$('#film').scrollLeft+=e.deltaY}},{passive:false});
    this.lupe();new ResizeObserver(()=>{if(this.an) this.streifen()}).observe($('#film'));BREIT.addEventListener('change',()=>this.pruefe());
  }
  get bib(){return !$('#bibliothek').hidden} get lab(){return !$('#labor').hidden}
  gewaehlt(){const l=[...this.r.auswahl].map(k=>this.r.fotos.get(k)).filter(Boolean);return l.length?l:this.aktiv?[this.aktiv]:[]}
  gemeint(){const l=this.r.liste();return this.r.auswahl.size>1?l.filter(f=>this.r.auswahl.has(f.key)):l}
  schrift(z){if(!SCHRIFT.some(s=>s[0]===z)) return;this.z=z;const s=document.body.style;s.setProperty('--z',z);s.setProperty('--zk',Math.min(z,1.25));if(this.an){this.streifen();this.zuSicht();this.r.labor()?.mal()}}
  // ---- an- und ausschalten
  pruefe(wunsch){
    if(wunsch!==undefined) this.wunsch=wunsch;const an=this.wunsch!=='einfach'&&BREIT.matches;if(an===this.an) return;this.an=an;document.body.classList.toggle('lr',an);
    (an?this.aktionen:$('#bibliothek')).append($('#sammel'));this.r.umgestellt(an);this.r.labor()?.umstellen(an);if(!an) this.stelle('raster');
  }
  // Abschnitte mit Dreieck zum Auf- und Zuklappen
  tafel(l){return l.map(([t,...k])=>{const h=el('button',{className:'klapp',textContent:t}),s=el('section',{},h,el('div',{},...k)),z=()=>{s.classList.toggle('zu',this.zu.has(t));h.setAttribute('aria-expanded',!this.zu.has(t))};h.onclick=()=>{this.zu.has(t)?this.zu.delete(t):this.zu.add(t);this.r.merkeZu([...this.zu]);z();if(t==='Histogramm') this.histo()};s.zeig=z;z();return s})}
  zuVon(l){if(Array.isArray(l)) this.zu=new Set(l);for(const s of document.querySelectorAll('.tafel section')) s.zeig?.()}
  // ---- linke Seite
  zeile(text,zahl,an,f,{tiefe=0,kinder,farbe}={}){
    const b=el('button',{className:'ast',style:`--tief:${tiefe}`,'aria-pressed':!!an,title:text,onclick:f},farbe?el('i',{style:'--f:'+farbe}):'',el('span',{textContent:text}),el('small',{textContent:zahl.toLocaleString('de')}));
    return el('div',{className:'astzeile'},kinder?el('button',{className:'pfeil',style:`--tief:${tiefe}`,'aria-label':`${text} ${kinder.auf?'zuklappen':'aufklappen'}`,'aria-expanded':kinder.auf,textContent:kinder.auf?'▾':'▸',onclick:kinder.um}):'',b);
  }
  waehle(id,v){const s=$(id);if(![...s.options].some(o=>o.value===v)) s.append(el('option',{value:v,textContent:v}));s.value=v;s.alt=v;this.r.zeige()}
  links(){
    if(this.haelt){this.nachher=true;return} // beim Klicken nicht neu zeichnen, sonst geht der Klick verloren
    const r=this.r,alle=[...r.fotos.values()],o=$('#fordner').value,sg=$('#fsammlung').value,st=$('#fstatus').value,fa=$('#ffarbe').value,frei=!o&&!sg&&!st&&!fa;
    const leere=()=>{$('#fordner').value='';$('#fsammlung').value='';$('#fsammlung').alt='';$('#fstatus').value='';$('#ffarbe').value='';$('#fsterne').value='0';$('#suche').value=''};
    const katalog=[this.zeile('Alle Fotos',alle.length,frei,()=>{leere();r.zeige()}),...[['gut','Markiert',f=>f.flagge>0],['weg','Abgelehnt',f=>f.flagge<0],['hat','Bearbeitet',f=>f.hat]].map(([k,t,p])=>this.zeile(t,alle.filter(p).length,st===k,()=>{const neu=st!==k;leere();this.waehle('#fstatus',neu?k:'')}))];
    // Zählen ist bei vielen Fotos nicht ganz billig, deshalb nur, wenn sich die Zahl der Fotos geändert hat
    const fertig=alle.reduce((n,f)=>n+(f.gelesen?1:0),0);if(this.rn?.z!==fertig) this.rn={z:fertig,n:r.reihen()};katalog.push(this.zeile('Belichtungsreihen …',this.rn.n,false,r.zeigReihen));
    // Ordnerbaum, jede Zahl schließt die Unterordner ein
    const wurzel={k:new Map(),n:0};for(const f of alle){const t=(f.pfad||'').split('/').slice(0,-1);let a=wurzel,p='';for(const x of t){p+=(p?'/':'')+x;let b=a.k.get(x);if(!b) a.k.set(x,b={k:new Map(),n:0,p});b.n++;a=b}}
    const baum=[],geh=(a,t)=>{for(const [n,b] of [...a.k].sort((x,y)=>x[0].localeCompare(y[0],'de',{numeric:true}))){const schluessel=t===0?'-'+b.p:b.p,offen=this.auf.has(schluessel)!==(t===0),setzeAuf=an=>{an!==(t===0)?this.auf.add(schluessel):this.auf.delete(schluessel);r.merkeAuf([...this.auf])},um=()=>{setzeAuf(!offen);this.haelt=false;this.links()};baum.push(this.zeile(n,b.n,o===b.p,()=>{if(o===b.p){if(b.k.size) um();return}if(b.k.size) setzeAuf(true);this.waehle('#fordner',b.p);this.haelt=false;this.links()},{tiefe:t,kinder:b.k.size?{auf:offen,um}:null}));if(offen) geh(b,t+1)}};geh(wurzel,0);
    const l=r.sammlungen(),sam=l.map(s=>this.zeile((s.regel?'⚙ ':'')+s.name,alle.filter(f=>r.inSammlung(f,s)).length,sg===s.id,()=>this.waehle('#fsammlung',sg===s.id?'':s.id)));
    const farben=FARBMARKEN.map(([k,t,c])=>[k,t,c,alle.filter(f=>farbmarke(f)===k).length]).map(([k,t,c,n])=>this.zeile(t,n,fa===k,()=>this.waehle('#ffarbe',fa===k?'':k),{farbe:c}));
    const L=$('#links'),y=L.scrollTop;this.navi??=el('div',{className:'navi'});L.replaceChildren(...this.tafel([['Navigator',this.navi],['Katalog',...katalog],['Ordner',...(baum.length?baum:[el('p',{className:'klein',textContent:'Noch kein Ordner geöffnet.'})])],['Sammlungen',...sam,el('button',{className:'neu',textContent:'+ Sammlungen verwalten …',onclick:r.verwalte})],['Farben',...farben]]),el('div',{className:'unten'},el('button',{textContent:'Importieren …',onclick:()=>$('#ordnerknopf').click()}),el('button',{textContent:'Exportieren …',onclick:()=>{const l=this.gewaehlt();if(l.length) r.exportiere(l)}})));L.scrollTop=y;
  }
  // ---- Entwickeln, linke Seite: Vorgaben und Verlauf
  linksLabor(){
    const L=this.r.labor(),f=this.r.offen();if(!this.an||!L||!f) return;const k=$('#lablinks'),y=k.scrollTop;this.navi2??=el('div',{className:'navi'});
    k.replaceChildren(...this.tafel([['Navigator',this.navi2],['Vorgaben',...L.stilliste().map(s=>el('div',{className:'astzeile'},el('button',{className:'ast','aria-pressed':s.an,onclick:s.f},el('span',{textContent:s.name})))),el('button',{className:'neu',textContent:'+ Stil merken …',onclick:()=>this.r.stilMerken(f)})],['Verlauf',...L.schritte().map(s=>el('div',{className:'astzeile'},el('button',{className:'ast','aria-pressed':s.an,onclick:s.f},el('span',{textContent:s.text}))))]]));k.scrollTop=y;this.naviBild();
  }
  naviBild(){const f=this.r.offen()||this.aktiv;for(const n of [this.navi,this.navi2]) if(n){const i=n.firstElementChild;if(!f?.url) n.replaceChildren();else if(i?.src!==f.url) n.replaceChildren(el('img',{src:f.url,alt:f.name,draggable:false}))}}
  // ---- rechte Seite
  wortzahl(){const m=new Map();for(const f of this.r.fotos.values()) for(const w of f.woerter||[]) m.set(w,(m.get(w)||0)+1);return m}
  setzeWoerter(text){const l=this.gewaehlt(),w=[...new Set(text.split(',').map(t=>t.trim()).filter(Boolean))],alt=new Set(this.gemeinsam);for(const f of l){const n=[...new Set([...(f.woerter||[]).filter(x=>!alt.has(x)||w.includes(x)),...w])];if(n.join('\n')!==(f.woerter||[]).join('\n')){f.woerter=n;this.r.geaendert(f)}}this.rechts()}
  wortliste(){const q=this.wsuche.value.trim().toLowerCase(),s=$('#suche').value.trim().toLowerCase(),l=[...this.wortzahl()].filter(([w])=>w.toLowerCase().includes(q)).sort((a,b)=>a[0].localeCompare(b[0],'de',{numeric:true}));this.wl.replaceChildren(...l.slice(0,400).map(([w,n])=>this.zeile(w,n,s===w.toLowerCase(),()=>{$('#suche').value=s===w.toLowerCase()?'':w;this.r.zeige()})),...(l.length?[]:[el('p',{className:'klein',textContent:'Noch keine Stichwörter.'})]))}
  rechts(){
    if(!this.an) return;const l=this.gewaehlt(),f=this.aktiv,r=this.r;
    this.stil.replaceChildren(el('option',{value:'',textContent:'Stil anwenden …'}),...r.stile().map(t=>el('option',{value:t.name,textContent:t.name})));this.stil.value='';
    this.gemeinsam=l.length?(l[0].woerter||[]).filter(w=>l.every(f=>(f.woerter||[]).includes(w))):[];if(document.activeElement!==this.woerter) this.woerter.value=this.gemeinsam.join(', ');this.woerter.disabled=!l.length;
    this.vor.replaceChildren(...[...this.wortzahl()].sort((a,b)=>b[1]-a[1]).slice(0,9).map(([w])=>el('button',{textContent:w,title:w,'aria-pressed':this.gemeinsam.includes(w),onclick:()=>this.setzeWoerter((this.gemeinsam.includes(w)?this.gemeinsam.filter(x=>x!==w):[...this.gemeinsam,w]).join(','))})));
    if(!this.vor.children.length) this.vor.append(el('span',{className:'klein',textContent:'Hier erscheinen deine häufigsten Wörter.'}));this.wortliste();
    const d=f?r.daten(f):[];this.meta.replaceChildren(...d.flatMap(([t,v])=>v?[el('dt',{textContent:t}),el('dd',{textContent:v})]:[]));const i=f?.info||{};this.hd.replaceChildren(...[i.iso&&`ISO ${i.iso}`,i.brennweite&&`${Math.round(i.brennweite)} mm`,i.blende&&`f/${+i.blende.toFixed(1)}`,i.zeit&&(i.zeit<.4?`1/${Math.round(1/i.zeit)} s`:`${+i.zeit.toFixed(1)} s`)].filter(Boolean).map(t=>el('span',{textContent:t})));this.histo();
  }
  histo(){
    const x=this.hi.getContext('2d'),f=this.aktiv,marke=this.hm=Symbol();if(!f?.url||this.zu.has('Histogramm')){x.clearRect(0,0,256,90);return}
    const i=new Image();i.onload=()=>{if(this.hm!==marke) return;const c=el('canvas',{width:200,height:150}),y=c.getContext('2d',{willReadFrequently:true});y.drawImage(i,0,0,200,150);const d=y.getImageData(0,0,200,150).data,h=[0,1,2].map(()=>new Float32Array(128));for(let n=0;n<d.length;n+=4) for(let k=0;k<3;k++) h[k][d[n+k]>>1]++;const mx=Math.max(1,...h.map(a=>[...a].slice(2,126).sort((p,q)=>q-p)[3]));x.globalCompositeOperation='source-over';x.clearRect(0,0,256,90);x.globalCompositeOperation='lighter';h.forEach((a,k)=>{x.fillStyle=['#c33','#3a3','#36c'][k];x.beginPath();x.moveTo(0,90);a.forEach((v,n)=>x.lineTo(n*2+1,90-Math.min(1,v/mx)*84));x.lineTo(256,90);x.fill()})};i.src=f.url;
  }
  // ---- Werkzeugleiste unter dem Bild
  leiste(){
    const r=this.r,w=$('#werkleiste'),kn=(t,n,f)=>el('button',{textContent:t,title:n,'aria-label':n,onclick:f});
    this.kr=kn('▦','Raster (G)',()=>this.stelle('raster'));this.kl=kn('▭','Lupe (E)',()=>this.stelle('lupe'));this.kv=kn('X|Y','Vergleichen (C)',()=>this.vergleiche());
    this.kg=kn('⚑','Markieren (P)',()=>this.flagge(1));this.kx=kn('⚐','Ablehnen (X)',()=>this.flagge(-1));
    this.ks=[1,2,3,4,5].map(n=>kn('★',`${n} Sterne`,()=>this.sterne(n,true)));this.kf=FARBMARKEN.map(([k,t,c])=>{const b=kn('',t,()=>this.farbe(k));b.style.setProperty('--f',c);return b});
    this.gr=el('input',{type:'range',min:120,max:380,step:10,value:190,'aria-label':'Größe der Miniaturen'});this.gr.oninput=()=>{$('#rolle').style.setProperty('--kg',this.gr.value+'px')};this.gr.onchange=()=>r.merkeGroesse(+this.gr.value);
    w.append(el('span',{},this.kr,this.kl,this.kv),el('span',{},this.kg,this.kx),el('span',{className:'st'},...this.ks),el('span',{className:'marken'},...this.kf),el('span',{},kn('←','Voriges Foto',()=>this.gehe(-1)),kn('→','Nächstes Foto',()=>this.gehe(1))),el('i'),this.grz=el('label',{},'Miniaturen',this.gr));
  }
  groesse(v){if(v){this.gr.value=v;$('#rolle').style.setProperty('--kg',v+'px')}}
  knoepfe(){const f=this.aktiv,an=(b,v)=>b.setAttribute('aria-pressed',!!v);an(this.kr,this.art==='raster');an(this.kl,this.art==='lupe');an(this.kg,f?.flagge>0);an(this.kx,f?.flagge<0);this.ks.forEach((b,i)=>b.classList.toggle('an',!!f&&i<f.sterne));this.kf.forEach((b,i)=>an(b,f&&farbmarke(f)===FARBMARKEN[i][0]));this.kv.disabled=this.r.auswahl.size<2||this.r.auswahl.size>4;this.grz.hidden=this.art!=='raster'}
  sterne(n,um){const l=this.gewaehlt();if(!l.length) return;const v=um&&l.every(f=>f.sterne===n)?0:n;for(const f of l){f.sterne=v;this.r.geaendert(f)}this.nach()}
  flagge(n){const l=this.gewaehlt();if(!l.length) return;const v=l.every(f=>f.flagge===n)?0:n;for(const f of l){f.flagge=v;this.r.geaendert(f)}this.nach()}
  farbe(k){const l=this.gewaehlt();if(!l.length) return;const weg=l.every(f=>farbmarke(f)===k);for(const f of l){if(weg||farbmarke(f)!==k) this.r.farbe(f,k)}this.nach()}
  nach(){this.knoepfe();this.zellenstand();this.spaet()}
  vergleiche(){const l=this.gewaehlt();if(l.length>1&&l.length<5) this.r.vergleiche(l)}
  // ---- wählen und blättern
  klick(f,e){
    const r=this.r;if(this.lab){if(r.offen()!==f){this.aktiv=f;r.auswahl.clear();r.auswahl.add(f.key);r.oeffne(f)}return}
    const l=r.liste(),doppelt=this.zuletzt?.f===f&&Date.now()-this.zuletzt.t<420&&!e?.metaKey&&!e?.ctrlKey&&!e?.shiftKey;this.zuletzt={f,t:Date.now()};
    if(e?.shiftKey&&this.aktiv){const i=l.indexOf(this.aktiv),j=l.indexOf(f);for(const x of l.slice(Math.min(i,j),Math.max(i,j)+1)) r.auswahl.add(x.key);return this.stand()}
    if(e?.metaKey||e?.ctrlKey){if(r.auswahl.has(f.key)&&r.auswahl.size>1){r.auswahl.delete(f.key);if(this.aktiv===f) this.aktiv=r.fotos.get([...r.auswahl].pop())}else{r.auswahl.add(f.key);this.aktiv=f}return this.stand()}
    this.setze(f);if(doppelt&&this.art==='raster') this.stelle('lupe');
  }
  setze(f){this.r.auswahl.clear();if(f) this.r.auswahl.add(f.key);this.aktiv=f||null;this.stand()}
  stand(){this.r.zeichneWahl();this.knoepfe();this.zellenstand();this.rechts();this.naviBild();this.kopf();this.zuSicht();if(this.art==='lupe') this.zeigLupe()}
  gehe(n,dazu){const l=this.r.liste(),f=l[l.indexOf(this.aktiv)+n];if(!f) return;if(dazu){this.r.auswahl.add(f.key);this.aktiv=f;this.stand()}else this.setze(f)}
  spalten(){return getComputedStyle($('#raster')).gridTemplateColumns.split(' ').length}
  stelle(art){this.art=art;$('#rolle').hidden=art==='lupe';$('#lupe').hidden=art!=='lupe';this.knoepfe();if(art==='lupe'){if(!this.aktiv) this.setze(this.r.liste()[0]);else this.zeigLupe()}else if(this.an){this.lupeLeer();this.zuSicht()}}
  zuSicht(){const f=this.aktiv;if(!f||!this.an) return;const i=this.r.liste().indexOf(f);if(i<0) return;if(this.bib&&this.art==='raster'){this.r.bis(i);const k=f.k,R=$('#rolle');if(k){const a=k.getBoundingClientRect(),b=R.getBoundingClientRect();if(a.top<b.top+4) R.scrollTop-=b.top-a.top+6;else if(a.bottom>b.bottom-4) R.scrollTop+=a.bottom-b.bottom+6}}
    const s=$('#film'),x=i*ZELLE;if(x<s.scrollLeft+ZELLE||x>s.scrollLeft+s.clientWidth-2*ZELLE) s.scrollLeft=x-s.clientWidth/2+ZELLE/2;this.streifen()}
  // ---- Lupe
  lupe(){
    const L=$('#lupe');this.lz=1;this.lp=[0,0];let ab=null;const lege=()=>{const c=L.querySelector('.lbild');if(!c) return;const r=L.getBoundingClientRect(),g=(this.lz-1)/2;this.lp=[Math.max(-g*r.width,Math.min(g*r.width,this.lp[0])),Math.max(-g*r.height,Math.min(g*r.height,this.lp[1]))];c.style.transform=`translate(${this.lp[0]}px,${this.lp[1]}px) scale(${this.lz})`;L.classList.toggle('nah',this.lz>1)};this.lege=lege;
    L.onpointerdown=e=>{if(e.button) return;L.setPointerCapture(e.pointerId);ab={x:e.clientX,y:e.clientY,p:[...this.lp],weit:false}};L.onpointermove=e=>{if(!ab) return;const dx=e.clientX-ab.x,dy=e.clientY-ab.y;if(Math.hypot(dx,dy)>5) ab.weit=true;if(ab.weit&&this.lz>1){this.lp=[ab.p[0]+dx,ab.p[1]+dy];lege()}};
    L.onpointerup=e=>{const a=ab;ab=null;if(!a||a.weit) return;if(this.lz>1){this.lz=1;this.lp=[0,0]}else{const r=L.getBoundingClientRect(),z=2.5;this.lz=z;this.lp=[-(e.clientX-r.left-r.width/2)*(z-1),-(e.clientY-r.top-r.height/2)*(z-1)]}lege()};L.onpointercancel=()=>ab=null;
  }
  lupeLeer(){this.lm=null;$('#lupe').replaceChildren()}
  hole(f){const s=JSON.stringify([f.settings,f.drehung]),a=this.gross.get(f.key);if(a?.s===s) return a.p;const p=this.r.grossbild(f,Math.min(2600,Math.round(Math.max(innerWidth,innerHeight)*Math.min(2,devicePixelRatio||1))));this.gross.delete(f.key);this.gross.set(f.key,{s,p});p.catch(()=>this.gross.delete(f.key));while(this.gross.size>5) this.gross.delete(this.gross.keys().next().value);return p}
  frisch(f){this.gross.delete(f.key);if(this.an&&this.aktiv===f){if(this.art==='lupe'&&this.bib){this.lm=null;this.zeigLupe()}this.spaet()}}
  async zeigLupe(){
    const f=this.aktiv,L=$('#lupe');if(!f) return this.lupeLeer();const s=f.key+JSON.stringify(f.settings);if(this.lm?.s===s&&L.firstChild) return this.text(f);const m=this.lm={s};this.lz=1;this.lp=[0,0];
    L.replaceChildren(f.url?el('img',{className:'lbild',src:f.url,alt:f.name,draggable:false}):el('span',{className:'klein',textContent:'Lädt …'}),this.lt=el('p',{className:'ltext'}));this.text(f);
    try{const c=await this.hole(f);if(this.lm!==m) return;c.className='lbild';c.setAttribute('aria-label',f.name);L.querySelector('.lbild,span.klein')?.replaceWith(c);this.lege();this.text(f);this.spaet()}catch(e){console.warn(f.name,e);if(this.lm===m&&!f.url) L.querySelector('span.klein')?.replaceChildren('Dieses Foto lässt sich nicht anzeigen.')}
    if(this.lm===m){const l=this.r.liste(),n=l[l.indexOf(f)+1];if(n) setTimeout(()=>{if(this.lm===m) this.hole(n).catch(()=>{})},60)}
  }
  text(f){if(!this.lt) return;const i=f.info||{};this.lt.replaceChildren(el('b',{textContent:f.name}),el('span',{textContent:(f.datum||'').replace(/^(\d+):(\d+):(\d+)/,'$3.$2.$1')}),el('span',{textContent:i.w&&i.h?`${f.drehung>4?i.h:i.w} × ${f.drehung>4?i.w:i.h}`:''}),i.nurMini?el('span',{textContent:'Nur Miniatur: in Photoshop ohne „Kompatibilität maximieren“ gespeichert'}):'')}
  // ---- Filmstreifen: nur die sichtbaren Bilder stehen im Dokument
  streifen(){
    if(!this.an) return;const s=$('#film'),l=this.r.liste(),rolle=$('#filmrolle');rolle.style.width=l.length*ZELLE+'px';const von=Math.max(0,Math.floor(s.scrollLeft/ZELLE)-3),bis=Math.min(l.length,Math.ceil((s.scrollLeft+(s.clientWidth||innerWidth))/ZELLE)+3),soll=new Set(l.slice(von,bis));
    for(const [f,b] of this.zellen) if(!soll.has(f)){b.remove();this.zellen.delete(f);f.imStreifen=null}
    for(let i=von;i<bis;i++){const f=l[i];let b=this.zellen.get(f);if(!b){b=el('button',{'data-k':f.key,title:f.name,'aria-label':f.name,tabIndex:-1});this.zellen.set(f,b);f.imStreifen=b;rolle.append(b);this.bild(f);this.r.bildchen(f)}b.style.left=i*ZELLE+'px'}this.zellenstand();
  }
  bild(f){const b=f.imStreifen;if(b){const i=b.querySelector('img');if(f.url&&i?.src!==f.url){const n=el('img',{src:f.url,alt:'',draggable:false});i?i.replaceWith(n):b.prepend(n)}}if(f===(this.r.offen()||this.aktiv)){this.naviBild();if(!this.lab){clearTimeout(this.ht);this.ht=setTimeout(()=>this.histo(),80)}}}
  zellenstand(){const o=this.r.offen();for(const [f,b] of this.zellen){b.classList.toggle('aktiv',f===(o||this.aktiv));b.classList.toggle('an',o?f===o:this.r.auswahl.has(f.key));b.classList.toggle('weg',f.flagge<0);b.dataset.st='★'.repeat(f.sterne);const c=FARBMARKEN.find(x=>x[0]===farbmarke(f));b.style.setProperty('--f',c?c[2]:'transparent')}}
  kopf(){const r=this.r,l=r.liste(),f=r.offen()||this.aktiv,o=$('#fordner').value,s=$('#fsammlung').selectedOptions[0];$('#filmkopf').textContent=[($('#fsammlung').value?'Sammlung: '+s.textContent:o||'Alle Fotos'),`${l.length} ${l.length===1?'Foto':'Fotos'}`,this.lab?'':`${r.auswahl.size} ausgewählt`,f?.name].filter(Boolean).join('  /  ')}
  // nach jeder neuen Liste
  liste(){if(!this.an) return;const l=this.r.liste();for(const k of [...this.r.auswahl]) if(!this.r.fotos.has(k)) this.r.auswahl.delete(k);if(!this.lab&&(!this.aktiv||!l.includes(this.aktiv))){const da=new Set(l.map(f=>f.key));for(const k of [...this.r.auswahl]) if(!da.has(k)) this.r.auswahl.delete(k);this.aktiv=l[0]||null;if(this.aktiv&&!this.r.auswahl.size) this.r.auswahl.add(this.aktiv.key)}this.r.zeichneWahl();this.streifen();this.kopf();this.knoepfe();if(this.art==='lupe'&&this.bib) this.zeigLupe();this.spaet()}
  spaet(){clearTimeout(this.sz);this.sz=setTimeout(()=>{if(this.an&&this.bib){this.links();this.rechts();this.naviBild()}},120)}
  // Modul gewechselt
  modul(){if(!this.an) return;const lab=this.lab;if(lab) this.aktiv=this.r.offen();else if(this.aktiv&&!this.r.auswahl.has(this.aktiv.key)){this.r.auswahl.clear();this.r.auswahl.add(this.aktiv.key)}for(const n of document.querySelectorAll('.module')) [...n.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===(lab?1:0)));this.streifen();this.kopf();this.zuSicht();if(lab) this.linksLabor()}
  // ---- Tasten in der Bibliothek; true, wenn verbraucht
  taste(e){
    if(!this.an||!this.bib) return false;const k=e.key.toLowerCase(),b=e.metaKey||e.ctrlKey,l=this.r.liste();if(e.altKey) return false;
    if(b){if(k==='a'){for(const f of l) this.r.auswahl.add(f.key);this.stand();return true}if(k==='d'){if(this.aktiv) this.setze(this.aktiv);return true}return false}
    if(/^[0-5]$/.test(k)) this.sterne(+k);else if(/^[6-9]$/.test(k)) this.farbe(FARBMARKEN[k-6][0]);
    else{const t={p:()=>this.flagge(1),x:()=>this.flagge(-1),u:()=>{for(const f of this.gewaehlt()) if(f.flagge){f.flagge=0;this.r.geaendert(f)}this.nach()},g:()=>this.stelle('raster'),escape:()=>this.stelle('raster'),e:()=>this.stelle('lupe'),enter:()=>this.stelle('lupe'),' ':()=>this.stelle(this.art==='lupe'?'raster':'lupe'),c:()=>this.vergleiche(),d:()=>{if(this.aktiv) this.r.oeffne(this.aktiv)},arrowright:()=>this.gehe(1,e.shiftKey),arrowleft:()=>this.gehe(-1,e.shiftKey),arrowdown:()=>this.gehe(this.art==='lupe'?1:this.spalten(),e.shiftKey),arrowup:()=>this.gehe(this.art==='lupe'?-1:-this.spalten(),e.shiftKey)}[k];
      // ausgewählte Knöpfe in den Seitenleisten behalten Eingabe- und Leertaste
      if(!t||(k===' '||k==='enter')&&e.target.closest?.('button:not(.foto)')) return false;t()}
    return true;
  }
}

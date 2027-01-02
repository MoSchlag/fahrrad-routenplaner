import {lies,schreibe,neu,ZAHLEN,WIRKUNG} from './xmp.js';
import {TIF,RAW,istFoto,infos,vorschau,bitmap,ungedreht,rohdaten,exifBlock} from './datei.js';
import {wirksam,Werkbank,geometrie,umkehr} from './entwickeln.js';
import {gesichterIn,VORGABE} from './gesicht.js';
import {legeEbenen,hatHinter,brauchtFrei,zerlege,bilderVon} from './ebenen.js';
import {Schreiber,ebenenLesen} from './psd.js';
import {Angaben} from './psdangaben.js';
import {normiere} from './formen.js';
import {lies as lutLies,ausProfil as lutProfil,alsBild as lutBild} from './lut.js';
import {finde as findeObjektiv,werte as objektivWerte} from './objektiv.js';
import {fertige,gesamtfaktor,hatSchluss,brauchtMotiv} from './allerlei.js';
import {Labor,$,el,kopie} from './werkzeuge.js';
import {STILE} from './stile.js';
import {FARBMARKEN,farbmarke,farbwort,leer as leereOrdnung,merge,liste as benannt,drin,neueId,spaeter,stilAus,mitStil,lua,regelAus,klug} from './ordnung.js';
import {diashow,stempel as praege,ORTE,WZ,Buch,tauscheImBuch} from './zeigen.js';
import {paare,gleicheLage} from './gross.js';
import {setzeOriginale,Werkstatt,da,datei,STANDARD,sauber,ordnerVon} from './werkstatt.js';
import {Ansicht} from './ansicht.js';
import {Serie} from './serie.js';
import {reihen} from './reihen.js';
import * as sp from './speicher.js';
import {zip,sichere} from './paket.js';
import {NasAbgleich,saubereAdresse} from './nasabgleich.js';
import {Abgleich,ich,neuerCode,rein,gueltig,schoen} from './abgleich.js';

const fotos=new Map(), $$=q=>[...document.querySelectorAll(q)];
let labor,klein,offen=null,auswahl=new Set(),waehlen=false,ablage=null,liste=[],gezeigt=0,xmpDateien=new Map(),ordnerAlle=[],anker=null;
const melde=(t,z=3500)=>{const m=$('#meldung');m.textContent=t;m.classList.add('da');clearTimeout(melde.z);melde.z=setTimeout(()=>m.classList.remove('da'),z)};
const fehler=(t,e)=>{console.error(t,e);melde(`${t} ${e?.message||''}`.trim(),7000)};
const veraendert=s=>{const n=neu();return JSON.stringify({...s,masken:s.masken.map(m=>m.werte),ebenen:s.ebenen.length})!==JSON.stringify({...n,ebenen:0})};

setzeOriginale(k=>fotos.get(k));
// ---- Merken
const FELDER=['key','name','pfad','groesse','raw','sterne','flagge','farbe','woerter','drehung','settings','zeit','eigen','hat','fehlt','info','datum','gelesen','ausLr','ez','kopieVon','lokal','nas','post'],NURHIER=['lokal','nas','post'];
const satz=f=>Object.fromEntries(FELDER.map(k=>[k,f[k]]));
const merke=f=>sp.setze('fotos',f.key,satz(f)).catch(e=>fehler('Speichern klappt nicht.',e));
// ez: Zeitpunkt der letzten eigenen Bearbeitung, danach richtet sich der Abgleich
const stempel=f=>f.eigen?f.ez||f.zeit||1:0;
// beim Einlesen vieler Fotos gesammelt schreiben
const stapelF=new Map(),stapelM=new Map();let stapelUhr=0;
function merkeSpaeter(f,mini){stapelF.set(f.key,f);if(mini) stapelM.set('mini|'+f.key,mini);stapelUhr||=setTimeout(async()=>{stapelUhr=0;const a=[...stapelF.values()].filter(f=>fotos.get(f.key)===f).map(f=>[f.key,satz(f)]),b=[...stapelM];stapelF.clear();stapelM.clear();try{await sp.viele('fotos',a);if(b.length) await sp.viele('bilder',b)}catch(e){fehler('Speichern klappt nicht.',e)}},300)}
function geaendert(f){f.zeit=Date.now();f.ez=Math.max(f.zeit,stempel(f)+1);f.eigen=true;f.hat=veraendert(f.settings);clearTimeout(f.mz);f.mz=setTimeout(()=>{merke(f);abgleich.fotos([paket(f)])},250);f.alt=true;if($('#labor').hidden) erneuere(f);else if(f.imStreifen){clearTimeout(f.sz);f.sz=setTimeout(()=>bildchen(f),500)}}

// ---- Fotos aufnehmen
function neuesFoto(name,groesse){const key=name+'|'+groesse,f={key,name,groesse,raw:RAW.test(name),sterne:0,flagge:0,farbe:'',woerter:[],drehung:1,settings:neu(),zeit:0,eigen:false,hat:false,fehlt:[],info:{},datum:'',gelesen:false};fotos.set(key,f);return f}
const stamm=n=>n.toLowerCase().replace(/\.[^.]+$/,'').replace(/[ -]?\(?\d{1,2}\)?$/,m=>/^[ (-]/.test(m)?'':m)+(n.toLowerCase().match(/\.[^.]+$/)||[''])[0];
function umbenennen(f,name){const alt=f.key,key=name+'|'+f.groesse;if(fotos.has(key)) return;fotos.delete(alt);f.pfad=(f.pfad||'').replace(/[^/]*$/,name);f.name=name;f.key=key;fotos.set(key,f);f.alt=true;for(const k of fotos.values()) if(k.kopieVon===alt){k.kopieVon=key;merke(k)}
  sp.hole('bilder',alt).then(b=>b&&sp.setze('bilder',key,b)).then(()=>sp.weg('bilder',alt)).catch(()=>{});sp.weg('fotos',alt).catch(()=>{});merke(f);const s={};for(const [id,x] of Object.entries(ordnung.sammlungen)) if(x.fotos[alt]>0){x.fotos[key]=spaeter(x.fotos[key]);s[id]=x}if(Object.keys(s).length) ordnungNeu({sammlungen:s})}
const teil=p=>p.split('/').slice(0,-1).join('/'), ohne=n=>n.replace(/\.[^.]+$/,'');
function nimm(eintraege){ // {file,pfad,dir}
  const xmp=eintraege.filter(e=>/\.xmp$/i.test(e.file.name)&&!/^\._/.test(e.file.name)), bilder=eintraege.filter(e=>istFoto(e.file.name));
  for(const x of xmp) xmpDateien.set((teil(x.pfad)+'/'+ohne(x.file.name)).toLowerCase(),x);
  let n=0;rawNamen=null;
  let gleichGross=null;
  for(const b of bilder){const key=b.file.name+'|'+b.file.size;let f=fotos.get(key);if(!f&&fotos.has(ersetzt.get(key))) continue; // davon liegt schon die große Fassung vor
    if(!f){ // beim Sichern aufs NAS hat das iPad vielleicht „ 2“ an den Namen gehängt
      if(!gleichGross){gleichGross=new Map();for(const x of fotos.values()) if(!x.file&&!x.kopieVon) gleichGross.set(x.groesse,[...(gleichGross.get(x.groesse)||[]),x])}
      f=(gleichGross.get(b.file.size)||[]).find(x=>!x.file&&stamm(x.name)===stamm(b.file.name));if(f) umbenennen(f,b.file.name)}
    if(!f){f=neuesFoto(b.file.name,b.file.size);n++}
    if(entfernt.delete(key)) merkeEntfernt();
    f.file=b.file;f.dir=b.dir;f.wurzel=b.wurzel;if(b.pfad.includes('/')){f.pfad=b.pfad;f.ausOrdner=true;if(f.lokal&&f.nas!==b.pfad){f.nas=b.pfad;merke(f)}}else if(!f.lokal) f.pfad=b.pfad;if(f.fehler) f.fehler=f.ohneBild=false;schlange.push(f)}
  if(!bilder.length) melde(xmp.length?'Nur Einstellungsdateien gefunden. Wähle die Fotos bitte mit aus.':'Hier wurden keine Fotos gefunden.');
  // Einstellungen zu schon geladenen Fotos nachreichen
  if(xmp.length&&!bilder.length) for(const f of fotos.values()) if(da(f)&&beiwerk(f)) schlange.push(f);
  ordnerliste();zeige();pumpe();const ak=ansicht.aktiv;if(ak&&veraltet(ak)) nachlesen(ak).catch(e=>console.warn(e));navigator.storage?.persist?.();return n;
}
function beiwerk(f){if(f.kopieVon) return null;const o=teil(f.pfad||f.name)+'/';return xmpDateien.get((o+f.name).toLowerCase())||(f.raw||!paarRaw(f)?xmpDateien.get((o+ohne(f.name)).toLowerCase()):null)}
let rawNamen=null;const paarRaw=f=>{rawNamen??=new Set([...fotos.values()].filter(x=>x.raw).map(x=>ohne(x.pfad||x.name).toLowerCase()));return rawNamen.has(ohne(f.pfad||f.name).toLowerCase())};
// erst sichtbare Fotos, dann der Rest im Hintergrund
const schlange=[];let laeuft=0,zaehl=0;
function pumpe(){while(laeuft<(baut?3:8)&&schlange.length){laeuft++;lese(schlange.shift()).catch(e=>console.warn(e)).finally(()=>{laeuft--;if(!schlange.length&&!laeuft){rawNamen=null;zeige();hinweis();nochmal()}else if(++zaehl%60===0) $('#anzahl').textContent=`liest ${schlange.length} …`;pumpe()})}}
// DNG aus Lightroom: Die Vorschau darin ist schon fertig bearbeitet und zugeschnitten. lrs merkt sich, mit welchen Einstellungen
const fassung=s=>{const t=Object.keys(neu()).map(k=>JSON.stringify(s[k]??null)).join('|');let h=5381;for(let i=0;i<t.length;i++) h=(h*33^t.charCodeAt(i))>>>0;return h};
function merkeLr(f,text,x){
  const i=f.info;delete i.lrs;if(!x?.hat||!i.vw||/fotowerkstatt\/1\.0/.test(text||'')) return;
  // passt die Form nicht zum Zuschnitt, ist die Vorschau veraltet; dann zählt nur das RAW
  const G=geometrie(x.settings.crop,i.w,i.h,1),a=G.w/G.h,b=i.vw/i.vh,nah=Math.abs(a-b)<=.03*a;
  // von Adobe gerechnet? Steht meist dabei; sonst verrät es der übernommene Zuschnitt
  if(!i.vorApp&&!/Lightroom|Camera Raw|DNG Converter|Photoshop/i.test(i.software||'')&&!(nah&&Math.abs(a-i.w/i.h)>.04*a)) return;i.lrs=fassung(x.settings);i.lralt=!nah;
}
const ausLightroom=f=>!!f.info?.lrs&&!f.info.aufBild, fertigeVorschau=f=>ausLightroom(f)&&!f.info.lralt&&fassung(f.settings)===f.info.lrs;
// früher eingelesene RAW: Angaben zur Vorschau nachholen. Was gerade angesehen wird, kommt sofort dran, der Rest im Hintergrund
const veraltet=f=>da(f)&&f.gelesen&&(f.raw?!(f.info?.vs>=1):TIF.test(f.name)&&f.info?.vs!==2),holt=new Map();
function nachlesen(f){
  if(!holt.has(f.key)) holt.set(f.key,(async()=>{const i=await infos(await datei(f)),x=i.xmp&&lies(i.xmp),vorher=f.info.lrs;Object.assign(f.info,{w:i.w||0,h:i.h||0,vw:i.vw||0,vh:i.vh||0,vorApp:i.vorApp,software:i.software,vs:2});merkeLr(f,i.xmp,x);const k=fotos.get(f.key);if(k){merkeSpaeter(k,i.mini);if(f.info.lrs!==vorher||!k.url){k.ohneBild=false;k.alt=true;erneuere(k);ansicht.frisch(k)}}})().finally(()=>holt.delete(f.key)));
  return holt.get(f.key);
}
async function lese(f){
  const b=beiwerk(f),neuer=b&&b.file.lastModified>(f.zeit||0);if(f.gelesen&&!neuer){ // früher eingelesene RAW: Maße und kleine Vorschau nachholen, sonst nichts anfassen
    if(veraltet(f)) await nachlesen(f);
    // früher wurden Einstellungen in exportierten JPEG ein zweites Mal angewendet
    if(!f.raw&&f.ausLr&&da(f)&&!f.info?.ap){const x=lies((await infos(await datei(f))).xmp||''),gl=o=>JSON.stringify(Object.keys(neu()).map(k=>o[k]??null));f.info={...f.info,ap:1};if(x?.schon&&gl(x.schon)===gl(f.settings)){f.settings=neu();f.hat=f.ausLr=false;f.fehlt=[];f.alt=true;erneuere(f)}merkeSpaeter(f)}return}
  const d=f.gelesen?null:await datei(f),i=d?await infos(d):null;
  if(i){const {bilder,xmp,drehOrt,exifOrt,mini,...k}=i;f.info={...k,vs:2};f.drehung=i.drehung>=1&&i.drehung<=8?i.drehung:1;f.datum=i.datum||'';}
  const text=b&&!(f.eigen&&!neuer)?await b.file.text():null;
  for(const t of [i?.xmp,text]){const x=t&&lies(t);if(!x) continue;
    if(f.eigen&&f.hat&&!confirmNeu(f)) break;
    if(t===text||x.hat||!f.hat){f.settings=x.settings;f.hat=x.hat;f.fehlt=x.fehlt;f.ausLr=x.hat;if(t===i?.xmp) merkeLr(f,t,x)} if(x.sterne!==null){f.sterne=Math.max(0,x.sterne);f.flagge=x.sterne===-1?-1:f.flagge}
    f.farbe=x.farbe||f.farbe;if(x.woerter.length) f.woerter=x.woerter;if(x.drehung>=1&&x.drehung<=8) f.drehung=x.drehung;if(x.datum&&!f.datum) f.datum=x.datum.replace(/-/g,':').replace('T',' ').slice(0,19)}
  if(!f.datum&&d) f.datum=new Date(d.lastModified-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,19).replace(/-/g,':').replace('T',' ');
  f.gelesen=true;f.zeit=Math.max(f.zeit||0,b?b.file.lastModified:1);f.alt=true;if(f.lokal&&!f.dir&&!f.ausOrdner) f.file=null;merkeSpaeter(f,i?.mini);erneuere(f);
}
// eigene Bearbeitung geht vor einer später geänderten Lightroom-Datei, der Hinweis steht unter „Info“
function confirmNeu(f){f.neuerXmp=true;return false}
async function ausOrdner(h,pfad='',aus=[],leise){
  const kinder=[];for await(const e of h.values()){if(e.name.startsWith('.')||e.name.startsWith('@')||e.name==='#recycle') continue;if(e.kind==='directory') kinder.push(e);else if(istFoto(e.name)||/\.xmp$/i.test(e.name)) aus.push({h:e,pfad:pfad+e.name,dir:h})}
  if(!leise) melde(`${aus.length} Dateien gefunden …`);for(const k of kinder) await ausOrdner(k,pfad+k.name+'/',aus,leise);return aus;
}
async function merkeOrdner(h){ // ein Ordner, der in einem anderen gemerkten steckt, braucht keinen eigenen Platz
  const steckt=async(o,k)=>{try{return !!await o.resolve(k)}catch{return false}};for(const o of ordnerAlle) if(!await o.isSameEntry(h).catch(()=>false)&&await steckt(o,h)) return;
  const l=[h];for(const o of ordnerAlle) if(!await steckt(h,o)) l.push(o);ordnerAlle=l.slice(0,12);sp.setze('sonst','ordnerAlle',ordnerAlle).catch(()=>{})}
// Gemerkte Ordner wieder verbinden. Erst alle Erlaubnisse holen, dann lesen: Chrome erlaubt die Frage nur kurz nach einem Klick
const verbindung={laeuft:false,fehlt:[],offen:false};
async function verbinde(fragen){
  if(verbindung.laeuft||!ordnerAlle.length) return 0;const gut=[];let n=0;verbindung.offen=false;
  for(const o of [...ordnerAlle]) try{let p=await o.queryPermission({mode:'read'});if(p!=='granted'&&fragen) p=await o.requestPermission({mode:'read'});p==='granted'?gut.push(o):verbindung.offen=true}catch(e){console.warn(o.name,e);verbindung.offen=true}
  if(!gut.length){hinweis();return 0}verbindung.laeuft=true;verbindung.fehlt=[];hinweis();
  for(const o of gut) try{await ladeOrdner(o,!fragen);n++}catch(e){console.warn(o.name,e);verbindung.fehlt.push(o.name)}
  verbindung.laeuft=false;hinweis();nochmal();if(offen&&da(offen)&&/kleine Vorschau/.test($('#lage').textContent)) oeffne(offen);return n;
}
const warteXmp=[];
async function ladeOrdner(h,leise){
  // in Portionen aufnehmen, dann erscheinen die ersten Bilder sofort; Zusatzdateien und RAW zuerst, damit die Zuordnung stimmt
  const l=await ausOrdner(h,h.name+'/',[],leise),rang=e=>/\.xmp$/i.test(e.h.name)?0:RAW.test(e.h.name)?1:2;l.sort((a,b)=>rang(a)-rang(b));let da0=0;
  for(let i=0;i<l.length;i+=250){const t=l.slice(i,i+250);await Promise.all(t.map(async e=>{try{e.file=await e.h.getFile();e.wurzel=h}catch{}}));const g=t.filter(e=>e.file);if(g.some(e=>istFoto(e.file.name))||i+250>=l.length&&!da0){nimm([...warteXmp,...g]);warteXmp.length=0;da0+=g.length}else warteXmp.push(...g);if(l.length>250&&!leise) melde(`${Math.min(l.length,i+250)} von ${l.length} Dateien …`)}
  await merkeOrdner(h);hinweis();
}
$('#ordnerknopf').onclick=async()=>{
  if(!window.showDirectoryPicker){$('#ordnerwahl').click();return}
  try{await ladeOrdner(await showDirectoryPicker({id:'fotos'}))}catch(e){if(e.name!=='AbortError') fehler('Der Ordner lässt sich nicht öffnen.',e)}
};
$('#fotoknopf').onclick=()=>$('#fotowahl').click();
for(const q of ['#ordnerwahl','#fotowahl']) $(q).onchange=e=>{const d=[...e.target.files];nimm(d.map(file=>({file,pfad:file.webkitRelativePath||file.name})));e.target.value='';hinweis();if(q==='#fotowahl') werkstatt.frage(d.map(x=>fotos.get(x.name+'|'+x.size)).filter(Boolean))};
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();const l=[...e.dataTransfer.files];if(l.length) nimm(l.map(file=>({file,pfad:file.name})))});

// ---- Bibliothek
function ordnerliste(){const mitUnter=new Map(),direkt=new Set([...fotos.values()].map(f=>teil(f.pfad||'')).filter(Boolean));
  // obere Ordner mit anbieten, wenn mehrere Unterordner darin liegen
  for(const p of direkt){const t=p.split('/');for(let i=1;i<t.length;i++){const a=t.slice(0,i).join('/');mitUnter.set(a,(mitUnter.get(a)||new Set()).add(t[i]))}}for(const [a,k] of mitUnter) if(k.size>1) direkt.add(a);
  const jetzt=$('#fordner').value;if(jetzt&&[...direkt].some(p=>p.startsWith(jetzt+'/'))) direkt.add(jetzt);
  const o=[...direkt].sort((a,b)=>a.localeCompare(b,'de',{numeric:true})),s=$('#fordner'),v=s.value;s.replaceChildren(el('option',{value:'',textContent:'Alle Ordner'}),...o.map(p=>el('option',{value:p,textContent:p})));s.value=o.includes(v)?v:'';s.hidden=!o.length}
const passt=(f,{q,st,z,fa,lr})=>(!lr||klug(f,lr))&&f.sterne>=(st||0)&&(!fa||farbmarke(f)===fa)&&(!z||(z==='gut'?f.flagge>0:z==='weg'?f.flagge<0:z==='offen'?!f.flagge:f.hat))&&(!q||[f.name,f.pfad,f.info?.kamera,f.info?.objektiv,...(f.woerter||[])].join(' ').toLowerCase().includes(q));
function zeige(){
  const q=$('#suche').value.trim().toLowerCase(),st=+$('#fsterne').value,z=$('#fstatus').value,fa=$('#ffarbe').value,sg=sammlung(),o=$('#fordner').value,so=$('#sortieren').value;
  liste=[...fotos.values()].filter(f=>passt(f,{q,st,z,fa})&&(!sg||inSammlung(f,sg))&&(!o||(f.pfad||'').startsWith(o+'/')));
  liste.sort((a,b)=>so==='name'?a.name.localeCompare(b.name,'de',{numeric:true}):(so==='neu'?-1:1)*((a.datum||'')<(b.datum||'')?-1:(a.datum||'')>(b.datum||'')?1:0));
  $('#leer').hidden=!!fotos.size;$('#filter').hidden=!fotos.size;$('#anzahl').textContent=liste.length===fotos.size?`${liste.length} ${liste.length===1?'Foto':'Fotos'}`:`${liste.length} von ${fotos.size} Fotos`;
  const rolle=$('#rolle'),y=rolle.scrollTop,n=gezeigt,gleich=zeige.q===(zeige.q=[q,st,z,fa,sg?.id,o,so].join('|'));waechter.disconnect();$('#raster').replaceChildren();gezeigt=0;mehr();if(ansicht.an&&gleich){while(gezeigt<Math.min(n,liste.length)) mehr();rolle.scrollTop=y}if(!liste.length&&fotos.size) $('#raster').append(el('p',{className:'klein',textContent:'Kein Foto passt zu diesem Filter.'}));sammel();ansicht.liste();
}
function mehr(){const s=document.createDocumentFragment();for(const f of liste.slice(gezeigt,gezeigt+200)){s.append(f.k=kachel(f))}gezeigt=Math.min(liste.length,gezeigt+200);$('#raster').append(s)}
// in der großen Ansicht rollt nur die Mitte, deshalb richten sich die Wächter nach ihr
let endwaechter,waechter,psdBahnen=true;
function wache(root){endwaechter?.disconnect();waechter?.disconnect();
  endwaechter=new IntersectionObserver(e=>{if(e[0].isIntersecting&&gezeigt<liste.length){mehr();endwaechter.unobserve($('#ende'));endwaechter.observe($('#ende'))}},{root,rootMargin:'1200px'});endwaechter.observe($('#ende'));
  waechter=new IntersectionObserver(es=>{for(const e of es){const f=fotos.get(e.target.dataset.k);if(!f) continue;f.sichtbar=e.isIntersecting;if(f.sichtbar){const i=schlange.indexOf(f);if(i>0){schlange.splice(i,1);schlange.unshift(f)}bildchen(f)}}},{root,rootMargin:'300px'})}
wache(null);
function kachel(f){const b=el('button',{className:'foto','data-k':f.key,title:f.name});b.append(f.url?el('img',{src:f.url,alt:'',draggable:false}):el('span',{className:'ph',textContent:f.ohneBild?keineVorschau(f):''}),el('small',{},el('i'),el('span',{textContent:f.name}),f.lokal&&!f.nas?el('em',{textContent:f.post?'wartet':'nur hier',title:f.post?'Wird gesendet, sobald das andere Gerät erreichbar ist':'Nur in der Werkstatt gespeichert, noch nicht auf dem NAS'}):'',el('b',{textContent:'★'.repeat(f.sterne)})));klassen(f,b);waechter.observe(b);return b}
const klassen=(f,b)=>{const fa=FARBMARKEN.find(x=>x[0]===farbmarke(f)),i=b.querySelector('small i');i.hidden=!fa;if(fa) i.style.setProperty('--f',fa[2]);b.classList.toggle('gut',f.flagge>0);b.classList.toggle('weg',f.flagge<0);b.classList.toggle('hat',!!f.hat);b.classList.toggle('an',auswahl.has(f.key));b.classList.toggle('aktiv',ansicht.an&&ansicht.aktiv===f);b.setAttribute('aria-label',`${f.name}${f.sterne?`, ${f.sterne} Sterne`:''}${f.hat?', bearbeitet':''}${farbmarke(f)?', '+farbwort(farbmarke(f)):''}${auswahl.has(f.key)?', ausgewählt':''}`)};
function erneuere(f){if(f.k?.isConnected){klassen(f,f.k);f.k.querySelector('small b').textContent='★'.repeat(f.sterne)}if(f.sichtbar&&f.k?.isConnected||f.imStreifen) bildchen(f)}
// Vorschaubilder: mehrere zugleich, nur was gerade zu sehen ist; erst das grobe Bild aus dem Dateikopf, dann das feine
const wunsch=new Set();let baut=0;
// Was sichtbar ist und noch kein Bild hat, erneut anstoßen: nach dem Verbinden eines Ordners oder wenn die Leitung zum NAS wieder frei ist
function nochmal(){for(const f of liste) if((f.sichtbar||f.imStreifen)&&da(f)&&(!f.url||f.grob)){f.ohneBild=false;f.versuch=0;bildchen(f)}}
const UNLESBAR=/kann die App nicht|beschädigt|kein Bild|kein TIFF|ohne Gesamtbild/;
const keineVorschau=f=>'Keine Vorschau'+(f.warum?': '+f.warum:'');
function bildchen(f){if(f.url&&!f.alt&&!f.grob||f.inArbeit||f.ohneBild) return;wunsch.add(f);baue()}
function baue(){
  while(baut<4&&wunsch.size){
    let w=null;for(const f of wunsch){if(!f.sichtbar&&!f.imStreifen){wunsch.delete(f);continue}if(!w||!f.url&&w.url) w=f;if(!w.url) break}if(!w) return;
    const f=w;wunsch.delete(f);baut++;f.inArbeit=true;
    machBildchen(f).catch(e=>{console.warn(f.name,e);if(da(f)&&!f.grob){f.versuch=(f.versuch||0)+1;if(f.versuch<3&&!UNLESBAR.test(e?.message||'')){setTimeout(()=>{if(f.sichtbar||f.imStreifen) bildchen(f)},1500*f.versuch);return}f.ohneBild=true;f.warum=!TIF.test(f.name)?'':UNLESBAR.test(e?.message||'')?e.message:'Datei ließ sich gerade nicht lesen'}f.grob=false;const p=f.k?.querySelector('.ph');if(p&&da(f)) p.textContent=keineVorschau(f)}).finally(()=>{baut--;f.inArbeit=false;if((f.alt||f.grob)&&(f.sichtbar||f.imStreifen)) bildchen(f);baue()});
  }
}
// RAW ohne jede Bearbeitung als gewöhnliches Bild, nicht gedreht
async function rohbild(D,max){const r=await rohdaten(D,true);klein??=new Werkbank();klein.lade(r);const z=Math.min(1,max/Math.max(r.w,r.h)),b=Math.round(r.w*z),h=Math.round(r.h*z),c=el('canvas',{width:b,height:h});klein.zeichne(neu(),{breite:b,hoehe:h,dreh:1});c.getContext('2d').drawImage(klein.c,0,0);return c}
// Bild und die Angabe, ob die Einstellungen darin schon enthalten sind
async function basis(f,max){
  if(fertigeVorschau(f)||!ausLightroom(f)) return null;
  const k='roh|'+f.key;if(max<=640){const a=await sp.hole('bilder',k);if(a) return createImageBitmap(new Blob([a]))}if(!da(f)) return null;
  try{const c=await rohbild(await datei(f),max<=640?640:max);if(max<=640){const j=await new Promise(r=>c.toBlob(r,'image/jpeg',.88));await sp.setze('bilder',k,await j.arrayBuffer()).catch(()=>{})}return c}catch(e){console.warn(f.name,e);return null}
}
// solange ein bearbeitetes DNG noch nicht nachgelesen ist, lieber die Vorschau zeigen, wie sie ist
const bringt=async(f,q,roh,max)=>!roh&&(ausLightroom(f)||!(f.info?.vs>=1)&&!f.eigen&&/\.dng$/i.test(f.name))?schlicht(f,q,max):entwickelt(f,q,max);
// großes Bild liegt schon vor: daraus die kleine Grundlage für die Übersicht ablegen
async function merkeGrundlage(f,q){const z=Math.min(1,640/Math.max(q.width,q.height)),c=el('canvas',{width:Math.max(1,Math.round(q.width*z)),height:Math.max(1,Math.round(q.height*z))}),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(q,0,0,c.width,c.height);const j=await new Promise(r=>c.toBlob(r,'image/jpeg',.85));await sp.setze('bilder',f.key,await j.arrayBuffer());f.ohneBild=false;f.versuch=0;bildchen(f)}
async function grundlage(f){
  const g=await sp.hole('bilder',f.key);if(g) return new Blob([g],{type:'image/jpeg'});if(!da(f)) return null;
  const d=await datei(f),n=f.info||{};let q=null;
  // JPEG gleich beim Lesen verkleinern, das spart Zeit und Speicher
  if(/\.jpe?g$/i.test(f.name)&&n.w&&n.h) try{const z=Math.min(1,640/Math.max(n.w,n.h)),b=n.drehung>1?await ungedreht(d):d;q=await createImageBitmap(b,{resizeWidth:Math.max(1,Math.round(n.w*z)),resizeHeight:Math.max(1,Math.round(n.h*z)),resizeQuality:'high'});if(Math.abs(q.width/q.height-n.w/n.h)>.03*n.w/n.h){q.close();q=null}}catch{q=null}
  if(!q){const b=await vorschau(d,RAW.test(f.name)?await infos(d):null);if(!b) throw new Error('keine Vorschau');q=await bitmap(b,undefined,640)}
  const z=Math.min(1,640/Math.max(q.width,q.height)),c=el('canvas',{width:Math.max(1,Math.round(q.width*z)),height:Math.max(1,Math.round(q.height*z))}),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(q,0,0,c.width,c.height);q.close?.();
  const j=await new Promise(r=>c.toBlob(r,'image/jpeg',.85));await sp.setze('bilder',f.key,await j.arrayBuffer()).catch(()=>{});return j;
}
// grobes Bild aus dem Dateikopf, schwarze Balken abgeschnitten
async function mini(f){const a=await sp.hole('bilder','mini|'+f.key).catch(()=>null)||stapelM.get('mini|'+f.key);if(!a) return null;const q=await createImageBitmap(new Blob([a],{type:'image/jpeg'})),n=f.info||{},v=n.vw&&n.vh?n.vw/n.vh:n.w&&n.h?n.w/n.h:q.width/q.height,b=Math.min(q.width,q.height*v),h=Math.min(q.height,q.width/v);if(b>q.width*.985&&h>q.height*.985) return q;const c=el('canvas',{width:Math.round(b),height:Math.round(h)});c.getContext('2d').drawImage(q,(q.width-b)/2,(q.height-h)/2,b,h,0,0,c.width,c.height);q.close();return c}
// unbearbeitete Fotos nur drehen, das geht ohne Entwicklung
function schlicht(f,q,max){const G=geometrie(null,q.width,q.height,f.drehung),z=Math.min(1,max/Math.max(G.w,G.h)),c=el('canvas',{width:Math.max(1,Math.round(G.w*z)),height:Math.max(1,Math.round(G.h*z))}),x=c.getContext('2d');x.imageSmoothingQuality='high';x.scale(c.width,c.height);const [a,b,,d,e,,u,v]=umkehr(G.m);x.transform(a,b,d,e,u,v);x.drawImage(q,0,0,1,1);q.close?.();return c}
// Foto mit seinen Einstellungen fertig gerechnet, höchstens max Pixel lang
async function entwickelt(f,q,max){
  const S=wirksam(f.settings),ebenen=await ebenenbilder(f);klein??=new Werkbank();klein.lade(q);const G=geometrie(S.crop,q.width,q.height,f.drehung);max/=gesamtfaktor(S,G.w,G.h);const z=Math.min(1,max/Math.max(G.w,G.h)),b=Math.max(1,Math.round(G.w*z)),h=Math.max(1,Math.round(G.h*z));
  klein.zeichne(S,{breite:b,hoehe:h,dreh:f.drehung});const c=el('canvas',{width:b,height:h}),x=c.getContext('2d');x.drawImage(klein.c,0,0);if(hatHinter(S)){let fr=null;if(brauchtFrei(S)){klein.zeichne(S,{breite:b,hoehe:h,dreh:f.drehung,frei:1});fr=el('canvas',{width:b,height:h});fr.getContext('2d').drawImage(klein.c,0,0)}legeEbenen(x,S,ebenen,b,h,'hinten',fr);klein.zeichne(S,{breite:b,hoehe:h,dreh:f.drehung,frei:1});x.drawImage(klein.c,0,0)}legeEbenen(x,S,ebenen,b,h,'vorn');let motiv;if(brauchtMotiv(S)){klein.zeichne(S,{breite:b,hoehe:h,dreh:f.drehung,frei:1});motiv=el('canvas',{width:b,height:h});motiv.getContext('2d').drawImage(klein.c,0,0)}q.close?.();return fertige(c,S,{bilder:ebenen,motiv});
}
async function machBildchen(f){
  if(veraltet(f)) await nachlesen(f).catch(e=>console.warn(f.name,e));
  const fertig=await sp.hole('bilder',f.key)||null,erst=!fertig&&!f.url;let q=null;f.alt=false;
  if(erst||!fertig&&!da(f)) q=await mini(f);const grob=!!q;
  if(!q){const g=fertig?new Blob([fertig],{type:'image/jpeg'}):await grundlage(f);if(!g){abgleich.will([['bilder',f.key]]);f.grob=false;return}q=await createImageBitmap(g)}
  const ro=grob?null:await basis(f,640);if(ro){q.close?.();q=ro}const c=f.hat||veraendert(f.settings)?await bringt(f,q,ro,440):schlicht(f,q,440),j=await new Promise(r=>c.toBlob(r,'image/jpeg',.85));const alt=f.url,bild=el('img',{src:URL.createObjectURL(j),alt:'',draggable:false});await bild.decode().catch(()=>{});f.url=bild.src;if(alt) setTimeout(()=>URL.revokeObjectURL(alt),1000);f.grob=grob&&da(f);if(grob&&!da(f)) abgleich.will([['bilder',f.key]]);
  const a=f.k?.querySelector('img,.ph');a?.replaceWith(bild);ansicht.bild(f);
}
$('#raster').onclick=e=>{const b=e.target.closest('.foto');if(!b) return;const f=fotos.get(b.dataset.k);if(ansicht.an) return ansicht.klick(f,e);
  if(waehlen||e.metaKey||e.ctrlKey||e.shiftKey){if(!waehlen) setzeWaehlen(true);if(e.shiftKey&&anker){const i=liste.indexOf(anker),j=liste.indexOf(f);for(const x of liste.slice(Math.min(i,j),Math.max(i,j)+1)) auswahl.add(x.key)}else auswahl.has(f.key)?auswahl.delete(f.key):auswahl.add(f.key);anker=f;for(const x of liste) if(x.k?.isConnected) klassen(x,x.k);sammel()}
  else oeffne(f)};
function setzeWaehlen(an){waehlen=an;$('#auswahlknopf').setAttribute('aria-pressed',an);$('#auswahlknopf').textContent=an?'Fertig':'Auswählen';if(!an){auswahl.clear();for(const x of liste) if(x.k) klassen(x,x.k)}sammel()}
$('#auswahlknopf').onclick=()=>setzeWaehlen(!waehlen);
function sammel(){$('#sammel').hidden=ansicht.an?!auswahl.size:!waehlen;$('#sammel b').textContent=`${auswahl.size} ausgewählt`;$$('#sammel button').forEach(b=>b.disabled=b.dataset.s==='vergleich'?auswahl.size<2||auswahl.size>4:b.dataset.s==='pano'?auswahl.size<2:!auswahl.size&&b.dataset.s!=='alle');const sg=sammlung();$('#sammel [data-s=heraus]').hidden=!sg||!!sg.regel}
$('#sammel').onclick=e=>{const s=e.target.dataset.s,f=[...auswahl].map(k=>fotos.get(k)).filter(Boolean);
  if(s==='hdr'&&f.length===1){const g=alleReihen().find(g=>g.includes(f[0]));g?serie.frage('hdr',g):melde('Zu diesem Foto gibt es keine Belichtungsreihe. Wähle mehrere verschieden helle Fotos derselben Stelle aus.',6000)}
  else if(s==='pano'||s==='hdr') serie.frage(s,f);
  if(s==='gesicht') gesichterDialog(f);
  if(s==='objektiv') dialog('Objektive korrigieren',d=>d.append(el('p',{textContent:'Gleicht Verzeichnung, dunkle Ränder und Farbsäume aus, jedes Foto passend zu seinem Objektiv. Gedacht für RAW-Fotos, denn JPEG haben viele Kameras schon selbst korrigiert.'}),stapel(...[['Nur RAW-Fotos',x=>x.raw],['Alle ausgewählten',()=>true]].map(([t,nur],i)=>[t,async()=>{try{let n=0;const ohneO=new Set();for(const x of f.filter(nur)){if(x.settings.objektiv) continue;const r=await findeObjektiv(x.info||{});if(!r.o){ohneO.add(x.info?.objektiv||'unbekannt');continue}x.settings.objektiv=objektivWerte(r.o,x.info,r.crop);geaendert(x);n++}zeige();melde(`${n===1?'Ein Foto':n+' Fotos'} korrigiert.${ohneO.size?` Nicht in der Liste: ${[...ohneO].slice(0,3).join(', ')}.`:''}`,7000)}catch(e){fehler('Die Objektivdaten lassen sich nicht laden. Beim ersten Mal braucht es Internet.',e)}},...(i?[]:['go'])]))));
  if(s==='alle'){for(const x of liste) auswahl.add(x.key);zeige()}
  if(s==='einfuegen'){if(!ablage) return melde('Öffne zuerst ein Foto und tippe dort auf „Einstellungen kopieren“.');for(const x of f) fuegeEin(x);zeige();melde(`In ${f.length} Fotos eingefügt.`)}
  if(s==='stil') dialog('Stil anwenden',d=>d.append(el('p',{textContent:`Licht, Farbe und Schärfe von ${f.length===1?'einem Foto':f.length+' Fotos'} werden auf den Stil eingestellt, auch wenn sie schon in Lightroom oder hier bearbeitet sind. Zuschnitt, Masken, Retusche und Ebenen bleiben.`}),stapel(...alleStile().map(t=>[t.name,()=>{for(const x of f){x.settings=mitStil(x.settings,t.w);geaendert(x)}zeige();melde(`Stil „${t.name}“ auf ${f.length===1?'ein Foto':f.length+' Fotos'} angewendet.`)}]))));
  if(s==='vergleich') vergleiche(f);if(s==='sammlung') zurSammlung(f);if(s==='zeigen') zeigen(liste.filter(x=>auswahl.has(x.key)));
  if(s==='heraus'){const g=sammlung();for(const x of f) g.fotos[x.key]=-spaeter(g.fotos[x.key]);auswahl.clear();ordnungNeu({sammlungen:{[g.id]:ordnung.sammlungen[g.id]}});zeige();melde(`${f.length===1?'Ein Foto':f.length+' Fotos'} aus „${g.name}“ genommen.`)}
  if(s==='farbe') dialog('Farbmarkierung',d=>d.append(stapel(...FARBMARKEN.map(([k,t])=>[t,()=>{for(const x of f){x.farbe=t;geaendert(x)}zeige()}]),['Keine Farbe',()=>{for(const x of f){x.farbe='';geaendert(x)}zeige()}])));
  if(s==='sterne') dialog('Bewerten',d=>d.append(stapel(...[5,4,3,2,1,0].map(n=>[n?'★'.repeat(n):'Keine Sterne',()=>{for(const x of f){x.sterne=n;geaendert(x)}zeige()}]))));
  if(s==='woerter') dialog('Stichwörter hinzufügen',d=>{const i=el('input',{type:'text',className:'voll',placeholder:'Urlaub, Familie, 2024'});d.append(i,stapel(['Hinzufügen',()=>{const w=i.value.split(',').map(t=>t.trim()).filter(Boolean);for(const x of f){x.woerter=[...new Set([...x.woerter,...w])];geaendert(x)}zeige()},'go']))});
  if(s==='export') exportDialog(f);if(s==='xmp') xmpSichern(f);if(s==='kopieren'){const o=f.filter(x=>!x.kopieVon);o.length?werkstatt.menue(o):melde('Virtuelle Kopien haben keine eigene Datei. Exportiere sie, wenn du sie weitergeben möchtest.',6000)}if(s==='virtuell') virtuelle(f);
  if(s==='raus') dialog('Aus der Liste nehmen?',d=>d.append(el('p',{textContent:`${f.length===1?'Ein Foto verschwindet':f.length+' Fotos verschwinden'} aus dieser App, zusammen mit den hier gemachten Einstellungen.${f.some(x=>!x.lokal)?' Dateien in Ordnern und auf dem NAS bleiben, wo sie sind.':''}`}),f.some(x=>x.lokal)?el('p',{className:'warn',textContent:(n=>n?`Achtung: ${n===1?'Ein Foto liegt':n+' Fotos liegen'} nach Kenntnis der App nur in der Werkstatt. ${n===1?'Es wird':'Sie werden'} dabei gelöscht.`:'Die Kopien in der Werkstatt werden dabei gelöscht.')(f.filter(x=>x.lokal&&!x.nas).length)}):'',stapel(['Aus der Liste nehmen',async()=>{for(const x of f){clearTimeout(x.mz);fotos.delete(x.key);entfernt.set(x.key,Date.now());await sp.weg('fotos',x.key);await sp.weg('bilder',x.key);await sp.weg('bilder','mini|'+x.key);await sp.weg('bilder','roh|'+x.key);if(x.lokal) await sp.weg('original',x.lokal)}merkeEntfernt();setzeWaehlen(false);ordnerliste();zeige()}])))};
$('#ffarbe').append(el('option',{value:'',textContent:'Alle Farben'}),...FARBMARKEN.map(([k,t])=>el('option',{value:k,textContent:t})));
for(const q of ['#fsterne','#fstatus','#fordner','#sortieren','#ffarbe']) $(q).onchange=zeige;$('#sortieren').addEventListener('change',()=>sp.setze('sonst','sortieren',$('#sortieren').value).catch(()=>{}));let su;$('#suche').oninput=()=>{clearTimeout(su);su=setTimeout(zeige,200)};

function hinweis(){
  const h0=$('#hinweis'),p=werkstatt.hinweis();h0.children[1].hidden=false;if(p){h0.hidden=false;h0.children[0].textContent=p[0];h0.children[1].hidden=!p[1];h0.children[1].textContent=p[1]||'';h0.children[1].onclick=p[2];return}
  const gr=!schlange.length&&!laeuft?paare([...fotos.values()].filter(f=>!f.kopieVon),grossNein):[];if(gr.length){h0.hidden=false;h0.children[0].textContent=`${gr.length===1?'Ein Foto gibt':gr.length+' Fotos gibt'} es jetzt auch in voller Größe.`;h0.children[1].textContent='Arbeit übernehmen …';h0.children[1].onclick=()=>grossDialog(gr);return}
  const fehlend=[...fotos.values()].filter(f=>!da(f)).length,h=$('#hinweis');h.hidden=!fehlend;if(!fehlend) return;
  const V=verbindung,zahl=fehlend===1?'einem Foto':fehlend+' Fotos',sag=(t,k,f)=>{h.children[0].textContent=t;h.children[1].hidden=!k;h.children[1].textContent=k||'';h.children[1].onclick=f};
  if(V.laeuft) return sag('Verbindet deine Ordner … Blättern kannst du schon.');
  if(V.fehlt.length) return sag(`${V.fehlt.map(n=>`„${n}“`).join(', ')} ist gerade nicht erreichbar. Verbinde zuerst das NAS im Finder.`,'Noch einmal versuchen',()=>verbinde(true));
  if(ordnerAlle.length&&V.offen) return sag(`${V.offen&&fehlend<fotos.size?`Bei ${zahl} fehlt noch das Original. `:''}Chrome fragt gleich nach deinen Ordnern. Wähle „Bei jedem Besuch erlauben“, dann verbinden sie sich künftig von selbst.`,'Ordner verbinden',async()=>{if(!await verbinde(true)) melde('Die Ordner sind noch nicht verbunden.')});
  h.children[0].textContent=ordnerAlle.length?`Bei ${zahl} wurde das Original nicht gefunden. Vielleicht liegt es jetzt in einem anderen Ordner.`:`Bei ${zahl} fehlt hier noch das Original. Zum Bearbeiten bitte den Ordner verbinden.`;h.children[1].textContent=ordnerAlle.length?'Ordner suchen':'Ordner verbinden';
  h.children[1].onclick=()=>$('#ordnerknopf').click();
}

// ---- Von kleinen auf große Fassungen derselben Aufnahme umziehen (gross.js)
let ersetzt=new Map(),grossNein=new Set();
const hatArbeit=f=>f.eigen||f.hat||f.sterne||f.flagge||f.farbe||f.woerter?.length;
function grossDialog(l){
  const mit=l.filter(([k])=>hatArbeit(k)||benannt(ordnung.sammlungen).some(s=>!s.regel&&drin(s,k.key))).length,schief=l.filter(([k,g])=>!gleicheLage(k,g)&&k.hat).length,[k,g]=l[0],m=f=>`${f.info.w} × ${f.info.h}`;
  dialog('Große Fassungen gefunden',d=>{d.append(el('p',{textContent:`${l.length===1?'Ein Foto ist':l.length+' Fotos sind'} doppelt da: einmal klein (${m(k)}) und einmal groß (${m(g)}), zum Beispiel „${g.name}“.`}),
    el('p',{textContent:mit?`${mit===1?'Eines davon hat':mit+' davon haben'} schon Sterne, Bearbeitungen oder einen Platz in einer Sammlung. Das alles kommt auf die großen Fotos, auch im Fotobuch. Die kleinen verschwinden danach aus der Liste.`:'Ab jetzt arbeitest du mit den großen. Die kleinen verschwinden aus der Liste.'}),el('p',{className:'klein',textContent:'Auf dem NAS und auf dem Mac wird nichts gelöscht.'}));
    if(schief) d.append(el('p',{className:'warn',textContent:`${schief===1?'Ein Foto ist':schief+' Fotos sind'} in der großen Datei anders gedreht. Dort kommen Licht und Farbe mit, aber nicht Zuschnitt, Masken, Retusche und Ebenen.`}));
    d.append(stapel(['Auf die großen Fotos übernehmen',()=>zieheUm(l).catch(e=>fehler('Das Übernehmen klappt nicht.',e)),'go'],['Beide behalten',()=>{for(const [k] of l) grossNein.add(k.key);sp.setze('sonst','grossnein',grossNein).catch(()=>{});hinweis()}]))});
}
async function zieheUm(l){
  melde('Übernimmt …',600000);const namen=new Map(l.map(([k,g])=>[k.key,g.key])),S={};let n=0;
  for(const [k,g] of l){const neuer=!g.eigen||stempel(k)>stempel(g);let anders=false;
    if(hatArbeit(k)) if(neuer){
      if(k.eigen||k.hat&&!g.hat){const s=kopie(k.settings);if(gleicheLage(k,g)) g.drehung=k.drehung;else for(const w of OHNE) if(!WIRKUNG.includes(w)) s[w]=g.settings[w];g.settings=s;g.fehlt=k.fehlt}
      if(k.eigen||k.sterne) g.sterne=k.sterne;if(k.eigen||k.flagge) g.flagge=k.flagge;if(k.eigen||k.farbe) g.farbe=k.farbe;g.woerter=[...new Set([...(k.woerter||[]),...(g.woerter||[])])];anders=true;
    }else{if(!g.sterne&&k.sterne){g.sterne=k.sterne;anders=true}if(!g.flagge&&k.flagge){g.flagge=k.flagge;anders=true}if(!g.farbe&&k.farbe){g.farbe=k.farbe;anders=true}}
    for(const s of benannt(ordnung.sammlungen)) if(!s.regel&&drin(s,k.key)){const o=ordnung.sammlungen[s.id];o.fotos[g.key]=spaeter(o.fotos[g.key]);o.fotos[k.key]=-spaeter(o.fotos[k.key]);S[s.id]=o}
    if(anders){n++;geaendert(g);clearTimeout(g.mz);if(k.hat) g.hat=true;await merke(g)} // erst sicher gespeichert, dann verschwindet das kleine
  }
  const b=await sp.hole('sonst','buch').catch(()=>null);if(b){tauscheImBuch(b,namen);await sp.setze('sonst','buch',b)}buch?.tausche(namen);
  if(Object.keys(S).length){await sp.setze('sonst','ordnung',ordnung);ordnungNeu({sammlungen:S})}
  for(const [k,g] of l) ersetzt.set(k.key,g.key);await sp.setze('sonst','ersetzt',ersetzt);
  for(const [k,g] of l) for(const v of fotos.values()) if(v.kopieVon===k.key){v.kopieVon=g.key;await merke(v)}
  for(const [k] of l){clearTimeout(k.mz);fotos.delete(k.key);entfernt.set(k.key,Date.now());auswahl.delete(k.key);await sp.weg('fotos',k.key);await sp.weg('bilder',k.key);await sp.weg('bilder','mini|'+k.key)}
  merkeEntfernt();abgleich.fotos(l.filter(([,g])=>g.eigen).map(([,g])=>paket(g)));ordnerliste();zeige();hinweis();melde(n?`Übernommen: ${n===1?'ein Foto':n+' Fotos'} mit deiner Arbeit, ${l.length} große Fassungen insgesamt.`:`${l.length===1?'Eine große Fassung ist':l.length+' große Fassungen sind'} jetzt in der Liste.`,7000);
}

// ---- Entwickeln
// alle Bilder, die in den Einstellungen eines Fotos vorkommen
const bildIds=s=>[...new Set([...bilderVon(s.ebenen,s.smart),...(s.streifen?.bilder||[]),s.plakat?.bild,s.plakat?.motivId].filter(Boolean))];
async function ebenenbilder(f){const m=new Map();for(const e of bildIds(f.settings).map(id=>({id}))){const b=labor?.bilder.get(e.id);if(b) m.set(e.id,b);else{const a=await sp.hole('ebenen',e.id);if(a) m.set(e.id,await createImageBitmap(new Blob([a])));else abgleich.will([['ebenen',e.id]])}}return m}
function begrenze(q,max){const z=max/Math.max(q.width,q.height);if(z>=1) return q;const c=el('canvas',{width:Math.round(q.width*z),height:Math.round(q.height*z)}),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(q,0,0,c.width,c.height);q.close?.();return c}
async function oeffne(f){
  try{labor??=new Labor({zu:()=>ansicht.zu,zuGeaendert:()=>ansicht.r.merkeZu([...ansicht.zu]),schritt:()=>ansicht.linksLabor(),stile:alleStile,stilMerken,geaendert,melde,fehler,info,bildEbene,lutLaden,psdOeffnen,motivAblegen,motivAblage:()=>motivAblage,ladeBild:async id=>{const a=await sp.hole('ebenen',id);if(a) labor.bilder.set(id,await createImageBitmap(new Blob([a])))},neuLaden:()=>offen&&oeffne(offen)})}catch(e){return fehler('Die Bearbeitung startet nicht.',e)}
  const marke=oeffne.m=Symbol(),aktuell=()=>oeffne.m===marke&&!$('#labor').hidden;offen=f;if(!$('#labor').hidden||$('#bibliothek').hidden===false) oeffne.y??=scrollY;$('#bibliothek').hidden=true;$('#labor').hidden=false;$('#titel').textContent=f.name;bewertung();labor.umstellen(ansicht.an);labor.oeffne(f);ansicht.modul();
  const lage=t=>{if(aktuell()) $('#lage').textContent=t};
  if(!da(f)){const g=await sp.hole('bilder',f.key),eb=await ebenenbilder(f);if(!aktuell()) return;labor.bilder=eb;if(g) labor.lade(await createImageBitmap(new Blob([g])));return lage('Nur kleine Vorschau: Original ist nicht verbunden')}
  lage('Lädt …');
  try{
    if(!f.gelesen||veraltet(f)) await lese(f);if(!aktuell()) return;labor.bilder=await ebenenbilder(f);
    const D=await datei(f),v=await vorschau(D,await infos(D));
    const lr=f.raw&&ausLightroom(f);if(lr&&v){} // fertige Lightroom-Vorschau nicht als Ausgangsbild nehmen, sonst wirkt alles doppelt
    else if(v){try{const b0=await bitmap(v,undefined,4096),q=begrenze(b0,4096);if(b0.nurMini) setTimeout(()=>aktuell()&&melde('Photoshop hat hier nur eine Miniatur abgelegt. Groß siehst du sie unter „Ebenen“ mit „Photoshop-Ebenen öffnen“.',9000),300);if(!aktuell()) return;labor.oeffne(f);labor.lade(q);q.close?.()}catch(e){if(!f.raw) throw e}}
    else if(!f.raw) throw new Error('keine Bilddaten');
    if(f.raw){lage('RAW wird entwickelt …');try{const r=await rohdaten(D,true);if(!aktuell()) return;labor.lade(r);lage('')}catch(e){console.warn(e);if(!v) throw e;if(!aktuell()) return;if(lr){const q=begrenze(await bitmap(v),4096);f.info={...f.info,aufBild:1};f.settings=neu();f.hat=false;labor.oeffne(f);labor.lade(q);q.close?.();return lage('Fertiges Bild aus Lightroom: Dieses RAW kann die App nicht entwickeln')}lage('Kamera-Vorschau: dieses RAW lässt sich nicht entwickeln')}}
    else lage('');
  }catch(e){if(aktuell()){lage('');fehler('Das Foto lässt sich nicht öffnen.',e)}}
}
function schliesse(){$('#labor').hidden=true;$('#bibliothek').hidden=false;const f=offen;offen=null;oeffne.m=null;zeige();if(f) bildchen(f);if(!ansicht.an) scrollTo(0,oeffne.y||0);oeffne.y=undefined;hinweis();ansicht.modul()}
$('#zurueck').onclick=schliesse;
const blaettern=n=>{const i=liste.indexOf(offen)+n;if(liste[i]) oeffne(liste[i])};$('#vor').onclick=()=>blaettern(-1);$('#nach').onclick=()=>blaettern(1);
for(let n=1;n<=5;n++) $('#sterne').append(el('button',{textContent:'★','aria-label':`${n} Sterne`,onclick:()=>{offen.sterne=offen.sterne===n?0:n;geaendert(offen);bewertung()}}));
function bewertung(){ansicht.zellenstand();[...$('#sterne').children].forEach((b,i)=>b.classList.toggle('an',i<offen.sterne));$('#gut').setAttribute('aria-pressed',offen.flagge>0);$('#schlecht').setAttribute('aria-pressed',offen.flagge<0);$('#marken').replaceChildren(...markenknoepfe(offen,bewertung))}
const flagge=n=>{offen.flagge=offen.flagge===n?0:n;geaendert(offen);bewertung()};$('#gut').onclick=()=>flagge(1);$('#schlecht').onclick=()=>flagge(-1);
// Zuschnitt, Masken, Retusche und Ebenen gehören zum einzelnen Foto und werden nicht mitkopiert
const OHNE=['crop','form','objektiv','motiv','alter','gesicht','ruht',...WIRKUNG,'masken','entfernt','flecken','ebenen','smart','klar'];
function fuegeEin(f,q=ablage.s,raw=ablage.raw){const s={...kopie(q)};for(const k of OHNE) s[k]=f.settings[k];if(f.raw!==raw){s.Temperature=s.Tint=null;s.IncrementalTemperature=s.IncrementalTint=0}if(offen===f) labor.ersetze(s);else{f.settings=s;geaendert(f)}}
const kopiere=()=>{ablage={s:kopie(offen.settings),raw:offen.raw};melde('Einstellungen kopiert.')},einfuegen=()=>ablage?fuegeEin(offen):melde('Noch nichts kopiert.');$('#kopieren').onclick=kopiere;$('#einfuegen').onclick=einfuegen;
$('#exportknopf').onclick=()=>exportDialog([offen]);
function waehleDatei(accept){return new Promise(r=>{const i=$('#sonstwahl');i.accept=accept;i.value='';i.onchange=()=>r(i.files[0]);i.oncancel=()=>r(null);i.click()})}
let motivAblage=null; // zuletzt kopiertes Motiv, lässt sich in jedes Foto einsetzen
async function motivAblegen(blob,name){const a=await blob.arrayBuffer(),id='m'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);await sp.setze('ebenen',id,a);labor.bilder.set(id,await createImageBitmap(new Blob([a])));motivAblage={id,name};await sp.setze('sonst','motivablage',motivAblage);return id}
async function bildEbene(){const d=await waehleDatei('image/*');if(!d) return null;try{const a=await d.arrayBuffer(),b=await createImageBitmap(new Blob([a],{type:d.type})),id='e'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);await sp.setze('ebenen',id,a);labor.bilder.set(id,b);return {id,name:d.name}}catch(e){fehler('Dieses Bild lässt sich nicht einfügen.',e);return null}}
function info(f,{el,knopf,reihe,kopf}){
  const i=f.info||{},z=i.zeit?(i.zeit<.4?`1/${Math.round(1/i.zeit)} s`:`${+i.zeit.toFixed(1)} s`):'',d=el('dl');
  for(const [t,v] of [['Datei',f.pfad||f.name],['Aufnahme',(f.datum||'').replace(/^(\d+):(\d+):(\d+)/,'$3.$2.$1')],['Kamera',i.kamera],['Objektiv',i.objektiv],['Belichtung',[z,i.blende&&`f/${+i.blende.toFixed(1)}`,i.iso&&`ISO ${i.iso}`,i.brennweite&&`${+i.brennweite.toFixed(0)} mm`].filter(Boolean).join(', ')]]) if(v) d.append(el('dt',{textContent:t}),el('dd',{textContent:v}));
  const w=el('textarea',{value:(f.woerter||[]).join(', '),'aria-label':'Stichwörter'});w.onchange=()=>{f.woerter=[...new Set(w.value.split(',').map(t=>t.trim()).filter(Boolean))];geaendert(f)};
  return [kopf('Foto'),d,kopf('Farbmarkierung'),el('div',{className:'marken'},...markenknoepfe(f,()=>{bewertung();labor.panel()})),kopf('Sammlungen'),reihe(...benannt(ordnung.sammlungen).filter(s=>!s.regel&&drin(s,f.key)).map(s=>el('span',{textContent:s.name})),knopf('Zur Sammlung hinzufügen',()=>zurSammlung([f]))),kopf('Stichwörter'),w,kopf('Lightroom'),
    el('p',{className:f.fehlt?.length?'warn':'klein',textContent:f.fehlt?.length?`Einstellungen übernommen. Noch nicht möglich und deshalb hier nicht zu sehen: ${f.fehlt.join(', ')}.`:f.ausLr?'Alle gefundenen Einstellungen wurden übernommen.':'In der Datei standen keine Lightroom-Einstellungen.'}),
    f.neuerXmp&&el('p',{className:'warn',textContent:'Lightroom hat dieses Foto später noch einmal geändert. Hier gilt deine Bearbeitung aus dieser App.'}),
    reihe(da(f)&&knopf('Stand aus Lightroom neu laden',async()=>{const b=beiwerk(f),x=(b&&lies(await b.file.text()))||lies((await infos(await datei(f))).xmp||'');if(!x) return melde('Keine Lightroom-Einstellungen gefunden.');f.fehlt=x.fehlt;f.ausLr=x.hat;f.neuerXmp=false;if(x.drehung) f.drehung=x.drehung;labor.ersetze(x.settings);melde('Übernommen.')})||'',knopf('Für Lightroom sichern',()=>xmpSichern([f]))),
    kopf('Virtuelle Kopie'),el('p',{className:'klein',textContent:f.kopieVon?`Kopie von ${fotos.get(f.kopieVon)?.name||'einem Foto, das nicht mehr in der Liste ist'}. Beide zeigen dieselbe Datei, aber jede hat ihre eigene Bearbeitung.`:'Dasselbe Foto noch einmal mit eigener Bearbeitung, ohne zweite Datei.'}),reihe(knopf('Virtuelle Kopie anlegen',()=>virtuelle([f]))),
    kopf('Vorgaben'),reihe(knopf('Lightroom-Vorgabe laden (.xmp)',async()=>{const d=await waehleDatei('.xmp,.lrtemplate');if(!d) return;const x=lies(await d.text());if(!x) return melde('Das ist keine lesbare Vorgabe (.xmp).');const s=kopie(f.settings),n=neu();for(const k in x.settings) if(!OHNE.includes(k)&&JSON.stringify(x.settings[k])!==JSON.stringify(n[k])) s[k]=x.settings[k];labor.ersetze(s);melde('Vorgabe angewendet.')}),knopf('Alles zurücksetzen',()=>labor.ersetze(neu())))].filter(Boolean);
}

// ---- Ausgeben
function dialog(titel,f){const d=$('#dialog'),m=d.firstElementChild;m.replaceChildren(el('h2',{textContent:titel}));f(m);m.append(el('div',{className:'stapel'},el('button',{textContent:'Schließen',value:'zu'})));if(!d.open) d.showModal();return d}
const stapel=(...k)=>el('div',{className:'stapel'},...k.map(([t,f,c])=>el('button',{type:'button',textContent:t,className:c||'',onclick:()=>{$('#dialog').close();f()}})));
function exportDialog(l){
  const ohneDatei=l.filter(f=>!da(f)).length;l=l.filter(da);if(!l.length) return melde('Bitte zuerst den Ordner mit den Originalen verbinden.');
  dialog(l.length>1?`${l.length} Fotos exportieren`:'Foto exportieren',d=>{
    const g=el('select',{},...[[0,'Volle Größe'],[4096,'Groß, 4096 Pixel'],[2048,'Mittel, 2048 Pixel'],[1200,'Klein zum Verschicken, 1200 Pixel']].map(([v,t])=>el('option',{value:v,textContent:t}))),q=el('select',{},...[['.92','JPEG, sehr gut'],['.98','JPEG, höchste Qualität'],['.8','JPEG, kleine Datei'],['png','PNG, verlustfrei'],['psd','Photoshop-Datei mit Ebenen']].map(([v,t])=>el('option',{value:v,textContent:t})));
    const ph=el('p',{className:'klein',hidden:true,textContent:'Foto und Ebenen kommen einzeln in die Datei, mit Masken, Gruppen und Mischmodi. Texte, Effekte, Formen, Smart Objects und Einstellungen bleiben dort bearbeitbar; Einstellungen werden zu Kurven und Kanalmixer. Rahmen, Effekte aus „Allerlei“ und Wasserzeichen sind nicht dabei.'});const hb=el('input',{type:'checkbox',checked:psdBahnen}),pb=el('label',{className:'klein haken',hidden:true},hb,' Text auf einer Bahn in Photoshop änderbar. Öffnet Photoshop die Datei nicht richtig, hier ausschalten; dann kommt er als Bild.'),mitBahn=l.some(f=>f.settings.ebenen.some(e=>e.teile&&e.art==='text'||e.ptext?.teile));hb.onchange=()=>psdBahnen=hb.checked;q.onchange=()=>{ph.hidden=q.value!=='psd';pb.hidden=ph.hidden||!mitBahn};
    const ws=el('select',{},el('option',{value:'',textContent:'Ohne'}),...(wzDa()?[el('option',{value:'an',textContent:'Mit '+(wz.bild?'Logo':`„${wz.text}“`)})]:[]),el('option',{value:'neu',textContent:wzDa()?'Ändern …':'Einrichten …'}));ws.value=wz.an&&wzDa()?'an':'';ws.onchange=()=>{if(ws.value==='neu') return wasserzeichen(()=>exportDialog(l),l[0]);wz.an=ws.value==='an';sp.setze('sonst','wasserzeichen',wz).catch(()=>{})};
    d.append(el('label',{},'Größe',g),el('label',{},'Format',q),ph,pb,el('label',{},'Wasserzeichen',ws));if(ohneDatei) d.append(el('p',{className:'warn',textContent:`${ohneDatei} Fotos fehlen, weil ihr Original nicht verbunden ist.`}));d.append(stapel(['Exportieren',()=>laufExport(l,+g.value,q.value,ws.value==='an'),'go']));
  });
}
async function laufExport(l,max,q,mitWz){
  const w=mitWz?{...wz,logo:await wzLogo()}:null;
  const fertig=[],schief=[];
  for(const [i,f] of l.entries()){melde(`Entwickelt ${f.name}${l.length>1?` (${i+1} von ${l.length})`:''} …`,600000);try{fertig.push(await exportiere(f,max,q,w))}catch(e){console.error(e);schief.push(`${f.name}: ${e.message}`)}}
  $('#meldung').classList.remove('da');if(!fertig.length) return dialog('Export hat nicht geklappt',d=>d.append(el('p',{textContent:schief.join('\n')})));
  const d=fertig.length>1?await zip(fertig):fertig[0],teilbar=fertig.length<=20&&navigator.canShare?.({files:fertig});
  dialog(fertig.length>1?`${fertig.length} Fotos sind fertig`:'Foto ist fertig',m=>{if(schief.length) m.append(el('p',{className:'warn',textContent:'Nicht geklappt: '+schief.join(', ')}));m.append(stapel([fertig.length>1?`Alle als ZIP sichern (${(d.size/1e6).toFixed(1)} MB)`:`Sichern (${(d.size/1e6).toFixed(1)} MB)`,()=>sichere(d),'go'],...(teilbar?[['Teilen oder in „Fotos“ sichern',()=>navigator.share({files:fertig}).catch(e=>{if(e.name!=='AbortError') fehler('Teilen klappt nicht.',e)})]]:[])))});
}
async function ausentwickelt(f,max,leer,inPsd){
  const D=await datei(f),i=await infos(D);let quelle,w=klein??=new Werkbank();
  if(f.raw) try{quelle=await rohdaten(D,!!max&&max<=2048)}catch(e){console.warn(e)}
  let S=wirksam(f.settings);if(!quelle){const v=await vorschau(D,i);if(!v) throw new Error('keine Bilddaten');quelle=await bitmap(v);if(ausLightroom(f)) S=neu()}
  const ebenen=await ebenenbilder(f);w.lade(quelle);quelle.close?.();quelle=null;
  const G=geometrie(S.crop,w.w,w.h,f.drehung);if(hatSchluss(S)&&!inPsd) max=Math.min(max||Infinity,7000);if(max&&!inPsd) max/=gesamtfaktor(S,G.w,G.h);const z=max?Math.min(1,max/Math.max(G.w,G.h)):1,B=Math.round(G.w*z),H=Math.round(G.h*z),c=el('canvas',{width:B,height:H}),x=c.getContext('2d');if(!x) throw new Error('zu groß für dieses Gerät, bitte kleinere Größe wählen');
  // in Kacheln rechnen, das schont den Speicher auf dem iPad
  const K=2048,male=(frei,ziel=x)=>{for(let b=0;b<H;b+=K)for(let a=0;a<B;a+=K){const k=Math.min(K,B-a),h=Math.min(K,H-b);w.zeichne(S,{breite:k,hoehe:h,dreh:f.drehung,frei,sicht:{x:a/B,y:b/H,w:k/B,h:h/H}});ziel.drawImage(w.c,a,b)}};
  male(0);let fr=null;if(brauchtFrei(S)){fr=el('canvas',{width:B,height:H});male(1,fr.getContext('2d'))}
  if(inPsd){const P=new Schreiber(B,H),nimm=o=>P.dazu(o),A=await Angaben.neu(S,ebenen,id=>sp.hole('ebenen',id),psdBahnen).catch(e=>{console.warn(e);melde('Ohne Internet beim ersten Mal: Texte, Effekte und Smart Objects gehen als Bilder mit.',6000);return null}),klar=S.klar&&!hatHinter(S);if(klar){S={...S,klar:false};x.clearRect(0,0,B,H)}else await nimm({name:'Foto',c});if(hatHinter(S)){await zerlege(x,S,ebenen,B,H,'hinten',nimm,A,fr);const m=el('canvas',{width:B,height:H});male(1,m.getContext('2d'));await nimm({name:'Motiv',c:m});x.drawImage(m,0,0);m.width=m.height=1}
    w.lade(el('canvas',{width:2,height:2}));await zerlege(x,S,ebenen,B,H,'vorn',nimm,A);if(klar){x.globalCompositeOperation='destination-over';x.fillStyle='#fff';x.fillRect(0,0,B,H)}return P.fertig(c,ohne(f.name)+'-Ebenen.psd',{anhang:A?[...A.anhang(),...await A.filterblock()]:[]})}
  if(hatHinter(S)){legeEbenen(x,S,ebenen,B,H,'hinten',fr);male(1)}
  let motiv;if(brauchtMotiv(S)){motiv=el('canvas',{width:B,height:H});male(1,motiv.getContext('2d'))}
  w.lade(el('canvas',{width:2,height:2}));legeEbenen(x,S,ebenen,B,H,'vorn');return {c:fertige(c,S,{leer,bilder:ebenen,motiv}),i};
}
export async function exportiere(f,max,q,wz){
  if(q==='psd') return ausentwickelt(f,max,false,true);
  const {c,i}=await ausentwickelt(f,max,q==='png');if(wz) praege(c.getContext('2d'),c.width,c.height,wz,wz.logo);
  const png=q==='png',j=await new Promise(r=>c.toBlob(r,png?'image/png':'image/jpeg',png?undefined:+q));c.width=c.height=1;if(!j) throw new Error('zu groß für dieses Gerät, bitte kleinere Größe wählen');
  const name=ohne(f.name)+'-bearbeitet'+(png?'.png':'.jpg');if(png) return new File([j],name,{type:'image/png'});
  const ab=new Uint8Array(await j.slice(0,20).arrayBuffer()),n=ab[3]===0xe0?4+(ab[4]<<8|ab[5]):2; // Exif direkt hinter den JFIF-Kopf
  return new File([j.slice(0,n),exifBlock({...i,datum:i.datum||f.datum}),j.slice(n)],name,{type:'image/jpeg'});
}
const xmpName=f=>f.raw?ohne(f.name)+'.xmp':f.name+'.xmp';
async function xmpText(f){const b=beiwerk(f);let alt=b?await b.file.text():null;if(!alt&&da(f)) alt=(await infos(await datei(f))).xmp;return schreibe(alt,{...f,sterne:f.flagge<0?-1:f.sterne})}
async function xmpSichern(l){
  const kop=l.filter(f=>f.kopieVon).length;if(kop){l=l.filter(f=>!f.kopieVon);melde('Virtuelle Kopien gibt es nur in dieser App. Neben dem Foto hat nur eine .xmp Platz, sie gehört dem Original.',7000);if(!l.length) return}
  if(l.some(f=>f.info?.aufBild)){l=l.filter(f=>!f.info?.aufBild);if(!l.length) return melde('Dieses Foto wurde auf dem fertigen Lightroom-Bild bearbeitet. Das passt nicht zurück in Lightroom. Nimm dafür „Exportieren“.',7000)}
  const direkt=l.every(f=>f.dir);
  dialog('Für Lightroom sichern',d=>{
    d.append(el('p',{textContent:direkt?`Neben ${l.length===1?'dem Foto':`den ${l.length} Fotos`} wird eine .xmp-Datei geschrieben. Gibt es sie schon, werden nur die geänderten Werte darin ersetzt. Die Fotos selbst bleiben unberührt.`:'Du bekommst die .xmp-Dateien zum Sichern. Lege sie in denselben Ordner wie die Fotos.'}),
      el('p',{className:'klein',textContent:'In Lightroom danach „Metadaten“ und „Metadaten aus Datei lesen“ wählen. Das gilt für RAW-Fotos. Bei JPEG liest nur diese App die Zusatzdatei.'}));
    d.append(stapel([direkt?'In den Ordner schreiben':'Dateien sichern',async()=>{try{
      if(direkt){for(const w of new Set(l.map(f=>f.wurzel).filter(Boolean))) if(await w.requestPermission({mode:'readwrite'})!=='granted') return melde('Ohne Erlaubnis kann die App nicht in den Ordner schreiben.');
        for(const f of l){const b=beiwerk(f),n=b?.file.name||xmpName(f),t=await xmpText(f),h=await f.dir.getFileHandle(n,{create:true}),s=await h.createWritable();await s.write(t);await s.close();const file=await h.getFile();xmpDateien.set((teil(f.pfad)+'/'+ohne(n)).toLowerCase(),{file,pfad:teil(f.pfad)+'/'+n,dir:f.dir});f.zeit=Math.max(Date.now(),file.lastModified);await merke(f)}melde(`${l.length} Dateien geschrieben.`);return}
      const d=[];for(const f of l) d.push(new File([await xmpText(f)],beiwerk(f)?.file.name||xmpName(f),{type:'application/octet-stream'}));sichere(d.length>1?await zip(d):d[0]);
    }catch(e){fehler('Sichern klappt nicht.',e)}},'go']));
  });
}
const zu64=b=>{let s='';for(let i=0;i<b.length;i+=32768) s+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(s)};
$('#abgleichknopf').onclick=()=>abgleichDialog();
$('#mehrknopf').onclick=()=>dialog('Mehr',d=>d.append(el('p',{className:'klein',textContent:'Die Sicherungsdatei hebt alle Bearbeitungen auf, falls ein Gerät verloren geht oder der Browser seine Daten löscht.'}),stapel(
  ['Belichtungsreihen finden',zeigReihen],
  ['Alle Bearbeitungen sichern',async()=>{const l=[...fotos.values()].filter(f=>f.eigen).map(f=>{const {info,lokal,nas,post,...s}=satz(f);return s});if(!l.length&&!Object.keys(ordnung.sammlungen).length&&!Object.keys(ordnung.stile).length) return melde('Es gibt noch keine eigenen Bearbeitungen.');const bilder={};for(const f of l) for(const e of bildIds({ebenen:[],...f.settings}).map(id=>({id}))) if(!bilder[e.id]){const a=await sp.hole('ebenen',e.id);if(a) bilder[e.id]=zu64(new Uint8Array(a))}sichere(new File([JSON.stringify({app:'fotowerkstatt',stand:2,fotos:l,bilder,ordnung})],`fotowerkstatt-${new Date().toISOString().slice(0,10)}.json`,{type:'application/json'}))}],
  ['Lightroom-Katalog laden (.lrcat)',()=>katalogLaden()],
  ['Sicherung laden',async()=>{const d=await waehleDatei('.json,application/json');if(!d) return;try{const j=JSON.parse(await d.text());if(j.app!=='fotowerkstatt'||!Array.isArray(j.fotos)) throw new Error('Das ist keine Sicherung dieser App.');for(const id in j.bilder||{}) await sp.setze('ebenen',id,Uint8Array.from(atob(j.bilder[id]),c=>c.charCodeAt(0)).buffer);if(merge(ordnung,j.ordnung)) ordnungNeu(ordnung);let n=0;for(const s of j.fotos){if(!s?.key||!s.settings) continue;const f=fotos.get(s.key);if(f&&stempel(f)>=stempel(s)) continue;const z={...(f||{info:{}}),...s,settings:{...neu(),...s.settings},lokal:f?.lokal,nas:f?.nas,info:f?.info||{},pfad:f?.pfad||s.pfad,alt:true,gelesen:!!f?.gelesen||!!s.gelesen};fotos.set(s.key,z);await merke(z);n++}abgleich.neuVergleichen();ordnerliste();zeige();hinweis();melde(`${n} Bearbeitungen übernommen.`)}catch(e){fehler('Laden klappt nicht.',e)}}],
  ['Alle eigenen Bearbeitungen für Lightroom sichern',()=>{const l=[...fotos.values()].filter(f=>f.eigen&&da(f));l.length?xmpSichern(l):melde('Es gibt keine eigenen Bearbeitungen mit verbundenem Original.')}],
  ...(innerWidth>=1200?[[ansicht.wunsch==='einfach'?'Große Ansicht mit Seitenleisten':'Einfache Ansicht ohne Seitenleisten',()=>{const w=ansicht.wunsch==='einfach'?'studio':'einfach';sp.setze('sonst','ansicht',w).catch(()=>{});ansicht.pruefe(w)}]]:[])
)));

// ---- Zeigen: Wasserzeichen, Diashow, Fotobuch
let wz={...WZ,an:false};const wzDa=()=>!!(wz.bild||wz.text.trim()),wzLogo=async()=>wz.bild?createImageBitmap(new Blob([wz.bild])).catch(()=>null):null;
// kleine fertige Bilder für Buch und Vorschau; die letzten bleiben im Speicher
const kleine=new Map();
function kleinbild(k){const f=fotos.get(k);if(!f) return Promise.reject(new Error('unbekannt'));const s=JSON.stringify([f.settings,f.drehung]);let e=kleine.get(k);if(!e||e.s!==s){e={s,p:grundlage(f).then(async g=>{if(!g) throw new Error('keine Vorschau');const ro=await basis(f,640);return bringt(f,ro||await createImageBitmap(g),ro,640)})};e.p.catch(()=>kleine.delete(k));kleine.set(k,e);if(kleine.size>300) kleine.delete(kleine.keys().next().value)}return e.p}
async function grossbild(f,max){let q;if(veraltet(f)) await nachlesen(f).catch(e=>console.warn(f.name,e));const ro=await basis(f,max);if(ro) return entwickelt(f,ro,max);if(da(f)){const D=await datei(f),v=await vorschau(D,await infos(D));if(v){const b=await bitmap(v,undefined,max);if(f.info) f.info.nurMini=!!b.nurMini;q=begrenze(b,max);const k=fotos.get(f.key);if(k&&!k.url&&!k.raw&&!b.nurMini) merkeGrundlage(k,q).catch(()=>{})}}if(!q){const g=await grundlage(f);if(!g) throw new Error('kein Bild');q=await createImageBitmap(g)}return bringt(f,q,null,max)}
async function wasserzeichen(danach,f){
  const muster=f?await kleinbild(f.key).catch(()=>null):null;let logo=await wzLogo();
  dialog('Wasserzeichen',d=>{
    const c=el('canvas',{id:'wzbild',width:900,height:muster?Math.round(900*muster.height/muster.width):600,'aria-label':'Vorschau'}),x=c.getContext('2d'),mal=()=>{x.fillStyle='#567';x.fillRect(0,0,c.width,c.height);if(muster) x.drawImage(muster,0,0,c.width,c.height);praege(x,c.width,c.height,wz,logo)};
    const t=el('input',{type:'text',className:'voll',maxLength:80,value:wz.text,placeholder:'© 2027 Dein Name'});t.oninput=()=>{wz.text=t.value;mal()};const o=el('select',{},...Object.entries(ORTE).map(([k,v])=>el('option',{value:k,textContent:v})));o.value=wz.ort;o.onchange=()=>{wz.ort=o.value;mal()};
    const r=(n,a,b)=>{const i=el('input',{type:'range',min:a,max:b,step:.5,value:wz[n]});i.oninput=()=>{wz[n]=+i.value;mal()};return i};
    d.append(c,el('label',{},'Text',t),el('div',{className:'knoepfe'},el('button',{type:'button',textContent:wz.bild?'Anderes Logo':'Stattdessen ein Logo wählen',onclick:async()=>{const g=await waehleDatei('image/*');if(!g) return;try{const a=await g.arrayBuffer();logo=await createImageBitmap(new Blob([a],{type:g.type}));wz.bild=a;wasserzeichen(danach,f)}catch(e){fehler('Dieses Logo lässt sich nicht öffnen.',e)}}}),...(wz.bild?[el('button',{type:'button',textContent:'Logo entfernen',onclick:()=>{wz.bild=null;wasserzeichen(danach,f)}})]:[])),el('label',{},'Platz',o),el('label',{},'Größe',r('gr',1,10)),el('label',{},'Deckkraft',r('deck',10,100)),
      stapel(['Übernehmen',()=>{wz.an=wzDa();sp.setze('sonst','wasserzeichen',wz).catch(e=>fehler('Speichern klappt nicht.',e));danach?.()},'go']));mal();
  });
}
let buch;const buchSicht=()=>buch??=new Buch({klein:kleinbild,voll:async(k,m)=>(await ausentwickelt(fotos.get(k),m)).c,foto:k=>fotos.get(k),dialog,melde,fehler,
  frage:(t,text,ja,f)=>dialog(t,d=>d.append(el('p',{textContent:text}),stapel([ja,f]))),zurueck:()=>zeige(),
  fertig:d=>{const teilbar=navigator.canShare?.({files:[d]});dialog('Dein Fotobuch ist fertig',m=>m.append(el('p',{textContent:`${(d.size/1e6).toFixed(1)} MB, 300 Punkte je Zoll.`}),stapel(['PDF sichern',()=>sichere(d),'go'],...(teilbar?[['Teilen',()=>navigator.share({files:[d]}).catch(e=>{if(e.name!=='AbortError') fehler('Teilen klappt nicht.',e)})]]:[]))))}});
async function zeigen(l){
  const alt=await sp.hole('sonst','buch').catch(()=>null),n=l.length===1?'einem Foto':l.length+' Fotos';
  dialog('Zeigen',d=>{d.append(el('p',{textContent:l.length?`Mit ${n}${waehlen?' aus deiner Auswahl':', die du gerade in der Bibliothek siehst'}.`:'Es ist noch kein Foto zu sehen. Öffne zuerst einen Ordner oder ändere den Filter.'}),stapel(...(l.length?[['Diashow',()=>diaDialog(l),'go'],['Neues Fotobuch',()=>{const los=()=>buchSicht().neu(l.map(f=>f.key));alt?dialog('Neues Fotobuch',m=>m.append(el('p',{textContent:`Dein jetziges Buch${alt.titel?` „${alt.titel}“`:''} wird dabei ersetzt. Die App merkt sich immer nur ein Buch.`}),stapel(['Neues Buch beginnen',los],['Am jetzigen weiterarbeiten',()=>buchSicht().auf(alt)]))):los()}]]:[]),...(alt?[[`Buch${alt.titel?` „${alt.titel}“`:''} weiter bearbeiten`,()=>buchSicht().auf(alt)]]:[])))});
}
$('#zeigenknopf').onclick=()=>zeigen(waehlen&&auswahl.size?liste.filter(f=>auswahl.has(f.key)):liste);
let dia={sek:5,zoom:true,schleife:false},musik=null;
function diaDialog(l){dialog('Diashow',d=>{
  const t=el('input',{type:'text',className:'voll',maxLength:80,placeholder:'Ohne Titel',value:dia.titel||''}),s=el('select',{},...[3,4,5,7,10,15].map(n=>el('option',{value:n,textContent:n+' Sekunden'}))),h=(k,text)=>{const b=el('button',{type:'button',textContent:text,'aria-pressed':dia[k],onclick:()=>{dia[k]=!dia[k];b.setAttribute('aria-pressed',dia[k])}});return b};s.value=dia.sek;
  const m=el('button',{type:'button',textContent:musik?'Musik: '+musik.name:'Musik wählen',onclick:async()=>{const g=await waehleDatei('audio/*,.mp3,.m4a,.aac,.wav');if(g){musik=g;m.textContent='Musik: '+g.name;ohneM.hidden=false}}}),ohneM=el('button',{type:'button',textContent:'Ohne Musik',hidden:!musik,onclick:()=>{musik=null;m.textContent='Musik wählen';ohneM.hidden=true}});
  d.append(el('label',{},'Titel am Anfang',t),el('label',{},'Jedes Foto zeigen',s),el('div',{className:'knoepfe'},h('zoom','Langsam zoomen'),h('schleife','Endlos wiederholen')),el('div',{className:'knoepfe'},m,ohneM),stapel(['Diashow starten',()=>{dia.titel=t.value.trim();dia.sek=+s.value;const y=scrollY;diashow(l,{...dia,musik},{bild:grossbild,melde,ende:()=>scrollTo(0,y)})},'go']));
})}

// ---- Große Ansicht
const geheZu=k=>{$(`#reiter [data-r=${k}]`).click()};
const ansicht=new Ansicht({fotos,auswahl,liste:()=>liste,offen:()=>offen,labor:()=>labor,zeige,oeffne,schliesse,bildchen,geaendert,grossbild,vergleiche,stile:()=>alleStile(),stilMerken:f=>stilMerken(f),verwalte:()=>verwalte(),reihen:()=>reihen(fotos.values()).length,zeigReihen,exportiere:l=>exportDialog(l),buch:l=>zeigen(l),
  dia:l=>l.length?diaDialog(l):melde('Hier ist noch kein Foto.'),sammlungen:()=>benannt(ordnung.sammlungen),inSammlung:(f,s)=>inSammlung(f,s),farbe:(f,k)=>setzeFarbe(f,k),
  zeichneWahl(){for(const x of liste.slice(0,gezeigt)) if(x.k?.isConnected) klassen(x,x.k);sammel()},bis(i){while(gezeigt<=i&&gezeigt<liste.length) mehr()},
  umgestellt(an){waehlen=false;auswahl.clear();$('#auswahlknopf').setAttribute('aria-pressed',false);$('#auswahlknopf').textContent='Auswählen';wache(an?$('#rolle'):null);if(bereit) zeige();ansicht.modul()},
  melde,merkeSchrift:z=>sp.setze('sonst','schrift',z).catch(()=>{}),merkeAuf:l=>sp.setze('sonst','aufgeklappt',l).catch(()=>{}),merkeZu:l=>sp.setze('sonst','zugeklappt',l).catch(()=>{}),merkeGroesse:n=>sp.setze('sonst','miniaturen',n).catch(()=>{}),
  wendeAn(l,t){const f=()=>{for(const x of l){x.settings=mitStil(x.settings,t.w);geaendert(x)}ansicht.nach();melde(`Stil „${t.name}“ auf ${l.length===1?'ein Foto':l.length+' Fotos'} angewendet.`)};if(!l.length) return;if(l.length<2) f();else dialog('Stil anwenden',d=>d.append(el('p',{textContent:`„${t.name}“ stellt Licht, Farbe und Schärfe von ${l.length} Fotos ein, auch wenn sie schon bearbeitet sind. Zuschnitt, Masken, Retusche und Ebenen bleiben.`}),stapel(['Anwenden',f,'go'])))},
  regle(l,k,d,g){for(const f of l){f.settings={...f.settings,[k]:Math.max(-g,Math.min(g,+((f.settings[k]||0)+d).toFixed(2)))};geaendert(f)}if(ansicht.art==='lupe') ansicht.zeigLupe()},
  daten(f){const i=f.info||{};return [['Datei',f.name],['Ordner',teil(f.pfad||'')],['Aufnahme',(f.datum||'').replace(/^(\d+):(\d+):(\d+)/,'$3.$2.$1')],['Größe',i.w&&i.h?`${i.w} × ${i.h}`:''],['Kamera',i.kamera],['Objektiv',i.objektiv]]}});
let bereit=false;

// ---- Sammlungen und eigene Stile
const ordnung=leereOrdnung();
const alleStile=()=>[...Object.entries(STILE).map(([name,w])=>({name,w})),...benannt(ordnung.stile)];
function sammlung(){const id=$('#fsammlung').value,s=ordnung.sammlungen[id];return s&&!s.weg?Object.assign(Object.create(s),{id}):null}
const inSammlung=(f,s)=>s.regel?passt(f,s.regel):drin(s,f.key);
// teil: was sich geändert hat und an andere Geräte geht; null, wenn es von dort kam
function ordnungNeu(teil){sp.setze('sonst','ordnung',ordnung).catch(e=>fehler('Speichern klappt nicht.',e));if(teil) abgleich.ordnung({sammlungen:{},stile:{},...teil});sammlungsliste();if(!offen&&!teil&&$('#gegenueber').hidden) zeige();if(offen&&labor&&!gedrueckt&&/licht|grund/.test(labor.reiter)&&!document.activeElement?.matches('input,textarea')) labor.panel()}
function sammlungsliste(){const s=$('#fsammlung'),v=s.value,l=benannt(ordnung.sammlungen);s.replaceChildren(el('option',{value:'',textContent:'Alle Sammlungen'}),...l.map(x=>el('option',{value:x.id,textContent:(x.regel?'⚙ ':'')+x.name})),el('option',{value:'+',textContent:'Sammlungen verwalten …'}));s.value=l.some(x=>x.id===v)?v:'';s.alt=s.value}
$('#fsammlung').onchange=e=>{const s=e.target;if(s.value==='+'){s.value=s.alt||'';verwalte();return}s.alt=s.value;zeige()};
function neueSammlung(name,mehr={}){const id=neueId();ordnung.sammlungen[id]={name,z:Date.now(),fotos:{},...mehr};return id}
const namensfeld=(text,wert='')=>el('input',{type:'text',className:'voll',maxLength:60,placeholder:text,'aria-label':text,value:wert});
function zurSammlung(f){dialog('Zur Sammlung hinzufügen',d=>{
  const dazu=id=>{const s=ordnung.sammlungen[id];for(const x of f) s.fotos[x.key]=spaeter(s.fotos[x.key]);ordnungNeu({sammlungen:{[id]:s}});if(offen) labor.panel();else zeige();melde(`${f.length===1?'Ein Foto':f.length+' Fotos'} in „${s.name}“.`)};
  const l=benannt(ordnung.sammlungen).filter(s=>!s.regel),n=namensfeld('Name der neuen Sammlung');if(l.length) d.append(stapel(...l.map(s=>[s.name,()=>dazu(s.id)])));
  const los=()=>{const t=n.value.trim();if(!t) return n.focus();$('#dialog').close();dazu(neueSammlung(t))};n.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();los()}};
  d.append(el('h3',{textContent:'Neue Sammlung'}),el('label',{},n),el('div',{className:'stapel'},el('button',{type:'button',className:'go',textContent:'Anlegen und hinzufügen',onclick:los})))})}
function verwalte(){dialog('Sammlungen',d=>{
  const l=benannt(ordnung.sammlungen),zahl=s=>[...fotos.values()].filter(f=>inSammlung(f,s)).length;
  d.append(el('p',{className:'klein',textContent:l.length?'Ein Foto kann in mehreren Sammlungen sein. Die Dateien bleiben, wo sie sind.':'Noch keine Sammlung. Ein Foto kann später in mehreren sein, die Dateien bleiben, wo sie sind.'}));
  for(const s of l) d.append(el('div',{className:'zeile'},el('button',{type:'button',textContent:`${s.name} (${zahl(s)})`,onclick:()=>{$('#dialog').close();$('#fsammlung').value=s.id;$('#fsammlung').alt=s.id;zeige()}}),el('button',{type:'button',textContent:'Ändern',onclick:()=>aendere(s)})));
  const n=namensfeld('Name'),an=mehr=>{const t=n.value.trim();if(!t) return n.focus();const id=neueSammlung(t,mehr);ordnungNeu({sammlungen:{[id]:ordnung.sammlungen[id]}});verwalte()};n.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();an()}};
  d.append(el('h3',{textContent:'Neue Sammlung'}),el('label',{},n),el('div',{className:'stapel'},el('button',{type:'button',className:'go',textContent:'Leere Sammlung anlegen',onclick:()=>an()})));
  const r={q:$('#suche').value.trim().toLowerCase(),st:+$('#fsterne').value,z:$('#fstatus').value,fa:$('#ffarbe').value};
  if(r.q||r.st||r.z||r.fa) d.lastChild.append(el('button',{type:'button',textContent:'Aus dem jetzigen Filter anlegen (füllt sich von selbst)',onclick:()=>an({regel:r})}));
  else d.append(el('p',{className:'klein',textContent:'Tipp: Stelle zuerst einen Filter ein, zum Beispiel „ab ★★★★“. Dann lässt sich daraus hier eine Sammlung machen, die sich von selbst füllt.'}))})}
function aendere(s){dialog('Sammlung ändern',d=>{const n=namensfeld('Name',s.name),o=ordnung.sammlungen[s.id],fertig=()=>{o.z=spaeter(o.z);ordnungNeu({sammlungen:{[s.id]:o}});verwalte()},um=()=>{const t=n.value.trim();if(!t) return n.focus();o.name=t;fertig()};n.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();um()}};
  d.append(el('label',{},'Name',n),el('div',{className:'stapel'},el('button',{type:'button',className:'go',textContent:'Umbenennen',onclick:um}),el('button',{type:'button',textContent:'Sammlung löschen (Fotos bleiben)',onclick:()=>{o.weg=true;fertig();zeige()}})))})}
function stilMerken(f){dialog('Eigene Stile',d=>{
  const n=namensfeld('Name, zum Beispiel Sommerfest'),los=()=>{const t=n.value.trim();if(!t) return n.focus();const id=neueId();ordnung.stile[id]={name:t.slice(0,40),z:Date.now(),w:stilAus(f.settings)};$('#dialog').close();ordnungNeu({stile:{[id]:ordnung.stile[id]}});labor.panel();melde(`Stil „${t}“ gemerkt.`)};n.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();los()}};
  d.append(el('p',{className:'klein',textContent:'Merkt sich Licht, Farbe, Kurven, Schärfe und Effekte dieses Fotos. Nicht dabei sind Zuschnitt, Masken, Retusche, Ebenen, Kelvin-Wert und Rauschminderung für Helligkeit.'}),el('label',{},n),el('div',{className:'stapel'},el('button',{type:'button',className:'go',textContent:'Jetzige Einstellungen merken',onclick:los})));
  const l=benannt(ordnung.stile);if(l.length) d.append(el('h3',{textContent:'Gemerkte Stile'}),...l.map(s=>el('div',{className:'zeile'},el('button',{type:'button',disabled:true,textContent:s.name}),el('button',{type:'button',textContent:'Löschen',onclick:()=>{const o=ordnung.stile[s.id];o.weg=true;o.z=spaeter(o.z);ordnungNeu({stile:{[s.id]:o}});labor.panel();stilMerken(f)}}))))})}
// ---- Farbmarkierungen
function setzeFarbe(f,k,dann){f.farbe=farbmarke(f)===k?'':farbwort(k);geaendert(f);dann?.()}
const markenknoepfe=(f,dann)=>FARBMARKEN.map(([k,t,c])=>el('button',{type:'button','aria-label':t,title:t,'aria-pressed':farbmarke(f)===k,style:'--f:'+c,onclick:()=>setzeFarbe(f,k,dann)}));
// ---- Zwei bis vier Fotos nebeneinander
const blick={z:1,x:0,y:0};let felder=[];
function blicke(){for(const c of $$('#gfelder canvas')) c.style.transform=`translate(${blick.x*100}%,${blick.y*100}%) scale(${blick.z})`}
function stelle(z,x=blick.x,y=blick.y){blick.z=Math.max(1,Math.min(8,z));const g=(blick.z-1)/2;blick.x=Math.max(-g,Math.min(g,x));blick.y=Math.max(-g,Math.min(g,y));blicke()}
function vergleiche(l){
  felder=l.slice(0,4);oeffne.y=scrollY;$('#bibliothek').hidden=true;$('#gegenueber').hidden=false;stelle(1,0,0);
  $('#gfelder').replaceChildren(...felder.map(f=>{const w=el('div',{className:'gbild',textContent:'Lädt …'}),u=el('div',{className:'gfuss'}),k=el('section',{className:'gfeld','aria-label':f.name},w,u);
    const fuss=()=>{k.classList.toggle('gut',f.flagge>0);k.classList.toggle('weg',f.flagge<0);const fl=(t,n)=>el('button',{type:'button',textContent:t,'aria-pressed':f.flagge===n,onclick:()=>{f.flagge=f.flagge===n?0:n;geaendert(f);fuss()}});
      u.replaceChildren(el('span',{textContent:f.name,title:f.name}),el('div',{className:'st'},...[1,2,3,4,5].map(n=>el('button',{type:'button',textContent:'★','aria-label':`${n} Sterne`,className:n<=f.sterne?'an':'',onclick:()=>{f.sterne=f.sterne===n?0:n;geaendert(f);fuss()}}))),fl('Markieren',1),fl('Ablehnen',-1),el('div',{className:'marken'},...markenknoepfe(f,fuss)))};fuss();
    (async()=>{try{const c=await grossbild(f,2400);if(felder.includes(f)&&w.isConnected){w.replaceChildren(c);blicke()}}catch(e){console.warn(f.name,e);w.textContent='Dieses Foto lässt sich nicht anzeigen.'}})();
    return k}));
}
function endeVergleich(){felder=[];$('#gfelder').replaceChildren();$('#gegenueber').hidden=true;$('#bibliothek').hidden=false;zeige();scrollTo(0,oeffne.y||0);oeffne.y=undefined;ansicht.zuSicht()}
$('#gzurueck').onclick=endeVergleich;$('#gein').onclick=()=>stelle(1,0,0);$('#gnah').onclick=()=>stelle(blick.z*1.6,blick.x*1.6,blick.y*1.6);
{const g=$('#gfelder'),finger=new Map();let alt=null;
  const lage=()=>{const p=[...finger.values()];return {x:p.reduce((s,a)=>s+a[0],0)/p.length,y:p.reduce((s,a)=>s+a[1],0)/p.length,d:p.length>1?Math.max(20,Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1])):0}};
  let feld=null;
  g.onpointerdown=e=>{const b=e.target.closest('.gbild');if(!b||finger.size&&b!==feld) return;feld=b;b.setPointerCapture(e.pointerId);finger.set(e.pointerId,[e.clientX,e.clientY]);alt=lage()};
  // um: Punkt unter Finger oder Maus, von der Bildmitte aus gemessen
  const um=(x,y,f,dx=0,dy=0)=>{const r=feld.getBoundingClientRect(),mx=(x-r.left)/r.width-.5,my=(y-r.top)/r.height-.5,z=Math.max(1,Math.min(8,blick.z*f));f=z/blick.z;stelle(z,mx-(mx-blick.x-dx/r.width)*f,my-(my-blick.y-dy/r.height)*f)};
  g.onpointermove=e=>{if(!finger.has(e.pointerId)) return;finger.set(e.pointerId,[e.clientX,e.clientY]);const n=lage();um(n.x,n.y,alt.d&&n.d?n.d/alt.d:1,n.x-alt.x,n.y-alt.y);alt=n};
  g.onpointerup=g.onpointercancel=e=>{finger.delete(e.pointerId);alt=finger.size?lage():null};
  g.addEventListener('wheel',e=>{const b=e.target.closest('.gbild');if(!b) return;e.preventDefault();feld=b;um(e.clientX,e.clientY,Math.exp(-e.deltaY*(e.ctrlKey?.01:.002)))},{passive:false});
  g.ondblclick=e=>{const b=e.target.closest('.gbild');if(!b) return;feld=b;blick.z>1.01?stelle(1,0,0):um(e.clientX,e.clientY,3)}}

// ---- Abgleich mit anderen eigenen Geräten
let entfernt=new Map(),gedrueckt=false; // hier aus der Liste genommene Fotos kommen nicht von selbst zurück
const merkeEntfernt=()=>sp.setze('sonst','entfernt',entfernt).catch(()=>{}),paket=f=>{const s={...satz(f),ez:stempel(f)};for(const k of NURHIER) delete s[k];return s};
addEventListener('pointerdown',()=>gedrueckt=true,true);for(const t of ['pointerup','pointercancel','blur']) addEventListener(t,()=>gedrueckt=false,true);
const ruhig=async()=>{while(offen&&(gedrueckt||document.activeElement?.matches?.('textarea'))) await new Promise(r=>setTimeout(r,200))};
const abgleich=new Abgleich({
  liste:()=>{const m=new Map(entfernt);for(const f of fotos.values()) if(f.eigen) m.set(f.key,stempel(f));return [...m]},
  neuerAls:m=>[...fotos.values()].filter(f=>f.eigen&&stempel(f)>(m.get(f.key)||0)).map(paket),
  async uebernimm(l){
    const neuL=[];let dazu=false;
    for(const s of Array.isArray(l)?l:[]){
      if(typeof s?.key!=='string'||!s.settings||!(s.ez>0)||(entfernt.get(s.key)||0)>=s.ez) continue;
      if(offen?.key===s.key) await ruhig();
      const f=fotos.get(s.key);if(f&&stempel(f)>=s.ez) continue;
      const settings={...neu(),...s.settings},ziel=f||{key:s.key};if(!f){fotos.set(s.key,ziel);dazu=true}else clearTimeout(f.mz);
      const eigenes=f?.gelesen?{info:f.info,datum:f.datum,gelesen:true,fehlt:f.fehlt,ausLr:f.ausLr}:{};
      Object.assign(ziel,Object.fromEntries(FELDER.filter(k=>k in s&&!NURHIER.includes(k)).map(k=>[k,s[k]])),eigenes,{settings,eigen:true,ez:s.ez,zeit:Math.max(f?.zeit||0,s.zeit||0),pfad:f?.pfad||s.pfad||s.name,alt:true});
      await merke(ziel);neuL.push(paket(ziel));
      if(offen===ziel){labor.bilder=await ebenenbilder(ziel);labor.vonAussen();bewertung()}else if(f) erneuere(f);
    }
    if(dazu){clearTimeout(abgleich.zz);abgleich.zz=setTimeout(()=>{ordnerliste();if(!offen){const y=scrollY,n=gezeigt;zeige();while(gezeigt<Math.min(n,liste.length)) mehr();scrollTo(0,y);hinweis()}},400)}
    if(neuL.length){clearTimeout(abgleich.mz);abgleich.n=(abgleich.n||0)+neuL.length;if(!offen) abgleich.mz=setTimeout(()=>{melde(`${abgleich.n} ${abgleich.n===1?'Bearbeitung':'Bearbeitungen'} vom anderen Gerät übernommen.`);abgleich.n=0},700);else abgleich.n=0}
    return neuL;
  },
  async bild(s,k){const d=await sp.hole(s,k);return d?zu64(new Uint8Array(d)):null},
  async bildDa(s,k,d){
    if(await sp.hole(s,k)) return false;await sp.setze(s,k,Uint8Array.from(atob(d),c=>c.charCodeAt(0)).buffer);
    for(const f of fotos.values()) if(s==='bilder'?f.key===k:bildIds(f.settings).includes(k)){f.alt=true;if(offen===f){if(s==='ebenen'){labor.bilder=await ebenenbilder(f);labor.mal()}else if(!da(f)) oeffne(f)}else erneuere(f)}
    return true;
  },
  ordnung:()=>ordnung,
  ordnungDa(o){const n=merge(ordnung,o);if(n) ordnungNeu(null);return n},
  datei:(von,m)=>werkstatt.nimm(von,m),
  ordner:()=>meineOrdner(),ordnerDa(l){for(const o of l) fremdeOrdner.add(sauber(o));zielordner()},
  lage(){const b=$('#abgleichknopf'),n=abgleich.namen;const na=abgleich.nas?.art==='da';b.classList.toggle('an',!!n.length||na);b.textContent=!abgleich.code?'Abgleich':n.length||na?'Verbunden':'Abgleich wartet';b.title=n.length||na?'Verbunden mit '+[...n,...(na?['NAS']:[])].join(', '):'';if(n.length) for(const f of fotos.values()) if(f.sichtbar&&!f.url&&!da(f)) bildchen(f);const t=$('#abgleichlage');if(t) t.textContent=lagetext();const q=$('#naslage');if(q) q.textContent=nastext();fotoknopf();hinweis();if(n.length) werkstatt.post()},
});
// der zweite Weg über das NAS nutzt dieselben Daten; was dort ankommt, geht auch an gerade verbundene Geräte weiter
const nas=abgleich.nas=new NasAbgleich({liste:()=>abgleich.rufe.liste(),neuerAls:m=>abgleich.rufe.neuerAls(m),ordnung:()=>ordnung,
  async uebernimm(l){const n=await abgleich.rufe.uebernimm(l);if(n.length) abgleich.alle({t:'fotos',l:n})},ordnungDa(o){if(abgleich.rufe.ordnungDa(o)) abgleich.alle({t:'ordnung',o})},
  bildListe:()=>{const l=[];for(const f of fotos.values()) if(f.eigen){for(const id of bildIds(f.settings)) l.push(['ebenen',id]);l.push(['bilder',f.key])}return l},
  bildDa:(s,k,b)=>abgleich.rufe.bildDa(s,k,zu64(b)),lage:()=>abgleich.rufe.lage()});
const werkstatt=new Werkstatt({dialog,stapel,melde,fehler,merke,merkeOrdner,umbenennen,istFoto,zielIst:o=>{ziel=o;zielordner()},foto:k=>fotos.get(k),alle:()=>[...fotos.values()],code:()=>abgleich.code,veraltet:()=>abgleich.veraltet,
  // gesendet und drüben geprüft: hier aufräumen, das Foto bleibt in der Fotomediathek
  async raus(f){clearTimeout(f.mz);fotos.delete(f.key);entfernt.set(f.key,Date.now());merkeEntfernt();if(f.lokal) await sp.weg('original',f.lokal);await sp.weg('fotos',f.key);await sp.weg('bilder',f.key)},
  geraete:()=>abgleich.geraete,an:(id,m)=>abgleich.an(id,m),neu(){fotoknopf();ordnerliste();if(!offen&&$('#gegenueber').hidden) zeige();hinweis()},
  async empfangen(key,name,gr,ordner){if(entfernt.delete(key)) merkeEntfernt();const f=fotos.get(key)||neuesFoto(name,gr);f.lokal=key;f.ohneBild=false;f.alt=true;if(!f.file) f.pfad=ordner+'/'+name;else if(f.ausOrdner) f.nas=f.pfad;await merke(f);if(!f.gelesen) await lese(f);clearTimeout(werkstatt.z);werkstatt.z=setTimeout(()=>{ordnerliste();if(!offen&&$('#gegenueber').hidden) zeige();hinweis()},300)}});
// ---- Panorama und HDR
const alleReihen=()=>reihen([...fotos.values()].filter(f=>!f.kopieVon));
// gesucht wird in dem, was gerade zu sehen ist
function zeigReihen(){const da0=new Set(liste.filter(f=>!f.kopieVon)),l=reihen(da0);if(l.some(g=>g.some(f=>!da(f)))) return melde('Bitte zuerst den Ordner mit den Originalen verbinden.');serie.reihen(l,async(f,p)=>{try{if(f.url){p.append(el('img',{src:f.url,alt:f.name}));return}const c=await kleinbild(f.key),k=el('canvas',{width:120,height:Math.max(1,Math.round(120*c.height/c.width))});k.getContext('2d').drawImage(c,0,0,k.width,k.height);p.append(k)}catch{}})}
const serie=new Serie({dialog,stapel,melde,fehler,da,neu,grossbild:(f,m)=>grossbild(f,m),ablegen:neuAblegen});
async function neuAblegen(name,blob,ordner,look,leise,einst){
  const key=name+'|'+blob.size;if(!await werkstatt.platz(blob.size)) throw new Error('Zu wenig Speicherplatz.');navigator.storage?.persist?.().catch(()=>{});await werkstatt.lege(key,name,await blob.arrayBuffer(),'image/jpeg');
  if(entfernt.delete(key)) merkeEntfernt();const f=neuesFoto(name,blob.size);f.lokal=key;f.pfad=ordner+'/'+name;f.alt=true;await lese(f);if(look){f.settings=mitStil(f.settings,ordner==='HDR'?{...STILE['HDR-Look'],Exposure2012:0,Highlights2012:-22,Shadows2012:12,Whites2012:12,Blacks2012:-16,Clarity2012:16,Dehaze:5,Vibrance:16}:STILE['HDR-Look']); // der Tonumfang ist beim HDR schon ausgeglichen
geaendert(f)}if(einst){Object.assign(f.settings,einst);geaendert(f)}await merke(f);if(offen||leise){ordnerliste();return f}
  ordnerliste();for(const q of ['#fordner','#fsammlung','#fstatus','#ffarbe','#suche']) $(q).value='';$('#fsammlung').alt='';$('#fsterne').value='0';if(waehlen) setzeWaehlen(false);zeige();hinweis();if(ansicht.an){ansicht.setze(f);ansicht.stelle('lupe')}else oeffne(f)}
// ---- Gesichter in mehreren Fotos auffrischen
function gesichterDialog(l){
  const mit=l.filter(f=>f.settings.gesicht).length;dialog('Gesichter auffrischen',d=>d.append(el('p',{textContent:`Die App sucht in ${l.length===1?'dem ausgewählten Foto':`den ${l.length} ausgewählten Fotos`} nach Gesichtern, mildert Falten und beruhigt die Haut. Das gilt für alle Personen. Einzelne schaltest du im Foto unter „Ebenen“ aus.`}),stapel(['Auffrischen',()=>frischeViele(l).catch(e=>fehler('Das klappt gerade nicht.',e)),'go'],...(mit?[[`Bei ${mit===1?'einem Foto':mit+' Fotos'} wieder entfernen`,()=>{for(const f of l) if(f.settings.gesicht){f.settings.gesicht=null;geaendert(f)}zeige();melde('Entfernt.')}]]:[]))));
}
async function frischeViele(l){
  if(frischeViele.an) return;frischeViele.an=true;let n=0,leer=0,schon=0,kaputt=0;
  try{for(const [i,f] of l.entries()){if(f.settings.gesicht){schon++;continue}if(!da(f)){kaputt++;continue}melde(`Sucht Gesichter … Foto ${i+1} von ${l.length}`,600000);
      let P;try{const D=await datei(f),info=await infos(D);let q=null;if(f.raw) try{q=await rohdaten(D,true)}catch(e){console.warn(e)}if(!q){const v=await vorschau(D,info);if(!v) throw new Error('keine Bilddaten');q=await bitmap(v)}
        klein??=new Werkbank();klein.lade(q);q.close?.();const W=klein.w,H=klein.h,G=geometrie(null,W,H,f.drehung),z=Math.min(1,2400/Math.max(W,H)),c=el('canvas',{width:Math.round(G.w*z),height:Math.round(G.h*z)}),N=neu();N.Exposure2012=Math.max(0,klein.auto().Exposure2012);N.Shadows2012=20;klein.zeichne(N,{breite:c.width,hoehe:c.height,dreh:f.drehung});c.getContext('2d',{willReadFrequently:true}).drawImage(klein.c,0,0);
        P=await gesichterIn(c,G);c.width=c.height=1}catch(e){if(!navigator.onLine&&!n&&!leer) throw e;console.warn(f.name,e);kaputt++;continue}
      if(!P) leer++;else if(!f.settings.gesicht){f.settings.gesicht={...VORGABE,l:P};geaendert(f);n++}await new Promise(r=>setTimeout(r))}
    zeige();melde([`${n===1?'Ein Foto':n+' Fotos'} aufgefrischt.`,leer?`${leer} ohne Gesicht.`:'',schon?`${schon} waren es schon.`:'',kaputt?`${kaputt} ließen sich nicht lesen.`:''].filter(Boolean).join(' '),8000);
  }finally{frischeViele.an=false}
}
// ---- Virtuelle Kopien: eigener Eintrag mit eigener Bearbeitung, die Datei bleibt die des Originals
async function kopieAnlegen(f,marke,mehr={}){
  const o=f.kopieVon?fotos.get(f.kopieVon):f;if(!o) return null;const key=`${o.key}|v${marke||neueId()}`;if(fotos.has(key)) return null;let n=1;const name=i=>ohne(o.name)+` (Kopie ${i})`+(o.name.match(/\.[^.]+$/)||[''])[0],da_=new Set([...fotos.values()].filter(x=>x.kopieVon===o.key).map(x=>x.name));while(da_.has(name(n))) n++;
  const k={...satz(f),key,name:name(n),kopieVon:o.key,settings:kopie(f.settings),info:{...f.info},woerter:[...(f.woerter||[])],fehlt:[...(f.fehlt||[])],gelesen:true,...mehr};for(const x of NURHIER) delete k[x];k.pfad=(teil(o.pfad||'')?teil(o.pfad)+'/':'')+k.name;k.eigen=true;k.zeit=Date.now();k.ez=k.zeit;k.hat=veraendert(k.settings);k.alt=true;if(entfernt.delete(key)) merkeEntfernt();
  for(const v of ['','mini|','roh|']){const b=await sp.hole('bilder',v+o.key).catch(()=>null);if(b) await sp.setze('bilder',v+key,b).catch(()=>{})}fotos.set(key,k);await merke(k);return k;
}
async function virtuelle(l){
  const neuK=[];for(const f of l){const k=await kopieAnlegen(f);if(k) neuK.push(k)}if(!neuK.length) return melde('Das Original ist nicht in der Liste.');abgleich.fotos(neuK.map(paket));ordnerliste();if(offen&&neuK.length===1){zeige();oeffne(neuK[0])}else{if(waehlen) setzeWaehlen(false);zeige()}melde(neuK.length===1?`„${neuK[0].name}“ angelegt.`:`${neuK.length} virtuelle Kopien angelegt.`);
}
// ---- Lightroom-Katalog: Sammlungen, Bewertungen und Einstellungen für Fotos, die hier schon in der Liste stehen
async function katalogLaden(){
  if(!fotos.size) return melde('Öffne zuerst den Ordner mit deinen Fotos. Der Katalog enthält nur die Angaben dazu, nicht die Bilder.',6000);const d=await waehleDatei('.lrcat');if(!d) return;if(!/\.lrcat$/i.test(d.name)) return melde('Bitte die Datei mit der Endung .lrcat wählen.');
  if(d.size>(matchMedia('(pointer:coarse)').matches?4e8:19e8)) return dialog('Der Katalog ist zu groß',m=>m.append(el('p',{textContent:`Er hat ${(d.size/1e9).toFixed(1)} GB, das passt auf diesem Gerät nicht in den Speicher. In Lightroom kannst du unter „Datei“, „Als Katalog exportieren“ einen kleineren nur mit diesen Fotos machen.`})));
  melde('Liest den Katalog …',600000);const w=new Worker(new URL('./katalog.js',import.meta.url));
  try{const r=await new Promise((ja,nein)=>{w.onerror=e=>nein(new Error(e.message||'nicht lesbar'));w.onmessage=({data:m})=>m.fehler?nein(new Error(m.fehler)):m.r?ja(m.r):melde(`Liest den Katalog … ${Math.round(m.t*100)} %`,600000);w.postMessage({f:d,namen:[...new Set([...fotos.values()].map(f=>f.name.toLowerCase()))]})});
    // gleiche Namen kommen vor: es zählt, wie viele Ordner von hinten übereinstimmen, danach die Aufnahmezeit
    const nach=new Map();for(const k of r.fotos){const n=k.name.toLowerCase();(nach.get(n)||nach.set(n,[]).get(n)).push(k)}const paar=[],gleich=(a,b)=>{a=a.toLowerCase().split(/[\\/]/);b=b.toLowerCase().split(/[\\/]/);let n=0;while(n<a.length&&n<b.length&&a[a.length-1-n]===b[b.length-1-n]) n++;return n},zeit=t=>t.replace(/\D/g,'').slice(0,14);let unklar=0;
    for(const f of fotos.values()){const l=nach.get(f.name.toLowerCase());if(!l) continue;const b=l.map(k=>({k,n:gleich(k.pfad,f.pfad||f.name)+(f.datum&&zeit(k.zeit)===zeit(f.datum)?100:0)})).sort((a,b)=>b.n-a.n);if(b[1]&&b[1].n===b[0].n){unklar++;continue}paar.push([f,b[0].k])}
    $('#meldung').classList.remove('da');if(!paar.length) return dialog('Keine passenden Fotos',m=>m.append(el('p',{textContent:`In diesem Katalog stehen ${r.alle} Fotos, aber keines davon ist hier in der Liste. Öffne zuerst den Ordner mit den Fotos.`})));
    const KS=[],ohneK=[];for(const k of r.kluge){let g=null;try{g=k.lua&&regelAus(lua(k.lua))}catch(e){console.warn(k.name,e)}g?KS.push({...k,regel:{lr:g}}):ohneK.push(`„${k.name}“`)}
    const ids=new Set(paar.flatMap(([,k])=>[...k.in,...k.kopien.flatMap(v=>v.in)])),S=r.sammlungen.filter(s=>ids.has(s.id)),kz=paar.reduce((s,[,k])=>s+k.kopien.length,0),o={s:true,b:true,e:true,k:true},an=(k,t)=>{const b=el('button',{type:'button',textContent:t,'aria-pressed':true,onclick:()=>{o[k]=!o[k];b.setAttribute('aria-pressed',o[k])}});return b},frei=paar.filter(([f])=>!f.eigen).length;
    dialog('Aus dem Lightroom-Katalog',m=>m.append(el('p',{textContent:`${paar.length} deiner Fotos stehen im Katalog, dazu ${S.length===1?'eine Sammlung':S.length+' Sammlungen'}. Was soll übernommen werden?`}),el('div',{className:'knoepfe'},an('s','Sammlungen'),an('b','Sterne, Markierung, Farbe, Stichwörter'),an('e','Einstellungen'),...(kz?[an('k',kz===1?'Eine virtuelle Kopie':`${kz} virtuelle Kopien`)]:[])),
      el('p',{className:'klein',textContent:[frei<paar.length?`${paar.length-frei} Fotos hast du hier schon selbst bearbeitet. Bei ihnen kommen nur die Sammlungen dazu.`:'',KS.length?`${KS.length===1?'Eine Smart-Sammlung kommt':KS.length+' Smart-Sammlungen kommen'} mit ihren Regeln mit und ${KS.length===1?'füllt':'füllen'} sich hier von selbst.`:'',ohneK.length?`Diese Smart-Sammlungen haben Regeln, die es hier nicht gibt: ${ohneK.slice(0,6).join(', ')}${ohneK.length>6?' und weitere':''}.`:'',unklar?`${unklar} Fotos mit gleichem Namen ließen sich nicht sicher zuordnen.`:'','Der Katalog selbst wird nicht verändert.'].filter(Boolean).join(' ')}),
      stapel(['Übernehmen',()=>katalogNimm(paar,S,o,KS),'go'])));
  }catch(e){fehler('Der Katalog lässt sich nicht lesen.',e)}finally{w.terminate()}
}
async function katalogNimm(paar,S,o,KS=[]){
  let kn=0;const dazu=[],neuK=[];if(o.k) for(const [f,k] of paar) for(const v of k.kopien){const x=v.xmp?lies(v.xmp):null,key=`${f.key}|vlr${v.id}`;let g=fotos.get(key);if(!g&&!entfernt.has(key)){g=await kopieAnlegen(f,'lr'+v.id,{settings:x?.hat?x.settings:neu(),fehlt:x?.fehlt||[],sterne:Math.max(0,Math.min(5,v.sterne)),flagge:v.flagge,farbe:v.farbe||'',ausLr:true});if(g){kn++;neuK.push(g)}}if(g) dazu.push([g,v])}if(neuK.length) abgleich.fotos(neuK.map(paket));
  let n=0;for(const [f,k] of paar){if(f.eigen) continue;const x=k.xmp?lies(k.xmp):null;if(o.b){f.sterne=Math.max(0,Math.min(5,k.sterne));f.flagge=k.flagge;if(k.farbe) f.farbe=k.farbe;if(x?.woerter.length) f.woerter=x.woerter}if(o.e&&x?.hat){f.settings=x.settings;f.hat=f.ausLr=true;f.fehlt=x.fehlt}if(o.b||o.e){n++;f.gelesen=f.gelesen||false;f.alt=true;merkeSpaeter(f);erneuere(f)}}
  const neu_={};if(o.s) for(const s of S){const id='lr'+s.id+'_'+s.name.length,t=ordnung.sammlungen[id]??={name:s.name.slice(0,80),z:Date.now(),fotos:{}};if(t.weg){t.weg=false;t.z=spaeter(t.z)}for(const [f,k] of [...paar,...dazu]) if(k.in.includes(s.id)&&!(t.fotos[f.key]>0)) t.fotos[f.key]=spaeter(t.fotos[f.key]);neu_[id]=t}
  if(o.s) for(const s of KS){const id='lrk'+s.id+'_'+s.name.length,t=ordnung.sammlungen[id];neu_[id]=ordnung.sammlungen[id]={name:s.name.slice(0,80),z:spaeter(t?.z),fotos:{},regel:s.regel}}
  if(kn) ordnerliste();if(Object.keys(neu_).length) ordnungNeu({sammlungen:neu_});zeige();hinweis();melde([o.s&&S.length+KS.length?`${S.length+KS.length===1?'Eine Sammlung':S.length+KS.length+' Sammlungen'} übernommen`:'',n?`${n===1?'ein Foto':n+' Fotos'} ergänzt`:'',kn?`${kn===1?'eine virtuelle Kopie':kn+' virtuelle Kopien'} angelegt`:''].filter(Boolean).join(', ')+'.',6000);
}
// ---- Farb-Lookup: als kleines Bild bei den Ebenenbildern ablegen, dann geht es beim Abgleich und in der Sicherung mit
async function lutAblegen(text,lege){const b=await new Promise(r=>lutBild(typeof text==='string'?lutLies(text):lutProfil(text)).toBlob(r,'image/png')),a=await b.arrayBuffer();if(lege) return lege(a,'l');const id='l'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);await sp.setze('ebenen',id,a);labor.bilder.set(id,await createImageBitmap(new Blob([a])));return id}
async function lutLaden(){const d=await waehleDatei('.cube,.3dl,.icc,.icm');if(!d) return null;if(d.size>6e7) {melde('Diese Datei ist zu groß.');return null}try{return {bild:await lutAblegen(/\.ic[cm]$/i.test(d.name)?new Uint8Array(await d.arrayBuffer()):await d.text()),name:d.name}}catch(e){fehler('Dieser Farb-Lookup lässt sich nicht laden.',e);return null}}
// ---- Photoshop-Datei mit ihren Ebenen als neues Foto öffnen: die unterste deckende Ebene wird das Foto, der Rest liegt darüber
// vier Ecken (Bildanteile) → Lage, Größe und Drehung; nur wenn nötig mit Verzerrung
function ausEcken(q,W,H){
  const P=q.map(([x,y])=>[x*W,y*H]),[a,b,c,d]=P,l=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1]),bw=l(a,b),hh=l(a,d),par=Math.hypot(a[0]+c[0]-b[0]-d[0],a[1]+c[1]-b[1]-d[1]),kreuz=(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0]),skal=(b[0]-a[0])*(d[0]-a[0])+(b[1]-a[1])*(d[1]-a[1]);
  if(par<1&&kreuz>0&&Math.abs(skal)<bw*hh*.002) return {x:(a[0]+c[0])/2/W,y:(a[1]+c[1])/2/H,gr:bw/W,hv:hh/bw,w:+(Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI).toFixed(3)};
  const X=P.map(p=>p[0]),Y=P.map(p=>p[1]),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);return {x:(x0+x1)/2/W,y:(y0+y1)/2/H,gr:(x1-x0)/W,hv:(y1-y0)/(x1-x0),w:0,ecken:P.map(p=>[(p[0]-x0)/(x1-x0),(p[1]-y0)/(y1-y0)])};
}
async function psdOeffnen(f){
  if(psdOeffnen.an) return;if(!da(f)) return melde('Bitte zuerst den Ordner mit den Originalen verbinden.');psdOeffnen.an=true;const ids=[];let fertig=false,unten=false;
  try{
    melde('Öffnet die Ebenen …',600000);const smart={},grenze=matchMedia('(pointer:coarse)').matches?7e7:28e7,nicht=new Set(),lege=async(a,v)=>{const id=v+Date.now().toString(36)+Math.random().toString(36).slice(2,7);if(!await werkstatt.platz(a.byteLength)) throw new Error('Zu wenig Speicherplatz.');await sp.setze('ebenen',id,a);ids.push(id);return id};let c;
    // Inhalt eines Smart Objects: Bilddatei oder wieder eine Photoshop-Datei. Klappt das nicht, bleibt das fertige Bild aus der Datei
    const inhaltVon=async(q,tief)=>{if(smart[q.id]) return smart[q.id];let S;
      if(q.psd){if(tief>2) return null;const t=await lies(q.datei,tief+1);if(!t.E.length) return null;S={name:q.name,W:t.K.W,H:t.K.H,ebenen:t.E}}
      else{const b=await createImageBitmap(q.datei),W=b.width,H=b.height;let a=await q.datei.arrayBuffer();if(W*H>grenze/3){const z=Math.sqrt(grenze/3/W/H),k=el('canvas',{width:Math.round(W*z),height:Math.round(H*z)});k.getContext('2d').drawImage(b,0,0,k.width,k.height);a=await(await new Promise(r=>k.toBlob(r,'image/png'))).arrayBuffer()}b.close();S={name:q.name,W,H,ebenen:[{art:'bild',id:await lege(a,'s'),name:q.name||'Inhalt',x:.5,y:.5,gr:1,w:0,deck:100}]}}
      return smart[q.id]=S};
    const nimmMuster=async(f,M,W)=>{const q=M.get(f.id),{id,skala,...r}=f;if(!q) return null;q.bild??=await lege(q.png,'k');return {...r,bild:q.bild,kachel:+(q.w*skala/100/W).toFixed(6)}},fxMuster=async(o,M,W,name)=>{if(o.fx?.muster){const m=await nimmMuster(o.fx.muster,M,W);if(m) o.fx.muster=m;else{delete o.fx.muster;nicht.add(`Muster („${name}“)`);if(!Object.keys(o.fx).length) delete o.fx}}};
    const lies=async(datei,tief)=>{const E=[],M=new Map();let K,n=0,x;const r=await ebenenLesen(datei,grenze/(tief+1),async m=>{
      if(m.kopf){K=m.kopf;if(!tief){c=el('canvas',{width:K.W,height:K.H});x=c.getContext('2d');if(!x) throw new Error('zu groß für dieses Gerät');x.fillStyle='#fff';x.fillRect(0,0,K.W,K.H)}return}
      if(m.muster){for(const q of m.muster) M.set(q.id,q);return}
      if(!tief) melde(`Öffnet Ebene ${Math.min(++n,K.zahl)} von ${K.zahl} …`,600000);const o=m.ebene;if(!o) return;
      if(o.grund&&!tief){unten=true;const b=await createImageBitmap(new Blob([o.bild]));x.drawImage(b,o.l,o.t,o.b,o.h);b.close();return}
      const {bild,maske,gruppe,schnitt,aus,grund,smart:q,l:_l,t:_t,b:_b,h:_h,...e}=o;let S=null;if(q&&!maske) try{S=await inhaltVon(q,tief)}catch(x){console.warn(q.name,x)}
      if(S&&q.filter?.maske?.png) q.filter.maske={bild:await lege(q.filter.maske.png,'f')};if(S) Object.assign(e,{smart:q.id,w:0},ausEcken(q.ecken,K.W,K.H),q.netz?{netz:q.netz}:{},q.filter?{filter:q.filter}:{});else if(bild) e.id=await lege(bild,'p');
      await fxMuster(e,M,K.W/K.z,e.name);if(e.muster){const q=await nimmMuster(e.muster,M,K.W/K.z);if(!q){nicht.add(`Muster („${e.name}“)`);return}e.muster=q}
      if(e.werte?.lut){const q=e.werte.lut;try{e.werte.lut={bild:await lutAblegen(q.profil?q.roh:new TextDecoder('latin1').decode(q.roh),lege),name:String(q.name).split(/[\\/]/).pop()}}catch(x){console.warn(x);nicht.add(`Farb-Lookup („${e.name}“)`);return}}
      if(e.ptext){if(S) delete e.ptext;else e.ptext.g0=e.gr}if(e.art==='vektor') normiere(e,K.W,K.H);if(maske) e.maske={bild:await lege(maske,'q')};if(aus) e.aus=true;if(e.misch==='source-over') delete e.misch;if(e.art==='bild') e.w??=0;if(gruppe!==undefined) e.in='g'+gruppe;if(schnitt&&E.length&&E.at(-1).in===e.in) e.schnitt=true;E.push(e)});
      for(const g of r.gruppen){await fxMuster(g,M,K.W/K.z,g.name);const l=E.findLastIndex(e=>e.in==='g'+g.i);if(l>=0) E.splice(l+1,0,{art:'gruppe',id:'g'+g.i,...(g.in!==undefined?{in:'g'+g.in}:{}),name:g.name,deck:g.deck,...(g.misch?{misch:g.misch}:{}),...(g.fx?{fx:g.fx}:{}),...(g.aus?{aus:true}:{})})}r.nicht.forEach(t=>nicht.add(t));return {E,K}};
    const {E,K}=await lies(await datei(f),0),r={nicht:[...nicht]};
    const j=await new Promise(k=>c.toBlob(k,'image/jpeg',.97));c.width=c.height=1;if(!j) throw new Error('zu groß für dieses Gerät');
    const neuF=await neuAblegen(ohne(f.name)+'-Ebenen.jpg',new Blob([j],{type:'image/jpeg'}),'Photoshop',false,true,{ebenen:E,...(!unten&&E.some(e=>e.art==='farbe'||e.misch)?{klar:true}:{}),...(Object.keys(smart).length?{smart}:{})});fertig=true;zeige();await oeffne(neuF);labor.reiter='ebenen';labor.panel();
    const l=E.filter(e=>e.art!=='gruppe').length,t=`${l===1?'Eine Ebene ist':l+' Ebenen sind'} offen, zu finden im Ordner „Photoshop“.`;melde(t,5000);
    if(r.nicht.length||K.z<1) dialog('Ebenen geöffnet',d=>d.append(el('p',{textContent:t}),...(K.z<1?[el('p',{textContent:`Die Datei ist sehr groß, deshalb sind die Ebenen auf ${Math.round(K.z*100)} % verkleinert. Die Photoshop-Datei bleibt, wie sie ist.`})]:[]),...(r.nicht.length?[el('p',{textContent:'Das kann die App nicht oder nicht genau übernehmen:'}),el('ul',{},...r.nicht.slice(0,20).map(t=>el('li',{textContent:t})))]:[])));
  }catch(e){fehler('Die Ebenen lassen sich nicht öffnen.',e)}finally{psdOeffnen.an=false;if(!fertig&&ids.length) sp.wegViele('ebenen',ids).catch(()=>{})}
}
// ---- Zielordner für gesendete Fotos: einmal einstellen, gilt bis zum nächsten Wechsel
const fremdeOrdner=new Set();let ziel=STANDARD,eigeneZiele=[];
const meineOrdner=()=>[...new Set([...fotos.values()].filter(f=>(f.pfad||'').includes('/')&&da(f)).map(ordnerVon))].slice(0,60);
function zielordner(){
  const z=$('#zielzeile'),s=$('#zielordner');z.hidden=!werkstatt.aktiv;if(z.hidden) return;$('#zielzeile label').textContent=werkstatt.an==='Mac'?'Ordner auf dem Mac':'Ordner auf dem '+werkstatt.an;
  const l=[...new Set([STANDARD,ziel,...eigeneZiele,...fremdeOrdner])].sort((a,b)=>a.localeCompare(b,'de',{numeric:true}));s.replaceChildren(...l.map(o=>el('option',{value:o,textContent:o})),el('option',{value:'+',textContent:'Neuer Ordner …'}));s.value=ziel;
}
function waehleZiel(o){ziel=sauber(o);if(!eigeneZiele.includes(ziel)) eigeneZiele=[ziel,...eigeneZiele].slice(0,30);sp.setze('sonst','werkstattordner',ziel).catch(()=>{});sp.setze('sonst','eigeneZiele',eigeneZiele).catch(()=>{});zielordner();melde(`Neue Fotos kommen in „${ziel}“.`)}
$('#zielordner').onchange=e=>{const v=e.target.value;if(v!=='+') return waehleZiel(v);e.target.value=ziel;
  dialog('Neuer Ordner',d=>{const i=namensfeld('Zum Beispiel: Radfahren'),los=()=>{if(!i.value.trim()) return i.focus();$('#dialog').close();waehleZiel(i.value)};i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();los()}};d.append(el('label',{},i),el('div',{className:'stapel'},el('button',{type:'button',className:'go',textContent:'Ordner anlegen',onclick:los})))})};
function fotoknopf(){zielordner();$('#fotoknopf').textContent=werkstatt.aktiv?`Fotos ans ${werkstatt.an.replace('Mac','MacBook')} senden`.replace('ans MacBook','an den Mac'):'Fotos wählen';$('#fotoknopf').classList.toggle('go',werkstatt.aktiv)}
const lagetext=()=>abgleich.namen.length?`Verbunden mit: ${abgleich.namen.join(', ')}. Änderungen erscheinen dort nach wenigen Augenblicken.`:navigator.onLine?'Sucht das andere Gerät. Öffne dort auch die Fotowerkstatt, dann verbinden sich beide von selbst.':'Kein Internet. Sobald es wieder da ist, geht es von selbst weiter.';
const nastext=()=>({aus:'Noch nicht eingerichtet.',sucht:'Verbindet sich mit dem NAS …',da:'Verbunden. Änderungen liegen nach wenigen Augenblicken auf dem NAS und warten dort auf deine anderen Geräte.',weg:'Das NAS ist gerade nicht erreichbar. Bist du zu Hause im eigenen Netz, geht es von selbst weiter.',fehler:nas.grund})[nas.art];
async function koppeln(c){await sp.setze('sonst','abgleich',c);abgleichDialog(c);const u=await sp.hole('sonst','nasadresse');if(u) nas.start(u,c).catch(e=>console.warn(e));await abgleich.start(c)}
function nasDialog(){
  const url=nas.url||'',i=el('input',{type:'url',className:'voll',placeholder:'https://meinnas.synology.me/fotowerkstatt.php',value:url,autocomplete:'off',autocapitalize:'off',spellcheck:false}),w=el('p',{className:'warn',hidden:true,role:'status'}),sag=(t,gut)=>{w.hidden=false;w.textContent=t;w.className=gut?'klein':'warn'},
    los=async()=>{const u=saubereAdresse(i.value);if(!u) return sag('Die Adresse muss mit https:// beginnen.');i.value=u;b.disabled=true;sag('Fragt das NAS … Erlaube den Zugriff auf das lokale Netzwerk, falls der Browser danach fragt.',true);try{await nas.pruefe(u,abgleich.code);await sp.setze('sonst','nasadresse',u);await nas.start(u,abgleich.code);nasDialog();melde('Das NAS ist verbunden.')}catch(e){sag(e.art==='weg'?'Keine Antwort. Öffne die Adresse einmal direkt im Browser: Erscheint dort „PHP läuft auf deinem NAS“, ohne Warnung vor dem Zertifikat? Ist das Gerät im Heimnetz?':e.message)}finally{b.disabled=false}},
    b=el('button',{type:'button',className:'go',textContent:url?'Adresse ändern':'Prüfen und verbinden',onclick:los});i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();los()}};
  dialog('Abgleich über das NAS',d=>{
    d.append(el('p',{textContent:'Dein NAS bewahrt die Bearbeitungen auf. Mac und iPad müssen dann nicht mehr gleichzeitig offen sein. Alles wird vorher verschlüsselt, das NAS kann nichts davon lesen. Originalfotos gehen nicht mit.'}));
    if(url) d.append(el('p',{id:'naslage',role:'status',textContent:nastext()}));
    else d.append(el('details',{},el('summary',{textContent:'So richtest du das NAS ein (Synology)'}),el('ol',{},...['Im Paket-Zentrum „Web Station“ und PHP 8 installieren. Dabei entsteht der Ordner „web“.','Die Datei unten sichern und in den Ordner „web“ legen. In der Web Station für den Standardserver PHP 8 auswählen.','Der Gruppe „http“ Lese- und Schreibrechte für den Ordner „web“ geben.','In der Systemsteuerung unter „Externer Zugriff“, „DDNS“ einen Namen bei Synology anlegen und das Zertifikat von Let’s Encrypt gleich mit anfordern. Trage als Adresse die IP des NAS im Heimnetz ein, dann bleibt es nur zu Hause erreichbar. Ports öffnen musst du nicht.','Unter „Sicherheit“, „Zertifikat“ dieses Zertifikat der Web Station zuordnen.','Bei einer FRITZ!Box den Namen unter „Heimnetz“, „Netzwerk“, „Netzwerkeinstellungen“ beim DNS-Rebind-Schutz als Ausnahme eintragen.','Die Adresse im Browser öffnen. Steht dort zweimal „In Ordnung“, hier unten eintragen.'].map(t=>el('li',{textContent:t}))),el('p',{className:'klein',textContent:'Andere NAS gehen auch, wenn sie PHP ab Version 7.1 und eine Adresse mit gültigem https-Zertifikat haben. Die Menüs können je nach Version anders heißen.'})),
      stapel(['Datei für das NAS sichern',async()=>{try{const r=await fetch('nas/fotowerkstatt.php',{cache:'no-cache'});if(!r.ok) throw new Error('nicht gefunden');sichere(new File([await r.blob()],'fotowerkstatt.php',{type:'application/octet-stream'}));setTimeout(nasDialog,600)}catch(e){fehler('Die Datei lässt sich nicht laden.',e)}}]));
    d.append(el('label',{},'Adresse auf dem NAS',i),w,el('div',{className:'stapel'},b));
    if(url) d.append(stapel(['Auf diesem Gerät nicht mehr benutzen',async()=>{await sp.weg('sonst','nasadresse');nas.stop();melde('Der Abgleich über das NAS ist hier aus. Auf dem NAS bleibt alles liegen.')}],['Ablage auf dem NAS löschen …',()=>dialog('Ablage auf dem NAS löschen?',m=>m.append(el('p',{textContent:'Löscht nur die Abgleich-Daten auf dem NAS. Deine Fotos dort und die Bearbeitungen auf deinen Geräten bleiben. Geräte, die weiter verbunden sind, legen ihre Bearbeitungen wieder dort ab.'}),stapel(['Ablage löschen',async()=>{try{const u=nas.url;const n=await nas.leere();await sp.weg('sonst','nasadresse');nas.stop();melde(`Gelöscht (${n} Einträge). Der Abgleich über das NAS ist auf diesem Gerät aus.`,6000)}catch(e){fehler('Das Löschen klappt nicht.',e)}}])))]));
  });
}
function abgleichDialog(code=abgleich.code){
  dialog('Mac und iPad abgleichen',d=>{
    if(code){d.append(el('p',{id:'abgleichlage',role:'status',textContent:lagetext()}),el('p',{className:'klein',textContent:'Dein Code für weitere Geräte:'}),el('p',{className:'code',textContent:schoen(code)}),el('p',{className:'klein',textContent:'Mit diesem Code kann jemand deine Bearbeitungen und kleinen Vorschaubilder sehen und ändern. Gib ihn nur auf deinen eigenen Geräten ein.'}),
      el('label',{},'Hier gewählte Fotos gleich senden',(()=>{const s=el('select',{},...[['aus','Nein, vorher fragen'],['iPad','Ja, ans iPad'],['Mac','Ja, an den Mac']].filter(x=>x[0]!==ich).map(([k,t])=>el('option',{value:k,textContent:t})));s.value=werkstatt.an;s.onchange=()=>werkstatt.stellEin(s.value);return s})()),
      stapel([nas.an?'Über das NAS: eingerichtet …':'Über das NAS, auch wenn das andere Gerät aus ist …',()=>nasDialog()],['Abgleich auf diesem Gerät ausschalten',async()=>{await sp.weg('sonst','abgleich');nas.stop();abgleich.stop();melde('Abgleich ist aus. Deine Bearbeitungen bleiben hier erhalten.')}]));return}
    const i=el('input',{type:'text',className:'voll',placeholder:'XXXX-XXXX-XXXX',autocomplete:'off',autocapitalize:'characters',spellcheck:false}),w=el('p',{className:'warn',hidden:true,role:'status',textContent:'Der Code hat 12 Zeichen. Bitte noch einmal vergleichen.'}),
      los=()=>{const c=rein(i.value);if(gueltig(c)) koppeln(c).catch(e=>fehler('Der Abgleich startet nicht.',e));else w.hidden=false};i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();los()}};
    d.append(el('p',{textContent:'Einmal verbinden, danach gleichen sich die Geräte von selbst ab, sobald die App auf beiden offen ist: Einstellungen, Sterne, Stichwörter, Masken und Ebenen.'}),el('h3',{textContent:'Auf dem ersten Gerät'}),el('div',{className:'stapel'},el('button',{type:'button',className:'go',textContent:'Code erzeugen',onclick:()=>koppeln(neuerCode()).catch(e=>fehler('Der Abgleich startet nicht.',e))})),
      el('h3',{textContent:'Auf dem zweiten Gerät'}),el('label',{},'Code vom ersten Gerät',i),w,el('div',{className:'stapel'},el('button',{type:'button',textContent:'Verbinden',onclick:los})),
      el('p',{className:'klein',textContent:'Originalfotos gehen nur mit, wenn du sie selbst über „Kopieren & senden“ schickst. Bearbeitungen und kleine Vorschaubilder gehen verschlüsselt direkt von Gerät zu Gerät. Nur zum Finden hilft der öffentliche Dienst PeerJS, er sieht dabei die Internetadresse.'}));
  });
}

// iPad im Fenstermodus: links oben liegen die Fensterknöpfe über der Seite, dort Platz lassen
const fenster=()=>{const a=Math.max(screen.width,screen.height),b=Math.min(screen.width,screen.height),quer=innerWidth>innerHeight,[W,H]=quer?[a,b]:[b,a]; // ganz ausgefüllt fehlt nur die Statuszeile, rund 30 Punkte
  document.body.classList.toggle('fenster',ich==='iPad'&&(navigator.standalone||matchMedia('(display-mode:standalone)').matches)&&(innerWidth<W-20||innerHeight<H-45))};fenster();addEventListener('resize',fenster);
addEventListener('keydown',e=>{
  if(e.target.matches('input:not([type=range]),textarea,select')||$('#dialog').open) return;if(!offen){if(!(e.target.type==='range'&&/^Arrow/.test(e.key))&&ansicht.taste(e)) e.preventDefault();return}const b=e.metaKey||e.ctrlKey,k=e.key.toLowerCase();
  const tu=b?{z:()=>labor.zurueck(e.shiftKey?1:-1),c:kopiere,v:einfuegen}[k]:/^[6-9]$/.test(k)?()=>setzeFarbe(offen,FARBMARKEN[k-6][0],bewertung):/^[0-5]$/.test(k)?()=>{offen.sterne=+k;geaendert(offen);bewertung()}:{...(ansicht.an?{e:()=>{schliesse();ansicht.stelle('lupe')},r:()=>geheZu('schnitt'),q:()=>geheZu('retusche')}:{}),g:()=>{schliesse();ansicht.stelle('raster')},escape:schliesse,p:()=>flagge(1),x:()=>flagge(-1),arrowright:e.target.type==='range'?null:()=>blaettern(1),arrowleft:e.target.type==='range'?null:()=>blaettern(-1)}[k];
  if(tu){e.preventDefault();tu()}
});
(async()=>{
  try{for(const [k,f] of await sp.alle('fotos')) fotos.set(k,{...f,settings:{...neu(),...f.settings},alt:true});ordnerAlle=await sp.hole('sonst','ordnerAlle')||[await sp.hole('sonst','ordner')].filter(Boolean);entfernt=await sp.hole('sonst','entfernt')||new Map();merge(ordnung,await sp.hole('sonst','ordnung'));ersetzt=await sp.hole('sonst','ersetzt')||new Map();grossNein=await sp.hole('sonst','grossnein')||new Set();wz={...wz,...await sp.hole('sonst','wasserzeichen')};motivAblage=await sp.hole('sonst','motivablage')||null;sammlungsliste();await werkstatt.ladeEinstellung(ich);ziel=await sp.hole('sonst','werkstattordner')||STANDARD;eigeneZiele=await sp.hole('sonst','eigeneZiele')||[];const c=await sp.hole('sonst','abgleich');if(c){abgleich.start(c).catch(e=>console.warn(e));const u=await sp.hole('sonst','nasadresse');if(u) nas.start(u,c).catch(e=>console.warn(e))}}catch(e){fehler('Der Speicher im Browser ist nicht erreichbar.',e)}
  // Fassungen bis Januar 2027 haben bei Canon-RAW die Sensordaten als Vorschau gespeichert
  if(await sp.hole('sonst','vorschaustand').catch(()=>2)!==2) try{const weg=[...fotos.values()].filter(f=>/\.cr2$/i.test(f.name));if(weg.length) await sp.wegViele('bilder',weg.map(f=>f.key));await sp.setze('sonst','vorschaustand',2)}catch(e){console.warn(e)}
  {const v=await sp.hole('sonst','sortieren').catch(()=>'');if(v) $('#sortieren').value=v}
  bereit=true;ansicht.schrift(await sp.hole('sonst','schrift').catch(()=>0));ansicht.auf=new Set(await sp.hole('sonst','aufgeklappt').catch(()=>null)||[]);ansicht.zuVon(await sp.hole('sonst','zugeklappt').catch(()=>null));ansicht.groesse(await sp.hole('sonst','miniaturen').catch(()=>0));ordnerliste();zeige();ansicht.pruefe(await sp.hole('sonst','ansicht').catch(()=>'')||'studio');hinweis();verbinde(false);if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
})();

// Werkstattordner: Kopien der Originale im Speicher der App, dazu Kopieren aufs NAS und Senden an eigene Geräte.
// f.lokal ist der Schlüssel der Kopie im Speicher, f.nas der Ort der gesicherten Datei. Beides gilt nur auf diesem Gerät.
import {$,el} from './werkzeuge.js';
import * as sp from './speicher.js';
import {zip,sichere} from './paket.js';
export const STANDARD='001 Fotowerkstatt';
// Virtuelle Kopien haben keine eigene Datei, sie fragen immer ihr Original (kopieVon)
let original=()=>null;export const setzeOriginale=f=>{original=f};
export const da=f=>f.kopieVon?!!(o=>o&&!o.kopieVon&&da(o))(original(f.kopieVon)):!!(f.file||f.lokal);
const zuletzt=new Map(); // die letzten Kopien im Arbeitsspeicher, damit Blättern schnell geht
export async function datei(f){
  const passend=d=>d.name===f.name?d:new File([d],f.name,{type:d.type,lastModified:d.lastModified});
  if(f.kopieVon){const o=original(f.kopieVon);if(!o||o.kopieVon) throw new Error('Das Original dieser Kopie ist nicht in der Liste.');return datei(o)}
  if(!f.lokal) return f.file&&passend(f.file);if(zuletzt.has(f.lokal)) return passend(zuletzt.get(f.lokal));
  const o=await sp.hole('original',f.lokal);if(!o){if(f.file) return f.file;throw new Error('Die Kopie in der Werkstatt fehlt.')}
  const d=new File([o.d],f.name,{type:o.typ,lastModified:o.lm});zuletzt.set(f.lokal,d);if(zuletzt.size>3) zuletzt.delete(zuletzt.keys().next().value);return d;
}
const MB=n=>n>=1e9?(n/1e9).toFixed(1)+' GB':Math.max(1,Math.round(n/1e6))+' MB',viele=n=>n===1?'ein Foto':n+' Fotos',Viele=n=>n===1?'Ein Foto':n+' Fotos';
const hash=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
export const sauber=t=>t.replace(/[\/\\:*?"<>|]/g,' ').replace(/\s+/g,' ').replace(/^[. ]+|[. ]+$/g,'').slice(0,60)||STANDARD;
export const ordnerVon=f=>(f.pfad||'').includes('/')?f.pfad.split('/').slice(-2)[0]:STANDARD;
const zu64=b=>{let s='';for(let i=0;i<b.length;i+=32768) s+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(s)},von64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
function balken(){const t=el('span',{role:'status'}),b=el('button',{type:'button',textContent:'Abbrechen'}),d=el('div',{className:'druckstand'},t,b),z={aus:false,text:s=>t.textContent=s,zu(){d.remove();z.wach?.release?.().catch(()=>{})}};b.onclick=()=>{z.aus=true;t.textContent='Wird abgebrochen …'};document.body.append(d);navigator.wakeLock?.request('screen').then(w=>z.wach=w,()=>{});return z}

export class Werkstatt{
  constructor(rufe){this.r=rufe;this.wartet=new Map();this.kommt=new Map()}
  async lege(key,name,buffer,typ,lm){await sp.setze('original',key,{d:buffer,typ:typ||'',lm:lm||Date.now()});zuletzt.delete(key)}
  // ---- Postausgang: gewählte Fotos gehen von selbst an das eingestellte Gerät und warten, bis es erreichbar ist
  get aktiv(){return !!this.r.code()&&this.an!=='aus'}
  ziel(){return this.r.geraete().find(g=>g.name.startsWith(this.an))}
  async ladeEinstellung(ich){this.an=await sp.hole('sonst','postan').catch(()=>null)||(ich==='iPhone'?'iPad':'aus')}
  stellEin(an){this.an=an;sp.setze('sonst','postan',an).catch(()=>{});this.r.neu()}
  async gleichSenden(l){
    l=l.filter(da);if(!l.length) return;for(const f of l) f.post=true;await this.kopiere(l,await sp.hole('sonst','werkstattordner').catch(()=>'')||STANDARD,true);
    for(const f of l) if(f.lokal) await this.r.merke(f);this.halt=false;this.r.neu();if(!this.ziel()) this.r.melde(`Die Fotos sind vorgemerkt und gehen los, sobald das ${this.an} erreichbar ist.`,6000);this.post();
  }
  async post(){
    if(this.postet||this.halt||!this.aktiv) return;const l=this.r.alle().filter(f=>f.post&&da(f)),z=this.ziel();if(!l.length||!z) return;
    this.postet=true;let r;try{r=await this.sende(l,z,null,true);for(const f of r.gut) await this.r.raus(f)}catch(e){console.warn(e);r={gut:[],fehler:e}}finally{this.postet=false}
    this.r.neu();if(r.gut.length) this.r.melde(`${Viele(r.gut.length)} ${r.gut.length===1?'ist':'sind'} auf dem ${z.name}.`,5000);
    if(r.aus){this.halt=true;return}if(r.fehler){this.versuche=(this.versuche||0)+1;if(this.versuche>3){this.versuche=0;this.halt=true;this.r.neu();return this.r.melde(`Das Senden klappt gerade nicht. ${r.fehler.message}`,8000)}setTimeout(()=>this.post(),4000)}
    else{this.versuche=0;if(this.r.alle().some(f=>f.post&&da(f))) this.post()}
  }
  hinweis(){ // Text und Knopf für die Zeile über den Fotos, oder null
    if(!this.aktiv) return null;const a=this.r.alle(),w=a.filter(f=>f.post&&da(f)).length,g=this.an;
    if(w) return this.postet?[`Sendet an ${g} …`,null]:this.r.veraltet().some(n=>n.startsWith(g))?[`Auf dem ${g} läuft noch die alte Version. Schließe dort die Fotowerkstatt ganz und öffne sie neu.`,null]:[this.halt?`${Viele(w)} ${w===1?'wartet':'warten'} auf das Senden.`:`${Viele(w)} ${w===1?'wartet':'warten'} auf das ${g}. Öffne dort die Fotowerkstatt, dann ${w===1?'geht es':'gehen sie'} von selbst hinüber.`,'Jetzt senden',()=>{this.halt=false;this.ziel()?this.post():this.r.melde(`Das ${g} ist gerade nicht erreichbar. Öffne dort die Fotowerkstatt.`,5000);this.r.neu()}];
    const hier=a.filter(f=>f.lokal&&!f.nas);return hier.length?[`${Viele(hier.length)} ${hier.length===1?'liegt':'liegen'} nur auf diesem Gerät.`,`An ${g} senden`,async()=>{for(const f of hier){f.post=true;await this.r.merke(f)}this.halt=false;this.r.neu();this.post()}]:null;
  }
  async platz(n){try{const e=await navigator.storage.estimate();return !e.quota||e.quota-e.usage>n*1.15}catch{return true}}
  // ---- In die Werkstatt kopieren
  async kopiere(l,ordner,leise){
    l=l.filter(f=>!f.lokal&&f.file);ordner=sauber(ordner);if(!l.length) return leise||this.r.melde('Diese Fotos sind schon in der Werkstatt.');
    const summe=l.reduce((s,f)=>s+f.file.size,0);if(!await this.platz(summe)) return this.r.dialog('Zu wenig Platz',d=>d.append(el('p',{textContent:`Für ${viele(l.length)} werden ${MB(summe)} gebraucht. So viel gibt das Gerät der App gerade nicht.`})));
    await navigator.storage?.persist?.().catch(()=>{});const b=balken();let n=0,schief=[];
    for(const f of l){if(b.aus) break;b.text(`Kopiert ${n+1} von ${l.length} …`);
      try{const d=f.file,a=await d.arrayBuffer();if(a.byteLength!==f.groesse) throw new Error('unvollständig');await this.lege(f.key,f.name,a,d.type,d.lastModified);f.lokal=f.key;if(f.dir||f.ausOrdner) f.nas=f.pfad;else{f.pfad=ordner+'/'+f.name;if(f.gelesen) f.file=null}await this.r.merke(f);n++}
      catch(e){console.warn(f.name,e);schief.push(f.name);if(e?.name==='QuotaExceededError') break}}
    b.zu();this.r.neu();sp.setze('sonst','werkstattordner',ordner).catch(()=>{});this.r.zielIst(ordner);if(!leise||schief.length) this.r.melde(`${Viele(n)} in der Werkstatt.${schief.length?` Nicht geklappt: ${schief.slice(0,3).join(', ')}${schief.length>3?' und weitere':''}. Vielleicht ist der Speicher voll.`:''}`,schief.length?9000:3500);
  }
  async frage(l){ // nach dem Auswählen einzelner Fotos
    if(this.aktiv) return this.gleichSenden(l);l=l.filter(f=>f.file&&!f.lokal);if(!l.length) return;const o=el('input',{type:'text',className:'voll',maxLength:60,value:await sp.hole('sonst','werkstattordner').catch(()=>'')||STANDARD}),g=this.r.geraete();
    this.r.dialog(l.length===1?'Ein Foto gewählt':`${l.length} Fotos gewählt`,d=>d.append(el('p',{textContent:'In der Werkstatt bleiben sie immer greifbar, auch ohne NAS und ohne Internet. Sonst musst du sie beim nächsten Mal neu wählen.'}),el('label',{},'Ordner in der Werkstatt',o),this.r.stapel(['In die Werkstatt kopieren',()=>this.kopiere(l,o.value),'go'],...g.map(x=>[`An ${x.name} senden`,()=>this.sende(l,x,sauber(o.value))])),
      el('p',{className:'klein',textContent:g.length?'„Schließen“ zeigt sie nur an, ohne zu kopieren.':'„Schließen“ zeigt sie nur an. Um sie direkt an dein iPad oder deinen Mac zu senden, muss der Abgleich verbunden sein.'})));
  }
  // ---- Auswahl kopieren, senden, aufräumen
  menue(l){
    const ohne=l.filter(f=>f.file&&!f.lokal),hier=l.filter(f=>f.lokal),offen=l.filter(da),weg=l.length-offen.length,g=this.r.geraete(),gr=hier.reduce((s,f)=>s+(f.groesse||0),0);
    this.r.dialog('Kopieren und senden',d=>d.append(el('p',{textContent:`${Viele(l.length)} ausgewählt${hier.length?`, davon ${hier.length} in der Werkstatt (${MB(gr)})`:''}.${weg?` Bei ${weg} fehlt hier das Original.`:''}`}),this.r.stapel(
      ...(ohne.length?[['In die Werkstatt kopieren',()=>this.frage(ohne)]]:[]),...(offen.length?[['Auf das NAS kopieren',()=>this.nas(offen),'go'],...g.map(x=>[`An ${x.name} senden`,()=>this.sende(offen,x)])]:[]),...(hier.length?[['Kopien in der Werkstatt löschen',()=>this.loesche(hier)]]:[])),
      g.length?'':el('p',{className:'klein',textContent:'Zum Senden an ein anderes Gerät muss der Abgleich verbunden sein.'})));
  }
  loesche(l){
    const nur=l.filter(f=>!f.nas),gut=l.filter(f=>f.nas),tu=async x=>{for(const f of x){await sp.weg('original',f.lokal);zuletzt.delete(f.lokal);f.lokal=null;await this.r.merke(f)}this.r.neu();this.r.melde(`${viele(x.length)==='ein Foto'?'Eine Kopie':x.length+' Kopien'} gelöscht. Die Bearbeitungen bleiben erhalten.`)};
    this.r.dialog('Kopien löschen',d=>{if(gut.length) d.append(el('p',{textContent:`${Viele(gut.length)} ${gut.length===1?'liegt':'liegen'} auch hier: ${[...new Set(gut.map(f=>f.nas.split('/').slice(0,-1).join('/')||f.nas))].slice(0,3).join(', ')}. Die Kopie in der Werkstatt kann weg.`}));
      if(nur.length) d.append(el('p',{className:'warn',textContent:`${Viele(nur.length)} ${nur.length===1?'ist':'sind'} nach Kenntnis der App nur hier gespeichert. Gelöscht wäre das Original weg, wenn du es nicht woanders hast.`}));
      d.append(this.r.stapel(...(gut.length?[[nur.length?`Nur die ${gut.length} gesicherten löschen`:'Kopien löschen',()=>tu(gut),'go']]:[]),...(nur.length?[['Trotzdem alle löschen',()=>tu(l)]]:[])))});
  }
  // ---- Auf das NAS
  async nas(l){
    l=l.filter(f=>!f.dir||f.lokal&&!f.nas);if(!l.length) return this.r.melde('Diese Fotos liegen schon im geöffneten Ordner.');
    if(!window.showDirectoryPicker) return this.teile(l);
    const ziel=await sp.hole('sonst','ziel').catch(()=>null),los=async h=>{try{if(await h.requestPermission({mode:'readwrite'})!=='granted') return this.r.melde('Ohne Erlaubnis kann die App dort nichts speichern.');await sp.setze('sonst','ziel',h).catch(()=>{});await this.schreibe(l,h)}catch(e){this.r.fehler('Das Kopieren klappt nicht.',e)}},waehle=async()=>{try{await los(await showDirectoryPicker({id:'nas',mode:'readwrite'}))}catch(e){if(e.name!=='AbortError') this.r.fehler('Der Ordner lässt sich nicht öffnen.',e)}};
    this.r.dialog('Auf das NAS kopieren',d=>d.append(el('p',{textContent:`Wähle den Ordner auf dem NAS. Darin legt die App „${[...new Set(l.map(ordnerVon))].slice(0,3).join('“, „')}“ an, kopiert ${viele(l.length)} hinein und vergleicht danach jede Datei. Vorhandene Dateien werden nie überschrieben.`}),this.r.stapel(...(ziel?[[`Wieder nach „${ziel.name}“`,()=>los(ziel),'go'],['Anderen Ordner wählen',waehle]]:[['Ordner wählen',waehle,'go']]))));
  }
  async schreibe(l,ziel){
    const b=balken();let n=0,schon=0;const schief=[];
    for(const f of l){if(b.aus) break;b.text(`Kopiert ${n+schon+schief.length+1} von ${l.length} auf „${ziel.name}“ …`);
      try{const quelle=await datei(f),a=await quelle.arrayBuffer(),soll=await hash(a),o=ordnerVon(f),grund=ziel.name===o?ziel:await ziel.getDirectoryHandle(o,{create:true});let ordner=grund,pfad=ziel.name+'/'+(grund===ziel?'':o+'/'),fertig=null;
        for(let k=1;k<50;k++){ // gleicher Name, anderer Inhalt: in einen Unterordner, damit der Name und damit die Bearbeitung passt
          if(k>1){ordner=await grund.getDirectoryHandle(String(k),{create:true});pfad=ziel.name+'/'+(grund===ziel?'':o+'/')+k+'/'}
          let h=null;try{h=await ordner.getFileHandle(f.name)}catch(e){if(e.name!=='NotFoundError') throw e}
          if(h){const d=await h.getFile();if(d.size===a.byteLength&&await hash(await d.arrayBuffer())===soll){fertig=h;schon++;break}continue}
          h=await ordner.getFileHandle(f.name,{create:true});const s=await h.createWritable();await s.write(a);await s.close();const d=await h.getFile();if(d.size!==a.byteLength||await hash(await d.arrayBuffer())!==soll) throw new Error('kam nicht richtig an');fertig=h;n++;break;
        }
        if(!fertig) throw new Error('zu viele gleiche Namen');f.dir=ordner;f.wurzel=ziel;f.pfad=f.nas=pfad+f.name;f.file=await fertig.getFile();await this.r.merke(f);
      }catch(e){console.warn(f.name,e);schief.push(f.name)}}
    b.zu();if(n+schon) this.r.merkeOrdner(ziel);this.r.neu();const kopien=l.filter(f=>f.lokal&&f.nas);
    this.r.dialog(schief.length?'Nicht alles kopiert':'Auf dem NAS',d=>d.append(el('p',{textContent:`${Viele(n)} kopiert und geprüft.${schon?` ${Viele(schon)} ${schon===1?'war':'waren'} schon dort.`:''}`}),schief.length?el('p',{className:'warn',textContent:`Nicht geklappt: ${schief.slice(0,8).join(', ')}${schief.length>8?' und weitere':''}.`}):'',kopien.length?el('p',{className:'klein',textContent:'Die Kopien in der Werkstatt kannst du behalten oder löschen, um Platz zu sparen.'}):'',kopien.length?this.r.stapel(['Kopien in der Werkstatt löschen',()=>this.loesche(kopien)]):''));
  }
  // iPad, iPhone und Safari: Apple lässt nur das Teilen-Menü zu
  async teile(l){
    const namen=new Set();for(const f of l){let name=f.name;for(let k=2;namen.has(name.toLowerCase());k++) name=f.name.replace(/(\.[^.]+)?$/,`-${k}$1`);namen.add(name.toLowerCase());if(name!==f.name) this.r.umbenennen(f,name)}
    l=[...l].sort((a,b)=>ordnerVon(a).localeCompare(ordnerVon(b),'de')); // jede Runde gehört in genau einen Ordner
    const teile=[[]];let summe=0;for(const f of l){if(teile[teile.length-1].length&&(ordnerVon(teile[teile.length-1][0])!==ordnerVon(f)||teile[teile.length-1].length>=20||summe+f.groesse>150e6)){teile.push([]);summe=0}teile[teile.length-1].push(f);summe+=f.groesse||0}
    const zeige=async i=>{const t=teile[i],d=[];this.r.melde('Bereitet die Fotos vor …',60000);try{for(const f of t) d.push(await datei(f))}catch(e){return this.r.fehler('Die Fotos lassen sich nicht lesen.',e)}$('#meldung').classList.remove('da');
      const teilbar=navigator.canShare?.({files:d}),danach=()=>this.r.dialog('Sind alle angekommen?',m=>m.append(el('p',{textContent:'Die App kann auf diesem Gerät nicht selbst nachsehen. Prüfe kurz in „Dateien“, ob die Fotos im Ordner auf dem NAS liegen.'}),this.r.stapel(['Ja, alle sind da',async()=>{for(const f of t){f.nas='NAS (von dir bestätigt)';await this.r.merke(f)}this.r.neu();if(teile[i+1]) zeige(i+1);else this.r.melde('Fertig. Wenn du den Ordner vom NAS später öffnest, sind deine Bearbeitungen wieder da.',7000)},'go'],['Nein, noch einmal',()=>zeige(i)])));
      this.r.dialog(teile.length>1?`Auf das NAS kopieren, Teil ${i+1} von ${teile.length}`:'Auf das NAS kopieren',m=>m.append(el('p',{textContent:`${Viele(t.length)}, ${MB(t.reduce((s,f)=>s+(f.groesse||0),0))}.`}),teilbar?el('ol',{},el('li',{textContent:'Unten auf „Teilen“ tippen.'}),el('li',{textContent:'„In Dateien sichern“ wählen.'}),el('li',{textContent:`Auf deinem NAS den Ordner „${ordnerVon(t[0])}“ aussuchen und sichern.`})):el('p',{className:'klein',textContent:'Dieser Browser kann die Fotos nicht teilen. Du bekommst sie als ZIP-Datei, die du auf dem NAS auspackst.'}),
        this.r.stapel(...(teilbar?[['Teilen',()=>navigator.share({files:d}).then(danach,e=>{if(e.name!=='AbortError') this.r.fehler('Teilen klappt nicht.',e);else zeige(i)}),'go']]:[]),['Als ZIP sichern',async()=>{sichere(d.length>1?await zip(d):d[0]);danach()},teilbar?'':'go'])))};
    zeige(0);
  }
  // ---- Senden an ein eigenes Gerät: Stück für Stück, jedes wird bestätigt, am Ende die Prüfsumme verglichen
  antwort(id,ms,g){return new Promise((ja,nein)=>{const ende=()=>{clearTimeout(t);clearInterval(u)},t=setTimeout(()=>{ende();nein(new Error('Das andere Gerät antwortet nicht.'))},ms),u=setInterval(()=>{if(!this.r.geraete().some(x=>x.id===g.id)){ende();nein(new Error('Die Verbindung ist abgebrochen.'))}},500);this.wartet.set(id,m=>{ende();ja(m)})})}
  async sende(l,g,ordner,leise){
    l=l.filter(da);const b=balken(),gutL=[];let n=0,schon=0,fehler=null;
    for(const [nr,f] of l.entries()){if(b.aus) break;const id=crypto.randomUUID?.()||String(Math.random()),sag=m=>this.r.an(g.id,{t:'datei',id,...m});
      try{const d=await datei(f),a=new Uint8Array(await d.arrayBuffer()),T=196608,z=Math.ceil(a.length/T),stand=p=>b.text(`Foto ${nr+1} von ${l.length} an ${g.name}, ${p} % …`);stand(0);
        let w=this.antwort(id,20000,g);sag({a:'kopf',name:f.name,gr:a.length,typ:d.type,lm:d.lastModified,ordner:ordner||ordnerVon(f),teile:z,nr:nr+1,von:l.length,hash:await hash(a)});let m=await w;
        if(m.e==='habe'){schon++;gutL.push(f);continue}if(m.e!=='los') throw new Error(m.text||'Das andere Gerät nimmt das Foto nicht an.');
        for(let i=0;i<z;i+=4){if(b.aus){sag({a:'halt'});break}w=this.antwort(id,45000,g);for(let k=i;k<Math.min(z,i+4);k++) sag({a:'teil',i:k,letzt:k===Math.min(z,i+4)-1,d:zu64(a.subarray(k*T,(k+1)*T))});m=await w;if(m.e==='nein') throw new Error(m.text);stand(Math.round(Math.min(z,i+4)/z*100))}
        if(b.aus) break;if(m.e!=='fertig') throw new Error('Das Foto kam nicht richtig an.');n++;gutL.push(f);
      }catch(e){fehler=e;break}finally{this.wartet.delete(id)}}
    b.zu();if(leise) return {gut:gutL,fehler,aus:b.aus};const gut=n+schon;
    this.r.dialog(fehler?'Senden unterbrochen':b.aus?'Abgebrochen':'Angekommen',d=>d.append(el('p',{textContent:`${Viele(n)} an ${g.name} gesendet${schon?`, ${schon} ${schon===1?'war':'waren'} schon dort`:''}.`}),fehler?el('p',{className:'warn',textContent:`${fehler.message} Lass die App auf beiden Geräten offen und aktuell und starte noch einmal. Was schon angekommen ist, wird übersprungen.`}):'',
      fehler||b.aus?this.r.stapel(['Noch einmal senden',()=>{const neu=this.r.geraete().find(x=>x.id===g.id)||this.r.geraete().find(x=>x.name===g.name);neu?this.sende(l,neu,ordner):this.r.melde('Das andere Gerät ist gerade nicht verbunden.')},'go']):gut?el('p',{className:'klein',textContent:`Die Fotos liegen dort in der Werkstatt im Ordner „${ordner||ordnerVon(l[0])}“.`}):''));
  }
  // Antwort oder Foto von einem anderen Gerät
  async nimm(von,m){
    const sag=(e,text)=>this.r.an(von,{t:'datei',id:m.id,a:'antwort',e,text});
    if(m.a==='antwort') return this.wartet.get(m.id)?.(m);
    if(m.a==='kopf'){
      for(const [k,x] of this.kommt) if(x.von===von||Date.now()-x.zeit>120000) this.kommt.delete(k);
      if(typeof m.name!=='string'||!(m.gr>0)||!(m.teile>0)||Math.ceil(m.gr/196608)!==m.teile) return sag('nein','Die Angaben zum Foto stimmen nicht.');
      const name=m.name.replace(/[\/\\]/g,'_'),key=name+'|'+m.gr,f=this.r.foto(key);if(!this.r.istFoto(name)) return sag('nein','Das ist keine Fotodatei.');if(f?.lokal) return sag('habe');
      if(!await this.platz(m.gr)) return sag('nein','Auf dem anderen Gerät ist zu wenig Platz.');
      this.kommt.set(m.id,{...m,name,key,von,zeit:Date.now(),d:new Uint8Array(m.gr),da:0});this.r.melde(`Empfängt Foto ${m.nr} von ${m.von} …`,30000);return sag('los');
    }
    const x=this.kommt.get(m.id);if(!x||x.von!==von) return m.a==='teil'&&m.letzt?sag('nein','Die Übertragung ist durcheinandergeraten.'):null;if(m.a==='halt') return this.kommt.delete(m.id);
    if(m.a!=='teil') return;const d=von64(m.d);if(m.i!==x.da||m.i*196608+d.length>x.gr) return sag('nein','Ein Stück fehlt.');x.d.set(d,m.i*196608);x.da++;x.zeit=Date.now();
    if(x.da===x.teile){this.kommt.delete(m.id);
      try{if(await hash(x.d)!==x.hash) return sag('nein','Das Foto kam beschädigt an.');await this.lege(x.key,x.name,x.d.buffer,x.typ,x.lm);await this.r.empfangen(x.key,x.name,x.gr,sauber(String(x.ordner||STANDARD)));sag('fertig');clearTimeout(this.mz);this.mz=setTimeout(()=>this.r.melde('Fotos vom anderen Gerät sind da.'),900)}
      catch(e){console.warn(e);sag('nein',e?.name==='QuotaExceededError'?'Auf dem anderen Gerät ist zu wenig Platz.':'Das andere Gerät konnte das Foto nicht speichern.')}
    }else if(m.letzt) sag('weiter');
  }
}

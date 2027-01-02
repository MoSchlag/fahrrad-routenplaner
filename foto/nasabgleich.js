// Abgleich über eine Ablage auf dem eigenen NAS (nas/fotowerkstatt.php). Die Geräte müssen dafür nicht gleichzeitig offen sein.
// Das NAS sieht nur verschlüsselte Stücke unter Kennungen, aus denen sich nichts ablesen lässt.
import * as sp from './speicher.js';
const zu64=b=>{let t='';for(let j=0;j<b.length;j+=8192) t+=String.fromCharCode(...b.subarray(j,j+8192));return btoa(t)},von64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0)),hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''),tx=t=>new TextEncoder().encode(t);
const STUECK=1.2e6,PAKET=2.5e6,TAKT=12000; // Bytes je Stück und je Anfrage, Millisekunden zwischen zwei Nachfragen
export const FEHLER={code:'Auf dem NAS liegt schon ein Abgleich mit einem anderen Code. Nimm denselben Code oder lösche auf dem NAS den Ordner „fotowerkstatt-daten“.',schreibrechte:'Das NAS darf dort nicht speichern. Öffne die Adresse im Browser, dort steht, was fehlt.',platz:'Auf dem NAS ist kein Platz mehr oder das Schreiben klappt nicht.',beschaedigt:'Die Ablage auf dem NAS ist beschädigt. Lösche dort den Ordner „fotowerkstatt-daten“, dann beginnt sie neu. Auf deinen Geräten geht dabei nichts verloren.',herkunft:'Das NAS lässt diese Webseite nicht zu.',adresse:'Unter dieser Adresse antwortet nicht die Fotowerkstatt-Datei.',weg:'Das NAS ist gerade nicht erreichbar.'};
class Nein extends Error{constructor(art){super(FEHLER[art]||'Das NAS hat die Anfrage nicht verstanden.');this.art=art}}
export const saubereAdresse=t=>{t=t.trim();if(!t) return null;if(!/^[a-z]+:\/\//i.test(t)) t='https://'+t;try{const u=new URL(t);if(u.protocol!=='https:'&&u.hostname!=='localhost') return null;u.hash=u.search='';if(!/\.php$/i.test(u.pathname)) u.pathname=u.pathname.replace(/\/?$/,'/fotowerkstatt.php');return u.href}catch{return null}};
export class NasAbgleich{
  constructor(rufe){this.r=rufe;this.ids=new Map();this.art='aus';this.gen=0;document.addEventListener('visibilitychange',()=>{if(!document.hidden) this.stoss(200)});addEventListener('online',()=>this.stoss(500))}
  get an(){return !!this.url}
  async schluessel(code){
    const k=await crypto.subtle.importKey('raw',tx(code),'PBKDF2',false,['deriveBits']),b=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:tx('fotowerkstatt-nas-1'),iterations:300000},k,768));
    return {pass:hex(b.slice(0,32)),h:await crypto.subtle.importKey('raw',b.slice(32,64),{name:'HMAC',hash:'SHA-256'},false,['sign']),a:await crypto.subtle.importKey('raw',b.slice(64),'AES-GCM',false,['encrypt','decrypt'])};
  }
  // prüft Adresse und Code, bevor etwas gespeichert wird
  async pruefe(url,code){const S=await this.schluessel(code);await this.frag({was:'seit',n:1e15,marke:'-'},url,S,20000);return true}
  async start(url,code){
    this.stop();const g=this.gen,S=await this.schluessel(code);if(g!==this.gen) return;this.S=S;this.url=url;this.ids.clear();const alt=await sp.hole('sonst','nasstand').catch(()=>null);if(g!==this.gen) return;
    // dort: Kennung → [Nummer, Stand] der Ablage, so weit bekannt
    const gleich=alt?.url===url&&alt.pass===S.pass.slice(0,16);this.n=gleich?alt.n:0;this.marke=gleich?alt.marke:'';this.dort=gleich?alt.dort:new Map();this.ord=gleich?alt.ord:'';this.art='sucht';this.r.lage();this.stoss(50);
  }
  stop(){this.gen++;clearTimeout(this.uhr);this.url=null;this.art='aus';this.grund='';this.r.lage()}
  merke(){return sp.setze('sonst','nasstand',{url:this.url,pass:this.S.pass.slice(0,16),n:this.n,marke:this.marke,dort:this.dort,ord:this.ord}).catch(()=>{})}
  stoss(ms=1500){if(!this.url) return;clearTimeout(this.uhr);this.uhr=setTimeout(()=>this.lauf(),ms)}
  async frag(m,url=this.url,S=this.S,frist=45000){
    let a;try{a=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...m,pass:S.pass}),signal:AbortSignal.timeout(frist),credentials:'omit',cache:'no-store'})}catch(e){throw new Nein('weg')}
    let j;try{j=await a.json()}catch{throw new Nein(a.ok||a.status===404||a.status===405?'adresse':'weg')}if(j?.fehler) throw new Nein(j.fehler);if(!a.ok||typeof j!=='object') throw new Nein('adresse');return j;
  }
  async kennung(art,k){const s=art+'|'+k;let id=this.ids.get(s);if(!id) this.ids.set(s,id=art+hex(await crypto.subtle.sign('HMAC',this.S.h,tx(s))).slice(0,40));return id}
  // Die Kennung geht in die Prüfsumme ein: Ein Stück lässt sich nicht unter falschem Namen unterschieben
  async zu(id,d){const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:tx(id)},this.S.a,d)),b=new Uint8Array(12+c.length);b.set(iv);b.set(c,12);return b}
  async auf(id,b){return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12),additionalData:tx(id)},this.S.a,b.slice(12)))}
  // ein Eintrag wird bei Bedarf geteilt: erst die Teile, zuletzt der Kopf
  async stuecke(id,stand,d,nr){
    if(d.length<=STUECK){const b=new Uint8Array(d.length+1);b.set(d,1);return [[id,stand,zu64(await this.zu(id,b)),...(nr!==undefined?[nr]:[])]]}
    const n=Math.ceil(d.length/STUECK),l=[],marke=hex(crypto.getRandomValues(new Uint8Array(8)));for(let i=0;i<n;i++){const t=`${id}-${i}`,kopf=tx(marke),q=d.subarray(i*STUECK,(i+1)*STUECK),b=new Uint8Array(kopf.length+q.length);b.set(kopf);b.set(q,kopf.length);l.push([t,stand,zu64(await this.zu(t,b))])}
    const k=tx(JSON.stringify({n,marke,l:d.length})),b=new Uint8Array(k.length+1);b[0]=1;b.set(k,1);l.push([id,stand,zu64(await this.zu(id,b)),...(nr!==undefined?[nr]:[])]);return l;
  }
  async lege(l){ // in Päckchen schicken; gibt die abgewiesenen zurück
    const nicht=[];let p=[],g=0;const los=async()=>{if(!p.length) return;const r=await this.frag({was:'lege',l:p});for(const [id,n,st] of r.neu) this.dort.set(id,[n,st]);if(r.marke) this.marke=r.marke;for(const x of r.nicht){if(/platz|groesse/.test(x[1])) throw new Nein('platz');nicht.push(x)}p=[];g=0};
    for(const e of l){if(p.length&&(g+e[2].length>PAKET||p.length>=150)) await los();p.push(e);g+=e[2].length}await los();return nicht;
  }
  async hole(ids,nimm){ // nimm(id, Bytes) für jeden ganzen Eintrag
    let rest=[...ids];while(rest.length){const r=await this.frag({was:'hole',ids:rest.slice(0,300)}),d=Object.entries(r.d),offen=new Set(r.rest);if(!d.length&&!offen.size){rest=rest.slice(300);continue}
      for(const [id,t] of d){let b;try{b=await this.auf(id,von64(t));if(b[0]===1){const k=JSON.parse(new TextDecoder().decode(b.subarray(1))),g=new Uint8Array(k.l);for(let i=0;i<k.n;i++){const q=`${id}-${i}`,x=(await this.frag({was:'hole',ids:[q]})).d[q];if(!x) throw new Error('Teil fehlt');const y=await this.auf(q,von64(x));if(new TextDecoder().decode(y.subarray(0,16))!==k.marke) throw new Error('Teil gehört zu anderem Stand');g.set(y.subarray(16),i*STUECK)}b=g}else b=b.subarray(1)}catch(e){console.warn('NAS',id.slice(0,8),e);this.holprig=true;continue}await nimm(id,b)}
      rest=[...offen,...rest.slice(300)]}
  }
  async lauf(){
    if(!this.url||this.laeuft){this.nochmal=!!this.url;return}if(document.hidden) return;const g=this.gen,ok=()=>g===this.gen;this.laeuft=true;let warte=TAKT;if((this.runde=(this.runde||0)+1)%20===0) this.leer=null; // fehlende Vorschauen ab und zu neu suchen
    try{
      // ---- holen
      const r=await this.frag({was:'seit',n:this.n,marke:this.marke});if(!ok()) return;this.holprig=false;const neu=r.marke!==this.marke;if(neu){this.dort=new Map();this.marke=r.marke;this.ord=''}
      const ordId=await this.kennung('o','ordnung'),L=new Map();for(const [k,st] of this.r.liste()) L.set(await this.kennung('f',k),st);
      const will=[];for(const [id,n,st] of r.l){const a=this.dort.get(id);this.dort.set(id,[n,st]);if(id.includes('-')) continue;if(id[0]==='f'&&(L.get(id)||0)<st||id===ordId&&a?.[0]!==n) will.push(id)}
      let stapel=[];const gib=async()=>{if(!stapel.length||!ok()) return;const l=stapel;stapel=[];await this.r.uebernimm(l)};
      await this.hole(will,async(id,b)=>{const m=JSON.parse(new TextDecoder().decode(b));if(id===ordId) this.r.ordnungDa(m);else{stapel.push(m);if(stapel.length>=40) await gib()}});await gib();if(!ok()) return;if(!this.holprig) this.n=r.n;
      // ---- bringen: eigene Bearbeitungen, die das NAS noch nicht oder nur älter hat
      const fotos=this.r.neuerAls(new Map()),raus=[],bilder=[];for(const f of fotos){const id=await this.kennung('f',f.key);if((this.dort.get(id)?.[1]||0)<f.ez) raus.push([id,f.ez,f])}
      let p=[],gr=0;for(const [id,st,f] of raus){const s=await this.stuecke(id,st,tx(JSON.stringify(f)));p.push(...s);gr+=s.reduce((a,x)=>a+x[2].length,0);if(gr>PAKET){await this.lege(p);if(!ok()) return;p=[];gr=0}}if(p.length) await this.lege(p);if(!ok()) return;
      const o=JSON.stringify(this.r.ordnung());if(o!==this.ord){const l=await this.stuecke(ordId,Date.now(),tx(o),this.dort.get(ordId)?.[0]||0);if((await this.lege(l)).some(x=>x[0]===ordId)) warte=800;else this.ord=o} // kam ein anderes Gerät dazwischen: erst dessen Stand holen
      this.stelle('da');await this.merke();
      // ---- Bilder zuletzt, sie dauern am längsten
      for(const [s,k] of this.r.bildListe()){const id=await this.kennung(s==='ebenen'?'e':'b',k);if(!this.dort.has(id)&&!this.leer?.has(id)) bilder.push([s,k,id])}
      let n=0;for(const [s,k,id] of bilder){if(!ok()) return;if(this.nochmal){warte=300;break}const d=await sp.hole(s,k);if(d){await this.lege(await this.stuecke(id,1,new Uint8Array(d)));if(++n%20===0) await this.merke()}else(this.leer??=new Set()).add(id)}if(n) await this.merke();
      if(this.wunsch?.size) await this.bringBilder();
    }catch(e){if(!ok()) return;if(!(e instanceof Nein)) console.warn('NAS-Abgleich',e);this.stelle(e.art==='weg'||!e.art?'weg':'fehler',e.message);warte=e.art==='weg'?30000:60000}
    finally{this.laeuft=false;if(ok()){if(this.nochmal){this.nochmal=false;warte=Math.min(warte,500)}this.stoss(warte)}else if(this.url) this.stoss(100)}
  }
  stelle(art,grund=''){if(art===this.art&&grund===this.grund) return;this.art=art;this.grund=grund;this.r.lage()}
  will(l){if(!this.url) return;this.wunsch??=new Map();for(const [s,k] of l) this.wunsch.set(s+'|'+k,[s,k]);clearTimeout(this.wz);this.wz=setTimeout(()=>this.stoss(100),300)}
  async bringBilder(){const W=this.wunsch;this.wunsch=new Map();const nach=new Map();for(const [s,k] of W.values()){const id=await this.kennung(s==='ebenen'?'e':'b',k);if(this.dort.has(id)) nach.set(id,[s,k]);else if(this.wunsch.size<400) this.wunsch.set(s+'|'+k,[s,k])}await this.hole([...nach.keys()],async(id,b)=>{const [s,k]=nach.get(id);await this.r.bildDa(s,k,b)})}
  async leere(){const r=await this.frag({was:'leeren'});this.n=0;this.marke='';this.dort=new Map();this.ord='';await sp.weg('sonst','nasstand').catch(()=>{});return r.weg}
}

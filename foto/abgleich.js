// Abgleich zwischen eigenen Geräten, direkt über WebRTC. Der PeerJS-Vermittler bringt sie nur zusammen.
// Aus dem Code entstehen Treffpunkt und Schlüssel; alles Gesendete ist zusätzlich damit verschlüsselt.
// Wer zuerst da ist, hält den Treffpunkt und reicht Änderungen an weitere Geräte durch.
const Z='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const neuerCode=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(b=>Z[b%32]).join('');
export const rein=t=>t.toUpperCase().replace(/[^A-Z0-9]/g,'');
export const gueltig=c=>c.length===12&&[...c].every(x=>Z.includes(x));
export const schoen=c=>c.match(/.{4}/g).join('-');
export const ich=/iPad/.test(navigator.userAgent)||/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1?'iPad':/iPhone/.test(navigator.userAgent)?'iPhone':/Mac/.test(navigator.platform)?'Mac':'Gerät';
let skript;const ladePeer=()=>skript??=new Promise((ja,nein)=>{const s=document.createElement('script');s.src='vendor/peerjs/peerjs.min.js';s.onload=ja;s.onerror=()=>{skript=null;nein(new Error('offline'))};document.head.append(s)});

export class Abgleich{
  constructor(rufe){this.rufe=rufe;this.leitungen=new Map();this.ich=Math.random().toString(36).slice(2,12);this.andere=[];this.gen=0;
    document.addEventListener('visibilitychange',()=>{if(!document.hidden) this.wach()});addEventListener('online',()=>this.wach());addEventListener('pageshow',()=>this.wach());addEventListener('pagehide',()=>this.ruhe())}
  get namen(){return [...this.leitungen.values()].filter(l=>l.da).map(l=>l.name)}
  // alle erreichbaren Geräte; Gäste erreichen sich über das haltende Gerät
  get geraete(){const l=[...this.leitungen.values()].filter(l=>l.da&&l.id).map(l=>({id:l.id,name:l.name})),w=this.rolle==='gast'&&l.length?this.andere.filter(x=>x.id!==this.ich&&!l.some(y=>y.id===x.id)):[];const a=[...l,...w],z={};return a.map(x=>{const n=a.filter(y=>y.name===x.name).length;z[x.name]=(z[x.name]||0)+1;return n>1?{...x,name:`${x.name} ${z[x.name]}`}:x})}
  get veraltet(){return [...this.leitungen.values()].filter(l=>l.da&&!l.id).map(l=>l.name)}
  an(id,m){m={...m,an:id,abs:m.abs||this.ich};const L=[...this.leitungen.values()].filter(l=>l.da),l=L.find(l=>l.id===id)||(this.rolle==='gast'?L[0]:null);if(l) this.sende(l,m)}
  sagGeraete(){if(this.rolle==='halter') this.alle({t:'geraete',l:[...this.leitungen.values()].filter(l=>l.da&&l.id).map(l=>({id:l.id,name:l.name}))})}
  async start(code){
    this.stop();this.code=code;const g=this.gen;
    const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(code),'PBKDF2',false,['deriveBits']),b=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode('fotowerkstatt-abgleich-1'),iterations:300000},k,384));
    const s=await crypto.subtle.importKey('raw',b.slice(16),'AES-GCM',false,['encrypt','decrypt']);if(g!==this.gen) return;
    this.treff='fotowerkstatt-'+[...b.slice(0,16)].map(x=>x.toString(16).padStart(2,'0')).join('');this.schluessel=s;this.takt=setInterval(()=>this.puls(),4000);this.oeffne('halter');
  }
  ruhe(){clearTimeout(this.uhr);this.gen++;for(const l of this.leitungen.values()) try{l.c.close()}catch{}this.leitungen.clear();try{this.peer?.destroy()}catch{}this.peer=null}
  stop(){clearInterval(this.takt);this.ruhe();this.code=this.treff=null;this.rufe.lage()}
  wach(){if(this.treff&&(!this.peer||this.peer.destroyed||[...this.leitungen.values()].some(l=>Date.now()-l.seit>9000)||!this.leitungen.size&&!this.peer.open)) this.oeffne('halter')}
  nochmal(rolle,ms=1500){clearTimeout(this.uhr);if(this.treff) this.uhr=setTimeout(()=>this.oeffne(rolle),ms+Math.random()*1500)}
  async oeffne(rolle){
    this.ruhe();const g=this.gen,ok=()=>g===this.gen;this.rolle=rolle;this.versuch=Date.now();
    try{await ladePeer()}catch{if(ok()) this.nochmal('halter',8000);return}
    if(!ok()) return;const o=window.PEER_OPT||{},p=this.peer=rolle==='halter'?new Peer(this.treff,o):new Peer(o);
    p.on('open',()=>{if(!ok()) return;if(rolle==='gast') this.leitung(p.connect(this.treff,{reliable:true,serialization:'binary'}),ok);this.rufe.lage()});
    p.on('connection',c=>{if(ok()) this.leitung(c,ok)});
    p.on('disconnected',()=>{if(ok()&&!p.destroyed) setTimeout(()=>{if(ok()&&p.disconnected&&!p.destroyed) try{p.reconnect()}catch{}},2500)});
    p.on('error',e=>{if(!ok()) return;
      if(e.type==='unavailable-id') return this.nochmal('gast',200); // Treffpunkt ist besetzt: dort anklopfen
      if(e.type==='peer-unavailable') return this.nochmal('halter',500);
      if(!this.namen.length) this.nochmal('halter',4000)});
    this.rufe.lage();
  }
  leitung(c,ok){
    const l={c,da:false,name:'Gerät',seit:Date.now(),rein:Promise.resolve(),raus:Promise.resolve()};
    c.on('open',()=>{if(!ok()) return c.close();this.leitungen.set(c.connectionId,l);this.sende(l,{t:'hallo',name:ich,id:this.ich,ordner:this.rufe.ordner(),l:this.rufe.liste()})});
    c.on('data',d=>{l.rein=l.rein.then(async()=>{if(!ok()) return;let m;
      try{const b=new Uint8Array(d.buffer?d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength):d);m=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},this.schluessel,b.slice(12))))}catch{return c.close()} // falscher Schlüssel
      l.seit=Date.now();await this.nimm(l,m)}).catch(e=>console.warn('Abgleich',e))});
    const weg=()=>{if(!ok()||!this.leitungen.delete(c.connectionId)) return;this.rufe.lage();this.sagGeraete();if(this.rolle==='gast') this.nochmal('halter',300)};c.on('close',weg);c.on('error',weg);
  }
  sende(l,m){l.raus=l.raus.then(async()=>{const iv=crypto.getRandomValues(new Uint8Array(12)),d=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},this.schluessel,new TextEncoder().encode(JSON.stringify(m)))),b=new Uint8Array(12+d.length);b.set(iv);b.set(d,12);if(l.c.open) l.c.send(b)}).catch(e=>console.warn('Abgleich',e));return l.raus}
  alle(m,ausser){for(const l of this.leitungen.values()) if(l!==ausser&&l.da) this.sende(l,m)}
  async nimm(l,m){
    if(m.t==='hallo'||m.t==='liste'){
      if(m.t==='hallo'){l.da=true;l.name=String(m.name||'Gerät').slice(0,20);l.id=typeof m.id==='string'?m.id.slice(0,20):null;if(Array.isArray(m.ordner)) this.rufe.ordnerDa(m.ordner.filter(o=>typeof o==='string').slice(0,60));this.rufe.lage();this.sagGeraete()}
      const neuer=this.rufe.neuerAls(new Map(m.l));for(let i=0;i<neuer.length;i+=40) await this.sende(l,{t:'fotos',l:neuer.slice(i,i+40)});
    }
    if(m.t==='hallo') this.sende(l,{t:'ordnung',o:this.rufe.ordnung()});
    if(!l.da) return;
    if(m.t==='datei'){if(m.an===this.ich) await this.rufe.datei(m.abs,m);else if(this.rolle==='halter') this.an(m.an,m);return}
    if(m.t==='geraete'&&Array.isArray(m.l)) this.andere=m.l.filter(x=>typeof x?.id==='string').map(x=>({id:x.id,name:String(x.name).slice(0,20)}));
    if(m.t==='ordner'&&Array.isArray(m.l)){this.rufe.ordnerDa(m.l.filter(o=>typeof o==='string').slice(0,60));if(this.rolle==='halter') this.alle(m,l)}
    if(m.t==='frage') this.sende(l,{t:'liste',l:this.rufe.liste()});
    if(m.t==='fotos'){const neu=await this.rufe.uebernimm(m.l);if(neu.length) this.alle({t:'fotos',l:neu},l)}
    if(m.t==='ordnung'&&this.rufe.ordnungDa(m.o)) this.alle(m,l);
    if(m.t==='will') for(const [s,k] of m.l){if(s!=='ebenen'&&s!=='bilder') continue;const d=await this.rufe.bild(s,k);if(d) await this.sende(l,{t:'bild',s,k,d});else if(!m.weiter) this.alle({...m,l:[[s,k]],weiter:1},l)}
    if(m.t==='bild'&&(m.s==='ebenen'||m.s==='bilder')&&await this.rufe.bildDa(m.s,m.k,m.d)) this.alle(m,l);
  }
  fotos(l){this.nas?.stoss();this.alle({t:'fotos',l})}
  ordnung(o){this.nas?.stoss();this.alle({t:'ordnung',o})}
  will(l){this.nas?.will(l);this.alle({t:'will',l})}
  neuVergleichen(){this.nas?.stoss();for(const l of this.leitungen.values()) if(l.da) {this.sende(l,{t:'liste',l:this.rufe.liste()});this.sende(l,{t:'frage'})}}
  puls(){
    for(const [k,l] of this.leitungen){if(Date.now()-l.seit>14000){this.leitungen.delete(k);try{l.c.close()}catch{}this.rufe.lage();if(this.rolle==='gast') this.nochmal('halter',100)}else this.sende(l,{t:'ping'})}
    if(!this.leitungen.size&&Date.now()-this.versuch>15000&&(this.rolle==='gast'||!this.peer?.open)) this.oeffne('halter');
  }
}

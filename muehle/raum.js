// Ein Gastgeber, mehrere Gäste, direkt verbunden (WebRTC über PeerJS). Der Gastgeber führt das Spiel.
// Bricht eine Verbindung ab, baut das Gerät sie von selbst neu auf.
const Raum=(()=>{
  let A=null,peer=null,conn=null,seen=0,known=false,gen=0,timer=null,tick=null,tried=0;
  const gaeste=new Map(); // id -> {c,seen}
  const neuerCode=()=>String(crypto.getRandomValues(new Uint32Array(1))[0]%90000+10000);
  const pid=()=>'spiele-moschlag-'+A.spiel+'-'+A.code;
  const live=()=>!!(conn&&conn.open);
  const sag=(c,d)=>{if(c&&c.open)try{c.send(d)}catch{}};
  const zu=c=>{if(c)try{c.close()}catch{}};
  function again(ms=2500){clearTimeout(timer);timer=setTimeout(open,ms)}
  function open(){
    clearTimeout(timer); const g=++gen,ok=()=>g===gen&&!!A,host=A.role==='host';
    zu(conn);conn=null; for(const x of gaeste.values())zu(x.c); gaeste.clear();
    if(peer)try{peer.destroy()}catch{}
    const opt=window.PEER_OPT||{},p=peer=host?new Peer(pid(),opt):new Peer(opt); tried=Date.now();
    p.on('open',()=>{if(!ok())return;
      if(host){known=true;A.on.status('bereit',A.code)} else if(!live()) verbinde(p,ok)});
    p.on('connection',c=>{if(!ok()||!host)return;
      let id=null;
      c.on('data',d=>{if(!ok()||!d||typeof d!=='object')return;
        if(d.t==='hallo'){
          if(typeof d.id!=='string'||!/^[a-z0-9]{8,20}$/.test(d.id)||(id&&id!==d.id)) return;
          const alt=gaeste.get(d.id);
          if(!A.on.join(d.id,String(d.name||'').trim().slice(0,14)||'Gast')){sag(c,{t:'voll'});setTimeout(()=>zu(c),800);return}
          id=d.id; gaeste.set(id,{c,seen:Date.now()}); if(alt&&alt.c!==c) zu(alt.c);
          A.on.da(); return;
        }
        const x=gaeste.get(id); if(!x||x.c!==c) return;
        x.seen=Date.now();
        if(d.t==='tschuess'){gaeste.delete(id);A.on.weg(id);A.on.da()}
        else if(d.t==='zug') A.on.zug(id,d.m)});
      const lost=()=>{const x=gaeste.get(id); if(ok()&&x&&x.c===c){gaeste.delete(id);A.on.da()}};
      c.on('close',lost);c.on('error',lost)});
    p.on('disconnected',()=>{if(ok()&&host&&!p.destroyed)setTimeout(()=>{if(ok()&&!p.destroyed&&p.disconnected)try{p.reconnect()}catch{again()}},2000)});
    p.on('error',e=>{if(!ok())return;
      if(e.type==='unavailable-id'&&!known){A.code=neuerCode();return open()}
      if(e.type==='peer-unavailable'&&!known){const f=A.on.fehler;stop();return f('Unter diesem Code wartet gerade kein Spiel. Prüfe die Ziffern und ob ihr beide dasselbe Spiel ausgewählt habt.')}
      if(host?gaeste.size:live()) return;
      A.on.status('suche',A.code);again()});
  }
  function verbinde(p,ok){
    const c=p.connect(pid(),{reliable:true,serialization:'json'});
    c.on('open',()=>{if(!ok())return zu(c); if(conn&&conn!==c)zu(conn); conn=c;seen=Date.now();sag(c,{t:'hallo',id:A.ich.id,name:A.ich.name})});
    c.on('data',d=>{if(!ok()||!d||typeof d!=='object'||conn!==c)return; seen=Date.now();
      if(d.t==='voll'){const f=A.on.fehler;stop();return f('Hier sind schon alle Plätze besetzt oder das Spiel läuft bereits.')}
      if(d.t==='ende'){const f=A.on.ende;stop();return f()}
      if(d.t==='stand'){known=true;A.on.status('da',A.code);A.on.stand(d.s)}});
    const lost=()=>{if(!ok()||conn!==c)return;conn=null;A.on.status('suche',A.code);again(1200)};
    c.on('close',lost);c.on('error',lost);
  }
  function beat(){
    if(!A) return; const now=Date.now();
    if(A.role==='host'){
      let weg=false; for(const [id,x] of gaeste){if(now-x.seen>11000){gaeste.delete(id);zu(x.c);weg=true}else sag(x.c,{t:'ping'})}
      if(weg) A.on.da();
      if(peer&&(peer.destroyed||(!peer.open&&!peer.disconnected&&now-tried>14000))) open();
    }else if(live()){if(now-seen>11000){zu(conn);conn=null;A.on.status('suche',A.code);again(200)}else sag(conn,{t:'ping'})}
    else if(now-tried>14000){A.on.status('suche',A.code);open()}
  }
  function start(o){stop();A={...o,code:o.code||neuerCode()};known=!!o.resume;A.on.status('verbinde',A.code);open();tick=setInterval(beat,3000)}
  function stop(bye){
    if(!A) return;
    if(bye){if(A.role==='host')for(const x of gaeste.values())sag(x.c,{t:'ende'});else sag(conn,{t:'tschuess'})}
    const p=peer;A=null;gen++;clearTimeout(timer);clearInterval(tick);conn=null;peer=null;gaeste.clear();
    if(p)setTimeout(()=>{try{p.destroy()}catch{}},bye?500:0);
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)beat()});
  return {start,stop,ist:id=>gaeste.has(id),an:(id,s)=>{const x=gaeste.get(id);if(x)sag(x.c,{t:'stand',s})},zug:m=>sag(conn,{t:'zug',m}),live};
})();

// Direkte Verbindung zweier Geräte (WebRTC). Der PeerJS-Vermittler bringt sie nur zusammen.
// Bricht sie ab (Bildschirm gesperrt, App gewechselt), wird sie von selbst neu aufgebaut.
const Netz=(()=>{
  const PRE='muehle-moschlag-';
  let role=null,code=null,cb=null,peer=null,conn=null,seen=0,known=false,gen=0,timer=null,tick=null,tried=0;
  const newCode=()=>String(crypto.getRandomValues(new Uint32Array(1))[0]%90000+10000);
  const live=()=>!!(conn&&conn.open);
  function drop(){const c=conn; conn=null; if(c)try{c.close()}catch{}}
  function again(ms=2500){clearTimeout(timer); timer=setTimeout(open,ms)}
  function open(){
    clearTimeout(timer); const g=++gen; drop();
    if(peer)try{peer.destroy()}catch{}
    const opt=window.PEER_OPT||{};
    const p=peer=role==='host'?new Peer(PRE+code,opt):new Peer(opt);
    const ok=()=>g===gen;
    tried=Date.now();
    p.on('open',()=>{if(!ok())return;
      if(role==='host'){known=true; if(!live())cb.status('warte',code)}
      else if(!live()) attach(p.connect(PRE+code,{reliable:true,serialization:'json'}),ok)});
    p.on('connection',c=>{if(!ok())return;
      if(live()&&Date.now()-seen<7000){c.on('open',()=>{c.send({t:'voll'});setTimeout(()=>c.close(),800)});return}
      attach(c,ok)});
    p.on('disconnected',()=>{ // nur der Vermittler ist weg, das Spiel läuft weiter
      if(ok()&&role==='host'&&!p.destroyed) setTimeout(()=>{if(ok()&&!p.destroyed&&p.disconnected)try{p.reconnect()}catch{again()}},2000)});
    p.on('error',e=>{if(!ok())return;
      if(e.type==='unavailable-id'&&!known){code=newCode();return open()}
      if(e.type==='peer-unavailable'&&!known){stop();return cb.fail('Unter diesem Code wartet gerade kein Spiel. Prüfe die Ziffern und ob das andere Gerät noch „Spiel eröffnen“ zeigt.')}
      if(live()) return;
      cb.status('suche',code); again()});
  }
  function attach(c,ok){
    c.on('open',()=>{if(!ok())return c.close();
      if(conn&&conn!==c) drop();
      conn=c; seen=Date.now(); if(role==='host') known=true; cb.status('da',code); cb.hello()});
    c.on('data',d=>{if(!ok()||!d||typeof d!=='object')return;
      if(d.t==='voll'){stop();return cb.fail('An diesem Spiel nehmen schon zwei Geräte teil.')}
      if(conn!==c) return;
      seen=Date.now();
      if(d.t==='tschuess'){stop();return cb.left()}
      if(d.t==='stand'){known=true; cb.state(d.s)}});
    const lost=()=>{if(!ok()||conn!==c)return; conn=null; again2()};
    c.on('close',lost); c.on('error',lost);
  }
  function again2(){cb.status('suche',code); if(role==='gast'||!peer||peer.destroyed) again(1200)}
  function beat(){
    if(!role) return;
    if(live()){
      if(Date.now()-seen>11000){drop();again2()} else try{conn.send({t:'ping'})}catch{}
    }else if(role==='gast'&&Date.now()-tried>14000){cb.status('suche',code);open()}
    else if(role==='host'&&peer&&(peer.destroyed||(!peer.open&&Date.now()-tried>14000))) open();
  }
  function start(r,c,resume,callbacks){
    stop(); role=r; code=c||newCode(); known=!!resume; cb=callbacks;
    cb.status('verbinde',code); open(); tick=setInterval(beat,3000);
  }
  function stop(bye){
    if(bye&&live()) try{conn.send({t:'tschuess'})}catch{}
    const p=peer; role=null; gen++; clearTimeout(timer); clearInterval(tick); conn=null; peer=null;
    if(p) setTimeout(()=>{try{p.destroy()}catch{}},bye?400:0);
  }
  const send=s=>{if(live())try{conn.send({t:'stand',s})}catch{}};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)beat()});
  return {start,stop,send,live};
})();

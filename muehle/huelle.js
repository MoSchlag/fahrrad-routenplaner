// Gemeinsame Hülle für Spiele mit mehreren Leuten: Startseite, Einladung, Mitspielen, Wiederverbinden.
// Spiel: {id,titel,max,start(ui),optionen(ui),neu(R),sicht(R,pid),zug(R,pid,m),takt(R),bild(V,ui),regeln}
const h=(tag,attr={},...kids)=>{
  const e=document.createElement(tag);
  for(const k in attr){const v=attr[k]; if(k==='on')for(const x in v)e.addEventListener(x,v[x]); else if(k==='class')e.className=v; else if(v===true)e.setAttribute(k,''); else if(v!==false&&v!=null)e.setAttribute(k,v)}
  e.append(...kids.flat().filter(x=>x!=null&&x!==false)); return e;
};
const knopf=(t,f,cls,attr)=>h('button',{type:'button',class:cls||'',...attr,on:{click:f}},...[].concat(t));
const Merk={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}},weg(k){try{localStorage.removeItem(k)}catch{}}};
function Huelle(S){
  const app=document.getElementById('app'),KEY='spiele-'+S.id;
  let ich=Merk.get('spiele-ich'); if(typeof ich!=='string'||!/^[a-z0-9]{8,20}$/.test(ich)){ich=Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>'abcdefghijklmnopqrstuvwxyz0123456789'[x%36]).join('');Merk.set('spiele-ich',ich)}
  let rolle='',R=null,V=null,link='',code='',uhr=null,wach=null,ort='';
  const name=()=>Merk.get('spiele-name','');
  const zeig=(o,...k)=>{ort=o;app.replaceChildren(h('main',{class:'page'},...k));scrollTo(0,0)};
  const meld=(t,p='',ja='In Ordnung',f,nein='Zurück zum Spiel')=>{const d=h('dialog',{},h('h2',{},t),p&&h('p',{},p),knopf(ja,()=>{d.close();f&&f()},'go'),f&&knopf(nein,()=>d.close()));d.addEventListener('close',()=>d.remove());document.body.append(d);d.showModal()};
  const regeln=()=>{const d=h('dialog',{},...S.regeln.flatMap(([a,b])=>[h('h2',{},a),h('p',{},b)]),knopf('Schließen',()=>d.close()));d.addEventListener('close',()=>d.remove());document.body.append(d);d.showModal()};
  async function wachbleiben(){try{if(rolle&&!document.hidden&&navigator.wakeLock&&!wach){wach=await navigator.wakeLock.request('screen');wach.addEventListener('release',()=>wach=null)}}catch{}}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)wachbleiben()});
  const sichern=()=>{if(rolle)Merk.set(KEY,{rolle,code,R:rolle==='gast'?null:R})};
  function schluss(){clearInterval(uhr);uhr=null;rolle='';R=V=null;link='';if(wach)try{wach.release()}catch{}}
  function verlassen(){Raum.stop(true);Merk.weg(KEY);schluss();start()}
  const ui={ich,h,knopf,regeln,meld,app,Merk,
    get rolle(){return rolle},get link(){return link},get R(){return R},
    zug(m){if(!rolle)return; if(rolle==='gast')Raum.zug(m); else{S.zug(R,ich,m);sync()}},
    allein(o){rolle='lokal';R={o,leute:[{id:ich,name:name()||'Du'}],an:true};S.neu(R);lauf();sync()},
    raus(){rolle==='lokal'?(sichern(),schluss(),start()):meld('Spiel verlassen?',rolle==='host'?'Das Spiel endet dann für alle.':'Die anderen können ohne dich weiterspielen.','Verlassen',verlassen)},
    ende(){verlassen()},sync,neu(){if(V)bild()}};
  function lauf(){clearInterval(uhr);uhr=setInterval(()=>{if(rolle!=='gast'&&R&&R.an&&S.takt&&S.takt(R,id=>id===ich||rolle==='lokal'||Raum.ist(id)))sync()},500);wachbleiben()}
  const sicht=id=>({an:R.an,o:R.o,leute:R.leute.map(p=>({id:p.id,name:p.name,da:p.id===ich||rolle==='lokal'||Raum.ist(p.id)})),host:ich,...(R.an?S.sicht(R,id):{})});
  function sync(){ // der Gastgeber verteilt an jeden nur dessen eigene Sicht
    if(!R) return; sichern();
    if(rolle==='host') for(const p of R.leute) if(p.id!==ich) Raum.an(p.id,sicht(p.id));
    V=sicht(ich); bild();
  }
  function bild(){
    if(V.an){if(ort!=='spiel'){ort='spiel';app.replaceChildren();scrollTo(0,0)}S.bild(V,ui)} else warte();
  }
  // ---------- Startseite ----------
  function start(){
    if(location.hash)history.replaceState(null,'',location.pathname+location.search);
    const g=Merk.get(KEY),alt=g&&(g.rolle==='gast'||g.R);
    const n=h('input',{id:'name',maxlength:14,autocomplete:'off',autocapitalize:'words',value:name(),on:{input(){Merk.set('spiele-name',n.value.trim())}}});
    const mitName=f=>()=>{if(!n.value.trim()){n.focus();n.placeholder='Bitte zuerst deinen Namen';return}f()};
    zeig('start',h('section',{},h('a',{href:'./',style:'color:var(--mute)'},'‹ Alle Spiele'),h('h1',{},S.titel)),
      alt&&knopf('Angefangenes Spiel fortsetzen',()=>weiter(g),'go'),
      h('section',{},h('h2',{},h('label',{for:'name'},'Dein Name')),n),
      h('section',{},h('h2',{},'Zusammen, jeder an seinem Gerät'),h('div',{class:'row'},
        knopf(['Spiel eröffnen',h('br'),h('small',{},'mit QR-Code')],mitName(eroeffnen)),knopf(['Mitspielen',h('br'),h('small',{},'Code eingeben')],mitName(()=>mit())))),
      ...S.start(ui),
      knopf('Spielregeln',regeln,'link'));
  }
  function weiter(g){
    if(g.rolle==='gast') return beitreten(g.code,true);
    rolle=g.rolle;R=g.R;code=g.code; if(rolle==='host')raum(true); lauf();sync();
  }
  // ---------- Gastgeber ----------
  function eroeffnen(){rolle='host';code='';R={o:{},leute:[{id:ich,name:name()}],an:false};raum(false);lauf();V=sicht(ich);warte()}
  function raum(resume){
    Raum.start({spiel:S.id,role:'host',code:resume?code:null,resume,on:{
      status(st,c){link=st;code=c;sichern();if(R){V=sicht(ich);bild()}},
      join(id,nm){const p=R.leute.find(p=>p.id===id); if(p){p.name=nm;return true}
        if(R.leute.length>=S.max||(R.an&&!S.spaeter)) return false;
        while(R.leute.some(p=>p.name===nm)) nm=nm.slice(0,12)+' 2'.slice(0,2); // gleiche Namen unterscheiden
        R.leute.push({id,name:nm}); if(R.an)S.dazu(R,id); return true},
      da(){if(R)sync()},
      weg(id){if(!R)return; if(!R.an)R.leute=R.leute.filter(p=>p.id!==id); else if(S.geht)S.geht(R,id)},
      zug(id,m){if(R&&R.an&&m&&typeof m==='object'){S.zug(R,id,m);sync()}},
      fehler(t){schluss();start();meld(t)}}});
  }
  const adresse=()=>location.origin+location.pathname+'#'+code;
  function qr(){const q=qrcode(0,'M');q.addData(adresse());q.make();const i=new Image(240,240);i.alt='QR-Code mit der Einladung';i.src=q.createDataURL(8,0);return i}
  const leute=()=>h('ul',{class:'leute'},V.leute.map(p=>h('li',{},h('b',{},p.name+(p.id===ich?' (du)':'')),h('span',{class:'mute'},p.da?'ist da':'Verbindung weg'))));
  function warte(){
    if(rolle==='gast') return zeig('warte',h('section',{},h('h1',{},S.titel),h('h2',{},'Du bist dabei!'),h('p',{},'Gleich geht es los. Gestartet wird am Gerät, das eröffnet hat.')),leute(),knopf('Abbrechen',verlassen,'link'));
    const y=scrollY,frisch=ort!=='warte';
    zeig('warte',h('section',{},h('h2',{},S.titel),h('p',{},'Haltet die Kamera der anderen Geräte auf dieses Bild und tippt dort auf den Link.'),
        h('div',{class:'qr'},link==='bereit'?qr():link==='suche'?'Keine Verbindung zum Internet. Neuer Versuch läuft …':'QR-Code kommt gleich …')),
      h('section',{},h('p',{},'Oder dort „Mitspielen“ wählen und diesen Code eingeben:'),h('div',{class:'code',id:'code'},link==='bereit'?code:'·····'),knopf('Einladung schicken',teilen)),
      h('section',{},h('h2',{},`Dabei (${R.leute.length} von höchstens ${S.max})`),leute()),
      ...S.optionen(R,ui),
      h('section',{},knopf(R.leute.length<2&&!S.reicht(R)?'Warte auf Mitspieler …':'Los geht’s',()=>{S.neu(R);R.an=true;sync()},'go',{id:'los',disabled:R.leute.length<2&&!S.reicht(R)}),knopf('Abbrechen',verlassen,'link')));
    if(!frisch) scrollTo(0,y);
  }
  async function teilen(){if(link!=='bereit')return;const d={title:S.titel,text:`Spiel mit uns ${S.titel}! Code: ${code}`,url:adresse()};
    try{if(navigator.share)await navigator.share(d);else{await navigator.clipboard.writeText(d.url);meld('Einladung kopiert')}}catch{}}
  // ---------- Gast ----------
  function mit(vor='',fehler=''){
    const n=h('input',{id:'name2',maxlength:14,autocomplete:'off',autocapitalize:'words',value:name()}),c=h('input',{id:'jcode',class:'ziffern',inputmode:'numeric',autocomplete:'off',maxlength:5,value:vor});
    const e=h('p',{class:'err',role:'alert',hidden:!fehler},fehler),los=ev=>{ev.preventDefault();const z=c.value.replace(/\D/g,''),nm=n.value.trim();
      if(!nm||z.length!==5){e.hidden=false;e.textContent=nm?'Der Code hat fünf Ziffern.':'Wie heißt du?';(nm?c:n).focus();return}
      Merk.set('spiele-name',nm);beitreten(z,false)};
    zeig('mit',h('h1',{},S.titel),h('form',{style:'display:grid;gap:22px',on:{submit:los}},
      h('section',{},h('h2',{},h('label',{for:'name2'},'Dein Name')),n),
      h('section',{},h('h2',{},h('label',{for:'jcode'},'Code vom anderen Gerät')),c,h('p',{class:'mute'},'Die fünf Ziffern stehen auf dem Gerät, das „Spiel eröffnen“ angetippt hat.')),
      e,h('button',{class:'go',id:'jgo'},'Mitspielen')),knopf('Abbrechen',start,'link'));
    (n.value?c:n).focus();
  }
  function beitreten(c,resume){
    rolle='gast';code=c;V=null;link='verbinde';lauf();
    const suche=()=>zeig('suche',h('section',{},h('h1',{},S.titel),h('h2',{},'Verbindung wird aufgebaut …'),h('p',{class:'mute'},'Das andere Gerät muss das Spiel geöffnet haben.')),knopf('Abbrechen',verlassen,'link'));
    suche();
    Raum.start({spiel:S.id,role:'gast',code:c,resume,ich:{id:ich,name:name()||'Gast'},on:{
      status(st){link=st;if(V&&st!=='da')bild()},
      stand(s){if(!s||!Array.isArray(s.leute))return;V=s;sichern();bild()},
      ende(){Merk.weg(KEY);schluss();start();meld('Das Spiel wurde beendet.')},
      fehler(t){Merk.weg(KEY);schluss();mit(c,t)}}});
  }
  function vomLink(){
    const c=(location.hash.match(/^#(\d{5})$/)||[])[1]; if(!c)return false;
    history.replaceState(null,'',location.pathname+location.search);
    if(rolle){if(code===c)return true;Raum.stop(true);schluss()}
    const g=Merk.get(KEY);
    if(name())beitreten(c,!!(g&&g.rolle==='gast'&&g.code===c)); else mit(c);
    return true;
  }
  addEventListener('hashchange',vomLink); if(!vomLink())start();
  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js',{scope:'./'}).catch(()=>{});
  return ui;
}

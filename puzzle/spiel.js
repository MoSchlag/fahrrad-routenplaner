// Der Puzzletisch: zeichnen, ziehen, einrasten
'use strict';
const Spiel=(()=>{
const $=id=>document.getElementById(id);
const tisch=$('tisch'),hand=$('hand'),kasten=$('kasten'),kc=$('kastenbild'),feld=$('spiel');
const dpr=()=>Math.min(2,devicePixelRatio||1), ruhig=matchMedia('(prefers-reduced-motion: reduce)');
const FEST=-2,TISCH=-1;                         // Lage eines Teils, sonst 0–2: Fach im Kasten
let p,S,bild,brett,halb,z=1,cx=0,cy=0,B=1,H=1,gruppen=[],lage,dreh,folge,fach=0,nurRand=false;
let zug=null,blitz=null,cache=new Map(),punkte=0,offen=false,spaeter,uhr=0,ton,melder={};

// ---------- Bildchen-Zwischenspeicher ----------
const VORRAT=Foto.HANDY?9e6:22e6;
function bildchen(i,s,r,schatten){
  const st=Math.min(12,Math.max(-15,Math.ceil(Math.log2(Math.min(s,1.6))*3))),k=i+'|'+st+'|'+r+'|'+schatten;
  let c=cache.get(k);
  if(c){cache.delete(k);cache.set(k,c);return c}
  c=S.bildchen(bild,i,2**(st/3),r,schatten); c.s=2**(st/3); cache.set(k,c); punkte+=c.width*c.height;
  return c;
}
function aufraeumen(){                          // erst nach dem Zeichnen, sonst fehlt gerade Gebrauchtes
  for(const [k,c] of cache){if(punkte<=VORRAT) break; punkte-=c.width*c.height; Foto.frei(c); cache.delete(k)}
}
function leeren(){for(const c of cache.values()) Foto.frei(c); cache.clear(); punkte=0}

// ---------- Rechnen ----------
const um=(r,x,y)=>r===0?[x,y]:r===1?[-y,x]:r===2?[-x,-y]:[y,-x];
const weltort=(g,i)=>{const [x,y]=um(g.r,...S.mitte(i));return [x+g.x,y+g.y]};
const kasse=()=>kasten.getBoundingClientRect();
function im(r,e){return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom}
let ox=0,oy=0;                                  // linke obere Ecke des Tischs im Fenster
const welt=(X,Y)=>[(X-ox)/z+cx,(Y-oy)/z+cy];

// ---------- Zeichnen ----------
let angemeldet=0;
function neu(){if(!angemeldet&&offen) angemeldet=requestAnimationFrame(()=>{angemeldet=0;if(offen) zeichne()})}
function teilZeichnen(g,i,mx,my,s,r,schatten){
  const c=bildchen(i,s,r,schatten),f=s/c.s,w=c.width*f,h=c.height*f;
  g.drawImage(c,mx-w/2,my-h/2,w,h);
}
function gruppeZeichnen(c,g,s,vx,vy,W,Hh){
  const R=S.m*s*1.1,da=[];
  for(const i of g.teile){const [x,y]=weltort(g,i),X=(x-vx)*s,Y=(y-vy)*s; if(X>-R&&Y>-R&&X<W+R&&Y<Hh+R) da.push([i,X,Y])}
  for(const [i,X,Y] of da) teilZeichnen(c,i,X,Y,s,g.r,1);
  if(g.teile.length>1) for(const [i,X,Y] of da) teilZeichnen(c,i,X,Y,s,g.r,0);
}
function zeichne(){
  const d=dpr(),g=Foto.stift(tisch),s=z*d;
  g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,tisch.width,tisch.height);
  const X=-cx*s,Y=-cy*s,W=p.w*s,Hh=p.h*s,rd=8*d;
  g.save(); g.shadowColor='rgba(0,0,0,.45)'; g.shadowBlur=24*d; g.fillStyle='#8a7458'; g.fillRect(X-rd,Y-rd,W+2*rd,Hh+2*rd); g.restore();
  g.fillStyle='#273832'; g.fillRect(X,Y,W,Hh);
  const q=s<.5?halb:brett;
  if(p.blass){g.globalAlpha=.2; g.drawImage(bild,X,Y,W,Hh); g.globalAlpha=1}
  g.drawImage(q,X,Y,W,Hh);
  if(blitz){
    const a=1-(performance.now()-blitz.t)/350;
    if(a>0){g.save(); g.setTransform(s,0,0,s,X,Y); g.fillStyle=`rgba(255,255,255,${a*.45})`; for(const i of blitz.teile) g.fill(S.pfad(i)); g.restore(); neu()} else blitz=null;
  }
  for(const t of gruppen) if(!zug||zug.g!==t) gruppeZeichnen(g,t,s,cx,cy,tisch.width,tisch.height);
  const v=$('vorlagerahmen').style,f=(a,b)=>Math.max(0,Math.min(1,a/b))*100;
  const l=f(cx,p.w),o=f(cy,p.h);
  v.left=l+'%'; v.top=o+'%'; v.width=f(cx+B/z,p.w)-l+'%'; v.height=f(cy+H/z,p.h)-o+'%';
  v.opacity=B/z<p.w*.95||H/z<p.h*.95?1:0;
  if(!zug) aufraeumen();
}
function handZeichnen(){
  const g=Foto.stift(hand),d=dpr(); g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,hand.width,hand.height);
  if(zug) gruppeZeichnen(g,zug.g,z*d,cx-ox/z,cy-oy/z,hand.width,hand.height);
}

// ---------- Kasten mit losen Teilen ----------
let K={quer:false,slot:78,reihen:3,s:1};        // quer: Kasten liegt unten und läuft seitwärts
const imKasten=()=>folge.filter(i=>lage[i]===fach&&(!nurRand||S.rand(i)));
function kastenMasse(){
  const w=kasten.clientWidth,h=kasten.clientHeight; if(!w||!h) return;
  K.quer=getComputedStyle(kasten).overflowX!=='hidden';
  const laenge=K.quer?h:w,wunsch=Foto.HANDY?88:74;
  K.reihen=Math.max(1,Math.floor(laenge/wunsch)); K.slot=laenge/K.reihen;
  K.s=K.slot/(Math.max(S.cw,S.ch)+S.m*.62);
  const d=dpr(); kc.width=w*d; kc.height=h*d; kc.style.width=w+'px'; kc.style.height=h+'px';
}
let kAn=0;
function kastenNeu(){if(!kAn&&offen) kAn=requestAnimationFrame(()=>{kAn=0;if(offen) kastenZeichnen()})}
function kastenZeichnen(){
  const l=imKasten(),n=Math.ceil(l.length/K.reihen)*K.slot,d=dpr(),g=Foto.stift(kc);
  const len=$('kastenlaenge').style; len.width=K.quer?n+'px':'1px'; len.height=K.quer?'1px':n+'px';
  const ab=K.quer?kasten.scrollLeft:kasten.scrollTop,sicht=K.quer?kasten.clientWidth:kasten.clientHeight;
  g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,kc.width,kc.height);
  for(let k=Math.max(0,Math.floor(ab/K.slot)*K.reihen);k<l.length;k++){
    const a=(Math.floor(k/K.reihen)+.5)*K.slot-ab,b=(k%K.reihen+.5)*K.slot;
    if(a>sicht+K.slot) break;
    if(zug&&zug.teil===l[k]) continue;
    teilZeichnen(g,l[k],(K.quer?a:b)*d,(K.quer?b:a)*d,K.s*d,dreh[l[k]],1);
  }
  $('leer').hidden=l.length>0;
  $('leer').textContent=nurRand&&folge.some(i=>lage[i]===fach)?'Keine Randteile mehr in diesem Fach.':fach?'Zieh Teile hierher oder auf den Knopf „Fach '+fach+'“, um sie zu sammeln.':'Keine losen Teile mehr im Kasten.';
  if(!zug) aufraeumen();
}
function platz(e){                              // Nummer des Platzes unter dem Finger
  const r=kasse(),x=e.clientX-r.left+(K.quer?kasten.scrollLeft:0),y=e.clientY-r.top+(K.quer?0:kasten.scrollTop);
  const a=Math.floor((K.quer?x:y)/K.slot),b=Math.floor((K.quer?y:x)/K.slot);
  return a*K.reihen+Math.min(K.reihen-1,Math.max(0,b));
}
function zaehlen(){
  const n=[0,0,0]; let f=0;
  for(const l of lage) l>=0?n[l]++:l===FEST&&f++;
  document.querySelectorAll('#faecher button').forEach((b,k)=>{b.querySelector('small').textContent=n[k];b.setAttribute('aria-pressed',k===fach)});
  $('stand').textContent=innerWidth<600?`${f}/${p.teile}`:`${f} von ${p.teile} gelegt`;
  return f;
}

// ---------- Ansicht ----------
function masse(){
  const r=$('flaeche').getBoundingClientRect(),d=dpr(); B=r.width;H=r.height;ox=r.left;oy=r.top;
  tisch.width=B*d; tisch.height=H*d; hand.width=innerWidth*d; hand.height=innerHeight*d;
  kastenMasse();
}
const passend=()=>Math.min((B-32)/p.w,(H-32)/p.h);
function ganz(){z=passend(); cx=p.w/2-B/2/z; cy=p.h/2-H/2/z; neu()}
// Passt das Puzzle in eine Richtung ganz auf den Tisch, liegt es dort fest in der Mitte
function grenzen(){
  const f=(c,sicht,l)=>sicht>=l*.999?(l-sicht)/2:Math.max(-14/z,Math.min(l+14/z-sicht,c));
  cx=f(cx,B/z,p.w); cy=f(cy,H/z,p.h);
}
function zoom(f,X=ox+B/2,Y=oy+H/2){
  const [a,b]=welt(X,Y); z=Math.max(passend()*.6,Math.min(Math.max(1.5,passend()*2),z*f));
  cx=a-(X-ox)/z; cy=b-(Y-oy)/z; grenzen(); neu();
}

// ---------- Ziehen ----------
function treffer(X,Y,finger){
  const g=tisch.getContext('2d'),proben=[[0,0]];
  if(finger) for(let a=0;a<8;a++) proben.push([Math.cos(a*.785)*13,Math.sin(a*.785)*13]);
  g.save(); g.setTransform(1,0,0,1,0,0);
  try{
    for(const [dx,dy] of proben){
      const [wx,wy]=welt(X+dx,Y+dy);
      for(let k=gruppen.length-1;k>=0;k--){
        const t=gruppen[k],[hx,hy]=um((4-t.r)%4,wx-t.x,wy-t.y);
        for(const i of t.teile){const [mx,my]=S.mitte(i); if(Math.abs(mx-hx)<S.cw&&Math.abs(my-hy)<S.ch&&g.isPointInPath(S.pfad(i),hx,hy)) return [t,i]}
      }
    }
  }finally{g.restore()}
}
function zugStart(e,g,teil,ausKasten){
  const [wx,wy]=welt(e.clientX,e.clientY);
  zug={g,teil:ausKasten?teil:-1,i:teil,id:e.pointerId,dx:g.x-wx,dy:g.y-wy,x:g.x,y:g.y,X:e.clientX,Y:e.clientY};
  if(ausKasten) kastenNeu(); else{gruppen.splice(gruppen.indexOf(g),1);gruppen.push(g)}
  neu(); handZeichnen(); schieben();
}
function zugWeiter(e){
  zug.X=e.clientX; zug.Y=e.clientY; const [wx,wy]=welt(e.clientX,e.clientY);
  zug.g.x=wx+zug.dx; zug.g.y=wy+zug.dy; handZeichnen();
  const k=zielFach(e); kasten.classList.toggle('ziel',k===fach&&im(kasse(),e));
  document.querySelectorAll('#faecher button').forEach((b,n)=>b.classList.toggle('ziel',k===n&&!im(kasse(),e)));
}
function zielFach(e){
  if(im(kasse(),e)) return fach;
  return [...document.querySelectorAll('#faecher button')].findIndex(b=>im(b.getBoundingClientRect(),e));
}
function schieben(){                            // am Rand des Tischs wandert die Ansicht mit
  if(!zug||!offen) return;
  const R=26,X=zug.X-ox,Y=zug.Y-oy,innen=X>R&&Y>R&&X<B-R&&Y<H-R,t=performance.now();
  // erst, wenn das Teil schon im Feld war und dann eine Weile am Rand gehalten wird
  if(innen){zug.innen=true;zug.rand=0} else if(zug.innen&&!zug.rand) zug.rand=t;
  if(z>passend()*1.05&&X>0&&Y>0&&X<B&&Y<H&&zug.rand&&t-zug.rand>600){
    const vx=X<R?X-R:X>B-R?X-B+R:0,vy=Y<R?Y-R:Y>H-R?Y-H+R:0;
    if(vx||vy){const a=cx,b=cy; cx+=vx*.25/z; cy+=vy*.25/z; grenzen(); zug.g.x+=cx-a; zug.g.y+=cy-b; neu(); handZeichnen()}
  }
  requestAnimationFrame(schieben);
}
function zugEnde(e,abbrechen){
  if(!zug) return; const {g,teil,x,y,i}=zug; zug=null;
  kasten.classList.remove('ziel'); document.querySelectorAll('#faecher .ziel').forEach(b=>b.classList.remove('ziel'));
  const k=abbrechen?-1:zielFach(e),aussen=abbrechen||!im($('flaeche').getBoundingClientRect(),e);
  if(k>=0&&g.teile.length===1){
    const [t]=g.teile;
    if(im(kasse(),e)){
      const l=imKasten().filter(a=>a!==t),vor=l[platz(e)];
      folge.splice(folge.indexOf(t),1); if(vor===undefined) folge.push(t); else folge.splice(folge.indexOf(vor),0,t);
    }
    if(teil<0) gruppen.splice(gruppen.indexOf(g),1);
    dreh[t]=g.r; lage[t]=k;
  }else if(aussen){
    if(teil<0){g.x=x;g.y=y; if(k>=0) melder.hinweis('Zusammengesetzte Teile bleiben auf dem Tisch.')}
  }else{
    if(teil>=0){lage[teil]=TISCH;gruppen.push(g)}
    einrasten(g,i);
  }
  handZeichnen(); kastenNeu(); neu(); zaehlen(); merken();
}
function einrasten(g){
  const tol=Math.min(S.m*.42,Math.max(S.m*.2,11/z)); let nah=false,weiter=true;
  const gehoert=new Map(); for(const t of gruppen) for(const i of t.teile) gehoert.set(i,t);
  const amZiel=()=>g.r===0&&Math.abs(g.x)<tol&&Math.abs(g.y)<tol;
  while(weiter&&!amZiel()){
    weiter=false;
    suche: for(const i of g.teile) for(const j of S.nachbarn(i)){
      const t=gehoert.get(j);
      if(t&&t!==g&&t.r===g.r&&Math.abs(t.x-g.x)<tol&&Math.abs(t.y-g.y)<tol){
        if(t.teile.length>=g.teile.length){g.x=t.x;g.y=t.y}
        for(const a of t.teile){g.teile.push(a);gehoert.set(a,g)}
        gruppen.splice(gruppen.indexOf(t),1); nah=weiter=true; break suche;
      }
    }
  }
  if(amZiel()){
    gruppen.splice(gruppen.indexOf(g),1);
    for(const i of g.teile){lage[i]=FEST;dreh[i]=0}
    festlegen(g.teile); nah=true;
  }
  if(!nah) return;
  if(!ruhig.matches&&lage[g.teile[0]]===FEST) blitz={teile:g.teile,t:performance.now()};
  klick(); if(zaehlen()===p.teile) fertig();
}
function festlegen(teile){
  const g=Foto.stift(brett),h=Foto.stift(halb);
  for(const i of teile) S.gesicht(g,bild,i,1,0,false);
  const U=S.m*.4;
  if(teile.length>40){h.clearRect(0,0,halb.width,halb.height);h.drawImage(brett,0,0,halb.width,halb.height)}
  else for(const i of teile){
    const [x,y]=S.mitte(i),f=v=>Math.floor(v/2)*2,a=Math.max(0,f(x-S.cw/2-U)),b=Math.max(0,f(y-S.ch/2-U));
    const w=Math.min(p.w-a,f(S.cw+2*U)+2),k=Math.min(p.h-b,f(S.ch+2*U)+2),fx=halb.width/p.w,fy=halb.height/p.h;
    h.clearRect(a*fx,b*fy,w*fx,k*fy); h.drawImage(brett,a,b,w,k,a*fx,b*fy,w*fx,k*fy);
  }
}
function drehen(g,i){
  const [x,y]=weltort(g,i); g.r=(g.r+1)%4; const [a,b]=um(g.r,...S.mitte(i)); g.x=x-a; g.y=y-b;
}
function klick(){
  if(p.stumm) return;
  try{
    ton||=new (window.AudioContext||webkitAudioContext)(); if(ton.state!=='running') ton.resume();
    const t=ton.currentTime,o=ton.createOscillator(),l=ton.createGain(); o.type='triangle';
    o.frequency.setValueAtTime(900,t); o.frequency.exponentialRampToValueAtTime(260,t+.05);
    l.gain.setValueAtTime(.22,t); l.gain.exponentialRampToValueAtTime(.001,t+.09);
    o.connect(l).connect(ton.destination); o.start(t); o.stop(t+.1);
  }catch{}
}

// ---------- Eingaben ----------
const finger=new Map(); let start=null,geste=null,gesagt=false;
const tippweite=e=>e.pointerType==='touch'?9:4;
tisch.addEventListener('pointerdown',e=>{
  if(e.button>0) return; e.preventDefault();
  if(zug) return;                               // aufgelegter Handballen stört das Ziehen nicht
  try{tisch.setPointerCapture(e.pointerId)}catch{}
  finger.set(e.pointerId,[e.clientX,e.clientY]);
  if(finger.size===2){start=null; geste=null; return}
  if(finger.size>2) return;
  start={X:e.clientX,Y:e.clientY,cx,cy,t:treffer(e.clientX,e.clientY,e.pointerType==='touch'),weg:false};
});
tisch.addEventListener('pointermove',e=>{
  if(!finger.has(e.pointerId)){if(e.pointerType==='mouse'&&!e.buttons) tisch.style.cursor=treffer(e.clientX,e.clientY)?'grab':'';return}
  finger.set(e.pointerId,[e.clientX,e.clientY]);
  if(finger.size===2){
    const [[a,b],[c,d]]=[...finger.values()],w=Math.hypot(a-c,b-d)||1,X=(a+c)/2,Y=(b+d)/2;
    if(geste){cx-=(X-geste.X)/z; cy-=(Y-geste.Y)/z; zoom(w/geste.w,X,Y)}
    geste={w,X,Y}; return;
  }
  if(zug&&zug.id===e.pointerId) return zugWeiter(e);
  if(!start) return;
  if(!start.weg&&Math.hypot(e.clientX-start.X,e.clientY-start.Y)<tippweite(e)) return;
  if(!start.weg&&start.t){const [g,i]=start.t; zugStart({clientX:start.X,clientY:start.Y,pointerId:e.pointerId},g,i,false); start=null; return zugWeiter(e)}
  start.weg=true;
  if(!p.einfinger){if(z>passend()*1.05&&!gesagt){gesagt=true;melder.hinweis(e.pointerType==='touch'?'Zum Verschieben des Feldes zwei Finger nehmen.':'Zum Verschieben des Feldes scrollen.')}return}
  cx=start.cx-(e.clientX-start.X)/z; cy=start.cy-(e.clientY-start.Y)/z; grenzen(); neu();
});
function los(e){
  if(!finger.delete(e.pointerId)) return;
  if(geste&&z<passend()*1.08) ganz();             // fast ganz herausgezoomt: sauber einpassen
  geste=null;
  if(zug&&zug.id===e.pointerId) zugEnde(e,e.type==='pointercancel');
  else if(start&&!start.weg&&start.t&&p.drehen&&e.type==='pointerup'){const [g,i]=start.t; drehen(g,i); einrasten(g); neu(); merken()}
  start=null;
}
tisch.addEventListener('pointerup',los); tisch.addEventListener('pointercancel',los);
tisch.addEventListener('wheel',e=>{
  e.preventDefault(); if(zug) return;
  const k=e.deltaMode===1?16:1;
  if(e.ctrlKey||e.metaKey) zoom(Math.exp(-e.deltaY*k*.01),e.clientX,e.clientY);
  else{cx+=e.deltaX*k/z; cy+=e.deltaY*k/z; grenzen(); neu()}
},{passive:false});
// Safari am Mac meldet das Spreizen auf dem Trackpad nur so
let gz=1;
// Im Spiel zoomt nie die ganze Seite, nur das Puzzlefeld
addEventListener('gesturestart',e=>{if(offen) e.preventDefault();gz=1},{passive:false});
document.addEventListener('touchmove',e=>{if(offen&&e.touches.length>1&&e.cancelable) e.preventDefault()},{passive:false});
addEventListener('wheel',e=>{if(offen&&e.ctrlKey) e.preventDefault()},{passive:false});
addEventListener('gesturechange',e=>{if(!offen) return; e.preventDefault(); if(!finger.size&&!zug&&e.target===tisch) zoom(e.scale/gz,e.clientX,e.clientY); gz=e.scale},{passive:false});

let kStart=null;
kc.addEventListener('pointerdown',e=>{
  if(e.button>0||zug) return; const i=imKasten()[platz(e)];
  kStart=i===undefined?null:{i,X:e.clientX,Y:e.clientY,id:e.pointerId};
});
kc.addEventListener('pointermove',e=>{
  if(zug&&zug.id===e.pointerId) return zugWeiter(e);
  if(!kStart||kStart.id!==e.pointerId||zug) return;
  const dx=Math.abs(e.clientX-kStart.X),dy=Math.abs(e.clientY-kStart.Y);
  if(e.pointerType==='mouse'?Math.hypot(dx,dy)<4:(K.quer?dy:dx)<7) return;
  try{kc.setPointerCapture(e.pointerId)}catch{}
  const {i}=kStart,g={x:0,y:0,r:dreh[i],teile:[i]},[wx,wy]=welt(e.clientX,e.clientY-(e.pointerType==='touch'?28:0)),[a,b]=um(g.r,...S.mitte(i));
  g.x=wx-a; g.y=wy-b; kStart=null; zugStart(e,g,i,true); zugWeiter(e);
});
const kLos=e=>{
  if(zug&&zug.id===e.pointerId) zugEnde(e,e.type==='pointercancel');
  else if(kStart&&p.drehen&&e.type==='pointerup'){dreh[kStart.i]=(dreh[kStart.i]+1)%4; kastenNeu(); merken()}
  kStart=null;
};
kc.addEventListener('pointerup',kLos); kc.addEventListener('pointercancel',kLos);
kasten.addEventListener('scroll',kastenNeu,{passive:true});
document.querySelectorAll('#faecher button').forEach((b,k)=>b.onclick=()=>{fach=k; kasten.scrollTo(0,0); zaehlen(); kastenNeu()});
addEventListener('keydown',e=>{
  if(!offen||document.querySelector('dialog[open]')||e.target.matches('input')) return;
  if(e.key==='+'||e.key==='=') zoom(1.3); else if(e.key==='-') zoom(1/1.3); else if(e.key==='0') ganz();
  else if(e.key==='Escape'&&zug) zugEnde({},true);
  else if((e.key==='r'||e.key==='R')&&zug&&p.drehen){
    drehen(zug.g,zug.i); const [wx,wy]=welt(zug.X,zug.Y); zug.dx=zug.g.x-wx; zug.dy=zug.g.y-wy; handZeichnen();
  }
});
new ResizeObserver(()=>{if(!offen) return; const [a,b]=[cx+B/2/z,cy+H/2/z],war=z/passend(); masse(); z=passend()*war; cx=a-B/2/z; cy=b-H/2/z; grenzen(); neu(); kastenNeu(); zaehlen()}).observe(feld);

// ---------- Spielstand ----------
let gemeldet=0;
const jetzt=()=>{const t=performance.now(); if(uhr&&!document.hidden) p.zeit+=Math.min(t-uhr,120e3); uhr=t};
function stand(){return {lage:[...lage],dreh:[...dreh],folge:[...folge],gruppen:gruppen.map(g=>({x:g.x,y:g.y,r:g.r,teile:[...g.teile]}))}}
function merken(){clearTimeout(spaeter); spaeter=setTimeout(sichern,400)}
async function sichern(){
  clearTimeout(spaeter); if(!p) return; jetzt();
  p.stand=stand(); p.gelegt=lage.filter(l=>l===FEST).length; p.zuletzt=Date.now();
  try{await Speicher.sichern(p)}catch(e){
    console.warn(e); if(Date.now()-gemeldet<60e3) return; gemeldet=Date.now();
    melder.hinweis(e.name==='QuotaExceededError'?'Der Spielstand passt nicht mehr in den Speicher. Lösche ein altes Puzzle.':`Der Spielstand konnte nicht gespeichert werden (${e.name}: ${e.message}).`);
  }
}
addEventListener('pagehide',()=>{if(offen) sichern()});
document.addEventListener('visibilitychange',()=>{if(!offen) return; if(document.hidden){const t=performance.now(); p.zeit+=Math.min(t-uhr,120e3); uhr=t; sichern()} else uhr=performance.now()});
function mischen(n,drehbar){
  const f=[...Array(n).keys()]; for(let i=n-1;i>0;i--){const j=Math.random()*(i+1)|0;[f[i],f[j]]=[f[j],f[i]]}
  return {lage:Array(n).fill(0),dreh:f.map(()=>drehbar?Math.random()*4|0:0),folge:f,gruppen:[]};
}
// Prüft einen Stand, der aus einer Datei kommen kann
function gueltig(s,n){
  try{
    const ganzz=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
    if(s.lage.length!==n||s.dreh.length!==n||s.folge.length!==n||new Set(s.folge).size!==n) return false;
    if(!s.lage.every(v=>ganzz(v,-2,2))||!s.dreh.every(v=>ganzz(v,0,3))||!s.folge.every(v=>ganzz(v,0,n-1))) return false;
    const da=s.gruppen.flatMap(g=>g.teile);
    return new Set(da).size===da.length&&da.every(i=>ganzz(i,0,n-1)&&s.lage[i]===TISCH)&&da.length===s.lage.filter(l=>l===TISCH).length
      &&s.gruppen.every(g=>Number.isFinite(g.x)&&Number.isFinite(g.y)&&ganzz(g.r,0,3)&&g.teile.length);
  }catch{return false}
}
function fertig(){sichern(); setTimeout(()=>{if(offen) melder.fertig(p)},ruhig.matches?0:600)}

async function oeffnen(puzzle,blob){
  const img=await Foto.laden(blob); p=puzzle;
  bild=Foto.leinwand(p.w,p.h); Foto.stift(bild).drawImage(img,0,0,p.w,p.h); img.fertig();
  S=new Schnitt(p.teile,p.seed,p.w,p.h);
  brett=Foto.leinwand(p.w,p.h); halb=Foto.leinwand(p.w>>1,p.h>>1);
  if(!gueltig(p.stand,p.teile)) p.stand=mischen(p.teile,p.drehen);
  ({lage,dreh,folge}=structuredClone(p.stand)); gruppen=structuredClone(p.stand.gruppen);
  fach=0; nurRand=false; zug=null; offen=true; uhr=performance.now();
  $('nurrand').setAttribute('aria-pressed',false); $('titel').textContent=p.name;
  const v=$('vorlagebild'),f=Math.min(1,900/Math.max(p.w,p.h)); v.width=p.w*f; v.height=p.h*f; $('vorlage').style.setProperty('--a',p.w/p.h); Foto.stift(v).drawImage(bild,0,0,v.width,v.height);
  const f0=[]; lage.forEach((l,i)=>l===FEST&&f0.push(i)); if(f0.length) festlegen(f0);
  masse(); kasten.scrollTo(0,0); ganz();
  if(innerWidth<600&&f0.length<p.teile){z=passend()*2; cx=-18/z; cy=-18/z; grenzen()}
  zaehlen(); kastenNeu();
}
async function schliessen(){
  if(!offen) return; if(zug) zugEnde({},true);
  const m=sichern(); offen=false; leeren(); for(const c of [bild,brett,halb]) Foto.frei(c); await m; p=null;
}
function vonVorn(){
  p.stand=mischen(p.teile,p.drehen); p.zeit=0; ({lage,dreh,folge}=p.stand); gruppen=[]; fach=0;
  for(const c of [brett,halb]) c.getContext('2d').clearRect(0,0,c.width,c.height);
  zaehlen(); kastenNeu(); neu(); merken();
}
function einsammeln(){                          // einzelne Teile vom Tisch zurück in den Kasten
  let n=0; gruppen=gruppen.filter(g=>{if(g.teile.length>1) return true; const [i]=g.teile; lage[i]=0; dreh[i]=g.r; n++; return false});
  zaehlen(); kastenNeu(); neu(); merken(); return n;
}
function mitSchnitt(){                          // ganzes Bild mit Puzzlelinien
  const c=Foto.leinwand(p.w,p.h),g=Foto.stift(c); for(let i=0;i<p.teile;i++) S.gesicht(g,bild,i,1,0,false); return c;
}
return {oeffnen,schliessen,vonVorn,einsammeln,mitSchnitt,sichern,gueltig,zoom,ganz,neu,melder,
  rand:()=>{nurRand=!nurRand; kasten.scrollTo(0,0); kastenNeu(); return nurRand},
  get puzzle(){return p},get stand(){return stand()},
  // für die Prüfung mit einem gesteuerten Browser
  _:{get lage(){return lage},get gruppen(){return gruppen},get S(){return S},get folge(){return folge},platzVon:i=>{const k=imKasten().indexOf(i),r=kasse(),a=(Math.floor(k/K.reihen)+.5)*K.slot,b=(k%K.reihen+.5)*K.slot;return K.quer?[r.left+a-kasten.scrollLeft,r.top+b]:[r.left+b,r.top+a-kasten.scrollTop]},bildschirm:(x,y)=>[(x-cx)*z+ox,(y-cy)*z+oy]}};
})();

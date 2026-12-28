// Startseite, neues Puzzle, Weitergeben
'use strict';
{
const $=id=>document.getElementById(id);
const wert=n=>document.querySelector(`[name=${n}]:checked`).value;
let hinweisUhr;
function hinweis(t){$('hinweis').textContent=t; $('hinweis').classList.add('an'); clearTimeout(hinweisUhr); hinweisUhr=setTimeout(()=>$('hinweis').classList.remove('an'),4500)}
function zeige(id){for(const s of ['start','neu','spiel']) $(s).hidden=s!==id; $('hand').hidden=id!=='spiel'; document.documentElement.classList.toggle('fest',id==='spiel'); scrollTo(0,0)}
const dauer=ms=>{const m=Math.round(ms/60000); return m<1?'unter einer Minute':m<60?m+(m===1?' Minute':' Minuten'):`${m/60|0} Std. ${m%60} Min.`};
function frage(titel,text,ja,tun){$('fragetitel').textContent=titel;$('fragetext').textContent=text;$('ja').textContent=ja;$('ja').onclick=()=>{$('frage').close();tun()};$('frage').showModal()}
document.querySelectorAll('.zu').forEach(b=>b.onclick=()=>b.closest('dialog').close());

// ---------- Startseite ----------
let bilder=[];
async function liste(){
  let l=[]; try{l=await Speicher.liste()}catch{hinweis('Dieser Browser speichert gerade nichts, zum Beispiel im privaten Modus.')}
  bilder.forEach(URL.revokeObjectURL); bilder=[];
  $('meine').hidden=!l.length;
  $('liste').replaceChildren(...l.map(p=>{
    const d=document.createElement('div'),auf=document.createElement('button'),img=new Image(),n=document.createElement('span'),k=document.createElement('small'),b=document.createElement('progress'),w=document.createElement('button');
    d.className='stueck'; auf.className='auf'; w.className='weg'; img.alt='';
    const u=URL.createObjectURL(p.klein); bilder.push(u); img.src=u;
    n.textContent=p.name; const g=p.gelegt||0;
    k.textContent=g===p.teile?`${p.teile} Teile, fertig nach ${dauer(p.zeit)}`:`${g} von ${p.teile} gelegt`; b.max=p.teile; b.value=g;
    auf.append(img,n,k,b); auf.onclick=()=>spielen(p);
    w.textContent='Löschen'; w.setAttribute('aria-label',p.name+' löschen');
    w.onclick=()=>frage('Puzzle löschen?',`„${p.name}“ und der Spielstand werden von diesem Gerät gelöscht.`,'Löschen',async()=>{await Speicher.weg(p.id);liste()});
    d.append(auf,w); return d;
  }));
}
let laeuft=false;
async function spielen(p,blob){
  if(laeuft) return; laeuft=true;
  try{blob||=await Speicher.bild(p.id); if(!blob) throw new Error('Das Bild zu diesem Puzzle fehlt.');
    zeige('spiel'); vorlage(innerWidth<600); await Spiel.oeffnen(p,blob);
  }catch(e){zeige('start'); hinweis(e.message)}
  laeuft=false;
}
$('heim').onclick=async()=>{await Spiel.schliessen(); zeige('start'); liste()};

// ---------- Neues Puzzle: Ausschnitt ----------
let img=null,mitte=[.5,.5];
async function fotoNehmen(blob,name){
  try{const i=await Foto.laden(blob); if(img) img.fertig(); img=i}catch(e){return hinweis(e.message)}
  if(Math.min(img.naturalWidth,img.naturalHeight)<100){hinweis('Dieses Bild ist zu klein für ein Puzzle.');return}
  $('name').value=(name||'Mein Puzzle').replace(/\.[a-z0-9]+$/i,'').replace(/[_]+/g,' ').slice(0,40);
  mitte=[.5,.5]; $('lupe').value=1; document.querySelector('[name=format][value=ganz]').checked=true;
  zeige('neu'); vorschau();
}
function ausschnitt(){
  const w=img.naturalWidth,h=img.naturalHeight,f=wert('format');
  let a=f==='ganz'?Math.max(1/1.6,Math.min(1.6,w/h)):w>=h?+f:1/f;
  let b=Math.min(w,h*a)/$('lupe').value,k=b/a;
  mitte[0]=Math.max(b/2/w,Math.min(1-b/2/w,mitte[0])); mitte[1]=Math.max(k/2/h,Math.min(1-k/2/h,mitte[1]));
  return {x:mitte[0]*w-b/2,y:mitte[1]*h-k/2,w:b,h:k};
}
let vAn=0;
function vorschau(){if(!vAn) vAn=requestAnimationFrame(()=>{vAn=0;vorschauZeichnen()})}
function vorschauZeichnen(){
  if(!img||$('neu').hidden) return;
  const a=ausschnitt(),c=$('vorschau'),r=$('ausschnitt').getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);
  const f=Math.min((r.width-40)/a.w,(r.height-40)/a.h),w=a.w*f,h=a.h*f;
  c.style.width=w+'px'; c.style.height=h+'px'; c.width=w*d; c.height=h*d; c.f=f;
  const g=Foto.stift(c); g.drawImage(img,a.x,a.y,a.w,a.h,0,0,c.width,c.height);
  const n=+wert('teile'),s=new Schnitt(n,7,c.width,c.height); g.lineWidth=d*.9;
  for(let i=0;i<n;i++){g.strokeStyle='rgba(0,0,0,.42)'; g.stroke(s.pfad(i))}
  const z=Foto.ziel(a.w,a.h),m=(x,y)=>`${Math.round(x).toLocaleString('de')} × ${Math.round(y).toLocaleString('de')}`;
  $('groesse').textContent=z.f>1.15?`Der Ausschnitt hat ${m(a.w,a.h)} Bildpunkte und wird auf ${m(z.w,z.h)} hochgerechnet.${a.w*a.h<4e5?' Das Foto ist sehr klein und wird auch danach nicht ganz scharf.':''}`:`Das Foto ist mit ${m(a.w,a.h)} Bildpunkten groß genug. Es wird nur leicht nachgeschärft.`;
}
$('einstellung').addEventListener('input',vorschau);
new ResizeObserver(vorschau).observe($('ausschnitt'));
let zieh=null;
$('vorschau').onpointerdown=e=>{zieh=[e.clientX,e.clientY];$('vorschau').setPointerCapture(e.pointerId)};
$('vorschau').onpointermove=e=>{
  if(!zieh) return; const f=$('vorschau').f;
  mitte[0]-=(e.clientX-zieh[0])/f/img.naturalWidth; mitte[1]-=(e.clientY-zieh[1])/f/img.naturalHeight; zieh=[e.clientX,e.clientY]; vorschau();
};
$('vorschau').onpointerup=$('vorschau').onpointercancel=()=>zieh=null;
$('zurueck').onclick=()=>zeige('start');
document.querySelector(`[name=teile][value="${Foto.HANDY?120:500}"]`).checked=true;

let halt=null;
$('abbrechen').onclick=()=>halt&&halt.abort();
$('arbeit').addEventListener('cancel',e=>{e.preventDefault();halt&&halt.abort()});
async function klein(c){const f=480/Math.max(c.width,c.height),k=Foto.leinwand(c.width*f,c.height*f);Foto.stift(k).drawImage(c,0,0,k.width,k.height);return Foto.alsBlob(k,'image/jpeg',.85)}
$('einstellung').onsubmit=async e=>{
  e.preventDefault(); if(halt) return;
  halt=new AbortController(); $('balken').value=0; $('arbeittext').textContent='Das passiert auf deinem Gerät. Bei kleinen Fotos kann es etwas dauern.'; $('arbeit').showModal();
  const drehen=$('drehbar').checked,teile=+wert('teile'),name=$('name').value.trim()||'Mein Puzzle';
  let r;
  try{
    r=await Foto.hochrechnen(img,ausschnitt(),v=>$('balken').value=v,halt.signal);
    const blob=await Foto.alsBlob(r.bild),p={id:crypto.randomUUID(),name,teile,seed:Math.random()*2**31|0,w:r.bild.width,h:r.bild.height,drehen,klein:await klein(r.bild),stand:null,gelegt:0,zeit:0,zuletzt:Date.now()};
    Foto.frei(r.bild); await anlegen(p,blob); $('arbeit').close(); await spielen(p,blob);
    if(r.art==='einfach') hinweis('Die KI-Hochrechnung geht auf diesem Gerät nicht oder wäre zu langsam. Das Foto wurde einfach vergrößert.');
  }catch(f){$('arbeit').close(); if(r) Foto.frei(r.bild); if(f.name!=='AbortError'){console.warn(f);hinweis('Das hat nicht geklappt: '+f.message)}}
  halt=null;
};
async function anlegen(p,blob){
  try{await Speicher.anlegen(p,blob)}catch{hinweis('Speichern geht gerade nicht. Du kannst spielen, aber der Stand geht beim Schließen verloren.')}
  navigator.storage?.persist?.().catch(()=>{});
}

$('fotoknopf').onclick=()=>$('foto').click();
$('dateiknopf').onclick=()=>$('datei').click();
$('foto').onchange=e=>{const f=e.target.files[0]; e.target.value=''; if(f) nehmen(f)};
$('datei').onchange=e=>{const f=e.target.files[0]; e.target.value=''; if(f) dateiOeffnen(f)};
$('beispiel').onclick=async()=>{try{const r=await fetch('bergsee.jpg'); if(!r.ok) throw 0; fotoNehmen(await r.blob(),'Bergsee')}catch{hinweis('Das Beispielbild konnte nicht geladen werden.')}};
const nehmen=f=>/\.json$/i.test(f.name)?dateiOeffnen(f):fotoNehmen(f,/^(image|img[_-]?\d*|\d+)\./i.test(f.name)?'':f.name);
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{e.preventDefault(); const f=e.dataTransfer.files[0]; if(f&&$('spiel').hidden&&!halt) nehmen(f)});
addEventListener('paste',e=>{const f=[...e.clipboardData.files].find(f=>f.type.startsWith('image/')); if(f&&!$('start').hidden) fotoNehmen(f,'')});

async function dateiOeffnen(f){
  try{
    if(f.size>60e6) throw 0;
    const j=JSON.parse(await f.text());
    if(j.typ!=='puzzle'||!RASTER[j.teile]||!Number.isInteger(j.seed)||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(j.bild)) throw 0;
    const blob=new Blob([Uint8Array.from(atob(j.bild.slice(23)),c=>c.charCodeAt(0))],{type:'image/jpeg'}),i=await Foto.laden(blob),w=i.naturalWidth,h=i.naturalHeight;
    if(w*h>20e6||Math.min(w,h)<100) throw 0;
    const c=Foto.leinwand(w,h); Foto.stift(c).drawImage(i,0,0); i.fertig();
    const st=Spiel.gueltig(j.stand,j.teile)?j.stand:null;
    const p={id:crypto.randomUUID(),name:String(j.name||'Puzzle').slice(0,40),teile:j.teile,seed:j.seed,w,h,drehen:!!j.drehen,klein:await klein(c),stand:st,gelegt:st?st.lage.filter(l=>l===-2).length:0,zeit:st&&Number.isFinite(j.zeit)?Math.max(0,j.zeit):0,zuletzt:Date.now()};
    Foto.frei(c); await anlegen(p,blob); await spielen(p,blob);
  }catch(e){if(e instanceof Error) console.warn(e); hinweis('Diese Datei ist kein Puzzle.')}
}

// ---------- Spielleiste ----------
Spiel.melder.hinweis=hinweis;
Spiel.melder.fertig=p=>{$('geschaffttext').textContent=`Du hast „${p.name}“ mit ${p.teile} Teilen gelegt. Reine Spielzeit: ${dauer(p.zeit)}.`; $('geschafft').showModal()};
function vorlage(an){$('vorlage').hidden=!an;$('vorlage').classList.remove('gross');$('vorlageknopf').setAttribute('aria-pressed',an)}
$('vorlageknopf').onclick=()=>vorlage($('vorlage').hidden);
// Vorlage: ziehen verschiebt, antippen vergrößert. x und y: Anteil des freien Platzes, 0 bis 1
{
  const v=$('vorlage'); let griff=null,gezogen=false;
  const setze=(x,y)=>{v.style.setProperty('--x',x);v.style.setProperty('--y',y)};
  try{const [x,y]=JSON.parse(localStorage.getItem('puzzle-vorlage')); if(x>=0&&x<=1&&y>=0&&y<=1) setze(x,y)}catch{}
  v.onpointerdown=e=>{if(griff||e.button>0) return; const r=v.getBoundingClientRect(); griff={id:e.pointerId,X:e.clientX,Y:e.clientY,l:r.left,o:r.top}; gezogen=false; v.setPointerCapture(e.pointerId)};
  v.onpointermove=e=>{
    if(!griff||griff.id!==e.pointerId) return; const dx=e.clientX-griff.X,dy=e.clientY-griff.Y;
    if(!gezogen&&Math.hypot(dx,dy)<7) return; gezogen=true;
    const f=$('flaeche').getBoundingClientRect(),r=v.getBoundingClientRect(),teil=(a,frei)=>frei>1?Math.max(0,Math.min(1,a/frei)):0;
    griff.x=teil(griff.l+dx-f.left-10,f.width-20-r.width); griff.y=teil(griff.o+dy-f.top-10,f.height-20-r.height); setze(griff.x,griff.y);
  };
  v.onpointerup=v.onpointercancel=e=>{if(!griff||griff.id!==e.pointerId) return; if(gezogen) try{localStorage.setItem('puzzle-vorlage',JSON.stringify([griff.x,griff.y]))}catch{}
    if(!gezogen&&e.type==='pointerup') v.classList.toggle('gross'); griff=null};
  v.onclick=e=>{if(e.detail===0) v.classList.toggle('gross')};   // Tastatur; Finger und Maus siehe pointerup
}
$('nurrand').onclick=()=>$('nurrand').setAttribute('aria-pressed',Spiel.rand());
$('plus').onclick=()=>Spiel.zoom(1.35); $('minus').onclick=()=>Spiel.zoom(1/1.35); $('ganz').onclick=()=>Spiel.ganz();
$('ganz2').onclick=()=>{$('menue').close();Spiel.ganz()};
$('mehr').onclick=()=>{const p=Spiel.puzzle; if(!p) return; $('blass').checked=!!p.blass; $('tonan').checked=!p.stumm; $('einfinger').checked=!!p.einfinger; $('menue').showModal()};
$('blass').onchange=e=>{Spiel.puzzle.blass=e.target.checked; Spiel.neu(); Spiel.sichern()};
$('tonan').onchange=e=>{Spiel.puzzle.stumm=!e.target.checked; Spiel.sichern()};
$('einfinger').onchange=e=>{Spiel.puzzle.einfinger=e.target.checked; Spiel.sichern()};
$('sammeln').onclick=()=>{$('menue').close(); const n=Spiel.einsammeln(); hinweis(n?`${n} ${n===1?'Teil liegt':'Teile liegen'} wieder im Kasten.`:'Auf dem Tisch liegen keine einzelnen Teile.')};
$('vonvorn').onclick=()=>{$('menue').close(); frage('Von vorn beginnen?','Alle gelegten Teile kommen zurück in den Kasten.','Von vorn',Spiel.vonVorn)};

// ---------- Weitergeben ----------
let paket=null,lauf=0;
async function packen(){
  const n=++lauf,was=wert('was'),p=Spiel.puzzle; paket=null; $('senden').disabled=$('laden').disabled=true;
  $('mitstandzeile').hidden=was!=='puzzle'; $('teilinfo').textContent='Wird vorbereitet …';
  await new Promise(r=>setTimeout(r,30)); if(n!==lauf||!p) return;
  try{
    const name=p.name.replace(/[\\/:*?"<>|]/g,'-'); let f;
    if(was==='puzzle'){
      const b=await bildVon(p),bild='data:image/jpeg;base64,'+(await new Promise((ok,nein)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=nein;r.readAsDataURL(b)})).split(',')[1];
      const j={typ:'puzzle',version:1,name:p.name,teile:p.teile,seed:p.seed,drehen:p.drehen,bild};
      if($('mitstand').checked){j.stand=Spiel.stand;j.zeit=p.zeit}
      f=new File([JSON.stringify(j)],name+'.puzzle.json',{type:'application/json'});
    }else if(was==='schnitt'){const c=Spiel.mitSchnitt(); f=new File([await Foto.alsBlob(c)],name+' Puzzle.jpg',{type:'image/jpeg'}); Foto.frei(c)}
    else f=new File([await bildVon(p)],name+'.jpg',{type:'image/jpeg'});
    if(n!==lauf) return; paket=f;
    $('teilinfo').textContent=(was==='puzzle'?'':`${p.w.toLocaleString('de')} × ${p.h.toLocaleString('de')} Bildpunkte, `)+(f.size/1e6).toLocaleString('de',{maximumFractionDigits:1})+' MB';
    $('laden').disabled=$('senden').disabled=false; $('senden').hidden=!navigator.canShare?.({files:[f]});
  }catch(e){if(n===lauf) $('teilinfo').textContent='Das hat nicht geklappt: '+e.message}
}
let letztesBild={};
async function bildVon(p){if(letztesBild.id!==p.id){const b=await Speicher.bild(p.id); if(!b) throw new Error('Das Bild ist nicht gespeichert.'); letztesBild={id:p.id,b}} return letztesBild.b}
const teilen=()=>{if(!Spiel.puzzle) return; $('mitstand').checked=false; $('teilen').showModal(); packen()};
$('weitergeben').onclick=()=>{$('menue').close();teilen()};
$('g-teilen').onclick=()=>{$('geschafft').close();teilen()};
$('g-neu').onclick=()=>{$('geschafft').close();$('heim').click()};
$('teilen').addEventListener('change',packen);
$('teilen').addEventListener('close',()=>{lauf++;paket=null});
$('senden').onclick=async()=>{try{await navigator.share({files:[paket]})}catch(e){if(e.name!=='AbortError') hinweis('Teilen geht hier nicht. Nimm „Als Datei sichern“.')}};
$('laden').onclick=()=>{const a=document.createElement('a'),u=URL.createObjectURL(paket); a.href=u; a.download=paket.name; a.click(); setTimeout(()=>URL.revokeObjectURL(u),60e3)};

liste();
if('serviceWorker' in navigator&&location.protocol==='https:') navigator.serviceWorker.register('sw.js').catch(()=>{});
}

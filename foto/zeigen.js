// Zeigen: Diashow, Wasserzeichen und Fotobuch.
import {$,el,kopie} from './werkzeuge.js';
import {Pdf} from './pdf.js';
import * as sp from './speicher.js';
import {da} from './werkstatt.js';

// ---- Wasserzeichen
export const ORTE={ur:'Unten rechts',ul:'Unten links',um:'Unten Mitte',or:'Oben rechts',ol:'Oben links',m:'Mitte'};
export const WZ={text:'',bild:null,ort:'ur',gr:3,deck:60};
export function stempel(x,B,H,w,logo){
  const k=Math.min(B,H),h=k*w.gr/100*(logo?2.5:1),r=k*.03;x.save();x.globalAlpha=w.deck/100;let b;
  if(logo) b=h*logo.width/logo.height;else{if(!w.text) return x.restore();x.font=`600 ${h}px system-ui, sans-serif`;b=x.measureText(w.text).width}
  const f=Math.min(1,(B-2*r)/b),bb=b*f,hh=h*f,X=/l$/.test(w.ort)?r:/r$/.test(w.ort)?B-r-bb:(B-bb)/2,Y=w.ort[0]==='o'?r:w.ort==='m'?(H-hh)/2:H-r-hh;
  if(logo) x.drawImage(logo,X,Y,bb,hh);
  else{x.font=`600 ${hh}px system-ui, sans-serif`;x.textBaseline='top';x.fillStyle='#fff';x.shadowColor='rgba(0,0,0,.7)';x.shadowBlur=hh*.25;x.fillText(w.text,X,Y)}
  x.restore();
}

// ---- Diashow
export async function diashow(fotos,o,{bild,melde,ende}){ // o: {sek,zoom,musik,titel}
  const m=$('#diashow'),buehne=$('#dbuehne'),leiste=$('#dleiste'),zoom=o.zoom&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
  let i=-1,aktiv=true,pause=false,uhr,wach=null,versteck,lauf=0,rest=0,seit=0;const fertig=new Map();
  m.hidden=false;buehne.replaceChildren();m.requestFullscreen?.().catch(()=>{});const ton=o.musik?new Audio(URL.createObjectURL(o.musik)):null;if(ton){ton.loop=true;ton.play().catch(()=>melde('Die Musik lässt sich nicht abspielen.'))}
  const wachen=()=>navigator.wakeLock?.request('screen').then(w=>aktiv?wach=w:w.release(),()=>{});wachen();
  const max=Math.min(2560,Math.round(Math.max(screen.width,screen.height)*Math.min(devicePixelRatio||1,2)));
  const hol=k=>{if(!fertig.has(k)) fertig.set(k,bild(fotos[k],max).catch(e=>{console.warn(e);return null}));return fertig.get(k)};
  const knopf=()=>$('#dpause').textContent=pause?'Weiter':'Pause';
  const warte=ms=>{clearTimeout(uhr);rest=ms;seit=performance.now();if(!pause) uhr=setTimeout(()=>gehe(1),ms)};
  async function gehe(n,fehlversuche=0){
    clearTimeout(uhr);const mein=++lauf;i+=n;if(i<0) i=0;if(i>=fotos.length){if(!o.schleife) return schluss();i=0}
    for(const k of fertig.keys()) if(Math.abs(k-i)>1) fertig.delete(k);
    const c=await hol(i);if(!aktiv||mein!==lauf) return;if(!c){if(fehlversuche>=fotos.length){melde('Keines der Fotos lässt sich zeigen.');return schluss()}return gehe(n||1,fehlversuche+1)}
    const d=el('div',{className:'dbild'});c.remove();d.append(c);const alt=[...buehne.children];buehne.append(d);const weich=n&&alt.length?900:alt.length?300:600;
    d.animate([{opacity:0},{opacity:1}],{duration:weich,easing:'ease'});for(const a of alt) a.animate([{opacity:1},{opacity:0}],{duration:weich,easing:'ease',fill:'forwards'}).onfinish=()=>a.remove();
    if(zoom){const r=i%2,dx=(i%3-1)*1.2;const a=c.animate([{transform:`scale(${r?1.09:1}) translate(${r?dx:0}%,0)`},{transform:`scale(${r?1:1.09}) translate(${r?0:dx}%,0)`}],{duration:o.sek*1000+1500,fill:'both'});if(pause) a.pause()}
    $('#dstand').textContent=`${i+1} von ${fotos.length}`;if(i+1<fotos.length) hol(i+1);warte(o.sek*1000);
  }
  function schalte(){pause=!pause;knopf();const a=buehne.lastChild?.firstChild?.getAnimations?.()||[];if(pause){clearTimeout(uhr);rest=Math.max(300,rest-(performance.now()-seit));a.forEach(x=>x.pause());ton?.pause()}else{a.forEach(x=>x.play());warte(rest);ton?.play().catch(()=>{})}}
  function zeigeLeiste(){leiste.classList.add('da');m.style.cursor='';clearTimeout(versteck);versteck=setTimeout(()=>{if(!pause&&!leiste.contains(document.activeElement)){leiste.classList.remove('da');m.style.cursor='none'}},2600)}
  const tasten=e=>{const f={' ':schalte,ArrowRight:()=>gehe(1),ArrowLeft:()=>gehe(-1),Escape:schluss}[e.key];if(f&&!(e.key===' '&&e.target.closest?.('button'))){e.preventDefault();e.stopPropagation();f()}},sicht=()=>{if(!document.hidden&&aktiv) wachen()},voll=()=>{if(!document.fullscreenElement&&m.warVoll) schluss();m.warVoll=!!document.fullscreenElement};
  function schluss(){if(!aktiv) return;aktiv=false;clearTimeout(uhr);clearTimeout(versteck);lauf++;removeEventListener('keydown',tasten,true);document.removeEventListener('visibilitychange',sicht);document.removeEventListener('fullscreenchange',voll);m.warVoll=false;if(document.fullscreenElement) document.exitFullscreen().catch(()=>{});wach?.release().catch(()=>{});if(ton){ton.pause();URL.revokeObjectURL(ton.src)}buehne.replaceChildren();m.style.cursor='';m.hidden=true;ende()}
  addEventListener('keydown',tasten,true);document.addEventListener('visibilitychange',sicht);document.addEventListener('fullscreenchange',voll);
  m.onpointermove=zeigeLeiste;buehne.onclick=zeigeLeiste;$('#dpause').onclick=schalte;$('#dvor').onclick=()=>gehe(1);$('#dzurueck').onclick=()=>gehe(-1);$('#dende').onclick=schluss;knopf();zeigeLeiste();
  if(o.titel){buehne.append(el('div',{className:'dbild dtitel'},el('h2',{textContent:o.titel})));$('#dstand').textContent='';hol(0);warte(3200)}else gehe(1);
}

// ---- Fotobuch
export const FORMATE={'a4q':['A4 quer',297,210],'a4h':['A4 hoch',210,297],'q21':['Quadrat 21 cm',210,210],'q30':['Quadrat 30 cm',300,300]};
const MUSTER={1:[1],2:[2],3:[3],4:[4],mix:[1,2,3,1,4,2,3,2],20:[20]},MAX=6;
export function verteile(keys,art){const aus=[],m=MUSTER[art]||MUSTER.mix;let i=0,n=0;while(i<keys.length){let k=m[n++%m.length];if(art==='mix'&&keys.length-i-k===1&&k<4) k++;aus.push({fotos:keys.slice(i,i+k),text:''});i+=k}return aus}
// Bilder unbeschnitten in Reihen oder Spalten legen; gewinnt die Anordnung mit der größten Bildfläche
export function anordnung(v,W,H,luecke,raster=0){
  const n=v.length;if(!n) return [];
  if(raster||n>MAX){const N=Math.max(n,raster),sp=Math.max(1,Math.round(Math.sqrt(N*W/H))),z=Math.ceil(N/sp),b=(W-(sp-1)*luecke)/sp,h=(H-(z-1)*luecke)/z;return v.map((r,i)=>{const w=Math.min(b,h*r),hh=w/r;return {x:i%sp*(b+luecke)+(b-w)/2,y:Math.floor(i/sp)*(h+luecke)+(h-hh)/2,w,h:hh}})}
  let best=null;
  for(let m=0;m<1<<(n-1);m++){const g=[[0]];for(let i=1;i<n;i++) m>>(i-1)&1?g.push([i]):g[g.length-1].push(i);
    for(const quer of [1,0]){const L=quer?W:H,Q=quer?H:W,a=i=>quer?v[i]:1/v[i]; // a: Länge je Dicke
      const d=g.map(r=>(L-(r.length-1)*luecke)/r.reduce((s,i)=>s+a(i),0)),sum=d.reduce((s,x)=>s+x,0),f=Math.min(1,(Q-(g.length-1)*luecke)/sum);if(!(f>0)) continue;
      const k=[];let q=(Q-sum*f-(g.length-1)*luecke)/2,fl=0;g.forEach((r,j)=>{const t=d[j]*f,len=r.reduce((s,i)=>s+a(i)*t,0)+(r.length-1)*luecke;let p=(L-len)/2;for(const i of r){const l=a(i)*t;k[i]=quer?{x:p,y:q,w:l,h:t}:{x:q,y:p,w:t,h:l};fl+=l*t;p+=l+luecke}q+=t+luecke});
      const kl=Math.min(...k.map(r=>r.w*r.h));const wert=fl+kl*n*.35;if(!best||wert>best.wert) best={wert,k}}}
  return best.k;
}
function zeilen(x,text,b){const aus=[];for(const abs of String(text).split('\n')){let z='';for(const w of abs.split(' ')){const t=z?z+' '+w:w;if(z&&x.measureText(t).width>b){aus.push(z);z=w}else z=t}aus.push(z)}return aus}
const schrift=(x,px,fett)=>x.font=`${fett?600:400} ${px}px Georgia, "Times New Roman", serif`;
// Eine Seite zeichnen. bild(key,max) liefert das Foto, form(key) sein Seitenverhältnis. Gilt für Vorschau und Druck.
export async function zeichneSeite(x,W,H,buch,nr,{form,bild}){
  const k=Math.min(W,H),r=k*.065;x.fillStyle=buch.dunkel?'#1b1b1c':'#fff';x.fillRect(0,0,W,H);x.fillStyle=buch.dunkel?'#eee':'#222';x.textAlign='center';x.textBaseline='top';
  const lege=async(key,p,X,Y)=>{let b;try{b=await bild(key,Math.ceil(Math.max(p.w,p.h)))}catch(e){if(buch.streng) throw e}if(b) x.drawImage(b,X+p.x,Y+p.y,p.w,p.h);else{x.save();x.globalAlpha=.15;x.fillRect(X+p.x,Y+p.y,p.w,p.h);x.restore()}};
  if(nr===0){ // Titelseite
    let gt=k*.075;schrift(x,gt,1);let t=zeilen(x,buch.titel||'',W-2*r);while(t.length>2&&gt>k*.03){gt*=.9;schrift(x,gt,1);t=zeilen(x,buch.titel||'',W-2*r)}const gu=k*.035;schrift(x,gu);const u=buch.unter?zeilen(x,buch.unter,W-2*r).slice(0,2):[],th=(buch.titel?t.length*gt*1.2:0)+u.length*gu*1.4+(buch.titel||buch.unter?r*.6:0);
    if(buch.cover){const B=W-2*r,h=H-2*r-th,[p]=anordnung([await form(buch.cover)],B,h,0);p.y=0;const Y=(H-p.h-th)/2;await lege(buch.cover,p,r,Y);var y=Y+p.h+r*.6}else var y=(H-th)/2;
    x.fillStyle=buch.dunkel?'#eee':'#222';if(buch.titel){schrift(x,gt,1);for(const z of t){x.fillText(z,W/2,y);y+=gt*1.2}}schrift(x,gu);for(const z of u){x.fillText(z,W/2,y);y+=gu*1.4}return;
  }
  const s=buch.seiten[nr-1],g=k*.028,viele=buch.art==='20';schrift(x,g);const t=s.text?zeilen(x,s.text,W-2*r).slice(0,4):[],th=t.length?t.length*g*1.4+r*.35:0,B=W-2*r,h=H-2*r-th,name=viele?k*.016:0;
  const pl=anordnung(await Promise.all(s.fotos.map(form)),B,h-name*2,k*(viele?.035:.018),viele?20:0);
  for(const [i,p] of pl.entries()){await lege(s.fotos[i],p,r,r);if(viele){x.fillStyle=buch.dunkel?'#aaa':'#555';x.font=`${name}px system-ui, sans-serif`;x.fillText(buch.name(s.fotos[i]),r+p.x+p.w/2,r+p.y+p.h+name*.35,p.w*1.2)}}
  x.fillStyle=buch.dunkel?'#eee':'#222';schrift(x,g);t.forEach((z,i)=>x.fillText(z,W/2,H-r-th+r*.35+i*g*1.4));
  if(buch.zahlen){schrift(x,k*.02);x.fillStyle=buch.dunkel?'#999':'#777';x.fillText(String(nr+1),W/2,H-r*.6)}
}

export function tauscheImBuch(b,m){if(m.has(b.cover)) b.cover=m.get(b.cover);for(const s of b.seiten||[]) s.fotos=s.fotos.map(k=>m.get(k)||k)}
export class Buch{
  constructor(rufe){this.rufe=rufe;this.kette=Promise.resolve();
    $('#bzurueck').onclick=()=>this.zu();$('#bpdf').onclick=()=>this.drucke();
    const feld=(q,k)=>{$(q).oninput=()=>{this.b[k]=$(q).value;this.merke();clearTimeout(this.tz);this.tz=setTimeout(()=>this.male(0),300)}};feld('#btitel','titel');feld('#bunter','unter');
    $('#bformat').append(...Object.entries(FORMATE).map(([k,[t]])=>el('option',{value:k,textContent:t})));$('#bformat').onchange=()=>{this.b.format=$('#bformat').value;this.merke();this.zeige()};
    $('#bart').onchange=()=>{const art=$('#bart').value,los=()=>{const k=this.b.seiten.flatMap(s=>s.fotos);this.b.art=art;this.b.seiten=verteile(k,art);this.b.hand=false;this.merke();this.zeige()};if(!this.b.hand) return los();$('#bart').value=this.b.art;this.rufe.frage('Neu verteilen?','Deine Texte und die Aufteilung der einzelnen Seiten gehen dabei verloren. Die Fotos und ihre Reihenfolge bleiben.','Neu verteilen',()=>{$('#bart').value=art;los()})};
    for(const [q,k] of [['#bzahlen','zahlen'],['#bdunkel','dunkel']]) $(q).onclick=()=>{this.b[k]=!this.b[k];this.merke();this.zeige()};
  }
  neu(keys){this.b={titel:'',unter:'',format:'a4q',art:'mix',zahlen:true,dunkel:false,cover:keys[0],seiten:verteile(keys,'mix'),hand:false};this.merke();this.auf()}
  auf(b=this.b){this.b=b;$('#bibliothek').hidden=true;$('#buch').hidden=false;$('#btitel').value=b.titel;$('#bunter').value=b.unter;$('#bformat').value=b.format;$('#bart').value=b.art;this.zeige();scrollTo(0,0)}
  tausche(m){if(this.b){tauscheImBuch(this.b,m);this.merke()}}
  zu(){this.lauf=null;$('#bseiten').replaceChildren();$('#buch').hidden=true;$('#bibliothek').hidden=false;this.rufe.zurueck()}
  merke(){clearTimeout(this.mz);this.mz=setTimeout(()=>sp.setze('sonst','buch',kopie(this.b)).catch(e=>console.warn(e)),200)}
  druckbar(extra){return {...this.b,name:k=>this.rufe.foto(k)?.name.replace(/\.[^.]+$/,'')||'',...extra}}
  zeige(){
    const b=this.b,[,B,H]=FORMATE[b.format];$('#bzahlen').setAttribute('aria-pressed',b.zahlen);$('#bdunkel').setAttribute('aria-pressed',b.dunkel);$('#bstand').textContent=`${b.seiten.length+1} Seiten`;
    this.lauf=Symbol();const k=(t,f,o={})=>el('button',{type:'button',textContent:t,onclick:f,...o});
    $('#bseiten').replaceChildren(...[null,...b.seiten].map((s,nr)=>{const c=el('canvas',{width:640,height:Math.round(640*H/B),'aria-label':nr?`Seite ${nr+1}`:'Titelseite'});
      return el('section',{className:'bseite'},c,el('div',{className:'bfuss'},el('span',{textContent:nr?`Seite ${nr+1}`:'Titelseite'}),...(s?[k('−',()=>this.zahl(nr-1,-1),{disabled:s.fotos.length<2,'aria-label':'Ein Foto weniger auf dieser Seite',title:'Letztes Foto auf die nächste Seite'}),k('+',()=>this.zahl(nr-1,1),{disabled:!b.seiten[nr]||b.art==='20'||s.fotos.length>=MAX,'aria-label':'Ein Foto mehr auf dieser Seite',title:'Erstes Foto der nächsten Seite holen'}),k('Ändern',()=>this.aendere(nr-1))]:[])))}));
    for(let i=0;i<=b.seiten.length;i++) this.male(i);
  }
  male(nr){const c=$('#bseiten').children[nr]?.querySelector('canvas'),l=this.lauf;if(!c) return;this.kette=this.kette.then(async()=>{if(this.lauf!==l) return;const t=el('canvas',{width:c.width,height:c.height});await zeichneSeite(t.getContext('2d'),c.width,c.height,this.druckbar(),nr,{form:k=>this.form(k),bild:k=>this.rufe.klein(k)});if(this.lauf===l) c.getContext('2d').drawImage(t,0,0)}).catch(e=>console.warn(e))}
  async form(k){const b=await this.rufe.klein(k).catch(()=>null);return b?b.width/b.height:1.5}
  hand(){this.b.hand=true;const S=this.b.seiten;for(let i=S.length;i--;) if(!S[i].fotos.length&&!S[i].text) S.splice(i,1);this.merke();this.zeige()}
  zahl(i,n){const S=this.b.seiten,s=S[i];if(n>0) s.fotos.push(S[i+1].fotos.shift());else{if(!S[i+1]||S[i+1].fotos.length>=MAX) S.splice(i+1,0,{fotos:[],text:''});S[i+1].fotos.unshift(s.fotos.pop())}this.hand()}
  aendere(i){const S=this.b.seiten,s=S[i];this.rufe.dialog(`Seite ${i+2}`,d=>{
    const t=el('textarea',{value:s.text,maxLength:400,'aria-label':'Text unter den Fotos',placeholder:'Zum Beispiel: Der erste Tanz'});t.onchange=()=>{s.text=t.value.trim();this.hand()};d.append(el('label',{},'Text unter den Fotos',t),el('h3',{textContent:'Fotos auf dieser Seite'}));
    const neu=()=>{this.hand();S.includes(s)&&this.b.seiten.includes(s)?this.aendere(this.b.seiten.indexOf(s)):$('#dialog').close()};
    s.fotos.forEach((k,j)=>{const v=el('div',{className:'bklein'});this.rufe.klein(k).then(b=>{const c=el('canvas',{width:120,height:Math.round(120*b.height/b.width)});c.getContext('2d').drawImage(b,0,0,c.width,c.height);v.append(c)}).catch(()=>{});const kn=(t,f,o={})=>el('button',{type:'button',textContent:t,onclick:f,...o});
      d.append(el('div',{className:'zeile bfoto'},v,kn('↑',()=>{[s.fotos[j-1],s.fotos[j]]=[k,s.fotos[j-1]];neu()},{disabled:!j,'aria-label':'Weiter nach vorn'}),kn('Titelbild',()=>{this.b.cover=k;this.merke();this.male(0);this.rufe.melde('Steht jetzt auf der Titelseite.')}),kn('Entfernen',()=>{s.fotos.splice(j,1);neu()})))});
    const tausch=n=>{[S[i],S[i+n]]=[S[i+n],S[i]];this.hand();this.aendere(i+n)};
    d.append(el('div',{className:'zeile'},el('button',{type:'button',textContent:'Seite nach vorn',disabled:!i,onclick:()=>tausch(-1)}),el('button',{type:'button',textContent:'Seite nach hinten',disabled:!S[i+1],onclick:()=>tausch(1)})));
  })}
  async drucke(){
    const b=this.b,alle=[...new Set([b.cover,...b.seiten.flatMap(s=>s.fotos)])].filter(Boolean),weg=alle.filter(k=>{const f=this.rufe.foto(k);return !f||!da(f)});if(!b.seiten.length) return this.rufe.melde('Das Buch hat noch keine Fotos.');
    if(weg.length) return this.rufe.dialog('Originale fehlen',d=>d.append(el('p',{textContent:`Für den Druck braucht die App die Originale. ${weg.length===1?'Ein Foto ist':weg.length+' Fotos sind'} gerade nicht verbunden. Gehe zurück zur Bibliothek und öffne den Ordner. Das Buch bleibt gespeichert.`})));
    const [,B,H]=FORMATE[b.format],lauf=this.druck=Symbol(),W=Math.round(B/25.4*300),h=Math.round(H/25.4*300),n=b.seiten.length+1,pdf=new Pdf(b.titel||'Fotobuch'),stand=druckstand(()=>this.druck=null);$('#bpdf').disabled=true;
    try{for(let i=0;i<n;i++){
        stand.text(`Seite ${i+1} von ${n} …`);const c=el('canvas',{width:W,height:h}),x=c.getContext('2d');if(!x) throw new Error('Zu wenig Speicher auf diesem Gerät.');x.imageSmoothingQuality='high';
        await zeichneSeite(x,W,h,this.druckbar({streng:true}),i,{form:k=>this.form(k),bild:(k,m)=>{if(this.druck!==lauf) throw new Error('abgebrochen');return this.rufe.voll(k,m)}});if(this.druck!==lauf) throw new Error('abgebrochen');
        const j=await new Promise(r=>c.toBlob(r,'image/jpeg',.92));c.width=c.height=1;if(!j) throw new Error('Zu wenig Speicher auf diesem Gerät.');pdf.seite(j,W,h,B,H)}
      stand.zu();this.rufe.fertig(pdf.fertig((b.titel||'Fotobuch').replace(/[\/\\:*?"<>|\n]/g,' ').trim().slice(0,60)+'.pdf'));
    }catch(e){stand.zu();e.message==='abgebrochen'?this.rufe.melde('Abgebrochen.'):this.rufe.fehler('Das PDF ließ sich nicht erstellen.',e)}finally{$('#bpdf').disabled=false}
  }
}
function druckstand(ab){const t=el('span',{role:'status'}),d=el('div',{className:'druckstand'},t,el('button',{type:'button',textContent:'Abbrechen',onclick:ab}));$('#buch').append(d);return {text:s=>t.textContent=s,zu:()=>d.remove()}}

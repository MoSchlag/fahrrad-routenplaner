// Textsatz und Ebeneneffekte. Größen der Effekte sind Anteile der Bildbreite, damit sie in jeder Auflösung gleich aussehen.
const klemm=(v,a,b)=>Math.max(a,Math.min(b,v));
// ---- Text: eine Grundschrift, dazu auf Wunsch Läufe mit Abweichungen [{n,g,farbe,schrift,fett,kursiv}]
const familie=s=>s&&s!=='system-ui'?`"${s.replace(/["\\]/g,'')}", system-ui`:'system-ui';
const schrift=(e,l,g)=>`${l?.kursiv??e.kursiv?'italic ':''}${l?.fett??e.fett?700:400} ${g}px ${familie(l?.schrift||e.schrift)}, sans-serif`;
export function satz(x,e,g){ // {Z:[{w,h,s:[{t,x,w,f,farbe,g}]}],w,h}, g: Schriftgröße in Pixeln
  const L=[];for(const l of e.laeufe||[]) for(let i=0;i<l.n;i++) L.push(l);const sp=(e.sperr||0)/1000,Z=[];let i=0;x.save();
  const weite=(t,l,G)=>{x.font=schrift(e,l,G);return x.measureText(t).width+sp*G*t.length};
  for(const zeile of (e.text||'').split('\n')){
    const W=[];let a=0;while(a<zeile.length||!zeile.length&&!a){let b=a+1;while(b<zeile.length&&L[i+b]===L[i+a]&&!(e.breit&&zeile[b-1]===' '&&zeile[b]!==' ')) b++;const l=L[i+a]||L.at(-1),G=g*(l?.g||1),t=zeile.slice(a,b);W.push({t,w:weite(t,l,G),f:schrift(e,l,G),farbe:l?.farbe||e.farbe||'#fff',g:G,z:G*(l?.z||e.zeile||1.15)});a=b}
    i+=zeile.length+1;const neu=()=>({w:0,h:0,s:[]});let z=neu();
    for(const q of W){const sicht=q.w-(q.t.endsWith(' ')?weite(' ',null,q.g):0);if(e.breit&&z.s.length&&z.w+sicht>e.breit*g*1.002){Z.push(z);z=neu()}q.x=z.w;z.s.push(q);z.w+=q.w;z.h=Math.max(z.h,q.z)}Z.push(z);const erste=Z.findIndex(q=>q.hart===undefined);for(let k=erste;k<Z.length;k++) Z[k].hart=k===erste}
  x.restore();const w=e.breit?e.breit*g:Math.max(...Z.map(z=>z.w));return {Z,w,h:Z.reduce((s,z)=>s+z.h,0)};
}
export function grundlinien(x,e,g,{Z,h}=satz(x,e,g)){ // Grundlinie jeder Zeile, von der Mitte des Texts aus
  x.save();x.font=schrift(e,null,g);x.textBaseline='middle';const m=x.measureText('H').actualBoundingBoxAscent;x.textBaseline='alphabetic';const v=x.measureText('H').actualBoundingBoxAscent-m;x.restore();let y=-h/2;
  if(e.laeufe){y+=Z[0].h/2+Math.max(...Z[0].s.map(q=>q.g))*.35;return Z.map((z,i)=>({y:y+=i?z.h:0,hart:z.hart}))} // gemischte Größen: Abstand von Grundlinie zu Grundlinie wie in Photoshop
  return Z.map(z=>{const Y=y+z.h/2+v;y+=z.h;return {y:Y,hart:z.hart}});
}
export function setze(x,e,g){ // Text um die Mitte herum zeichnen
  const S=satz(x,e,g),{Z,w,h}=S,G=e.laeufe&&grundlinien(x,e,g,S),sp=(e.sperr||0)/1000,bunt=!!e.laeufe;let y=-h/2;x.textAlign='left';x.textBaseline=bunt?'alphabetic':'middle';
  for(const [i,z] of Z.entries()){const l=e.ausricht==='links'?-w/2:e.ausricht==='rechts'?w/2-z.w:-z.w/2,Y=bunt?G[i].y:y+z.h/2;for(const q of z.s){x.font=q.f;x.fillStyle=q.farbe;if(!sp) x.fillText(q.t,l+q.x,Y);else{let X=l+q.x;for(const c of q.t){x.fillText(c,X,Y);X+=x.measureText(c).width+sp*q.g}}}y+=z.h}
}
export const istBahn=e=>e.art==='text'&&!!e.teile;
export function aufBahn(x,e,g,Z){ // Zeichen einzeln auf den Linienzug setzen; e.versatz in % der Länge, e.ab Abstand in % der Schriftgröße, e.um andere Seite
  if(!Z||!Z.l) return;const S=satz(x,{...e,text:(e.text||'').replace(/\n/g,' '),breit:0},g),z=S.Z[0],sp=(e.sperr||0)/1000,L=Z.l,ort=s=>{if(e.um) s=L-s;if(Z.zu) s=(s%L+L)%L;else if(s<0||s>L) return null;let a=0,b=Z.P.length-1;while(b-a>1){const m=a+b>>1;Z.P[m][2]<=s?a=m:b=m}const p=Z.P[a],q=Z.P[b],t=(s-p[2])/Math.max(1e-6,q[2]-p[2]);return [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]};
  let s=(e.ausricht==='links'?0:e.ausricht==='rechts'?L-z.w:(Z.zu?0:L/2)-z.w/2)+(e.versatz||0)/100*L;if(Z.zu&&e.ausricht==='rechts') s-=0;x.textAlign='center';x.textBaseline='alphabetic';
  for(const q of z.s){x.font=q.f;x.fillStyle=q.farbe;const C=[...q.t];let vor='',w0=0;for(const c of C){vor+=c;const w1=x.measureText(vor).width+sp*q.g*vor.length,w=w1-w0,m=s+w0+(w-sp*q.g)/2;w0=w1;if(c===' ') continue;const p=ort(m),d=Math.max(1,w/2),a=ort(m-d)||p,b=ort(m+d)||p;if(!p) continue;x.save();x.translate(...p);x.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));x.fillText(c,0,-(e.ab||0)/100*g);x.restore()}s+=w0}
}
export function aendereText(e,neu){ // Läufe beim Tippen mitführen
  if(e.laeufe){const a=e.text,L=e.laeufe.flatMap((l,i)=>Array(l.n).fill(i));let p=0,s=0;while(p<a.length&&p<neu.length&&a[p]===neu[p]) p++;while(s<a.length-p&&s<neu.length-p&&a[a.length-1-s]===neu[neu.length-1-s]) s++;
    const art=L[Math.max(0,p-1)]??0;L.splice(p,a.length-s-p,...Array(neu.length-s-p).fill(art));const N=[];for(const i of L.slice(0,Math.max(1,neu.length))) N.length&&N.at(-1).i===i?N.at(-1).n++:N.push({...e.laeufe[i],n:1,i});e.laeufe=N.map(({i,...l})=>l);if(!e.laeufe.length) delete e.laeufe}
  e.text=neu;
}
export function gibts(name){ // ist diese Schrift auf dem Gerät vorhanden?
  if(!name||name==='system-ui') return true;const x=document.createElement('canvas').getContext('2d'),t='mmmWWiil10Qgß',m=f=>{x.font=`60px ${f}`;return x.measureText(t).width};return ['monospace','serif','sans-serif'].some(f=>Math.abs(m(`"${name}", ${f}`)-m(f))>.01);
}
export function findeSchrift(n){ // Photoshop nennt Schriften ohne Leerzeichen; alle Schreibweisen probieren
  if(!n||gibts(n)) return n;const w=n.split(' ');for(let m=1;m<1<<Math.min(5,w.length-1);m++){const t=w.reduce((s,x,i)=>s+(m>>(i-1)&1?'':' ')+x);if(gibts(t)) return t}return n;
}
// Farbstufen [[Stelle 0..1, Farbe, Deckung 0..1]] in einen Verlauf setzen
export const stufe=(g,l)=>{for(const [p,f,a=1] of l) g.addColorStop(klemm(p,0,1),f+Math.round(klemm(a,0,1)*255).toString(16).padStart(2,'0'))};
// ---- Effekte
export const EFFEKT={ // Name und Ausgangswerte
  schatten:['Schlagschatten',{farbe:'#000000',deck:60,misch:'multiply',winkel:120,abstand:.008,groesse:.012,dicht:0}],
  schein:['Schein nach außen',{farbe:'#fff2b0',deck:75,misch:'screen',groesse:.02,dicht:10}],
  kontur:['Kontur',{farbe:'#ffffff',deck:100,misch:'source-over',groesse:.004,lage:'aussen'}],
  farbe:['Farbüberlagerung',{farbe:'#e0482f',deck:100,misch:'source-over'}],
  verlauf:['Verlaufsüberlagerung',{farbe:'#ffd75e',farbe2:'#c4471d',deck:100,misch:'source-over',winkel:90}],
  innen:['Schatten nach innen',{farbe:'#000000',deck:60,misch:'multiply',winkel:120,abstand:.004,groesse:.006,dicht:0}],
  glut:['Schein nach innen',{farbe:'#fff2b0',deck:75,misch:'screen',groesse:.012,dicht:0}],
  glanz:['Glanz',{farbe:'#000000',deck:50,misch:'multiply',winkel:19,abstand:.008,groesse:.01,um:true}],
  muster:['Musterüberlagerung',{art:'punkte',farbe:'#ffffff',deck:100,misch:'source-over',kachel:.02}],
  kante:['Abgeflachte Kante',{farbe:'#ffffff',farbe2:'#000000',deck:65,winkel:120,groesse:.006}]};
export const hatFx=e=>!!e.fx&&Object.values(e.fx).some(f=>f&&!f.aus)||(e.fuellung??100)<100;
const an=(e,k)=>e.fx?.[k]&&!e.fx[k].aus?e.fx[k]:null;
export const fxRand=e=>{let r=0;for(const k of ['schatten','schein','kontur','innen','glut','kante']){const f=an(e,k);if(f) r=Math.max(r,(f.abstand||0)+Math.max(f.groesse,...(f.mehr||[]).map(k=>k.groesse))*1.6)}return r};
export const skaliereFx=(e,z)=>{if(e.muster) e.muster.kachel*=z;for(const f of Object.values(e.fx||{})) if(f) for(const k of ['abstand','groesse','kachel','px','py']) if(f[k]) f[k]*=z};
const flaeche=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
// eingefärbter, weicher Umriss. Der Weg über den Schatten der Leinwand geht auch in Safari, das keine Filter kennt
function riss(q,farbe,weich=0,dx=0,dy=0){const c=flaeche(q.width,q.height),x=c.getContext('2d'),f=q.width*2+50;x.shadowColor=farbe;x.shadowBlur=weich;x.shadowOffsetX=f+dx;x.shadowOffsetY=dy;x.drawImage(q,-f,0);x.shadowColor='transparent';x.shadowBlur=x.shadowOffsetX=x.shadowOffsetY=0;return c}
function dicker(q,r){ // Umriss um r Pixel verbreitern
  if(r<.3) return q;const c=flaeche(q.width,q.height),x=c.getContext('2d');x.drawImage(q,0,0);for(const k of r>4?[.35,.7,1]:[1]){const R=r*k,n=klemm(Math.ceil(R*2.2),12,64);for(let i=0;i<n;i++){const a=i/n*Math.PI*2;x.drawImage(q,Math.cos(a)*R,Math.sin(a)*R)}}return c}
const gegen=q=>{const c=flaeche(q.width,q.height),x=c.getContext('2d');x.fillRect(0,0,c.width,c.height);x.globalCompositeOperation='destination-out';x.drawImage(q,0,0);return c};
const schnitt=(c,q,art='destination-in')=>{const x=c.getContext('2d');x.globalCompositeOperation=art;x.drawImage(q,0,0);return c};
const halo=(q,f,B,dx=0,dy=0)=>{const g=f.groesse*B,d=(f.dicht||0)/100;return riss(dicker(q,g*d),f.farbe,g*(1-d),dx,dy)};
const weg=(f,B)=>{const a=(f.winkel??120)*Math.PI/180;return [-Math.cos(a)*(f.abstand??f.groesse/2)*B,Math.sin(a)*(f.abstand??f.groesse/2)*B]};
// ---- Muster: eingebautes oder eigenes Bild als Kachel. f = {art oder bild, farbe, kachel Breite als Anteil der Bildbreite, px, py}
export const MUSTER={punkte:'Punkte',streifen:'Streifen',karo:'Karo',gitter:'Gitter',zickzack:'Zickzack'};
const fertig=new Map();export function kachel(f,bilder){
  if(f.bild) return bilder.get(f.bild)||null;const k=f.art+f.farbe;let c=fertig.get(k);if(c) return c;c=flaeche(256,256);const x=c.getContext('2d');x.fillStyle=x.strokeStyle=f.farbe||'#ffffff';
  if(f.art==='streifen'){x.lineWidth=90.5;for(const d of [-256,0,256]){x.beginPath();x.moveTo(d-64,320);x.lineTo(d+320,-64);x.stroke()}}else if(f.art==='karo'){x.fillRect(0,0,128,128);x.fillRect(128,128,128,128)}else if(f.art==='gitter'){x.fillRect(0,0,256,24);x.fillRect(0,0,24,256)}
  else if(f.art==='zickzack'){x.lineWidth=46;x.lineJoin='miter';for(const d of [-256,0,256]){x.beginPath();x.moveTo(-64,d+256);x.lineTo(64,d+128);x.lineTo(192,d+256);x.lineTo(320,d+128);x.stroke()}}else for(const [a,b] of [[64,64],[192,192]]){x.beginPath();x.arc(a,b,40,0,7);x.fill()}
  fertig.set(k,c);if(fertig.size>12) fertig.delete(fertig.keys().next().value);return c}
export function kachele(x,f,bilder,B,ox,oy,l,o,w,h){ // Rechteck l,o,w,h füllen, Kacheln beginnen bei ox,oy
  let q=kachel(f,bilder);if(!q) return;const W=Math.max(1,f.kachel*B),H=W*q.height/q.width;if(W<q.width){const c=flaeche(Math.max(1,Math.round(W)),Math.max(1,Math.round(H))),y=c.getContext('2d');y.imageSmoothingQuality='high';y.drawImage(q,0,0,c.width,c.height);q=c}
  const a=W/q.width,b=H/q.height;ox+=(f.px||0)*B;oy+=(f.py||0)*B;x.save();x.translate(ox,oy);x.scale(a,b);x.fillStyle=x.createPattern(q,'repeat');x.fillRect((l-ox)/a,(o-oy)/b,w/a,h/b);x.restore();
}
// c: Ebene samt Maske auf eigener Fläche, innen: gleiche Fläche mit dem Zugeschnittenen. B: Bildbreite in Pixeln, R: Rechteck der Form.
// Ergebnis: Teile unter der Ebene und die Ebene selbst mit allem, was innerhalb ihrer Form liegt
export function wende(e,c,inhalt,B,durchscheinend,R,bilder){
  const unten=[],fuell=(e.fuellung??100)/100,loch=durchscheinend||fuell<1;let f;
  const u=(name,k,f)=>{if(loch) schnitt(k,c,'destination-out');unten.push({name,c:k,deck:f.deck/100,misch:f.misch})};
  if(f=an(e,'schatten')) u('Schatten',halo(c,f,B,...weg(f,B)),f);
  if(f=an(e,'schein')) u('Schein',halo(c,f,B),f);
  const K=an(e,'kontur'),kr=K?K.groesse*B:0;
  // mehrere Konturen: die obere spart die unteren aus
  const ringe=(q,nicht)=>{const l=[];let frei=null;for(const k of K?[K,...(K.mehr||[])]:[]){if(k.lage===nicht) continue;const d=dicker(q(),k.groesse*B/(k.lage==='mitte'?2:1)),r=riss(d,k.farbe);if(frei) schnitt(r,frei,'destination-out');l.unshift([r,k]);if(frei){const m=flaeche(c.width,c.height),x=m.getContext('2d');x.drawImage(frei,0,0);x.drawImage(d,0,0);frei=m}else frei=d}return l};
  for(const [r,k] of ringe(()=>c,'innen')) u('Kontur',r,k);
  const oben=[],o=(k,f,deck=f.deck,misch=f.misch)=>oben.push({c:schnitt(k,c),deck:deck/100,misch}),I=()=>I.c??=gegen(c);
  if(f=an(e,'muster')){const k=flaeche(c.width,c.height);kachele(k.getContext('2d'),f,bilder,B,f.an==='foto'?R.fx:R.x,f.an==='foto'?R.fy:R.y,0,0,k.width,k.height);o(k,f)}
  if(f=an(e,'verlauf')){const k=flaeche(c.width,c.height),x=k.getContext('2d'),a=(f.winkel??90)*Math.PI/180,C=Math.cos(a),S=-Math.sin(a),mx=R.x+R.w/2,my=R.y+R.h/2,l=(Math.abs(C)*R.w+Math.abs(S)*R.h)/2,g=f.kreis?x.createRadialGradient(mx,my,0,mx,my,Math.max(R.w,R.h)/2):x.createLinearGradient(mx-C*l,my-S*l,mx+C*l,my+S*l);stufe(g,f.stufen||[[0,f.farbe2],[1,f.farbe]]);x.fillStyle=g;x.fillRect(0,0,k.width,k.height);o(k,f)}
  if(f=an(e,'farbe')) o(riss(c,f.farbe),f);
  if(f=an(e,'glanz')){ // zwei versetzte, weiche Umrisse; was nur in einem liegt, glänzt
    const [dx,dy]=weg(f,B),k=riss(c,f.farbe,f.groesse*B,dx,dy),b=riss(c,f.farbe,f.groesse*B,-dx,-dy);let x=k.getContext('2d');x.globalCompositeOperation='xor';x.drawImage(b,0,0);let q=k;if(f.um){q=flaeche(c.width,c.height);x=q.getContext('2d');x.fillStyle=f.farbe;x.fillRect(0,0,q.width,q.height);x.globalCompositeOperation='destination-out';x.drawImage(k,0,0)}o(q,f)}
  if(f=an(e,'glut')) o(halo(I(),f,B),f);
  if(f=an(e,'innen')) o(halo(I(),f,B,...weg(f,B)),f);
  if(f=an(e,'kante')){const [dx,dy]=weg(f,B);o(riss(I(),f.farbe,f.groesse*B,dx,dy),f,f.deck,'screen');o(riss(I(),f.farbe2,f.groesse*B,-dx,-dy),f,f.deck,'multiply')}
  for(const [r,k] of ringe(I,'aussen')) o(r,k);
  const m=flaeche(c.width,c.height),x=m.getContext('2d');if(fuell<1||!oben.length){x.globalAlpha=fuell;x.drawImage(inhalt,0,0)}else{x.drawImage(inhalt,0,0);for(let i=0;i<7;i++){const k=flaeche(c.width,c.height);k.getContext('2d').drawImage(m,0,0);x.globalCompositeOperation='destination-over';x.drawImage(k,0,0)}}
  // Hat die Ebene einen eigenen Mischmodus, verrechnet Photoshop jeden inneren Effekt einzeln mit dem Hintergrund
  if(e.misch&&!e.fxgruppe&&oben.length) return {unten,mitte:fuell===1?schnitt(m,c)||m:m,innen:oben.map(t=>({...t,misch:!t.misch||t.misch==='source-over'?e.misch:t.misch}))};
  for(const t of oben){x.globalCompositeOperation=t.misch||'source-over';x.globalAlpha=t.deck;x.drawImage(t.c,0,0)}x.globalAlpha=1;if(oben.length&&fuell===1) schnitt(m,c);
  return {unten,mitte:m};
}

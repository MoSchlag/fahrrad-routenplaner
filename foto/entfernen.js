// Dinge aus dem Foto entfernen: Fläche vorbereiten, im Worker füllen lassen, Ergebnis platzsparend ablegen und für die Grafikkarte auspacken.
import {abstand} from './fuellen.js';
const FEIN=1600,ZELLEN=60000; // längste Seite des Rasters, höchste Zahl gefüllter Zellen je Stelle
const SCHRITT=4;              // Farbanpassung liegt gröber vor
const zu64=b=>{let t='';for(let j=0;j<b.length;j+=8192) t+=String.fromCharCode(...b.subarray(j,j+8192));return btoa(t)},von64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));

// Versatz zeilenweise: „wie darüber“ oder „neuer Wert“, jeweils mit Länge. Außerhalb der Lücke gilt der Wert LEER
const LEER=-32768;
function packe(dx,dy,w,h){
  const b=[],zahl=n=>{while(n>127){b.push(n&127|128);n>>>=7}b.push(n)},zick=n=>zahl(n<0?-n*2-1:n*2),n=w*h;let i=0;
  const oben=i=>i<w?dx[i]===LEER:dx[i]===dx[i-w]&&dy[i]===dy[i-w];
  while(i<n){let k=0;while(i+k<n&&oben(i+k)) k++;if(k){zahl(k*2);i+=k;continue}
    k=1;while(i+k<n&&dx[i+k]===dx[i]&&dy[i+k]===dy[i]&&!oben(i+k)) k++;zahl(k*2+1);if(dx[i]===LEER) zick(LEER);else{zick(dx[i]);zick(dy[i])}i+=k}
  return zu64(Uint8Array.from(b));
}
function entpacke(t,w,h){
  const b=von64(t),n=w*h,dx=new Int16Array(n).fill(LEER),dy=new Int16Array(n);let p=0,i=0;
  const zahl=()=>{let v=0,f=1,x;do{x=b[p++];v+=(x&127)*f;f*=128}while(x&128&&p<b.length);return v},zick=()=>{const v=zahl();return v%2?-(v+1)/2:v/2};
  while(p<b.length&&i<n){const v=zahl(),k=Math.min(n-i,Math.floor(v/2));if(!k) break;if(v%2){const x=zick(),y=x===LEER?0:zick();dx.fill(x,i,i+k);dy.fill(y,i,i+k)}else for(let j=i;j<i+k;j++) if(j>=w){dx[j]=dx[j-w];dy[j]=dy[j-w]}i+=k}
  return {dx,dy};
}
// Deckung: am Rand der Stelle weich
function deckung(loch,w,h,S){const W=w+2,l=new Uint8Array(W*(h+2));for(let y=0;y<h;y++)for(let x=0;x<w;x++) l[(y+1)*W+x+1]=loch[y*w+x];
  // liegt die Stelle am Bildrand, geht sie dort nicht aus
  const {x:X,y:Y,gw,gh}=S;for(let y=0;y<h+2;y++){if(!X) l[y*W]=l[y*W+1];if(X+w>=gw) l[y*W+W-1]=l[y*W+W-2]}for(let x=0;x<W;x++){if(!Y) l[x]=l[W+x];if(Y+h>=gh) l[(h+1)*W+x]=l[h*W+x]}
  const d=abstand(l,W,h+2),a=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const t=Math.min(1,Math.max(0,d[(y+1)*W+x+1]-.4)/2.4);a[y*w+x]=t*t*(3-2*t)}return a}
const ausgepackt=new Map(); // zuletzt benutzte Stellen
function stelle(S){let a=ausgepackt.get(S.id);if(a&&a.v===S.v) return a;const {w,h}=S,{dx,dy}=entpacke(S.v,w,h),loch=Uint8Array.from(dx,v=>v===LEER?0:1);a={v:S.v,dx,dy,loch,a:deckung(loch,w,h,S),g:new Int8Array(von64(S.g).buffer)};ausgepackt.set(S.id,a);if(ausgepackt.size>40) ausgepackt.delete(ausgepackt.keys().next().value);return a}

// Karten für die Grafikkarte: ort (Versatz in Bildanteilen, 9 = keiner) und ton (Farbanpassung, Deckung)
export function karten(L){
  let gw=2,gh=2;for(const S of L) if(S.gw>gw){gw=S.gw;gh=S.gh}const ort=new Float32Array(gw*gh*2).fill(9),ton=new Float32Array(gw*gh*4);
  for(const S of L){const P=stelle(S),fx=S.gw/gw,fy=S.gh/gh,gb=Math.ceil(S.w/SCHRITT)+1;
    for(let y=Math.max(0,Math.floor(S.y/fy));y<Math.min(gh,Math.ceil((S.y+S.h)/fy));y++)for(let x=Math.max(0,Math.floor(S.x/fx));x<Math.min(gw,Math.ceil((S.x+S.w)/fx));x++){
      const u=(x+.5)*fx-S.x,v=(y+.5)*fy-S.y,X=Math.floor(u),Y=Math.floor(v);if(X<0||Y<0||X>=S.w||Y>=S.h) continue;const q=Y*S.w+X;if(!P.loch[q]) continue;const i=y*gw+x;
      ort[i*2]=P.dx[q]/S.gw;ort[i*2+1]=P.dy[q]/S.gh;ton[i*4+3]=Math.max(ton[i*4+3],P.a[q]);
      const a=u/SCHRITT,b=v/SCHRITT,A=Math.min(gb-2,Math.floor(a)),C=Math.floor(b),f=Math.min(1,a-A),g=b-C;for(let k=0;k<3;k++){const o=(m,n)=>P.g[((C+n)*gb+A+m)*3+k]||0;ton[i*4+k]=((o(0,0)*(1-f)+o(1,0)*f)*(1-g)+(o(0,1)*(1-f)+o(1,1)*f)*g)/100}}}
  return {gw,gh,ort,ton};
}
// dieselbe Ersetzung im kleinen Übersichtsbild (lineare Werte), aus dem Tiefen, Klarheit und Dunst rechnen
export function imKleinen({w,h,F},K){
  const N=Float32Array.from(F);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=Math.floor((y+.5)/h*K.gh)*K.gw+Math.floor((x+.5)/w*K.gw),a=K.ton[i*4+3];if(!a||K.ort[i*2]>8) continue;
    const X=Math.max(0,Math.min(w-1,Math.round(x+K.ort[i*2]*w))),Y=Math.max(0,Math.min(h-1,Math.round(y+K.ort[i*2+1]*h)));for(let k=0;k<3;k++) N[(y*w+x)*3+k]=F[(y*w+x)*3+k]*(1-a)+F[(Y*w+X)*3+k]*2**K.ton[i*4+k]*a}
  return {w,h,F:N};
}

// ---- Berechnen
const leinwand=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function striche(x,l,w,h){x.lineCap=x.lineJoin='round';x.strokeStyle='#fff';for(const z of l){x.globalCompositeOperation=z.weg?'destination-out':'source-over';x.lineWidth=Math.max(2,2*z.r*w);x.beginPath();z.p.forEach((q,i)=>i?x.lineTo(q[0]*w,q[1]*h):x.moveTo(q[0]*w,q[1]*h));if(z.p.length===1) x.lineTo(z.p[0][0]*w+.01,z.p[0][1]*h);x.stroke()}}
// auswahl: {striche, m:{m,w,h}, stellen:[fertige Stellen]} → Zellen im Raster w×h
function flaeche(A,w,h){
  const c=leinwand(w,h),x=c.getContext('2d',{willReadFrequently:true});
  if(A.m){const t=leinwand(A.m.w,A.m.h),I=new ImageData(t.width,t.height);for(let i=0;i<A.m.m.length;i++) I.data[i*4+3]=A.m.m[i]*255;t.getContext('2d').putImageData(I,0,0);x.imageSmoothingQuality='high';x.drawImage(t,0,0,w,h)}
  if(A.m){const I=x.getImageData(0,0,w,h),l=weite(Uint8Array.from({length:w*h},(_,i)=>I.data[i*4+3]>90?1:0),w,h,4);for(let i=0;i<l.length;i++) I.data[i*4+3]=l[i]*255;x.putImageData(I,0,0)}
  striche(x,A.striche||[],w,h);const d=x.getImageData(0,0,w,h).data,l=new Uint8Array(w*h);for(let i=0;i<l.length;i++) l[i]=d[i*4+3]>70?1:0;
  for(const S of A.stellen||[]) trage(l,w,h,S);return l;
}
function trage(l,w,h,S){const P=stelle(S);for(let y=Math.floor(S.y/S.gh*h);y<Math.min(h,Math.ceil((S.y+S.h)/S.gh*h));y++)for(let x=Math.floor(S.x/S.gw*w);x<Math.min(w,Math.ceil((S.x+S.w)/S.gw*w));x++){const X=Math.floor((x+.5)/w*S.gw)-S.x,Y=Math.floor((y+.5)/h*S.gh)-S.y;if(X>=0&&Y>=0&&X<S.w&&Y<S.h&&P.loch[Y*S.w+X]) l[y*w+x]=1}}
function weite(l,w,h,r){const u=Uint8Array.from(l,v=>v?0:1),d=abstand(u,w,h);return Uint8Array.from(d,v=>v<=r?1:0)} // um r Zellen vergrößern
function stuecke(l,w,h){ // getrennte Flecken; nahe beieinander zählt als einer
  const z=weite(l,w,h,10),nr=new Int32Array(w*h),aus=[];for(let s=0;s<z.length;s++){if(!z[s]||nr[s]) continue;const k=aus.length+1,q=[s];nr[s]=k;let n=0,a=w,b=0,c=h,d=0;
    for(let p=0;p<q.length;p++){const i=q[p],x=i%w,y=i/w|0;if(l[i]){n++;a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y)}for(const j of [x?i-1:-1,x<w-1?i+1:-1,i-w,i+w]) if(j>=0&&j<z.length&&z[j]&&!nr[j]){nr[j]=k;q.push(j)}}
    if(n>1) aus.push({k,n,a,b,c,d})}
  return {nr,aus};
}
const rechne=(d,melde)=>new Promise((ja,nein)=>{const w=new Worker(new URL('./fuellen.js',import.meta.url),{type:'module'});w.onmessage=({data:e})=>{if(e.t!==undefined) return melde(e.t);w.terminate();e.fehler?nein(new Error(e.fehler)):ja(e.r)};w.onerror=e=>{w.terminate();nein(new Error(e.message||'Worker'))};w.postMessage(d)});
// bild(w,h): heutiger Stand des Fotos als Canvas; fertig: Stellen, die schon entfernt sind (von dort wird nicht abgeschrieben)
export async function entferne({B,H,bild,fertig=[],saat=1,...A},melde=()=>{}){
  const z0=Math.min(1,FEIN/Math.max(B,H)),W0=Math.round(B*z0),H0=Math.round(H*z0),l0=flaeche(A,W0,H0),{nr,aus}=stuecke(l0,W0,H0);if(!aus.length) return [];
  if(aus.reduce((s,a)=>s+a.n,0)>W0*H0*.45) throw new Error('Die Fläche ist zu groß. Es muss genug Foto zum Auffüllen übrig bleiben.');
  const neu=[];
  for(const [i,T] of aus.entries()){
    const f=Math.min(1,Math.sqrt(ZELLEN/T.n)),gw=Math.max(64,Math.round(W0*f)),gh=Math.max(64,Math.round(H0*f));
    let loch=new Uint8Array(gw*gh);const tabu=new Uint8Array(gw*gh);for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){const q=Math.floor((y+.5)/gh*H0)*W0+Math.floor((x+.5)/gw*W0);if(l0[q]){if(nr[q]===T.k) loch[y*gw+x]=1;else tabu[y*gw+x]=1}}
    for(const S of [...fertig]) trage(tabu,gw,gh,S);loch=weite(loch,gw,gh,A.stellen?0:3);
    if(A.dinge){ // Personen und Motive nicht als Vorlage nehmen, außer die Stelle liegt selbst darauf (Retusche im Gesicht)
      const D=A.dinge,auf=new Uint8Array(gw*gh);for(let y=0;y<gh;y++)for(let x=0;x<gw;x++) auf[y*gw+x]=D.m[Math.floor((y+.5)/gh*D.h)*D.w+Math.floor((x+.5)/gw*D.w)]>.5?1:0;
      const um=weite(loch,gw,gh,6);let n=0,z=0;for(let j=0;j<um.length;j++) if(um[j]&&!loch[j]){n++;z+=auf[j]}if(z<n*.5){const w=weite(auf,gw,gh,3);for(let j=0;j<w.length;j++) if(w[j]&&!loch[j]) tabu[j]=1}}
    let a=gw,b=0,c=gh,d=0;for(let j=0;j<loch.length;j++) if(loch[j]){const x=j%gw,y=j/gw|0;a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y)}
    const w=b-a+1,h=d-c+1,rand=Math.max(70,Math.round(Math.max(w,h)*1.1)),l=Math.max(0,a-rand),o=Math.max(0,c-rand),fw=Math.min(gw,b+rand+1)-l,fh=Math.min(gh,d+rand+1)-o;
    const px=bild(gw,gh).getContext('2d',{willReadFrequently:true}).getImageData(l,o,fw,fh).data,F=new Float32Array(fw*fh*3),L=new Uint8Array(fw*fh),V=new Uint8Array(fw*fh);
    for(let y=0;y<fh;y++)for(let x=0;x<fw;x++){const p=y*fw+x,q=(y+o)*gw+x+l;L[p]=loch[q];V[p]=tabu[q];for(let k=0;k<3;k++) F[p*3+k]=px[p*4+k]}
    const r=await rechne({w:fw,h:fh,c:F,loch:L,tabu:V,saat},t=>melde((i+t)/aus.length));
    const dx=new Int16Array(w*h).fill(LEER),dy=new Int16Array(w*h),gb=Math.ceil(w/SCHRITT)+1,gg=Math.ceil(h/SCHRITT)+1,g=new Int8Array(gb*gg*3);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=(y+c-o)*fw+x+a-l;if(L[p]){dx[y*w+x]=r.dx[p];dy[y*w+x]=r.dy[p]}}
    for(let y=0;y<gg;y++)for(let x=0;x<gb;x++){let n=0;const s=[0,0,0];for(let R=SCHRITT;!n&&R<=SCHRITT*3;R+=SCHRITT)for(let j=-R+1;j<R;j++)for(let k=-R+1;k<R;k++){const X=x*SCHRITT+k+a-l,Y=y*SCHRITT+j+c-o,p=Y*fw+X;if(X<0||Y<0||X>=fw||Y>=fh||!L[p]) continue;n++;for(let m=0;m<3;m++) s[m]+=r.g[p*3+m]}for(let m=0;m<3;m++) g[(y*gb+x)*3+m]=n?Math.round(s[m]/n*100):0}
    neu.push({id:'w'+Date.now().toString(36)+Math.random().toString(36).slice(2,7),gw,gh,x:a,y:c,w,h,saat,v:packe(dx,dy,w,h),g:zu64(new Uint8Array(g.buffer))});
  }
  return neu;
}

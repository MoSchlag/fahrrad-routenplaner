// Worker: füllt eine Lücke im Bild aus der Umgebung (häufige Verschiebungen finden, dann Nähte per kleinstem Schnitt legen).
// Ergebnis sind keine Bildpunkte, sondern je Zelle der Versatz zur Stelle, von der abgeschrieben wird, und eine weiche Farbanpassung.
// Dadurch bleibt alles bearbeitbar und gilt für jede Auflösung desselben Fotos.
const R=3;
function wuerfel(a){return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
// Abstand zum nächsten Punkt außerhalb der Lücke; der Bildrand zählt nicht als außerhalb
export function abstand(l,w,h){
  const d=new Float32Array(w*h);for(let i=0;i<d.length;i++) d[i]=l[i]?1e4:0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(!d[i]) continue;if(x) d[i]=Math.min(d[i],d[i-1]+1);if(y){d[i]=Math.min(d[i],d[i-w]+1);if(x) d[i]=Math.min(d[i],d[i-w-1]+1.414);if(x<w-1) d[i]=Math.min(d[i],d[i-w+1]+1.414)}}
  for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;if(!d[i]) continue;if(x<w-1) d[i]=Math.min(d[i],d[i+1]+1);if(y<h-1){d[i]=Math.min(d[i],d[i+w]+1);if(x<w-1) d[i]=Math.min(d[i],d[i+w+1]+1.414);if(x) d[i]=Math.min(d[i],d[i+w-1]+1.414)}}
  return d;
}
function halb({w,h,c,loch}){ // halbe Größe; eine Zelle gilt als Lücke, sobald ein Teil fehlt
  const W=w>>1,H=h>>1,n={w:W,h:H,c:new Float32Array(W*H*3),loch:new Uint8Array(W*H)};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const o=y*W+x;for(let j=0;j<2;j++)for(let i=0;i<2;i++){const q=(y*2+j)*w+x*2+i;n.loch[o]|=loch[q];for(let k=0;k<3;k++) n.c[o*3+k]+=c[q*3+k]/4}}
  return n;
}
function quellen({w,h,loch}){ // Mittelpunkte, deren ganzes Fenster bekannt ist
  const S=new Int32Array((w+1)*(h+1));for(let y=0;y<h;y++){let z=0;for(let x=0;x<w;x++){z+=loch[y*w+x]?1:0;S[(y+1)*(w+1)+x+1]=S[y*(w+1)+x+1]+z}}
  const gut=new Uint8Array(w*h),l=[];for(let y=R;y<h-R;y++)for(let x=R;x<w-R;x++){const a=x-R,b=x+R+1,o=(y-R)*(w+1),u=(y+R+1)*(w+1);if(!(S[u+b]-S[u+a]-S[o+b]+S[o+a])){gut[y*w+x]=1;l.push(y*w+x)}}
  return {gut,l};
}
// Welche Verschiebungen kommen im Bild oft vor? Muster wie Pflaster, Zäune und Fassaden wiederholen sich in festen Abständen.
function verschiebungen(B,anzahl,zufall){
  const {w,h,c}=B,{gut,l}=quellen(B);if(l.length<30) throw new Error('Rundherum ist zu wenig Bild zum Auffüllen.');
  const fern=Math.max(4,Math.max(w,h)/16),f2=fern*fern,n=new Int32Array(w*h).fill(-1),d=new Float32Array(w*h);
  const mass=(p,q,bis)=>{let e=0;for(let j=-R;j<=R;j++){for(let i=-R;i<=R;i++){const P=(p+j*w+i)*3,Q=(q+j*w+i)*3,r=c[P]-c[Q],g=c[P+1]-c[Q+1],b=c[P+2]-c[Q+2];e+=r*r+g*g+b*b}if(e>=bis) return 1e12}return e},
    weit=(p,q)=>{const x=p%w-q%w,y=(p/w|0)-(q/w|0);return x*x+y*y>=f2};
  for(const p of l){let q=l[zufall()*l.length|0];for(let t=0;t<9&&!weit(p,q);t++) q=l[zufall()*l.length|0];n[p]=q;d[p]=weit(p,q)?mass(p,q,1e12):1e12}
  for(let lauf=0;lauf<5;lauf++){const vorw=lauf%2===0,v=vorw?-1:1;for(let t=0;t<l.length;t++){const p=l[vorw?t:l.length-1-t];let b=d[p],q=n[p];const pruef=k=>{if(k===q||k<0||k>=gut.length||!gut[k]||!weit(p,k)) return;const e=mass(p,k,b);if(e<b){b=e;q=k}};
      if(gut[p+v]) pruef(n[p+v]-v);if(gut[p+v*w]) pruef(n[p+v*w]-v*w);
      for(let r=Math.max(w,h);r>=1;r/=2){const X=Math.round(q%w+(zufall()*2-1)*r),Y=Math.round((q/w|0)+(zufall()*2-1)*r);if(X>=0&&Y>=0&&X<w&&Y<h) pruef(Y*w+X)}d[p]=b;n[p]=q}}
  const W=2*w+1,Z=new Float32Array(W*(2*h+1));for(const p of l) if(d[p]<1e11) Z[((n[p]/w|0)-(p/w|0)+h)*W+n[p]%w-p%w+w]++;
  const G=new Float32Array(Z.length);for(let y=2;y<2*h-1;y++)for(let x=2;x<W-2;x++){let s=0;for(let j=-2;j<3;j++)for(let i=-2;i<3;i++){const z=Z[(y+j)*W+x+i];if(z) s+=z*Math.exp(-(i*i+j*j)/2)}G[y*W+x]=s}
  const P=[];for(let y=3;y<2*h-2;y++)for(let x=3;x<W-3;x++){const o=y*W+x,g=G[o];if(g<1.5) continue;let max=true;for(let j=-2;j<3&&max;j++)for(let i=-2;i<3;i++) if((i||j)&&(G[o+j*W+i]>g||G[o+j*W+i]===g&&j*W+i<0)){max=false;break}if(max) P.push([g,x-w,y-h])}
  return P.sort((a,b)=>b[0]-a[0]).slice(0,anzahl).map(p=>[p[1],p[2]]);
}
// Kleinster Schnitt durch ein Netz mit vier Nachbarn (Boykov und Kolmogorov). E: Überschuss je Knoten (+ Quelle, − Senke), C: Kapazitäten. Ergebnis: 1 = Seite der Senke
function schnitt(N,nb,E,C){
  const baum=new Int8Array(N),elt=new Int32Array(N).fill(-1),akt=new Int32Array(N+1),drin=new Uint8Array(N),zeit=new Int32Array(N),weit=new Int32Array(N);let a=0,z=0,uhr=0;const waisen=[]; // elt: Kantenplatz zum Elternknoten, 4 = direkt am Ende, -1 = keiner
  const rein=i=>{if(!drin[i]){drin[i]=1;akt[z]=i;z=(z+1)%(N+1)}};
  for(let i=0;i<N;i++) if(E[i]){baum[i]=E[i]>0?1:-1;elt[i]=4;weit[i]=1;rein(i)}
  let p=-1;
  for(;;){
    if(p<0||!baum[p]){p=-1;while(a!==z){const i=akt[a];a=(a+1)%(N+1);drin[i]=0;if(baum[i]){p=i;break}}if(p<0) break}
    let von=-1,k0=-1;
    for(let k=0;k<4;k++){const q=nb[p*4+k];if(q<0) continue;const r=baum[p]>0?C[p*4+k]:C[q*4+(k^1)];if(r<=1e-6) continue;
      if(!baum[q]){baum[q]=baum[p];elt[q]=k^1;zeit[q]=zeit[p];weit[q]=weit[p]+1;rein(q)}
      else if(baum[q]!==baum[p]){von=p;k0=k;break}
      else if(zeit[q]<=zeit[p]&&weit[q]>weit[p]&&elt[q]!==4){elt[q]=k^1;zeit[q]=zeit[p];weit[q]=weit[p]+1}}
    if(von<0){p=-1;continue}
    // Weg gefunden: so viel wie möglich hindurchschicken
    let s=von,t=nb[von*4+k0],ks=k0;if(baum[von]<0){s=t;t=von;ks=k0^1}let f=C[s*4+ks];
    for(let i=s;;){const k=elt[i];if(k===4){f=Math.min(f,E[i]);break}const v=nb[i*4+k];f=Math.min(f,C[v*4+(k^1)]);i=v}
    for(let i=t;;){const k=elt[i];if(k===4){f=Math.min(f,-E[i]);break}f=Math.min(f,C[i*4+k]);i=nb[i*4+k]}
    C[s*4+ks]-=f;C[t*4+(ks^1)]+=f;
    for(let i=s;;){const k=elt[i];if(k===4){E[i]-=f;if(E[i]<=1e-6){E[i]=0;elt[i]=-1;waisen.push(i)}break}const v=nb[i*4+k];C[v*4+(k^1)]-=f;C[i*4+k]+=f;if(C[v*4+(k^1)]<=1e-6){elt[i]=-1;waisen.push(i)}i=v}
    for(let i=t;;){const k=elt[i];if(k===4){E[i]+=f;if(E[i]>=-1e-6){E[i]=0;elt[i]=-1;waisen.push(i)}break}const v=nb[i*4+k];C[i*4+k]-=f;C[v*4+(k^1)]+=f;if(C[i*4+k]<=1e-6){elt[i]=-1;waisen.push(i)}i=v}
    uhr++;
    while(waisen.length){const i=waisen.pop(),B=baum[i];let best=-1,bd=1e9;
      for(let k=0;k<4;k++){const q=nb[i*4+k];if(q<0||baum[q]!==B||elt[q]<0||(B>0?C[q*4+(k^1)]:C[i*4+k])<=1e-6) continue;
        let j=q,d=0;for(;;){if(zeit[j]===uhr){d+=weit[j];break}const e=elt[j];if(e===4){zeit[j]=uhr;weit[j]=1;d++;break}if(e<0){d=1e9;break}d++;j=nb[j*4+e]}
        if(d<1e9){if(d<bd){bd=d;best=k}for(let j=q,m=d;zeit[j]!==uhr;j=nb[j*4+elt[j]]){zeit[j]=uhr;weit[j]=m--}}}
      if(best>=0){elt[i]=best;zeit[i]=uhr;weit[i]=bd+1}
      else{for(let k=0;k<4;k++){const q=nb[i*4+k];if(q<0||baum[q]!==B) continue;if((B>0?C[q*4+(k^1)]:C[i*4+k])>1e-6) rein(q);if(elt[q]>=0&&elt[q]<4&&nb[q*4+elt[q]]===i){elt[q]=-1;waisen.push(q)}}baum[i]=0}}
  }
  return Uint8Array.from(baum,v=>v<0?1:0);
}
// Farben und Kanten in einem Feld, damit Nähte auch Linien beachten
function merkmale({w,h,c}){const F=new Float32Array(w*h*5),l=i=>c[i*3]*.3+c[i*3+1]*.59+c[i*3+2]*.11;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;F[i*5]=c[i*3];F[i*5+1]=c[i*3+1];F[i*5+2]=c[i*3+2];F[i*5+3]=(l(x<w-1?i+1:i)-l(x?i-1:i))*1.2;F[i*5+4]=(l(y<h-1?i+w:i)-l(y?i-w:i))*1.2}return F}
// wählt je Zelle eine Verschiebung, so dass die Nähte möglichst unsichtbar sind (Alpha-Expansion). name: Int16Array, -1 = bekanntes Bild
function verteile(B,V,name,frei,runden,melde){
  const {w,h,loch}=B,F=merkmale(B),nr=new Int32Array(w*h).fill(-1),N=frei.length;frei.forEach((p,i)=>nr[p]=i);const FERN=4e5;
  const ort=(p,a)=>{if(a<0) return loch[p]?-1:p;const x=p%w+V[a][0],y=(p/w|0)+V[a][1];if(x<0||y<0||x>=w||y>=h) return -1;const q=y*w+x;return loch[q]?-1:q};
  const ein=(p,a,b)=>{const i=ort(p,a),j=ort(p,b);if(i<0||j<0) return -1;let s=0;for(let k=0;k<5;k++){const d=F[i*5+k]-F[j*5+k];s+=d*d}return s};
  const naht=(p,q,a,b)=>{if(a===b) return 0;const u=ein(p,a,b),v=ein(q,a,b);return (u<0&&v<0?8000:u<0?2*v:v<0?2*u:u+v)+6};
  const nb=new Int32Array(N*4).fill(-1),nach=new Int32Array(N*4).fill(-1);frei.forEach((p,i)=>{const x=p%w;[[x<w-1,1],[x>0,-1],[p+w<w*h,w],[p>=w,-w]].forEach(([ok,d],k)=>{if(ok){nach[i*4+k]=p+d;nb[i*4+k]=nr[p+d]}})});
  for(let r=0;r<runden;r++){let anders=0;
    for(let a=0;a<V.length;a++){const E=new Float64Array(N),C=new Float32Array(N*4);let sinn=false; // E>0: bleibt lieber beim alten
      for(let i=0;i<N;i++){const p=frei[i],alt=name[p];let bleib=ort(p,alt)<0?FERN:0,nimm=ort(p,a)<0?FERN:0;if(!nimm) sinn=true;
        for(let k=0;k<4;k++){const q=nach[i*4+k];if(q<0) continue;const j=nb[i*4+k],lq=name[q];if(j<0){bleib+=naht(p,q,alt,lq);nimm+=naht(p,q,a,lq);continue}
          if(k&1) continue;const A=naht(p,q,alt,lq),Bb=naht(p,q,alt,a),Cc=naht(p,q,a,lq);E[i]+=Cc-A;E[j]-=Cc;const t=Bb+Cc-A;if(t>0) C[i*4+k]+=t}
        E[i]+=nimm-bleib}
      if(!sinn) continue;
      const x=schnitt(N,nb,E,C);for(let i=0;i<N;i++) if(x[i]&&name[frei[i]]!==a){name[frei[i]]=a;anders++}
      melde?.((r+(a+1)/V.length)/runden)}
    if(!anders) break}
}
export function fuelle({w,h,c,loch,tabu,saat=1},melde=()=>{}){
  const zufall=wuerfel(saat*7919),zu=Uint8Array.from(loch,(v,i)=>v||tabu[i]?1:0),fein={w,h,c,loch:zu};
  // häufige Verschiebungen im Kleinen suchen, im Großen genau nachstellen
  let such=fein,m=1;while(such.w*such.h>45000){const n=halb(such);if(quellen(n).l.length<400) break;such=n;m*=2}
  let V=verschiebungen(such,saat>1?90:60,zufall);if(saat>1) V=V.filter(()=>zufall()>.4);melde(.25);
  let x0=w,x1=0,y0=h,y1=0,lz=0;for(let i=0;i<loch.length;i++) if(loch[i]){const x=i%w,y=i/w|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);lz++}
  const ring=[];for(let y=Math.max(0,y0-8);y<Math.min(h,y1+9);y+=1)for(let x=Math.max(0,x0-8);x<Math.min(w,x1+9);x++) if(!zu[y*w+x]) ring.push(y*w+x);
  const F=merkmale(fein),schritt=Math.max(1,ring.length/900);
  V=V.map(([a,b])=>{a*=m;b*=m;if(m===1) return [a,b];let best=null;for(let j=-m;j<=m;j++)for(let i=-m;i<=m;i++){let s=0,n=0;for(let t=0;t<ring.length;t+=schritt){const p=ring[t|0],x=p%w+a+i,y=(p/w|0)+b+j;if(x<0||y<0||x>=w||y>=h||zu[y*w+x]) continue;let d=0;for(let k=0;k<5;k++) d+=(F[p*5+k]-F[(y*w+x)*5+k])**2;s+=Math.min(d,4000);n++}if(n>20&&(!best||s/n<best.s)) best={s:s/n,v:[a+i,b+j]}}return best?best.v:[a,b]});
  // Ersatz, falls die Muster nicht überall hinreichen: um die Größe der Lücke zur Seite
  const bw=x1-x0+3,bh=y1-y0+3;for(const [a,b] of [[bw,0],[-bw,0],[0,bh],[0,-bh],[bw/2|0,0],[-bw/2|0,0],[bw,bh],[-bw,bh],[bw,-bh],[-bw,-bh],[bw*1.5|0,0],[-bw*1.5|0,0]]) V.push([a,b]);
  // erst grob verteilen, dann die Nähte in voller Feinheit nachziehen
  let g=1,GB=fein;while(lz/(g*g)>14000){GB=halb(GB);g*=2}const Vg=g===1?V:V.map(v=>v.map(t=>Math.round(t/g))),name=new Int16Array(GB.w*GB.h).fill(-1),frei=[];
  for(let i=0;i<name.length;i++) if(GB.loch[i]){const x=(i%GB.w)*g,y=(i/GB.w|0)*g;let in_=false;for(let j=0;j<g;j++)for(let k=0;k<g;k++) if(loch[(y+j)*w+x+k]) in_=true;if(in_){frei.push(i);name[i]=V.length-1}}
  verteile(GB,Vg,name,frei,3,t=>melde(.25+.55*t));
  let N=name;const offen=[];for(let i=0;i<loch.length;i++) if(loch[i]) offen.push(i);
  if(g>1){N=new Int16Array(w*h).fill(-1);for(const p of offen) N[p]=name[Math.min(GB.h-1,(p/w|0)/g|0)*GB.w+Math.min(GB.w-1,(p%w)/g|0)];for(const p of offen) if(N[p]<0) N[p]=V.length-1;
    const da=[...new Set(offen.map(p=>N[p]))],V2=da.map(i=>V[i]);for(const p of offen) N[p]=da.indexOf(N[p]);
    const saum=offen.filter(p=>{const x=p%w,y=p/w|0;for(const [i,j] of [[g,0],[-g,0],[0,g],[0,-g],[1,0],[-1,0],[0,1],[0,-1]]){const X=x+i,Y=y+j;if(X>=0&&Y>=0&&X<w&&Y<h&&N[Y*w+X]!==N[p]) return true}const q=(y+V2[N[p]][1])*w+x+V2[N[p]][0];return x+V2[N[p]][0]<0||x+V2[N[p]][0]>=w||q<0||q>=w*h||!!zu[q]});
    verteile(fein,V2,N,saum,1,t=>melde(.8+.15*t));V=V2}
  // was trotzdem keine gültige Quelle hat, nimmt die nächste brauchbare
  const nn=new Int32Array(w*h),gute=quellen(fein).l;if(!gute.length) throw new Error('Rundherum ist zu wenig Bild zum Auffüllen.');
  for(const p of offen){const v=V[N[p]],x=p%w+v[0],y=(p/w|0)+v[1];if(x>=0&&y>=0&&x<w&&y<h&&!zu[y*w+x]) nn[p]=y*w+x;else{let b=1e9,q=gute[0];for(let t=0;t<gute.length;t+=7){const k=gute[t],e=(k%w-p%w)**2+((k/w|0)-(p/w|0))**2;if(e<b){b=e;q=k}}nn[p]=q}}
  // Versatz je Zelle und Angleichen der Helligkeit, damit keine Nähte stehen bleiben
  const dx=new Int16Array(w*h),dy=new Int16Array(w*h),O=[];for(let i=0;i<loch.length;i++) if(loch[i]){dx[i]=nn[i]%w-i%w;dy[i]=(nn[i]/w|0)-(i/w|0);O.push(i)}
  const lin=Float32Array.from({length:256},(_,i)=>{i/=255;return i<=.04045?i/12.92:((i+.055)/1.055)**2.4}),L=new Float32Array(w*h*3);for(let i=0;i<L.length;i++) L[i]=Math.log2(lin[Math.max(0,Math.min(255,Math.round(c[i])))]+.006);
  const G=new Float32Array(w*h*3),nb=new Int32Array(O.length*4).fill(-1),z=new Float32Array(O.length*12),kl=v=>Math.max(-.5,Math.min(.5,v)),in_=(x,y)=>x>=0&&y>=0&&x<w&&y<h;
  O.forEach((p,t)=>{const x=p%w,y=p/w|0;[[1,0],[-1,0],[0,1],[0,-1]].forEach(([i,j],k)=>{if(!in_(x+i,y+j)) return;const q=p+i+j*w,o=t*12+k*3;nb[t*4+k]=q;
    if(!loch[q]){const sx=x+i+dx[p],sy=y+j+dy[p];if(in_(sx,sy)) for(let f=0;f<3;f++) z[o+f]=kl(L[q*3+f]-L[(sy*w+sx)*3+f])}
    else if(dx[q]!==dx[p]||dy[q]!==dy[p]){for(const [mx,my] of [[x,y],[x+i,y+j]]){const ax=mx+dx[p],ay=my+dy[p],bx=mx+dx[q],by=my+dy[q];if(in_(ax,ay)&&in_(bx,by)) for(let f=0;f<3;f++) z[o+f]+=kl(L[(by*w+bx)*3+f]-L[(ay*w+ax)*3+f])/2}}})});
  for(let it=0;it<260;it++) for(let m=0;m<O.length;m++){const t=it%2?O.length-1-m:m,p=O[t];for(let f=0;f<3;f++){let s=0,k=0;for(let j=0;j<4;j++){const q=nb[t*4+j];if(q<0) continue;s+=(loch[q]?G[q*3+f]:0)+z[t*12+j*3+f];k++}if(k) G[p*3+f]+=1.85*(s/k-G[p*3+f])}}
  for(let i=0;i<G.length;i++) G[i]=Math.max(-.9,Math.min(.9,G[i]));
  return {dx,dy,g:G};
}
if(typeof WorkerGlobalScope!=='undefined') self.onmessage=e=>{try{const r=fuelle(e.data,t=>postMessage({t}));postMessage({r},[r.dx.buffer,r.dy.buffer,r.g.buffer])}catch(x){postMessage({fehler:x.message})}};

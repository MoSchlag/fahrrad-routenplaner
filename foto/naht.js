// Rechenwerk für Panorama und HDR, läuft als Worker. Kommt ohne fremde Bibliothek aus.
// Ablauf Panorama: markante Punkte suchen, zwischen den Fotos zuordnen, Kameradrehungen und Brennweite schätzen und gemeinsam verfeinern,
// Horizont gerade richten, Helligkeit angleichen, Nähte durch möglichst gleiche Stellen legen, weich überblenden.
'use strict';
const stand=text=>postMessage({t:'stand',text}),wartend=new Map();
const hole=i=>new Promise(r=>{wartend.set(i,r);postMessage({t:'will',i})});
onmessage=e=>{const m=e.data;if(m.t==='bild'){wartend.get(m.i)?.(m);wartend.delete(m.i)}else if(m.t==='start')(m.art==='hdr'?hdr:pano)(m).catch(x=>postMessage({t:'fehler',text:x.message}))};
let saat=7;const zufall=()=>(saat=(saat*1103515245+12345)&0x7fffffff)/0x7fffffff;
// ---- kleine Mathematik, Matrizen zeilenweise
const mul=(A,B)=>{const C=new Array(9);for(let i=0;i<3;i++)for(let j=0;j<3;j++) C[i*3+j]=A[i*3]*B[j]+A[i*3+1]*B[3+j]+A[i*3+2]*B[6+j];return C},tr=A=>[A[0],A[3],A[6],A[1],A[4],A[7],A[2],A[5],A[8]];
const ver=(A,x,y,z)=>[A[0]*x+A[1]*y+A[2]*z,A[3]*x+A[4]*y+A[5]*z,A[6]*x+A[7]*y+A[8]*z],kreuz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)},punkt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const drehung=w=>{const t=Math.hypot(...w);if(t<1e-12) return [1,0,0,0,1,0,0,0,1];const [x,y,z]=w.map(v=>v/t),c=Math.cos(t),s=Math.sin(t),d=1-c;return [c+x*x*d,x*y*d-z*s,x*z*d+y*s,y*x*d+z*s,c+y*y*d,y*z*d-x*s,z*x*d-y*s,z*y*d+x*s,c+z*z*d]};
// ---- Bilder glätten
function glatt(a,w,h,s){const r=Math.max(1,Math.ceil(s*2.5)),k=[];let su=0;for(let i=-r;i<=r;i++){const v=Math.exp(-i*i/2/s/s);k.push(v);su+=v}const b=new Float32Array(a.length),c=new Float32Array(a.length);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=0;for(let i=-r;i<=r;i++) v+=k[i+r]*a[y*w+(x+i<0?0:x+i>=w?w-1:x+i)];b[y*w+x]=v/su}
  for(let y=0;y<h;y++)for(let i=-r;i<=r;i++){const q=(y+i<0?0:y+i>=h?h-1:y+i)*w,f=k[i+r]/su;for(let x=0;x<w;x++) c[y*w+x]+=f*b[q+x]}return c}
// ---- markante Punkte mit Beschreibung ihrer Umgebung, unabhängig von Helligkeit und Drehung
function punkte(b){
  const {w,h,d}=b,g=new Float32Array(w*h);for(let i=0;i<g.length;i++) g[i]=(d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)/255;
  const g1=glatt(g,w,h,1),xx=new Float32Array(w*h),yy=new Float32Array(w*h),xy=new Float32Array(w*h);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,a=g1[i+1]-g1[i-1],c=g1[i+w]-g1[i-w];xx[i]=a*a;yy[i]=c*c;xy[i]=a*c}
  const A=glatt(xx,w,h,1.6),B=glatt(yy,w,h,1.6),C=glatt(xy,w,h,1.6),R=new Float32Array(w*h);for(let i=0;i<R.length;i++) R[i]=(A[i]*B[i]-C[i]*C[i])/(A[i]+B[i]+1e-7);
  const rand=22,nx=14,ny=Math.max(4,Math.round(nx*h/w)),zellen=Array.from({length:nx*ny},()=>[]);for(let y=rand;y<h-rand;y++)for(let x=rand;x<w-rand;x++){const i=y*w+x,v=R[i];if(v<2e-7||v<R[i-1]||v<=R[i+1]||v<R[i-w]||v<=R[i+w]||v<R[i-w-1]||v<R[i-w+1]||v<=R[i+w-1]||v<=R[i+w+1]) continue;zellen[Math.floor(y/h*ny)*nx+Math.floor(x/w*nx)].push([v,x,y])}
  const alle=zellen.flatMap(z=>z.sort((a,b)=>b[0]-a[0]).slice(0,11)),g2=glatt(g,w,h,2.2),g4=glatt(g,w,h,4),n=alle.length,P=new Float32Array(n*2),D=new Float32Array(n*64);let m=0;
  const les=(a,x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,q=j*w+i;return (a[q]*(1-u)+a[q+1]*u)*(1-v)+(a[q+w]*(1-u)+a[q+w+1]*u)*v};
  for(const [,x,y] of alle){const i=y*w+x,wi=Math.atan2(g4[i+w*3]-g4[i-w*3],g4[i+3]-g4[i-3]),c=Math.cos(wi)*3.6,s=Math.sin(wi)*3.6;let su=0,q=0,gut=true;const t=D.subarray(m*64,m*64+64);
    for(let b=0;b<8&&gut;b++)for(let a=0;a<8;a++){const u=a-3.5,v=b-3.5,X=x+u*c-v*s,Y=y+u*s+v*c;if(X<0||Y<0||X>=w-1||Y>=h-1){gut=false;break}const z=les(g2,X,Y);t[b*8+a]=z;su+=z;q+=z*z}
    if(!gut) continue;su/=64;const sd=Math.sqrt(Math.max(q/64-su*su,0));if(sd<.006) continue;for(let k=0;k<64;k++) t[k]=(t[k]-su)/sd/8;P[m*2]=x-w/2+.5;P[m*2+1]=y-h/2+.5;m++}
  return {n:m,P,D,w,h};
}
function zuordnen(a,b){
  const best=new Int32Array(a.n).fill(-1),rueck=new Float32Array(b.n).fill(-2),wer=new Int32Array(b.n);
  for(let i=0;i<a.n;i++){let m1=-2,m2=-2,j1=-1;const o=i*64;for(let j=0;j<b.n;j++){let s=0;const q=j*64;for(let k=0;k<64;k+=4) s+=a.D[o+k]*b.D[q+k]+a.D[o+k+1]*b.D[q+k+1]+a.D[o+k+2]*b.D[q+k+2]+a.D[o+k+3]*b.D[q+k+3];if(s>m1){m2=m1;m1=s;j1=j}else if(s>m2) m2=s;if(s>rueck[j]){rueck[j]=s;wer[j]=i}}
    if(m1>.72&&(1-m1)<.72*(1-m2)) best[i]=j1}
  const l=[];for(let i=0;i<a.n;i++) if(best[i]>=0&&wer[best[i]]===i){const j=best[i];l.push([a.P[i*2],a.P[i*2+1],b.P[j*2],b.P[j*2+1]])}return l;
}
// Drehung zwischen zwei Fotos bei bekannter Brennweite; jeweils zwei Punktpaare genügen
function drehsuche(l,f,runden,tol){
  const n=l.length,a=l.map(m=>norm([m[0],m[1],f])),b=l.map(m=>norm([m[2],m[3],f])),gr=Math.cos(tol/f);let best={n:0};
  for(let r=0;r<runden;r++){const i=Math.floor(zufall()*n),j=Math.floor(zufall()*n);if(i===j) continue;const da=punkt(a[i],a[j]),db=punkt(b[i],b[j]);if(Math.abs(da-db)>.02||da>.99999) continue;
    const drei=(p,q)=>{const x=p,z=norm(kreuz(p,q)),y=kreuz(z,x);return [x[0],y[0],z[0],x[1],y[1],z[1],x[2],y[2],z[2]]},R=mul(drei(b[i],b[j]),tr(drei(a[i],a[j])));let c=0;
    for(let k=0;k<n;k++){const v=a[k],u=b[k];if((R[0]*v[0]+R[1]*v[1]+R[2]*v[2])*u[0]+(R[3]*v[0]+R[4]*v[1]+R[5]*v[2])*u[1]+(R[6]*v[0]+R[7]*v[1]+R[8]*v[2])*u[2]>gr) c++}
    if(c>best.n) best={n:c,R}}
  if(best.R) best.gut=l.filter((m,k)=>punkt(ver(best.R,...a[k]),b[k])>gr);return best;
}
function loese(A,b,n){for(let i=0;i<n;i++){let p=i;for(let j=i+1;j<n;j++) if(Math.abs(A[j*n+i])>Math.abs(A[p*n+i])) p=j;if(Math.abs(A[p*n+i])<1e-14) return null;if(p!==i){for(let k=0;k<n;k++){const t=A[i*n+k];A[i*n+k]=A[p*n+k];A[p*n+k]=t}const t=b[i];b[i]=b[p];b[p]=t}
  for(let j=i+1;j<n;j++){const q=A[j*n+i]/A[i*n+i];if(q){for(let k=i;k<n;k++) A[j*n+k]-=q*A[i*n+k];b[j]-=q*b[i]}}}for(let i=n;i--;){for(let k=i+1;k<n;k++) b[i]-=A[i*n+k]*b[k];b[i]/=A[i*n+i]}return b}
// ---- Lage aller Fotos: {f, k, R[], da[]} für die kleinen Bilder
function lage(pk){
  const n=pk.length,L=Math.max(pk[0].w,pk[0].h),paare=[];
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){if(n>14&&j-i>5) continue;const l=zuordnen(pk[i],pk[j]);if(l.length>=10) paare.push({i,j,l})}
  if(!paare.length) return null;let f=0,best=-1;const werte=[];
  for(let q=.5;q<9;q*=1.16){let s=0;for(const p of paare) s+=Math.min(200,drehsuche(p.l,q*L,90,3.2).n);werte.push([q,s]);if(s>best){best=s;f=q}}
  // bei kleinen Winkeln sind viele Brennweiten gleich gut: dann die mittlere der guten nehmen
  const gute=werte.filter(v=>v[1]>=best*.97).map(v=>v[0]);f=(gute.length?gute[gute.length>>1]:f)*L;
  const gut=[];for(const p of paare){const r=drehsuche(p.l,f,900,3.6);if(r.n>=12&&r.n>5+.2*p.l.length) gut.push({...p,R:r.R,m:r.gut,n:r.n})}if(!gut.length) return null;
  // Baum über die stärksten Verbindungen
  const gruppe=Array.from({length:n},(_,i)=>i),wurzel=i=>gruppe[i]===i?i:gruppe[i]=wurzel(gruppe[i]),kanten=[];gut.sort((a,b)=>b.n-a.n);for(const p of gut){const a=wurzel(p.i),b=wurzel(p.j);if(a!==b){gruppe[a]=b;kanten.push(p)}}
  const zahl=new Map();for(let i=0;i<n;i++) zahl.set(wurzel(i),(zahl.get(wurzel(i))||0)+1);const haupt=[...zahl].sort((a,b)=>b[1]-a[1])[0][0],da=Array.from({length:n},(_,i)=>wurzel(i)===haupt),R=new Array(n);
  const mitte=[];const tiefe=s=>{const d=new Map([[s,0]]),q=[s];for(const x of q) for(const k of kanten) for(const [a,b] of [[k.i,k.j],[k.j,k.i]]) if(a===x&&!d.has(b)){d.set(b,d.get(x)+1);q.push(b)}return Math.max(...d.values())};for(let i=0;i<n;i++) if(da[i]) mitte.push([tiefe(i),i]);const start=mitte.sort((a,b)=>a[0]-b[0])[0][1];
  R[start]=[1,0,0,0,1,0,0,0,1];const q=[start];for(const x of q) for(const k of kanten){if(k.i===x&&!R[k.j]){R[k.j]=mul(k.R,R[x]);q.push(k.j)}else if(k.j===x&&!R[k.i]){R[k.i]=mul(tr(k.R),R[x]);q.push(k.i)}}
  // gemeinsam verfeinern: alle Drehungen, Brennweite und Wölbung des Objektivs
  const S=gut.filter(p=>da[p.i]&&da[p.j]).map(p=>({i:p.i,j:p.j,m:p.m.length>70?p.m.filter((_,k)=>k%Math.ceil(p.m.length/70)===0):p.m}));let k1=0;const N=n*3+2;
  const fehl=(Ri,Rj,f,k,m)=>{const a=1+k*(m[0]*m[0]+m[1]*m[1])/L/L,b=1+k*(m[2]*m[2]+m[3]*m[3])/L/L,w=ver(tr(Ri),m[0]*a,m[1]*a,f),v=ver(Rj,...w);return v[2]<=f*.05?[60,60]:[f*v[0]/v[2]-m[2]*b,f*v[1]/v[2]-m[3]*b]};
  const summe=(R,f,k)=>{let s=0;for(const p of S) for(const m of p.m){const e=Math.hypot(...fehl(R[p.i],R[p.j],f,k,m));s+=e<2?e*e:4*e-4}return s+(k/.05)**2*20};
  let lam=1e-3,alt=summe(R,f,k1);for(let it=0;it<40;it++){const A=new Float64Array(N*N),b=new Float64Array(N),h=1e-5,E=[0,1,2].map(a=>drehung([a===0?h:0,a===1?h:0,a===2?h:0]));
    for(const p of S){const Ri=R[p.i],Rj=R[p.j],Ei=E.map(e=>mul(e,Ri)),Ej=E.map(e=>mul(e,Rj)),id=[p.i*3,p.i*3+1,p.i*3+2,p.j*3,p.j*3+1,p.j*3+2,n*3,n*3+1];for(const m of p.m){const e=fehl(Ri,Rj,f,k1,m),l=Math.hypot(...e),g=l<2?1:2/l,J=[...Ei.map(x=>fehl(x,Rj,f,k1,m)),...Ej.map(x=>fehl(Ri,x,f,k1,m))].map(v=>[(v[0]-e[0])/h,(v[1]-e[1])/h]),f1=fehl(Ri,Rj,f*1.0001,k1,m),kk=fehl(Ri,Rj,f,k1+1e-5,m);J.push([(f1[0]-e[0])/1e-4,(f1[1]-e[1])/1e-4],[(kk[0]-e[0])/1e-5,(kk[1]-e[1])/1e-5]);
      for(let a=0;a<8;a++){b[id[a]]-=g*(J[a][0]*e[0]+J[a][1]*e[1]);for(let c=0;c<8;c++) A[id[a]*N+id[c]]+=g*(J[a][0]*J[c][0]+J[a][1]*J[c][1])}}}
    A[(N-1)*N+N-1]+=20/.0025;b[N-1]-=20/.0025*k1;for(let i=0;i<n;i++) if(!da[i]||i===start) for(let a=0;a<3;a++){const z=i*3+a;for(let c=0;c<N;c++) A[z*N+c]=A[c*N+z]=0;A[z*N+z]=1;b[z]=0}for(let i=0;i<N;i++) A[i*N+i]*=1+lam;
    const x=loese(A,b,N);if(!x) break;const nR=R.map((r,i)=>r&&mul(drehung([x[i*3],x[i*3+1],x[i*3+2]]),r)),nf=Math.max(.35*L,Math.min(14*L,f*(1+Math.max(-.3,Math.min(.3,x[N-2]))))),nk=Math.max(-.3,Math.min(.3,k1+x[N-1])),neu=summe(nR,nf,nk);if(neu<alt){for(let i=0;i<n;i++) R[i]=nR[i];f=nf;k1=nk;lam=Math.max(1e-7,lam*.3);if(alt-neu<alt*1e-5) break;alt=neu}else{lam*=6;if(lam>1e6) break}}
  let nm=0;for(const p of S) nm+=p.m.length;return {f,k:k1,R,da,start,L,fehler:Math.sqrt(alt/nm)};
}
// Horizont gerade: die Querachsen aller Aufnahmen liegen in einer Ebene
function gerade(G){
  const C=new Array(9).fill(0),z=[0,0,0],y=[0,0,0];let n=0;for(const [i,R] of G.R.entries()) if(G.da[i]){n++;const x=[R[0],R[1],R[2]];for(let a=0;a<3;a++){y[a]+=R[3+a];z[a]+=R[6+a];for(let b=0;b<3;b++) C[a*3+b]+=x[a]*x[b]}}
  // kleinster Eigenvektor über wiederholtes Anwenden von (Spur·E−C)
  const sp=C[0]+C[4]+C[8];let v=norm(y);for(let k=0;k<400;k++) v=norm([0,1,2].map(a=>sp*v[a]-(C[a*3]*v[0]+C[a*3+1]*v[1]+C[a*3+2]*v[2])));if(punkt(v,y)<0) v=v.map(a=>-a);
  const ym=norm(y);if(punkt(v,ym)<.8||n<2) v=ym; // übereinander aufgenommen: Mittel der Hochachsen
  let wz=norm(z);const d=punkt(wz,v);wz=Math.abs(d)>.95?norm([0,1,2].map(a=>G.R[G.start][6+a]-punkt(G.R[G.start].slice(6),v)*v[a])):norm(wz.map((a,i)=>a-d*v[i]));const wx=kreuz(v,wz),M=[...wx,...v,...wz];G.R=G.R.map(R=>R&&mul(R,tr(M)));
}
const ARTEN={zylinder:{hin:v=>[Math.atan2(v[0],v[2]),v[1]/Math.hypot(v[0],v[2])],her:(a,b)=>[Math.sin(a),b,Math.cos(a)]},kugel:{hin:v=>[Math.atan2(v[0],v[2]),Math.asin(v[1]/Math.hypot(...v))],her:(a,b)=>[Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)]},flach:{hin:v=>v[2]>.05?[v[0]/v[2],v[1]/v[2]]:null,her:(a,b)=>[a,b,1]}};
// Bereich eines Fotos in der Abwicklung
function bereich(G,i,w,h,art){const r=[1e9,1e9,-1e9,-1e9],Rt=tr(G.R[i]),N=40;let gut=true;for(let a=0;a<=N;a++)for(const [x,y] of [[a/N,0],[a/N,1],[0,a/N],[1,a/N]]){const X=(x-.5)*w,Y=(y-.5)*h,d=1+G.k*(X*X+Y*Y)/G.L/G.L,p=ARTEN[art].hin(ver(Rt,X*d,Y*d,G.f));if(!p){gut=false;continue}r[0]=Math.min(r[0],p[0]);r[1]=Math.min(r[1],p[1]);r[2]=Math.max(r[2],p[0]);r[3]=Math.max(r[3],p[1])}return gut?r:null}
// Bild in die Abwicklung legen; ziel(x,y) je Punkt. z: Bildpunkte je Einheit, o: linke obere Ecke
function lege(G,i,b,art,z,o,X0,Y0,X1,Y1,braucht,setz){
  const s=b.w/G.w[i],f=G.f*s,R=G.R[i],k=G.k/G.L/G.L/s/s,cx=b.w/2-.5,cy=b.h/2-.5,d=b.d,w=b.w,zyl=art==='zylinder',sn=new Float64Array(X1-X0),cs=new Float64Array(X1-X0);for(let x=X0;x<X1;x++){const a=(x+.5)/z+o[0];sn[x-X0]=Math.sin(a);cs[x-X0]=Math.cos(a)}
  for(let y=Y0;y<Y1;y++){const v=(y+.5)/z+o[1],sv=art==='kugel'?Math.sin(v):v,cv=art==='kugel'?Math.cos(v):1;for(let x=X0;x<X1;x++){const g=braucht?braucht(x,y):1;if(!g) continue;let a,c;if(art==='flach'){a=(x+.5)/z+o[0];c=1}else{a=sn[x-X0]*cv;c=cs[x-X0]*cv}
    const W=R[6]*a+R[7]*sv+R[8]*c;if(W<.05) continue;let px=f*(R[0]*a+R[1]*sv+R[2]*c)/W,py=f*(R[3]*a+R[4]*sv+R[5]*c)/W;if(k){const r=px*px+py*py,q=k*r,t=1-q+3*q*q;px*=t;py*=t}px+=cx;py+=cy;if(px<0||py<0||px>=w-1||py>=b.h-1) continue;
    const ix=px|0,iy=py|0,u=px-ix,e=py-iy,q=(iy*w+ix)*4,w0=(1-u)*(1-e),w1=u*(1-e),w2=(1-u)*e,w3=u*e,q2=q+w*4;setz(x,y,d[q]*w0+d[q+4]*w1+d[q2]*w2+d[q2+4]*w3,d[q+1]*w0+d[q+5]*w1+d[q2+1]*w2+d[q2+5]*w3,d[q+2]*w0+d[q+6]*w1+d[q2+2]*w2+d[q2+6]*w3,g)}}
}
// ---- Bildpyramiden
function kleiner(a,w,h){const W=w+1>>1,H=h+1>>1,t=new Float32Array(W*h),b=new Float32Array(W*H);for(let y=0;y<h;y++)for(let x=0;x<W;x++){const q=y*w,i=x*2,l=i?i-1:0,r=i+1<w?i+1:w-1,s=i+2<w?i+2:w-1;t[y*W+x]=(a[q+l]+3*a[q+i]+3*a[q+r]+a[q+s])*.125}
  for(let y=0;y<H;y++){const i=y*2,l=(i?i-1:0)*W,m=i*W,r=(i+1<h?i+1:h-1)*W,s=(i+2<h?i+2:h-1)*W;for(let x=0;x<W;x++) b[y*W+x]=(t[l+x]+3*t[m+x]+3*t[r+x]+t[s+x])*.125}return {a:b,w:W,h:H}}
function groesser(a,w,h,W,H,aus,fak){ // hochgerechnet mal fak zu aus dazu
  for(let y=0;y<H;y++){const v=Math.max(0,Math.min(h-1,(y-.5)/2)),j=v|0,e=v-j,q=j*w,r=(j+1<h?j+1:j)*w;for(let x=0;x<W;x++){const u=Math.max(0,Math.min(w-1,(x-.5)/2)),i=u|0,g=u-i,i2=i+1<w?i+1:i;aus[y*W+x]+=fak*((a[q+i]*(1-g)+a[q+i2]*g)*(1-e)+(a[r+i]*(1-g)+a[r+i2]*g)*e)}}}
const pyramide=(a,w,h,n)=>{const p=[{a,w,h}];for(let i=1;i<n;i++) p.push(kleiner(p[i-1].a,p[i-1].w,p[i-1].h));return p};
function rechteck(voll,w,h){const hoch=new Int32Array(w+1);let best=[0,0,0,0,0];for(let y=0;y<h;y++){for(let x=0;x<w;x++) hoch[x]=voll[y*w+x]?hoch[x]+1:0;const st=[];for(let x=0;x<=w;x++){let l=x;while(st.length&&st[st.length-1][1]>=hoch[x]){const [s,g]=st.pop(),F=g*(x-s);if(F>best[0]) best=[F,s,y-g+1,x,y+1];l=s}st.push([l,hoch[x]])}}return best.slice(1)}

// ---- Panorama
async function pano(m){
  stand('Sucht gemeinsame Stellen …');const kl=m.klein,pk=kl.map(punkte),G=lage(pk);if(!G||G.da.filter(Boolean).length<2) throw new Error('keine gemeinsamen Stellen');
  G.w=kl.map(b=>b.w);gerade(G);const n=kl.length,I=[...Array(n).keys()].filter(i=>G.da[i]);let art=m.projektion;
  const box=a=>{const r=[1e9,1e9,-1e9,-1e9];for(const i of I){const b=bereich(G,i,kl[i].w,kl[i].h,a);if(!b) return null;r[0]=Math.min(r[0],b[0]);r[1]=Math.min(r[1],b[1]);r[2]=Math.max(r[2],b[2]);r[3]=Math.max(r[3],b[3])}return r};
  const kug=box('kugel'),grad=180/Math.PI,breit=(kug[2]-kug[0])*grad,hoch=(kug[3]-kug[1])*grad;if(!ARTEN[art]) art=hoch>95?'kugel':breit<62&&hoch<62?'flach':'zylinder';if(art==='flach'&&(breit>115||hoch>115)) art=hoch>95?'kugel':'zylinder';if(art==='zylinder'&&hoch>130) art='kugel';
  const r=box(art)||box(art='kugel'),B=r[2]-r[0],H=r[3]-r[1];
  // kleine Fassung: Helligkeit, Nähte, Überblendung
  stand('Legt die Fotos übereinander …');const zk=Math.min(G.f,1500/B,Math.sqrt(1.1e6/(B*H))),w=Math.ceil(B*zk),h=Math.ceil(H*zk),N=w*h,o=[r[0],r[1]],L=new Map();
  for(const i of I){const c=[0,1,2].map(()=>new Float32Array(N)),d=new Uint8Array(N);lege(G,i,kl[i],art,zk,o,0,0,w,h,null,(x,y,a,b,e)=>{const q=y*w+x;c[0][q]=a;c[1][q]=b;c[2][q]=e;d[q]=1});L.set(i,{c,d})}
  const g=new Map(I.map(i=>[i,[1,1,1]]));for(let k=0;k<3;k++){const M=I.length,A=new Float64Array(M*M),b=new Float64Array(M);for(let s=0;s<M;s++)for(let t=s+1;t<M;t++){const a=L.get(I[s]),c=L.get(I[t]);let z=0,sa=0,sc=0;for(let q=0;q<N;q+=2) if(a.d[q]&&c.d[q]){const u=a.c[k][q],v=c.c[k][q];if(u>8&&v>8&&u<246&&v<246){z++;sa+=u;sc+=v}}if(z<60) continue;sa/=z;sc/=z;const g=z/N*400;A[s*M+s]+=g*sa*sa/100;A[t*M+t]+=g*sc*sc/100;A[s*M+t]-=g*sa*sc/100;A[t*M+s]-=g*sa*sc/100}for(let s=0;s<M;s++){A[s*M+s]+=12;b[s]+=12}const x=loese(A,b,M);if(x) I.forEach((i,s)=>g.get(i)[k]=Math.max(.55,Math.min(1.8,x[s])))}
  for(const i of I) for(let k=0;k<3;k++){const c=L.get(i).c[k],f=g.get(i)[k];for(let q=0;q<N;q++) c[q]*=f}
  // Nähte: erst fluten, wo sich die Fotos stark unterscheiden; die Fronten treffen sich dann an den ähnlichsten Stellen
  let un=new Float32Array(N);const zahl=new Uint8Array(N);for(let q=0;q<N;q++){let c=0,mi=[1e9,1e9,1e9],ma=[-1,-1,-1];for(const i of I){const t=L.get(i);if(!t.d[q]) continue;c++;for(let k=0;k<3;k++){const v=t.c[k][q];if(v<mi[k]) mi[k]=v;if(v>ma[k]) ma[k]=v}}zahl[q]=c;if(c>1) un[q]=Math.max(ma[0]-mi[0],ma[1]-mi[1],ma[2]-mi[2])}un=glatt(un,w,h,1.5);
  const label=new Int16Array(N).fill(-1),STUFEN=24,eimer=Array.from({length:STUFEN},()=>[]),stufe=q=>Math.min(STUFEN-1,Math.floor(Math.sqrt(un[q])*1.9)),leg=(q,i)=>{label[q]=i;const x=q%w;for(const p of [x?q-1:-1,x<w-1?q+1:-1,q-w,q+w]) if(p>=0&&p<N&&label[p]<0&&zahl[p]) eimer[stufe(p)].push(p,i)};
  for(const i of I){const t=L.get(i).d;let allein=0;for(let q=0;q<N;q++) if(t[q]&&zahl[q]===1) allein++;if(allein<N*.0008){let sx=0,sy=0,c=0;for(let q=0;q<N;q++) if(t[q]){sx+=q%w;sy+=q/w|0;c++}if(c){const q=Math.round(sy/c)*w+Math.round(sx/c);if(t[q]&&label[q]<0) leg(q,i)}}}
  for(let q=0;q<N;q++) if(zahl[q]===1&&label[q]<0) leg(q,I.find(i=>L.get(i).d[q]));
  const kopf=new Int32Array(STUFEN);for(let s=STUFEN-1;s>=0;){if(kopf[s]>=eimer[s].length){s--;continue}const p=eimer[s][kopf[s]++],i=eimer[s][kopf[s]++];if(label[p]>=0||!L.get(i).d[p]) continue;leg(p,i);s=STUFEN-1}
  for(let q=0;q<N;q++) if(label[q]<0&&zahl[q]) label[q]=I.find(i=>L.get(i).d[q]);
  // in mehreren Feinheiten überblenden
  const S=Math.max(3,Math.min(6,Math.floor(Math.log2(Math.min(w,h)))-2)),erg=[0,1,2].map(()=>{const p=pyramide(new Float32Array(N),w,h,S);return p}),gew=pyramide(new Float32Array(N),w,h,S);
  for(const i of I){const t=L.get(i),md=Float32Array.from(t.d),ml=new Float32Array(N);for(let q=0;q<N;q++) ml[q]=label[q]===i?1:0;const Pm=pyramide(md,w,h,S),Pl=pyramide(ml,w,h,S);t.g=ml;for(let s=0;s<S;s++) for(let q=0;q<gew[s].a.length;q++) gew[s].a[q]+=Pm[s].a[q]>.02?Pl[s].a[q]:0;
    for(let k=0;k<3;k++){const P=pyramide(t.c[k],w,h,S).map((p,s)=>{const a=s?p.a:Float32Array.from(p.a);for(let q=0;q<a.length;q++) a[q]=Pm[s].a[q]>.02?a[q]/Pm[s].a[q]:0;return {...p,a}});
      for(let s=0;s<S;s++){const a=Float32Array.from(P[s].a);if(s<S-1){const q=P[s+1];groesser(q.a,q.w,q.h,P[s].w,P[s].h,a,-1)}const z=erg[k][s].a,l=Pl[s].a,mm=Pm[s].a;for(let q=0;q<a.length;q++) if(mm[q]>.02) z[q]+=a[q]*l[q]}}}
  for(let k=0;k<3;k++){for(let s=0;s<S;s++){const a=erg[k][s].a,g=gew[s].a;for(let q=0;q<a.length;q++) a[q]=g[q]>1e-3?a[q]/g[q]:0}for(let s=S-2;s>=0;s--){const p=erg[k][s],u=erg[k][s+1];groesser(u.a,u.w,u.h,p.w,p.h,p.a,1)}}
  // je Foto: weiche Abweichung zum überblendeten Ergebnis und weiches Gewicht
  for(const i of I){const t=L.get(i),md=glatt(Float32Array.from(t.d),w,h,2.2);t.k=[0,1,2].map(k=>{const a=new Float32Array(N);for(let q=0;q<N;q++) a[q]=t.d[q]?erg[k][0].a[q]-t.c[k][q]:0;const b=glatt(a,w,h,2.2);for(let q=0;q<N;q++) b[q]=md[q]>.05?b[q]/md[q]:0;return b});t.g=glatt(t.g,w,h,.9);delete t.c}
  // Ausschnitt ohne leere Ränder
  let voll=new Uint8Array(N);for(let q=0;q<N;q++) voll[q]=zahl[q]?1:0;const v2=new Uint8Array(N);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const q=y*w+x;v2[q]=voll[q]&voll[q-1]&voll[q+1]&voll[q-w]&voll[q+w]}const re=m.schnitt?rechteck(v2,w,h):[0,0,w,h];
  // große Fassung
  const fg=G.f*m.gross/Math.max(kl[G.start].w,kl[G.start].h),bb=(re[2]-re[0])/zk,hh=(re[3]-re[1])/zk,z=Math.min(fg,m.seite/bb,m.seite/hh,Math.sqrt(m.punkte/(bb*hh))),W=Math.floor(bb*z),HH=Math.floor(hh*z),og=[o[0]+re[0]/zk,o[1]+re[1]/zk],aus=new Uint8ClampedArray(W*HH*4),q0=zk/z;
  for(const [nr,i] of I.entries()){stand(`Setzt Foto ${nr+1} von ${I.length} ein …`);const b=await hole(i),t=L.get(i),bo=bereich(G,i,kl[i].w,kl[i].h,art),X0=Math.max(0,Math.floor((bo[0]-og[0])*z)-1),Y0=Math.max(0,Math.floor((bo[1]-og[1])*z)-1),X1=Math.min(W,Math.ceil((bo[2]-og[0])*z)+1),Y1=Math.min(HH,Math.ceil((bo[3]-og[1])*z)+1),f=g.get(i);
    let qi=0,u=0,e=0;const les=a=>(a[qi]*(1-u)+a[qi+1]*u)*(1-e)+(a[qi+w]*(1-u)+a[qi+w+1]*u)*e;
    const wg=(x,y)=>{const a=Math.max(0,Math.min(w-1.001,(x+.5)*q0+re[0]-.5)),c=Math.max(0,Math.min(h-1.001,(y+.5)*q0+re[1]-.5)),ix=a|0,iy=c|0;qi=iy*w+ix;const G=t.g;if(G[qi]+G[qi+1]+G[qi+w]+G[qi+w+1]<.004) return 0;u=a-ix;e=c-iy;return les(G)};
    b.w0=kl[i].w;lege(G,i,b,art,z,og,X0,Y0,X1,Y1,wg,(x,y,r,gr,bl,wert)=>{const p=(y*W+x)*4;aus[p]+=wert*Math.max(0,r*f[0]+les(t.k[0]));aus[p+1]+=wert*Math.max(0,gr*f[1]+les(t.k[1]));aus[p+2]+=wert*Math.max(0,bl*f[2]+les(t.k[2]));aus[p+3]+=wert*255})}
  stand('Fast fertig …');for(let p=0;p<aus.length;p+=4){const a=aus[p+3];if(a>24){const f=a>=252?1:255/a;if(f!==1){aus[p]*=f;aus[p+1]*=f;aus[p+2]*=f}aus[p+3]=255}else aus[p+3]=0}
  postMessage({t:'fertig',w:W,h:HH,d:aus.buffer,fehlt:[...Array(n).keys()].filter(i=>!G.da[i]),art,breit:Math.round(breit),fehler:G.fehler},[aus.buffer]);
}

// ---- Belichtungsreihe zu einem Bild verschmelzen
async function hdr(m){
  stand('Richtet die Fotos aus …');const kl=m.klein,n=kl.length,hell=kl.map(b=>{let s=0;for(let i=0;i<b.d.length;i+=16) s+=b.d[i]*.3+b.d[i+1]*.59+b.d[i+2]*.11;return s/(b.d.length/16)}),ref=[...hell.keys()].sort((a,b)=>Math.abs(hell[a]-118)-Math.abs(hell[b]-118))[0],E=[1,0,0,0,1,0,0,0,1];
  for(const b of kl) if(Math.abs(b.w/b.h-kl[ref].w/kl[ref].h)>.02) throw new Error('verschiedene Formate');
  // benachbarte Helligkeiten aufeinander beziehen, dann passen auch sehr helle und sehr dunkle Fotos
  const folge=[...hell.keys()].sort((a,b)=>hell[a]-hell[b]),pk=folge.map(i=>punkte(kl[i])),G=lage(pk),R=new Array(n),geht=new Array(n).fill(false);G&&folge.forEach((i,k)=>{if(G.da[k]){R[i]=G.R[k];geht[i]=true}});
  const f=G?.f||Math.max(kl[ref].w,kl[ref].h)*1.3;if(geht[ref]){const r0=tr(R[ref]);for(let i=0;i<n;i++) if(geht[i]) R[i]=mul(R[i],r0)}else for(let i=0;i<n;i++) geht[i]=false;
  for(let i=0;i<n;i++){if(!geht[i]) R[i]=E;const wi=Math.acos(Math.min(1,(R[i][0]+R[i][4]+R[i][8]-1)/2));if(wi*f>Math.max(kl[ref].w,kl[ref].h)*.16) throw new Error('verschiedene Ausschnitte')}
  const A={f,k:G&&geht[ref]?G.k:0,R,w:kl.map(b=>b.w),L:G?.L||Math.max(kl[ref].w,kl[ref].h)},b0=kl[ref],z0=m.gross/Math.max(b0.w,b0.h),s=Math.min(z0,Math.sqrt(m.punkte/(b0.w*b0.h))),W=Math.floor(b0.w*s),H=Math.floor(b0.h*s),N=W*H,z=f*s,o=[-b0.w/2/f,-b0.h/2/f],S=Math.max(4,Math.floor(Math.log2(Math.min(W,H)))-3);
  const erg=[0,1,2].map(()=>pyramide(new Float32Array(N),W,H,S)),gew=pyramide(new Float32Array(N),W,H,S),alle=new Uint8Array(N);let bez=null,hr=null,ziel=null;
  const reihe=[ref,...folge.filter(i=>i!==ref)];for(const [nr,i] of reihe.entries()){stand(`Verschmilzt Foto ${nr+1} von ${n} …`);const b=await hole(i),c=[0,1,2].map(()=>new Float32Array(N)),d=new Uint8Array(N);lege(A,i,b,'flach',z,o,0,0,W,H,null,(x,y,r,g,bl)=>{const q=y*W+x;c[0][q]=r/255;c[1][q]=g/255;c[2][q]=bl/255;d[q]=1});b.d=null;
    const g=new Float32Array(N),hist=new Float64Array(256);for(let q=0;q<N;q++){g[q]=c[0][q]*.3+c[1][q]*.59+c[2][q]*.11;if(d[q]){alle[q]++;hist[Math.min(255,g[q]*255|0)]++}}for(let a=1;a<256;a++) hist[a]+=hist[a-1];
    // Bewegtes: auf die Helligkeit des Bezugsfotos umgerechnet muss die Stelle ähnlich aussehen
    let lut=null;if(!bez){bez=g;hr=hist;
      // Wunschhelligkeit je Gegend: Helles soll hell und Dunkles dunkel bleiben, sonst wird die Sonne grau und Kanten bekommen einen Schein
      const P=pyramide(g,W,H,Math.max(3,Math.round(Math.log2(Math.max(W,H)/60))));let u=P[P.length-1];for(let s=P.length-2;s>=0;s--){const a=new Float32Array(P[s].a.length);groesser(u.a,u.w,u.h,P[s].w,P[s].h,a,1);u={a,w:P[s].w,h:P[s].h}}ziel=u.a;for(let q=0;q<N;q++) ziel[q]=.30+.46*Math.max(0,Math.min(1,ziel[q]*.55+g[q]*.45))}else{lut=new Float32Array(256);let j=0;for(let a=0;a<256;a++){const v=hist[a]/hist[255];while(j<255&&hr[j]/hr[255]<v) j++;lut[a]=j/255}}
    const gw=new Float32Array(N);for(let q=0;q<N;q++){if(!d[q]) continue;const x=q%W,r=c[0][q],e=c[1][q],l=c[2][q],mi=(r+e+l)/3,sa=Math.sqrt(((r-mi)**2+(e-mi)**2+(l-mi)**2)/3),k=x&&x<W-1&&q>=W&&q<N-W?Math.abs(4*g[q]-g[q-1]-g[q+1]-g[q-W]-g[q+W]):0,zi=ziel[q],gl=g[q]-zi,rand=x=>x>.97?(x-.97)*(x-.97)*900:0;let v=Math.exp(-gl*gl/.045-rand(r)*.3-rand(e)*.3-rand(l)*.3)*Math.sqrt((k+.02)*(sa+.04))+1e-6;
      if(lut){const a=bez[q];if(a>.06&&a<.94){const u=Math.abs(lut[g[q]*255|0]-a);if(u>.10) v*=Math.exp(-(((u-.10)/.05)**2))}}gw[q]=v}
    const Pw=pyramide(glatt(gw,W,H,1),W,H,S);for(let s=0;s<S;s++) for(let q=0;q<Pw[s].a.length;q++) gew[s].a[q]+=Pw[s].a[q];
    for(let k=0;k<3;k++){const P=pyramide(c[k],W,H,S);for(let s=0;s<S;s++){const a=P[s].a;if(s<S-1){const q=P[s+1];groesser(q.a,q.w,q.h,P[s].w,P[s].h,a,-1)}const e=erg[k][s].a,u=Pw[s].a;for(let q=0;q<a.length;q++) e[q]+=a[q]*u[q]}c[k]=null}}
  stand('Fast fertig …');for(let k=0;k<3;k++){for(let s=0;s<S;s++){const a=erg[k][s].a,g=gew[s].a;for(let q=0;q<a.length;q++) a[q]/=g[q]||1}for(let s=S-2;s>=0;s--){const p=erg[k][s],u=erg[k][s+1];groesser(u.a,u.w,u.h,p.w,p.h,p.a,1)}}
  // ganzen Tonumfang nutzen, aber behutsam
  const h=new Float64Array(1024);for(let q=0;q<N;q+=3) h[Math.max(0,Math.min(1023,(erg[0][0].a[q]*.3+erg[1][0].a[q]*.59+erg[2][0].a[q]*.11)*1023|0))]++;let su=0,lo=0,hi=1023;const ges=Math.ceil(N/3);for(let a=0;a<1024;a++){su+=h[a];if(su<ges*.002) lo=a;if(su<ges*.998) hi=a}lo=Math.min(.12,lo/1023);hi=Math.max(.8,hi/1023);
  const vo=new Uint8Array(N);for(let q=0;q<N;q++) vo[q]=alle[q]===n?1:0;const [x0,y0,x1,y1]=rechteck(vo,W,H),w=x1-x0,hh=y1-y0;if(w<W*.5||hh<H*.5) throw new Error('verschiedene Ausschnitte');
  const aus=new Uint8ClampedArray(w*hh*4);for(let y=0;y<hh;y++)for(let x=0;x<w;x++){const q=(y+y0)*W+x+x0,p=(y*w+x)*4;for(let k=0;k<3;k++) aus[p+k]=(erg[k][0].a[q]-lo)/(hi-lo)*.985*255+1;aus[p+3]=255}
  postMessage({t:'fertig',w,h:hh,d:aus.buffer,fehlt:[],lose:geht.filter(v=>!v).length},[aus.buffer]);
}

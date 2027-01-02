// Gerade Linien: Perspektive und Wölbung. Gespeichert als settings.form = {v,h,d,g,w,o}:
// v senkrecht, h waagerecht kippen (-100..100), d drehen (Grad), g Größe (%), b geschätzte Brennweite (nur von der Automatik), w Wölbung (-100..100), o Bildlage, in der das gilt.
import {strecke} from './objektiv.js';
const LAGE={1:[1,0,0,1],2:[-1,0,0,1],3:[-1,0,0,-1],4:[1,0,0,-1],5:[0,1,1,0],6:[0,-1,1,0],7:[0,-1,-1,0],8:[0,1,-1,0]};
export const neueForm=o=>({v:0,h:0,d:0,g:100,w:0,o:o||1});
export const ohneForm=f=>!f||!f.v&&!f.h&&!f.d&&!f.w&&f.g===100;
const mal=(a,b)=>{const r=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++) r.push(a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j]);return r}; // zeilenweise
function inv(m){const [a,b,c,d,e,f,g,h,i]=m,A=e*i-f*h,B=f*g-d*i,C=d*h-e*g,D=a*A+b*B+c*C;return [A,c*h-b*i,b*f-c*e,B,a*i-c*g,c*d-a*f,C,b*g-a*h,a*e-b*d].map(x=>x/D)}
const GRAD=.3*Math.PI/180,BRENN=1.35; // 100 entspricht 30 Grad Kamerakippung bei leichtem Weitwinkel
// begradigtes Bild → Original, beide um die Mitte, aufrecht, Einheit: halbe Diagonale
export function matrix({v=0,h=0,d=0,g=100,b:f=BRENN}){
  const a=-v*GRAD,b=h*GRAD,r=d*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
  // Reihenfolge wie bei einer echten Kamera: zur Seite drehen, neigen, zuletzt schief halten. Senkrechte hängen so nur von v und d ab.
  const E=mal([1,0,0,0,ca,f*sa,0,-sa/f,ca],[cb,0,f*sb,0,1,0,-sb/f,0,cb]),q=inv(E); // Bildmitte soll Bildmitte bleiben
  const M=mal(E,[1,0,q[2]/q[8],0,1,q[5]/q[8],0,0,1]).map((x,_,m)=>x/m[8]),z=100/g/Math.sqrt(Math.abs(M[0]*M[4]-M[1]*M[3])); // und dort ungefähr gleich groß
  return mal(mal([Math.cos(r),Math.sin(r),0,-Math.sin(r),Math.cos(r),0,0,0,1],M),[z,0,0,0,z,0,0,0,1]);
}
const teile=(m,x,y)=>{const z=m[6]*x+m[7]*y+m[8];return z>.05?[(m[0]*x+m[1]*y+m[2])/z,(m[3]*x+m[4]*y+m[5])/z]:[9,9]};
export function form(f,W,H,obj){
  const L=obj&&strecke(obj,W,H);if(ohneForm(f)&&!L) return {leer:true,hin:(x,y)=>[x,y],her:(x,y)=>[x,y],gut:(x,y)=>x>=-.0008&&x<=1.0008&&y>=-.0008&&y<=1.0008};
  f=f||neueForm(1);const [a,b,c,d]=LAGE[f.o]||LAGE[1],O=[a,c,0,b,d,0,0,0,1],P=mal(mal(O,matrix(f)),inv(O)),Q=inv(P),k=f.w/100*.2,D=Math.hypot(W,H)/2;
  const hin=(x,y)=>{const p=teile(P,(x-.5)*W/D,(y-.5)*H/D),t=1-k*Math.min(p[0]*p[0]+p[1]*p[1],1.6);const q=L?L.hin(p[0]*t,p[1]*t):[p[0]*t,p[1]*t];return [q[0]*D/W+.5,q[1]*D/H+.5]};
  const her=(x,y)=>{let X=(x-.5)*W/D,Y=(y-.5)*H/D;if(L) [X,Y]=L.her(X,Y);const r=Math.hypot(X,Y);let q=r;for(let i=0;i<12;i++) q=r/(1-k*Math.min(q*q,1.6));const t=r?q/r:1,p=teile(Q,X*t,Y*t);return [p[0]*D/W+.5,p[1]*D/H+.5]};
  return {P,k,L,skala:[W/D,H/D],hin,her,gut:(x,y)=>{if(x<-.0008||x>1.0008||y<-.0008||y>1.0008) return false;const p=hin(x,y);return p[0]>=-.0008&&p[0]<=1.0008&&p[1]>=-.0008&&p[1]<=1.0008}};
}
// Liegt ein (um w Grad gedrehter) Ausschnitt ganz im Foto? Auch die Kanten prüfen, denn bei Wölbung sind sie krumm.
export function passt(F,c,W,H){
  const A=(c.w||0)*Math.PI/180,C=Math.cos(A),S=Math.sin(A),dx=(c.r-c.l)*W,dy=(c.b-c.t)*H,w=dx*C+dy*S,h=dy*C-dx*S,mx=(c.l+c.r)/2,my=(c.t+c.b)/2,n=F.leer?1:8;
  const g=(i,j)=>F.gut(mx+(i*w*C-j*h*S)/W,my+(i*w*S+j*h*C)/H);for(let i=0;i<=n;i++){const t=i/n-.5;if(!g(t,-.5)||!g(t,.5)||!g(-.5,t)||!g(.5,t)) return false}return true;
}
export function verkleinert(c,f){const x=(c.l+c.r)/2,y=(c.t+c.b)/2;return {...c,l:x+(c.l-x)*f,r:x+(c.r-x)*f,t:y+(c.t-y)*f,b:y+(c.b-y)*f}}
export function schrumpfe(F,c,W,H){if(passt(F,c,W,H)) return c;let a=0,b=1;for(let i=0;i<12;i++){const m=(a+b)/2;passt(F,verkleinert(c,m),W,H)?a=m:b=m}return a>.05?verkleinert(c,a):null}
// größter Ausschnitt im Seitenverhältnis des Fotos ohne leere Ecken
export function groesster(F,W,H){
  let best=null;for(const weit of [.14,.05,.018]){const m=best||{x:.5,y:.5,f:0};for(let i=-2;i<3;i++)for(let j=-2;j<3;j++){const x=m.x+i*weit,y=m.y+j*weit,h=Math.min(x,1-x,y,1-y);if(h<=.05) continue;const c=schrumpfe(F,{l:x-h,r:x+h,t:y-h,b:y+h,w:0},W,H);if(c&&c.r-c.l>(best?.f||0)+1e-4) best={x,y,f:c.r-c.l,c}}}
  return best&&best.f<.999?{...best.c,auto:true}:null;
}

// ---- Linien im Bild finden: benachbarte Kantenpunkte gleicher Richtung zu Strecken verbinden
export function strecken(c){
  const {width:w,height:h}=c,d=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data,g=new Float32Array(w*h),n=w*h;for(let i=0;i<n;i++) g[i]=d[i*4]*.299+d[i*4+1]*.587+d[i*4+2]*.114;
  const a=new Float32Array(n),m=new Float32Array(n),eimer=Array.from({length:64},()=>[]);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,gx=(g[i+1]-g[i-1])*2+g[i+1-w]-g[i-1-w]+g[i+1+w]-g[i-1+w],gy=(g[i+w]-g[i-w])*2+g[i+w-1]-g[i-w-1]+g[i+w+1]-g[i-w+1],s=Math.hypot(gx,gy);if(s<50) continue;m[i]=s;a[i]=Math.atan2(gx,-gy);eimer[Math.min(63,s/16|0)].push(i)}
  const weg=new Uint8Array(n),aus=[],D=Math.hypot(w,h)/2,tol=.38,min=Math.max(18,Math.hypot(w,h)*.03);
  for(let e=63;e>=0;e--) for(const start of eimer[e]){
    if(weg[start]) continue;const r=[start];weg[start]=1;let sx=Math.cos(a[start]),sy=Math.sin(a[start]),ri=a[start];
    for(let p=0;p<r.length;p++){const i=r[p];for(const o of [1,-1,w,-w,w+1,w-1,1-w,-w-1]){const j=i+o;if(weg[j]||!m[j]) continue;let t=Math.abs(a[j]-ri)%(2*Math.PI);if(t>Math.PI) t=2*Math.PI-t;if(t>tol) continue;weg[j]=1;r.push(j);sx+=Math.cos(a[j]);sy+=Math.sin(a[j]);ri=Math.atan2(sy,sx)}}
    if(r.length<min) continue;let M=0,X=0,Y=0;for(const i of r){M+=m[i];X+=m[i]*(i%w);Y+=m[i]*Math.floor(i/w)}X/=M;Y/=M;let xx=0,yy=0,xy=0;for(const i of r){const p=i%w-X,q=Math.floor(i/w)-Y;xx+=m[i]*p*p;yy+=m[i]*q*q;xy+=m[i]*p*q}
    const t=.5*Math.atan2(2*xy,xx-yy),C=Math.cos(t),S=Math.sin(t);let lo=1e9,hi=-1e9,quer=0;for(const i of r){const p=i%w-X,q=Math.floor(i/w)-Y,l=p*C+q*S;lo=Math.min(lo,l);hi=Math.max(hi,l);quer+=m[i]*(q*C-p*S)**2}
    if(hi-lo<min||Math.sqrt(quer/M)>1.6) continue;const P=l=>[(X+.5+l*C-w/2)/D,(Y+.5+l*S-h/2)/D];aus.push({a:P(lo),b:P(hi),l:(hi-lo)/D,t});
  }
  return aus;
}
// Kippung suchen, bei der möglichst viel Linienlänge senkrecht (und waagerecht) steht
export function aufrichten(s,art){ // art: 'senkrecht' oder 'voll'
  const W=Math.PI/2,senk=s.filter(x=>Math.abs(Math.abs(x.t)-W)<.5),waag=art==='voll'?s.filter(x=>Math.abs(x.t)<.5||Math.abs(x.t)>Math.PI-.5):[];
  const wert=(f,sig)=>{const Q=inv(matrix(f));let g=0;for(const [l,soll] of [[senk,1],[waag,0]]) for(const x of l){const p=teile(Q,...x.a),q=teile(Q,...x.b),dx=Math.abs(q[0]-p[0]),dy=Math.abs(q[1]-p[1]),t=(soll?Math.atan2(dx,dy):Math.atan2(dy,dx))*180/Math.PI;g+=x.l*Math.exp(-((t/sig)**2))}return g*(1-(f.v*f.v+f.h*f.h)*6e-6-f.d*f.d*2e-4)};
  const summe=senk.reduce((t,x)=>t+x.l,0);if(senk.length<3||summe<.5) return null;
  let best={v:0,h:0,d:0},bw=wert(best,1.2);const null0=wert(best,.6);
  for(let v=-90;v<=90;v+=5)for(let d=-8;d<=8;d+=1){const f={v,h:0,d},w=wert(f,1.2);if(w>bw){bw=w;best=f}}
  if(waag.length>2){ // die Brennweite entscheidet, wie Neigen und Drehen zusammenwirken, darum mehrere versuchen
    const f0=best,sv=Math.sin(f0.v*GRAD)/BRENN;bw=-1;for(const b of [.8,1,1.35,1.8,2.5,3.5]){if(Math.abs(sv*b)>.47) continue;const v=Math.asin(sv*b)/GRAD;for(let h=-90;h<=90;h+=3){const f={...f0,v,h,b},w=wert(f,2);if(w>bw){bw=w;best=f}}}
    if(bw<0) best=f0;
  }
  // fein: in zufälligen, kleiner werdenden Schritten verbessern (feste Folge, damit immer dasselbe herauskommt)
  let z=7;const klemme=b=>Math.max(.7,Math.min(4,b)),zufall=()=>(z=z*16807%2147483647)/2147483647*2-1;
  for(const [sig,weit,n] of [[1.4,8,160],[.9,4,160],[.5,1.5,200],[.5,.5,100]]){bw=wert(best,sig);for(let k=0;k<n;k++){const f={v:best.v+zufall()*weit,h:waag.length>2?best.h+zufall()*weit:0,d:best.d+zufall()*weit/6,...(best.b?{b:klemme(best.b*(1+zufall()*weit*.02))}:{})};if(Math.abs(f.v)>95||Math.abs(f.h)>95) continue;const w=wert(f,sig);if(w>bw){bw=w;best=f}}}
  bw=wert(best,.6);
  if(Math.abs(best.v)>95||Math.abs(best.h)>95||Math.abs(best.d)>12||bw<summe*.25) return null;
  return {v:Math.round(best.v),h:Math.round(best.h),d:+best.d.toFixed(1),...(best.b?{b:+best.b.toFixed(2)}:{}),schon:bw<null0*1.08};
}

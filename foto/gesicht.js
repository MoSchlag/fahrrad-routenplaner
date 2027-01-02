// Gesicht auffrischen: tiefe Falten mildern, Haut beruhigen, Schatten unter den Augen aufhellen.
// Verändert nur Helligkeit und Farbe, nie die Form. Feine Poren bleiben, sonst sieht Haut wie Plastik aus.
// settings.gesicht = {falten,haut,augen,hals (0..100), l:[{p:[x,y …] Punkte aus PUNKTE im unbearbeiteten Foto 0..1, aus}]}
const OVAL=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109],
  AUGE=[[33,7,163,144,145,153,154,155,133,173,157,158,159,160,161,246],[263,249,390,373,374,380,381,382,362,398,384,385,386,387,388,466]],
  BRAUE=[[70,63,105,66,107,55,65,52,53,46],[300,293,334,296,336,285,295,282,283,276]],LIPPEN=[61,146,91,181,84,17,314,405,321,375,291,409,270,269,267,0,37,39,40,185],
  NASE=[64,98,97,2,326,327,294,4],UNTEN=[[25,110,24,23,22,26,112,245,128,121,120,119,118,117,111,143],[255,339,254,253,252,256,341,465,357,350,349,348,347,346,340,372]],WANGE=[50,205,117,280,425,346];
export const PUNKTE=[...new Set([OVAL,...AUGE,...BRAUE,LIPPEN,NASE,...UNTEN,WANGE].flat())];
export const VORGABE={falten:60,haut:35,augen:35,hals:80};
const wo=new Map(PUNKTE.map((n,i)=>[n,i]));
const ORT=new URL('./vendor/mediapipe/',import.meta.url).href;let p0;
const finder=()=>p0??=(async()=>{const m=await import('./vendor/mediapipe/vision.js'),f=await m.FilesetResolver.forVisionTasks(ORT.slice(0,-1));return m.FaceLandmarker.createFromOptions(f,{baseOptions:{modelAssetPath:ORT+'face_landmarker.task',delegate:'CPU'},runningMode:'IMAGE',numFaces:8,minFaceDetectionConfidence:.5})})().catch(e=>{p0=null;throw e});
// Gesichter auf einer Leinwand: [[{x,y} 0..1 …478]]. Kleine Gesichter findet das Modell nur im Ausschnitt, deshalb mehrere Durchgänge
export async function finde(c){
  const t=await finder(),W=c.width,H=c.height,aus=[],kante=Math.min(W,H),k=document.createElement('canvas'),x=k.getContext('2d');
  const sieh=(l,o,w,h)=>{const z=Math.min(1,960/Math.max(w,h));k.width=Math.round(w*z);k.height=Math.round(h*z);x.imageSmoothingQuality='high';x.drawImage(c,l,o,w,h,0,0,k.width,k.height);
    for(const g of t.detect(k).faceLandmarks){const q=g.map(p=>({x:(l+p.x*w)/W,y:(o+p.y*h)/H})),X=q.map(p=>p.x),Y=q.map(p=>p.y),b={l:Math.min(...X),r:Math.max(...X),o:Math.min(...Y),u:Math.max(...Y)};
      if((b.r-b.l)*W<18||b.r<0||b.l>1||l>0&&b.l*W<l+2||l+w<W&&b.r*W>l+w-2||o>0&&b.o*H<o+2||o+h<H&&b.u*H>o+h-2) continue; // am Ausschnittrand abgeschnitten
      const fl=b=>Math.max(0,b.r-b.l)*Math.max(0,b.u-b.o);if(aus.some(a=>fl({l:Math.max(a.b.l,b.l),r:Math.min(a.b.r,b.r),o:Math.max(a.b.o,b.o),u:Math.min(a.b.u,b.u)})>.35*Math.min(fl(a.b),fl(b)))) continue;aus.push({q,b})}};
  sieh(0,0,W,H);for(const teil of [.62,.36]){const s=Math.round(kante*teil),nx=Math.max(1,Math.ceil((W-s)/(s*.6))+1),ny=Math.max(1,Math.ceil((H-s)/(s*.6))+1);if(nx*ny>40) break;
    for(let j=0;j<ny&&aus.length<8;j++)for(let i=0;i<nx;i++) sieh(nx>1?Math.round(i*(W-s)/(nx-1)):0,ny>1?Math.round(j*(H-s)/(ny-1)):0,Math.min(s,W),Math.min(s,H));if(aus.length) break}
  return aus.sort((a,b)=>a.b.l+a.b.r-b.b.l-b.b.r).slice(0,8).map(a=>a.q);
}
// Ausschnitt um ein Gesicht im Foto, 0..1
export function kasten(f){let l=9,r=-9,o=9,u=-9;for(let i=0;i<f.p.length;i+=2){l=Math.min(l,f.p[i]);r=Math.max(r,f.p[i]);o=Math.min(o,f.p[i+1]);u=Math.max(u,f.p[i+1])}const a=(r-l)*.14,b=(u-o)*.16;return {x:l-a,y:o-b,w:r-l+a*2,h:u-o+b*2}}
// derselbe Ausschnitt, nach unten um den Hals verlängert
export function messkasten(f){const K=kasten(f),p=i=>[f.p[wo.get(i)*2],f.p[wo.get(i)*2+1]],[a,b]=[p(10),p(152)],x=(b[0]-a[0])*HALS,y=(b[1]-a[1])*HALS;return {x:K.x+Math.min(0,x),y:K.y+Math.min(0,y),w:K.w+Math.abs(x),h:K.h+Math.abs(y)}}
const HALS=.55,KIEFER=[58,172,136,150,149,176,148,152,377,400,378,379,365,397,288];
function weich(a,w,h,s){ // drei Kastenmittel, fast wie eine Glockenkurve
  const r=Math.max(1,Math.round(s*.98));let q=a;for(let n=0;n<3;n++) for(const quer of [1,0]){const o=new Float32Array(q.length),A=quer?h:w,B=quer?w:h,sp=quer?1:w;for(let i=0;i<A;i++){const st=quer?i*w:i;let m=0;for(let j=-r;j<=r;j++) m+=q[st+Math.max(0,Math.min(B-1,j))*sp];for(let j=0;j<B;j++){o[st+j*sp]=m/(2*r+1);m+=q[st+Math.min(B-1,j+r+1)*sp]-q[st+Math.max(0,j-r)*sp]}}q=o}return q;
}
const stufe=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)},LIN=Float32Array.from({length:256},(_,i)=>{const v=i/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});
// I: ImageData des Ausschnitts, f: Gesicht, K: kasten(f). Ergebnis: Korrekturen je Bildpunkt in Blendenstufen
export function messe(I,f,K){
  const {width:w,height:h,data:d}=I,n=w*h,P=i=>{const k=wo.get(i)*2;return [(f.p[k]-K.x)/K.w*w,(f.p[k+1]-K.y)/K.h*h]},br=Math.hypot(P(454)[0]-P(234)[0],P(454)[1]-P(234)[1]),hoch=Math.hypot(P(10)[0]-P(152)[0],P(10)[1]-P(152)[1]),G=Math.max(br,hoch*.72);
  const fl=(l,rand=0,ab=0)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle=x.strokeStyle='#fff';x.lineJoin='round';for(const t of l){x.beginPath();t.forEach((i,k)=>{const p=typeof i==='number'?P(i):i;k?x.lineTo(...p):x.moveTo(...p)});x.closePath();x.fill();if(rand){x.lineWidth=rand*2;x.stroke()}}const q=x.getImageData(0,0,w,h).data,a=new Float32Array(n);for(let i=0;i<n;i++) a[i]=q[i*4+3]/255;return ab?weich(a,w,h,ab):a};
  const auf=[P(10)[0]-P(152)[0],P(10)[1]-P(152)[1]].map(v=>v*.07),oben=new Set([10,338,297,332,284,54,103,67,109]),umriss=OVAL.map(i=>{const p=P(i);return oben.has(i)?[p[0]+auf[0],p[1]+auf[1]]:p});
  const innen=fl([umriss],0,G*.022),sperre=fl([...AUGE,LIPPEN],G*.018,G*.008),braue=fl(BRAUE,G*.022,G*.01),nase=fl([NASE],G*.004,G*.01);
  const Y=new Float32Array(n),R=new Float32Array(n),B=new Float32Array(n);for(let i=0;i<n;i++){const r=LIN[d[i*4]]+.004,g=LIN[d[i*4+1]]+.004,b=LIN[d[i*4+2]]+.004;Y[i]=Math.log2(.2126*r+.7152*g+.0722*b);R[i]=Math.log2(r/g);B[i]=Math.log2(b/g)}
  // wie sieht die Haut dieses Menschen aus? An den Wangen nachsehen
  const pr=[[],[],[]],q=Math.max(1,Math.round(G*.045));for(const i of WANGE){const [a,b]=P(i).map(Math.round);for(let y=-q;y<=q;y++)for(let x=-q;x<=q;x++){const X=a+x,Z=b+y;if(X>=0&&Z>=0&&X<w&&Z<h){const k=Z*w+X;pr[0].push(Y[k]);pr[1].push(R[k]);pr[2].push(B[k])}}}
  const mitte=pr.map(l=>l.sort((a,b)=>a-b)[l.length>>1]||0),ry=weich(Y,w,h,G*.006),rr=weich(R,w,h,G*.012),rb=weich(B,w,h,G*.012);let S=new Float32Array(n);
  // Farbkraft im Verhältnis zur Wange: weißer Stoff und heller Hintergrund liegen nahe 0, Haut um 1
  // Schwarzweißfotos haben keine Farbkraft, dort zählt nur die Helligkeit
  const mm=mitte[1]**2+mitte[2]**2,kraft=mm<.02?()=>1:i=>(rr[i]*mitte[1]+rb[i]*mitte[2])/mm;
  for(let i=0;i<n;i++) S[i]=Math.min(1,innen[i]*1.15)*(1-sperre[i])*(1-braue[i])*(1-nase[i])*(1-stufe(.55,1.15,Math.hypot((rr[i]-mitte[1])*1.1,(rb[i]-mitte[2])*.55)))*stufe(-3.1,-2.1,ry[i]-mitte[0])*stufe(.25,.5,kraft(i));
  // tiefe Falten sind dunkel und rötlich und fielen sonst als „keine Haut“ heraus: schmale Lücken mitten in der Haut schließen
  const rund=weich(S,w,h,G*.02);for(let i=0;i<n;i++) S[i]=Math.max(S[i],stufe(.42,.68,rund[i])*stufe(.2,.4,kraft(i))*Math.min(1,innen[i]*1.15)*(1-sperre[i])*(1-braue[i])*(1-nase[i]));
  S=weich(S,w,h,G*.006);
  // Hals: unter dem Kiefer, nur was die Hautfarbe dieses Menschen hat. Eigene Messung, sonst würde der Schatten unter dem Kinn aufgehellt
  const ab=[P(152)[0]-P(10)[0],P(152)[1]-P(10)[1]].map(v=>v*HALS),kin=KIEFER.map(P),hm=fl([[...kin,...kin.slice(-4).reverse().map(p=>[p[0]+ab[0],p[1]+ab[1]]),...kin.slice(0,4).reverse().map(p=>[p[0]+ab[0],p[1]+ab[1]])]],0,G*.03),kinn=fl([umriss],G*.012,G*.01);let H=new Float32Array(n);
  for(let i=0;i<n;i++) H[i]=Math.max(0,hm[i]*1.1-.1)*(1-Math.min(1,kinn[i]*1.3))*(1-stufe(.45,.95,Math.hypot((rr[i]-mitte[1])*1.1,(rb[i]-mitte[2])*.55)))*stufe(-3.4,-2.4,ry[i]-mitte[0])*(1-stufe(.9,1.5,ry[i]-mitte[0]))*stufe(.5,.8,kraft(i));
  const hr=weich(H,w,h,G*.02);for(let i=0;i<n;i++) H[i]=Math.max(H[i],stufe(.5,.75,hr[i])*stufe(.45,.7,kraft(i))*Math.max(0,hm[i]*1.1-.1)*(1-Math.min(1,kinn[i]*1.3)));H=weich(H,w,h,G*.008);
  const unter=fl(UNTEN,0,G*.016),feld=()=>new Float32Array(n),o={w,h};
  const rechne=(S,hals)=>{
    const q={falten:feld(),haut:feld(),rot:feld(),blau:feld()};if(!S.some(v=>v>.1)) return q;
    const mittel=(a,s)=>{const o=feld();for(let i=0;i<n;i++) o[i]=a[i]*S[i];const z=weich(o,w,h,s),g=weich(S,w,h,s);for(let i=0;i<n;i++) z[i]=g[i]>.02?z[i]/g[i]:a[i];return z};
    const y0=mittel(Y,Math.max(.8,G*.0032)),y1=mittel(Y,G*.019),y2=mittel(Y,G*.05),r1=mittel(R,G*.009),r2=mittel(R,G*.065),b1=mittel(B,G*.009),b2=mittel(B,G*.065);
    // am Rand zu Haar, Augen und Nase ist Dunkles meist Schatten und keine Falte
    const innig=weich(S,w,h,G*.03);
    for(let i=0;i<n;i++){const s=stufe(.3,.9,S[i])*(.35+.65*stufe(.55,.85,innig[i])),tief=stufe(.7,.95,innig[i]);if(s<.004) continue;const a=y0[i]-y1[i],c=y1[i]-y2[i],fein=Y[i]-y0[i];
      // je tiefer die Furche, desto stärker; flache Unebenheiten gehören zur Haut
      const t=stufe(.03,.16,-a);let g=Math.max(0,-a)*t*1.25+Math.max(0,-fein)*t*.6-Math.max(0,a)*stufe(.05,.25,a)*.4+Math.max(0,-c)*stufe(.05,.25,-c)*(hals?.25:.25+.5*tief);q.falten[i]=Math.min(hals?.9:1.35,g)*s;
      q.haut[i]=Math.max(-.35,Math.min(.35,-a*.6*(1-t)-c*(hals?.15:.35)))*s;q.rot[i]=Math.max(-.3,Math.min(.3,(r2[i]-r1[i])*.8))*s;q.blau[i]=Math.max(-.3,Math.min(.3,(b2[i]-b1[i])*.8))*s}
    q.y2=y2;return q};
  Object.assign(o,rechne(S,false),{augen:feld()});if(o.y2) for(let i=0;i<n;i++) o.augen[i]=Math.min(.55,Math.max(0,mitte[0]-o.y2[i]-.1)*.75)*unter[i]*stufe(.5,.95,S[i]);delete o.y2;
  const u=rechne(H,true);o.hals=[u.falten,u.haut,u.rot,u.blau];
  return o;
}
// Regler anwenden: RGBA-Verstärkung in Blendenstufen für die Grafikkarte
export function verrechne(m,s){const a=s.falten/100,b=s.haut/100,c=s.augen/100,k=(s.hals||0)/100,[hf,hh,hr,hb]=m.hals,o=new Float32Array(m.w*m.h*4);for(let i=0;i<m.w*m.h;i++){const g=Math.min(1.4,(m.falten[i]+hf[i]*k)*a+(m.haut[i]+hh[i]*k)*b+m.augen[i]*c),r=(m.rot[i]+hr[i]*k)*b,l=(m.blau[i]+hb[i]*k)*b;o[i*4]=g+r*.79;o[i*4+1]=g-r*.21;o[i*4+2]=g+l-r*.21;o[i*4+3]=1}return o}
// Gesichter auf einem aufrechten Bild, fertig für die Einstellungen; G: geometrie() dazu. null, wenn keins da ist
export async function gesichterIn(c,G){const l=await finde(c),m=G.m;return l.length?l.map(q=>({p:PUNKTE.flatMap(i=>{const {x,y}=q[i];return [m[0]*x+m[3]*y+m[6],m[1]*x+m[4]*y+m[7]].map(v=>+v.toFixed(5))})})):null}

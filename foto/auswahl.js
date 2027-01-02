// Motiv und Himmel im Foto finden. Alles rechnet auf dem Gerät, die Modelle werden erst beim ersten Gebrauch geladen.
const ORT=new URL('./vendor/mediapipe/',import.meta.url).href;
let dateien;const teile=()=>dateien??=(async()=>{const m=await import('./vendor/mediapipe/vision.js');return {m,f:await m.FilesetResolver.forVisionTasks(ORT.slice(0,-1))}})().catch(e=>{dateien=null;throw e});
const einmal=f=>{let p;return ()=>p??=f().catch(e=>{p=null;throw e})};
const tipper=einmal(async()=>{const {m,f}=await teile();return m.InteractiveSegmenter.createFromOptions(f,{baseOptions:{modelAssetPath:ORT+'magic_touch.tflite',delegate:'CPU'},outputCategoryMask:false,outputConfidenceMasks:true})});
const finder=einmal(async()=>{const {m,f}=await teile();return m.ImageSegmenter.createFromOptions(f,{baseOptions:{modelAssetPath:ORT+'deeplab.tflite',delegate:'CPU'},runningMode:'IMAGE',outputCategoryMask:false,outputConfidenceMasks:true})});

// c: aufrechtes Bild als Canvas. Ergebnis: Float32Array 0..1 in dessen Größe
const roh=(t,c,x,y)=>{const r=t.segment(c,{keypoint:{x,y}}),m=Float32Array.from(r.confidenceMasks[0].getAsFloat32Array());r.close();return m};
export async function tippe(c,x,y){
  const t=await tipper(),{width:w,height:h}=c;let m=roh(t,c,x,y);
  // kleine Motive noch einmal vergrößert ansehen, das gibt genauere Kanten
  let l=w,r=0,o=h,u=0,n=0;for(let i=0;i<m.length;i++) if(m[i]>.5){const X=i%w,Y=i/w|0;l=Math.min(l,X);r=Math.max(r,X);o=Math.min(o,Y);u=Math.max(u,Y);n++}
  const rx=(r-l)*.2+12,ry=(u-o)*.2+12;l=Math.max(0,Math.floor(l-rx));o=Math.max(0,Math.floor(o-ry));r=Math.min(w,Math.ceil(r+rx));u=Math.min(h,Math.ceil(u+ry));const b=r-l,H=u-o;
  if(n>200&&b*H<w*h*.5&&x*w>=l&&x*w<r&&y*h>=o&&y*h<u){const z=Math.min(3,768/Math.max(b,H)),k=document.createElement('canvas');k.width=Math.round(b*z);k.height=Math.round(H*z);const g=k.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,l,o,b,H,0,0,k.width,k.height);
    const f=roh(t,k,(x*w-l)/b,(y*h-o)/H),neu=new Float32Array(m.length);let beide=0,eins=0;for(let Y=o;Y<u;Y++)for(let X=l;X<r;X++){const v=f[Math.min(k.height-1,Math.floor((Y-o+.5)*z))*k.width+Math.min(k.width-1,Math.floor((X-l+.5)*z))],i=Y*w+X;neu[i]=v;if(v>.5||m[i]>.5) eins++;if(v>.5&&m[i]>.5) beide++}if(beide>eins*.55) m=neu}
  try{m=await nurDas(c,m,x,y)}catch(e){console.warn('Erkennung der Art nicht verfügbar',e)}
  return verfeinere(c,m);
}
// Zeigt eine dieser Stellen einen Menschen? Der Altersregler ist nur für Tiere gedacht
export async function istMensch(c,punkte){const t=await finder(),r=t.segment(c),k=r.confidenceMasks[15].getAsFloat32Array(),w=c.width,h=c.height;let n=0;for(const [x,y] of punkte){let m=0;for(let j=-3;j<4;j++)for(let i=-3;i<4;i++) m+=k[Math.max(0,Math.min(h-1,Math.floor(y*h)+j*3))*w+Math.max(0,Math.min(w-1,Math.floor(x*w)+i*3))]/49;if(m>.35) n++}r.close();return n>=2}
// Alles, was das Modell als Person, Tier oder Gegenstand erkennt, 0..1
export async function dinge(c){const t=await finder(),r=t.segment(c),h=r.confidenceMasks[0].getAsFloat32Array(),m=h.map(v=>v<.5?1:0);r.close();return m}
// Was ist da angetippt? Gehört ein Teil der Auswahl deutlich zu etwas anderem (Mensch hinter dem Hund), fällt er weg.
async function nurDas(c,m,x,y){
  const t=await finder(),{width:w,height:h}=c,e=t.segment(c),K=e.confidenceMasks.map(k=>k.getAsFloat32Array()),n=m.length;
  const art=new Float32Array(K.length);for(let i=0;i<n;i+=3) if(m[i]>.5) for(let k=1;k<K.length;k++) art[k]+=K[k][i];
  const px=Math.min(h-1,Math.floor(y*h))*w+Math.min(w-1,Math.floor(x*w));let bei=0;for(let k=1;k<K.length;k++) if(K[k][px]>(bei?K[bei][px]:.35)) bei=k;
  if(!bei){e.close();return m}
  const fremd=new Float32Array(n);let da=0,ganz=0;for(let i=0;i<n;i++){let a=0;for(let k=1;k<K.length;k++) if(k!==bei&&K[k][i]>a) a=K[k][i];fremd[i]=a>K[bei][i]?a:0;if(m[i]>.5){ganz++;if(K[bei][i]>.3) da++}}
  const nah=box(K[bei],w,h,Math.round(Math.max(w,h)*.022));e.close();const eng=bei!==15&&da>ganz*.3;
  // Verdächtig ist, was das grobe Modell nicht zum Angetippten zählt. Ohren und Pfoten gehören oft auch dazu, darum entscheidet die Farbe:
  // Weg kommt ein Stück nur, wenn es groß ist und anders aussieht als das sichere Innere.
  const d=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data,fach=i=>(d[i*4]>>5)*64+(d[i*4+1]>>5)*8+(d[i*4+2]>>5),H=new Float32Array(512),f=new Uint8Array(n);let kern=0;
  for(let i=0;i<n;i++) if(m[i]>.5){if(fremd[i]>.6||eng&&nah[i]<.12) f[i]=1;else if(nah[i]>.55){H[fach(i)]++;kern++}}
  if(kern<ganz*.15) return m;
  const weg=new Float32Array(n);let etwas=false;for(let s=0;s<n;s++){if(f[s]!==1) continue;const q=[s];f[s]=2;let passt=0;
    for(let p=0;p<q.length;p++){const i=q[p],X=i%w;if(H[fach(i)]>kern*.004) passt++;for(const j of [X?i-1:-1,X<w-1?i+1:-1,i-w,i+w]) if(j>=0&&j<n&&f[j]===1){f[j]=2;q.push(j)}}
    if(q.length>ganz*.06&&passt<q.length*.5){etwas=true;for(const i of q) weg[i]=1}}
  if(!etwas) return m;const weich=box(weg,w,h,2);return m.map((v,i)=>v*(1-Math.min(1,weich[i]*1.6)));
}
export async function motiv(c){
  const t=await finder(),r=t.segment(c),h=r.confidenceMasks[0].getAsFloat32Array(),{width:w,height:hh}=c,f=8,W=Math.floor(w/f),H=Math.floor(hh/f),v=new Float32Array(W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++) v[y*W+x]=h[(y*f+4)*w+x*f+4]<.5?1:0;r.close();
  // Punkt tief im Inneren einer erkannten Fläche, der Bildmitte nahe
  const d=Float32Array.from(v,(a,i)=>a&&i%W&&i%W<W-1&&i>=W&&i<W*(H-1)?1e4:a);
  for(let i=W+1;i<W*H;i++) if(d[i]) d[i]=Math.min(d[i],d[i-1]+1,d[i-W]+1,d[i-W-1]+1.4);for(let i=W*H-W-2;i>=0;i--) if(d[i]) d[i]=Math.min(d[i],d[i+1]+1,d[i+W]+1,d[i+W+1]+1.4);
  let best=0,p=[.5,.5];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const X=(x+.5)/W,Y=(y+.5)/H,q=Math.min(d[y*W+x],9)*Math.exp(-((X-.5)**2+(Y-.55)**2)*5);if(q>best){best=q;p=[X,Y]}}
  return tippe(c,...p);
}

const grau=(c)=>{const {width:w,height:h}=c,d=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data,g=new Float32Array(w*h);for(let i=0;i<g.length;i++) g[i]=(d[i*4]*.299+d[i*4+1]*.587+d[i*4+2]*.114)/255;return {g,d,w,h}};
function box(a,w,h,r){let s=a;for(const quer of [1,0]){const o=new Float32Array(a.length),A=quer?h:w,B=quer?w:h;for(let i=0;i<A;i++){const k=quer?j=>i*w+j:j=>j*w+i;let sum=0,z=0;for(let j=0;j<Math.min(r,B);j++){sum+=s[k(j)];z++}for(let j=0;j<B;j++){if(j+r<B){sum+=s[k(j+r)];z++}if(j-r-1>=0){sum-=s[k(j-r-1)];z--}o[k(j)]=sum/z}}s=o}return s}
// Ränder der Maske an die Kanten im Foto anlegen (Guided Filter)
function verfeinere(c,m,r=5,eps=4e-4){
  const {g,w,h}=grau(c),n=g.length,mg=box(g,w,h,r),mm=box(m,w,h,r),gg=box(g.map(x=>x*x),w,h,r),gm=box(g.map((x,i)=>x*m[i]),w,h,r),a=new Float32Array(n),b=new Float32Array(n);
  for(let i=0;i<n;i++){a[i]=(gm[i]-mg[i]*mm[i])/(gg[i]-mg[i]*mg[i]+eps);b[i]=mm[i]-a[i]*mg[i]}const A=box(a,w,h,r),B=box(b,w,h,r);
  return m.map((_,i)=>{let t=Math.max(0,Math.min(1,(A[i]*g[i]+B[i]-.12)/.76));return t*t*(3-2*t)});
}
// Himmel: glatte Fläche, die vom oberen Bildrand herunterwächst, bis Kanten oder andere Farben kommen
// Ein Modell sagt, wo überhaupt Himmel ist (nicht Wasser, nicht Zimmerdecke), das Wachsen liefert die sauberen Kanten.
const HIMMEL=new URL('./vendor/himmel/',import.meta.url).href;
const himmelmodell=einmal(async()=>{if(!self.tf) await new Promise((ja,nein)=>{const s=document.createElement('script');s.src=HIMMEL+'tf.min.js';s.onload=ja;s.onerror=()=>{s.remove();nein(new Error('offline'))};document.head.append(s)});return self.tf.loadGraphModel(HIMMEL+'model.json')});
async function himmelkarte(c,W,H){ // 1, wo das Modell Himmel sieht
  const m=await himmelmodell(),tf=self.tf,z=513/Math.max(c.width,c.height),r=tf.tidy(()=>m.execute(tf.cast(tf.expandDims(tf.image.resizeBilinear(tf.browser.fromPixels(c),[Math.round(c.height*z),Math.round(c.width*z)])),'int32'))),d=await r.data(),[,h,w]=r.shape;r.dispose();
  const a=new Float32Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++) a[y*W+x]=d[Math.floor((y+.5)/H*h)*w+Math.floor((x+.5)/W*w)]===3?1:0;return box(a,W,H,1).map(v=>v>.5?1:0);
}
export async function himmel(c){
  const W=256,H=Math.max(32,Math.round(W*c.height/c.width)),k=document.createElement('canvas');k.width=W;k.height=H;const x=k.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(c,0,0,W,H);
  const {g,d}=grau(k),n=W*H,kante=new Float32Array(n);for(let y=0;y<H;y++)for(let X=0;X<W;X++){const i=y*W+X,a=X?i-1:i,b=X<W-1?i+1:i,o=y?i-W:i,u=y<H-1?i+W:i;let s=0;for(let j=0;j<3;j++) s+=Math.hypot(d[b*4+j]-d[a*4+j],d[u*4+j]-d[o*4+j]);kante[i]=s/765}
  const rau=box(kante,W,H,2),sm=[0,1,2].map(j=>box(Float32Array.from({length:n},(_,i)=>d[i*4+j]/255),W,H,1)),moegl=i=>{const r=sm[0][i],G=sm[1][i],b=sm[2][i],l=g[i];return !(G>b+.03&&G>=r-.02)&&!(l<.06&&b<r+.01)};
  const an=new Uint8Array(n),q=[];for(let X=0;X<W;X++)for(let y=0;y<2;y++){const i=y*W+X;if(rau[i]<.075&&moegl(i)){an[i]=1;q.push(i)}}
  for(let p=0;p<q.length;p++){const i=q[p],X=i%W;for(const j of [X?i-1:-1,X<W-1?i+1:-1,i-W,i+W]){if(j<0||j>=n||an[j]) continue;if(kante[j]>.16||rau[j]>.1||!moegl(j)) continue;if(Math.abs(sm[0][i]-sm[0][j])+Math.abs(sm[1][i]-sm[1][j])+Math.abs(sm[2][i]-sm[2][j])>.1) continue;an[j]=1;q.push(j)}}
  let karte=null;try{karte=await himmelkarte(c,W,H)}catch(e){console.warn('Himmelmodell nicht verfügbar',e)}
  if(karte&&karte.reduce((s,v)=>s+v,0)<n*.01) return null;if(!karte&&q.length<n*.02) return null;
  // Saum: an Kanten stoppt das Wachsen zu früh, darum Randpunkte in der Farbe des Himmels daneben noch dazunehmen
  for(let lauf=0;lauf<5;lauf++){const A=Float32Array.from(an),z=box(A,W,H,4),f=[0,1,2].map(j=>box(A.map((v,i)=>v*d[i*4+j]/255),W,H,4)),dazu=[];
    for(let i=0;i<n;i++){const X=i%W;if(an[i]||!((X&&an[i-1])||(X<W-1&&an[i+1])||an[i-W]||an[i+W])) continue;let t=0;for(let j=0;j<3;j++) t+=Math.abs(d[i*4+j]/255-f[j][i]/z[i]);if(t<.17) dazu.push(i)}for(const i of dazu) an[i]=1}
  if(karte){ // gewachsene Fläche nur dort gelten lassen, wo das Modell zustimmt; deckt sie zu wenig ab, zählt das Modell
    const nah=box(karte,W,H,3);let beide=0,ganz=0;for(let i=0;i<n;i++){if(an[i]&&nah[i]<=.12) an[i]=0;beide+=an[i]&karte[i];ganz+=karte[i]}
    if(beide<ganz*.55) for(let i=0;i<n;i++) an[i]=an[i]|karte[i];
  }
  // kleine Löcher (Wolkenränder) schließen, dann groß ziehen und an die Kanten legen
  const zu=box(box(Float32Array.from(an),W,H,2).map(v=>v>.35?1:0),W,H,2).map(v=>v>.62?1:0),z=document.createElement('canvas');z.width=W;z.height=H;const I=new ImageData(W,H);for(let i=0;i<n;i++){I.data[i*4]=255*zu[i];I.data[i*4+3]=255}z.getContext('2d').putImageData(I,0,0);
  const t=document.createElement('canvas');t.width=c.width;t.height=c.height;const y=t.getContext('2d',{willReadFrequently:true});y.drawImage(z,0,0,t.width,t.height);const e=y.getImageData(0,0,t.width,t.height).data;return verfeinere(c,Float32Array.from({length:t.width*t.height},(_,i)=>e[i*4]/255),7);
}

// Masken stecken als Text in den Einstellungen: 16 Stufen, gleiche Nachbarn zusammengefasst
export function packe(m,w,h){const b=[];let i=0;const s=j=>Math.max(0,Math.min(15,Math.round(m[j]*15)));while(i<m.length){const v=s(i);let n=1;while(i+n<m.length&&s(i+n)===v) n++;i+=n;n--;if(n<15) b.push(v<<4|n);else{b.push(v<<4|15);n-=15;while(n>127){b.push(n&127|128);n>>=7}b.push(n)}}
  let t='';for(let j=0;j<b.length;j+=8192) t+=String.fromCharCode(...b.slice(j,j+8192));return {w,h,d:btoa(t)}}
export function entpacke({w,h,d}){const t=atob(d),aus=new Uint8Array(w*h);let i=0,p=0;while(p<t.length&&i<aus.length){const c=t.charCodeAt(p++),v=(c>>4)*17;let n=c&15;if(n===15){let f=0,x;do{x=t.charCodeAt(p++);n+=(x&127)<<f;f+=7}while(x&128&&p<t.length)}n++;aus.fill(v,i,i+=n)}return aus}

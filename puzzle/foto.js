// Fotos laden und hochrechnen. Alles läuft auf dem Gerät, nichts wird übertragen.
// Kleine Fotos verdoppelt ein neuronales Netz (ESRGAN-slim, läuft über TensorFlow.js auf der Grafikkarte).
// Geht das nicht oder dauert es zu lange, wird herkömmlich vergrößert und nachgeschärft.
'use strict';
const Foto=(()=>{
const leinwand=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const stift=c=>{const g=c.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';return g};
const pause=()=>new Promise(r=>setTimeout(r));
const frei=c=>{c.width=c.height=0};             // Safari gibt den Speicher sonst erst spät zurück
const abbruch=s=>{if(s&&s.aborted) throw new DOMException('Abgebrochen','AbortError')};

async function laden(blob){
  const img=new Image(), url=URL.createObjectURL(blob);
  try{img.src=url; await img.decode()}
  catch{URL.revokeObjectURL(url); throw new Error('Dieses Bild kann der Browser nicht öffnen. Am besten geht es mit JPG oder PNG.')}
  img.fertig=()=>URL.revokeObjectURL(url);
  return img;
}

// Zielgröße: genug Bildpunkte, damit auch bei 500 Teilen jedes einzelne scharf ist
const HANDY=Math.min(screen.width,screen.height)<600;
const MAX=HANDY?7e6:12e6;
function ziel(w,h){
  const n=w*h;
  let f=n>MAX*.6?Math.min(1,Math.sqrt(MAX/n)):Math.min(4,Math.sqrt(MAX/n));
  f=Math.min(f,4096/Math.max(w,h));
  return {w:Math.round(w*f),h:Math.round(h*f),f};
}

let tfDa;
function tfLaden(){
  return tfDa||=new Promise((ok,nein)=>{
    const s=document.createElement('script'); s.src='vendor/tf.min.js'; s.onload=ok;
    s.onerror=()=>{tfDa=null;s.remove();nein(new Error('TensorFlow fehlt'))}; document.head.append(s);
  });
}
async function netz(){
  await tfLaden();
  if(!await tf.setBackend('webgl')) throw new Error('kein WebGL');
  await tf.ready();
  tf.env().set('WEBGL_DELETE_TEXTURE_THRESHOLD',64e6);
  return tf.loadLayersModel(Foto.modell);
}

const K=192, R=12, E=K+2*R;                     // Kachel, Rand gegen sichtbare Nähte, Eingabegröße
async function doppelt(quelle,modell,melde,signal,grenze){
  const w=quelle.width,h=quelle.height,aus=leinwand(w*2,h*2),g=stift(aus);
  const kachel=leinwand(E,E),kg=kachel.getContext('2d',{willReadFrequently:true});
  const nx=Math.ceil(w/K),ny=Math.ceil(h/K); let n=0,start=0;
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    abbruch(signal);
    const x=i*K,y=j*K,bw=Math.min(K,w-x),bh=Math.min(K,h-y);
    // Außenrand mit gespiegelt verlängerten Bildpunkten füllen
    kg.setTransform(1,0,0,1,0,0);
    for(const sx of [1,-1])for(const sy of [1,-1])for(const ox of sx>0?[0]:[0,2*w])for(const oy of sy>0?[0]:[0,2*h]){
      kg.setTransform(sx,0,0,sy,ox-x+R,oy-y+R); kg.drawImage(quelle,0,0);
    }
    const t=tf.tidy(()=>modell.predict(tf.browser.fromPixels(kg.getImageData(0,0,E,E)).toFloat().expandDims(0))
      .squeeze([0]).slice([R*2,R*2,0],[bh*2,bw*2,3]).clipByValue(0,255).round());
    const d=await t.data(); t.dispose();
    const id=new ImageData(bw*2,bh*2),p=id.data;
    for(let a=0,b=0;a<d.length;a+=3,b+=4){p[b]=d[a];p[b+1]=d[a+1];p[b+2]=d[a+2];p[b+3]=255}
    g.putImageData(id,x*2,y*2);
    n++; melde(n/(nx*ny));
    // Die erste Kachel enthält das Übersetzen der Shader und zählt deshalb nicht
    if(n===1) start=performance.now();
    else if(n===2&&(performance.now()-start)*nx*ny>grenze) {frei(aus); throw new Error('zu langsam')}
    await pause();
  }
  frei(kachel); return aus;
}

async function groesse(quelle,w,h){
  if(quelle.width===w&&quelle.height===h) return quelle;
  const c=leinwand(w,h); stift(c).drawImage(quelle,0,0,w,h); frei(quelle); return c;
}

// Leichtes Nachschärfen in Streifen, damit der Speicher klein bleibt
async function schaerfen(c,k){
  const g=c.getContext('2d'),w=c.width,h=c.height,S=256; let oben=null;
  for(let y=0;y<h;y+=S){
    const n=Math.min(S,h-y),m=Math.min(n+1,h-y),id=g.getImageData(0,y,w,m),a=id.data,q=new Uint8ClampedArray(a),Z=w*4;
    for(let r=0;r<n;r++)for(let x=0;x<w;x++){
      const i=r*Z+x*4,l=x?i-4:i,re=x<w-1?i+4:i,u=r<m-1?i+Z:i;
      for(let f=0;f<3;f++){
        const o=r?q[i-Z+f]:oben?oben[x*4+f]:q[i+f];
        a[i+f]=q[i+f]+k*(q[i+f]-(q[l+f]+q[re+f]+q[u+f]+o)/4);
      }
    }
    oben=q.slice((n-1)*Z,n*Z); g.putImageData(id,0,y,0,0,w,n); await pause();
  }
}

// ausschnitt in Bildpunkten des Fotos; Ergebnis: {bild, von, art}
async function hochrechnen(img,a,melde=()=>{},signal){
  const z=ziel(a.w,a.h), direkt=z.f<=1.15;
  const w=direkt?z.w:Math.round(a.w),h=direkt?z.h:Math.round(a.h);
  let c=leinwand(w,h); const g=stift(c);
  g.fillStyle='#fff'; g.fillRect(0,0,w,h);      // durchsichtige PNGs
  g.drawImage(img,a.x,a.y,a.w,a.h,0,0,w,h);
  let art='keine';
  if(!direkt){
    art='ki'; let modell;
    try{
      modell=await netz(); abbruch(signal);
      const zwei=z.f>2.3, vor=c;
      c=await doppelt(c,modell,p=>melde(p*(zwei?.2:.95)),signal,90e3); frei(vor);
      if(zwei){
        c=await groesse(c,Math.ceil(z.w/2),Math.ceil(z.h/2));
        const v=c; c=await doppelt(c,modell,p=>melde(.2+p*.75),signal,90e3); frei(v);
      }
    }catch(e){
      if(e.name==='AbortError') throw e;
      console.warn('Hochrechnen ohne KI:',e.message); art='einfach';
    }finally{if(modell) modell.dispose()}
  }
  abbruch(signal);
  c=await groesse(c,z.w,z.h);
  await schaerfen(c,art==='einfach'?.7:art==='ki'?.3:.2); melde(1);
  return {bild:c,von:{w:Math.round(a.w),h:Math.round(a.h)},art};
}
const alsBlob=(c,typ='image/jpeg',q=.93)=>new Promise((ok,nein)=>c.toBlob(b=>b?ok(b):nein(new Error('Das Bild ließ sich nicht speichern.')),typ,q));
return {laden,ziel,hochrechnen,alsBlob,leinwand,stift,frei,HANDY,modell:'vendor/modell/model.json'};
})();

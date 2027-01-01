// Findet zu kleinen Fotos (Web-Auflösung) die großen Fassungen derselben Aufnahme.
// Sicher zählt nur: gleicher Name, gleiches Seitenverhältnis, deutlich mehr Bildpunkte und keine widersprechende Aufnahmezeit.
const stamm=n=>n.toLowerCase().replace(/\.[^.]+$/,'');
// übliche Zusätze für die Größe am Ende, zum Beispiel -web, _2048px, -highres
const kern=n=>{let t=stamm(n),a;do{a=t;t=t.replace(/[ _.-]*(\(\d{1,2}\)|web(-?(aufl(oe|ö)sung|res|size))?|klein|gross|groß|original|druck|print|full|large|small|(high|low|hi|lo)-?res|\d{3,5}px)$/,'')}while(t!==a&&t);return t||stamm(n)};
const mass=f=>{const i=f.info||{},q=i.drehung>4;return i.w&&i.h?(q?[i.h,i.w]:[i.w,i.h]):null};
export const gleicheLage=(a,b)=>(a.info?.drehung||1)===(b.info?.drehung||1);
function passt(k,g){
  const a=mass(k),b=mass(g);if(!a||!b||b[0]<a[0]*1.15) return false;
  const va=a[0]/a[1],vb=b[0]/b[1];return Math.abs(va-vb)<va*.012&&!(k.info.datum&&g.info.datum&&k.info.datum!==g.info.datum);
}
export function paare(fotos,nein){ // [[klein, groß] …]
  const m=new Map();for(const f of fotos){if(f.raw||!f.gelesen) continue;const k=kern(f.name);(m.get(k)||m.set(k,[]).get(k)).push(f)}
  const aus=[];for(const l of m.values()){if(l.length<2) continue;
    for(const k of l){if(k.lokal||nein.has(k.key)) continue;let g=l.filter(g=>g!==k&&g.file&&passt(k,g));const genau=g.filter(x=>stamm(x.name)===stamm(k.name));if(genau.length) g=genau;
      // mehrere gleich benannte Fotos: nur mit gleicher Aufnahmezeit eindeutig
      const ziel=g.sort((x,y)=>mass(y)[0]-mass(x)[0])[0];if(!ziel) continue;const fremd=l.some(x=>x!==k&&x!==ziel&&!passt(x,ziel)&&!passt(ziel,x)&&x.key!==ziel.key);if((g.length>1||fremd)&&!(k.info.datum&&k.info.datum===ziel.info.datum)) continue;
      aus.push([k,ziel])}}
  return aus;
}

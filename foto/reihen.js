// Findet Belichtungsreihen: kurz nacheinander mit derselben Kamera und Brennweite aufgenommen, jedes Foto anders belichtet.
const zeit=f=>{const m=/^(\d+):(\d+):(\d+) (\d+):(\d+):(\d+)/.exec(f.datum||'');return m?Date.UTC(m[1],m[2]-1,m[3],m[4],m[5],m[6])/1000:null};
// Lichtwert: je höher, desto dunkler das Foto
const wert=f=>{const i=f.info||{};return i.zeit>0?Math.log2((i.blende>0?i.blende**2:1)/i.zeit)-Math.log2((i.iso||100)/100):null};
const ERGEBNIS=/[-_ ](HDR|Pano)([-_ ]|\.|\d)/i;
export function reihen(fotos){
  const l=[];for(const f of fotos){if(ERGEBNIS.test(f.name)||!f.gelesen) continue;const t=zeit(f),w=wert(f);if(t!==null&&w!==null) l.push({f,t,w,art:[f.info.kamera,Math.round(f.info.brennweite||0),(f.pfad||'').split('/').slice(0,-1).join('/')].join('|')})}
  l.sort((a,b)=>a.art<b.art?-1:a.art>b.art?1:a.t-b.t||a.f.name.length-b.f.name.length||a.f.name.localeCompare(b.f.name,'de',{numeric:true}));
  // dieselbe Aufnahme als RAW, JPEG oder bearbeitete Kopie zählt einmal: RAW zuerst, sonst der kürzeste Name
  const einmal=new Map();for(const e of l){const k=e.art+e.t+'|'+e.w.toFixed(2),a=einmal.get(k);if(!a||e.f.raw&&!a.f.raw&&!/\.dng$/i.test(e.f.name)) einmal.set(k,e)}const q=l.filter(e=>einmal.get(e.art+e.t+'|'+e.w.toFixed(2))===e);
  const aus=[];let g=[];const zu=()=>{if(g.length>=3){const w=g.map(e=>e.w);if(Math.max(...w)-Math.min(...w)>=1.3) aus.push(g.map(e=>e.f))}g=[]};
  for(const e of q){const v=g[g.length-1];if(v&&(v.art!==e.art||e.t-v.t>5+2.5*Math.max(v.f.info.zeit,e.f.info.zeit)||g.some(x=>Math.abs(x.w-e.w)<.5)||g.length>=9)) zu();g.push(e)}zu();
  return aus.sort((a,b)=>a[0].datum<b[0].datum?-1:1);
}
export const stufen=l=>{const w=l.map(wert),m=[...w].sort((a,b)=>a-b)[w.length>>1];return w.map(x=>m-x)};

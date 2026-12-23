// Mühle: Regeln und Computergegner. Läuft in der Seite, im Worker und in Node.
(function(root){
// 3 Ringe mit je 8 Punkten, im Uhrzeigersinn ab links oben; ungerade = Seitenmitte
const ADJ=[],LINES=[],AT=[],XY=[];
for(let r=0;r<3;r++){
  const h=6-r;
  XY.push([r,r],[3,r],[h,r],[h,3],[h,h],[3,h],[r,h],[r,3]);
  for(let p=0;p<8;p++){
    const a=[r*8+(p+1)%8,r*8+(p+7)%8];
    if(p%2){if(r>0)a.push((r-1)*8+p); if(r<2)a.push((r+1)*8+p)}
    ADJ.push(a);
  }
  for(let p=0;p<8;p+=2) LINES.push([r*8+p,r*8+p+1,r*8+(p+2)%8]);
}
for(let p=1;p<8;p+=2) LINES.push([p,8+p,16+p]);
for(let i=0;i<24;i++) AT.push(LINES.filter(l=>l.includes(i)).map(l=>l.filter(x=>x!==i)));

const inMill=(b,i)=>AT[i].some(l=>b[l[0]]===b[i]&&b[l[1]]===b[i]);
// würde ein Stein von t auf "to" eine Mühle schließen? (from ist dann leer)
const closes=(b,from,to,t)=>AT[to].some(l=>l[0]!==from&&l[1]!==from&&b[l[0]]===t&&b[l[1]]===t);
const count=(b,t)=>{let n=0;for(let i=0;i<24;i++)if(b[i]===t)n++;return n};
function removable(b,t){ // Steine von t, die geschlagen werden dürfen
  const all=[],free=[];
  for(let i=0;i<24;i++) if(b[i]===t){all.push(i); if(!inMill(b,i))free.push(i)}
  return free.length?free:all;
}
function steps(b,hand,t){ // Züge ohne Schlagen: [von,nach], von=-1 beim Setzen
  const out=[];
  if(hand[t]>0){for(let i=0;i<24;i++)if(!b[i])out.push([-1,i]); return out}
  const fly=count(b,t)<=3;
  for(let i=0;i<24;i++) if(b[i]===t){
    if(fly){for(let j=0;j<24;j++)if(!b[j])out.push([i,j])}
    else for(const j of ADJ[i]) if(!b[j])out.push([i,j]);
  }
  return out;
}
function moves(b,hand,t){
  const hits=[],quiet=[]; let rem;
  for(const [f,to] of steps(b,hand,t)){
    if(closes(b,f,to,t)){rem=rem||removable(b,3-t); for(const x of rem)hits.push([f,to,x])}
    else quiet.push([f,to,-1]);
  }
  return hits.concat(quiet);
}

const fresh=(no=0)=>({no,ply:0,b:Array(24).fill(0),hand:[0,9,9],turn:1,quiet:0,seen:{},last:null,over:null});
const posKey=s=>s.b.join('')+s.turn;
function play(s,[from,to,rm]){ // vollständiger Zug, liefert neuen Stand oder null
  if(s.over) return null;
  const t=s.turn;
  if(!moves(s.b,s.hand,t).some(m=>m[0]===from&&m[1]===to&&m[2]===rm)) return null;
  const n={...s,b:s.b.slice(),hand:s.hand.slice(),seen:{...s.seen},ply:s.ply+1,turn:3-t,last:[from,to,rm]};
  if(from<0) n.hand[t]--; else n.b[from]=0;
  n.b[to]=t; if(rm>=0) n.b[rm]=0;
  if(from<0||rm>=0){n.quiet=0;n.seen={}} else n.quiet++;
  const k=posKey(n); n.seen[k]=(n.seen[k]||0)+1;
  if(n.hand[3-t]+count(n.b,3-t)<3) n.over={w:t,why:'steine'};
  else if(!steps(n.b,n.hand,3-t).length) n.over={w:t,why:'fest'};
  else if(n.seen[k]>=3) n.over={w:0,why:'dreimal'};
  else if(n.quiet>=100) n.over={w:0,why:'lang'};
  return n;
}
const isInt=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
function valid(s){ // Stand vom anderen Gerät prüfen
  try{
    return isInt(s.no,0,1e6)&&isInt(s.ply,0,1e6)&&Array.isArray(s.b)&&s.b.length===24&&s.b.every(x=>isInt(x,0,2))
      &&Array.isArray(s.hand)&&s.hand.length===3&&s.hand.every(x=>isInt(x,0,9))
      &&[1,2].every(t=>count(s.b,t)+s.hand[t]<=9)&&isInt(s.turn,1,2)&&isInt(s.quiet,0,100)
      &&s.seen&&typeof s.seen==='object'&&Object.keys(s.seen).length<=101
      &&(s.last===null||(s.last.length===3&&s.last.every(x=>isInt(x,-1,23))))
      &&(s.over===null||(isInt(s.over.w,0,2)&&['steine','fest','dreimal','lang','auf'].includes(s.over.why)));
  }catch{return false}
}

// ---------- Computergegner: Alpha-Beta mit schrittweiser Vertiefung ----------
const POW=[1]; for(let i=1;i<25;i++) POW.push(POW[i-1]*3);
const WIN=100000;
function side(b,hand,t){
  let men=hand[t],mob=0,v=0;
  for(let i=0;i<24;i++) if(b[i]===t){men++; for(const j of ADJ[i]) if(!b[j])mob++}
  for(const l of LINES){
    let a=0,e=0; for(const i of l){if(b[i]===t)a++; else if(!b[i])e++}
    if(a===3)v+=14; else if(a===2&&e===1)v+=10;
  }
  return men*100+v+(men>3?mob*3:20);
}
function think(s,level){
  const cfg={1:{depth:1,noise:60,ms:300},2:{depth:3,noise:12,ms:900},3:{depth:40,noise:1,ms:1300}}[level]||{depth:3,noise:12,ms:900};
  const end=Date.now()+cfg.ms, tt=new Map(), b=s.b.slice(), hand=s.hand.slice();
  let nodes=0;
  const key=t=>{let k=0;for(let i=0;i<24;i++)k+=b[i]*POW[i]; return ((k*10+hand[1])*10+hand[2])*2+t-1};
  const make=(m,t)=>{if(m[0]<0)hand[t]--;else b[m[0]]=0; b[m[1]]=t; if(m[2]>=0)b[m[2]]=0};
  const undo=(m,t)=>{if(m[2]>=0)b[m[2]]=3-t; b[m[1]]=0; if(m[0]<0)hand[t]++;else b[m[0]]=t};
  function search(t,depth,al,be,ply){
    if((++nodes&511)===0&&Date.now()>end) throw 'zeit';
    if(hand[t]+count(b,t)<3) return ply-WIN;
    if(depth<=0) return steps(b,hand,t).length?side(b,hand,t)-side(b,hand,3-t):ply-WIN;
    const k=key(t),e=tt.get(k);
    // Matt-Werte hängen vom Abstand ab, darum nur gewöhnliche Werte übernehmen
    if(e&&e.d===depth&&Math.abs(e.v)<WIN/2&&(e.f===0||(e.f===1&&e.v>=be)||(e.f===2&&e.v<=al))) return e.v;
    const ms=moves(b,hand,t); if(!ms.length) return ply-WIN;
    if(e&&e.m){const i=ms.findIndex(m=>m[0]===e.m[0]&&m[1]===e.m[1]&&m[2]===e.m[2]); if(i>0)ms.unshift(ms.splice(i,1)[0])}
    let best=-Infinity,bm=null; const a0=al;
    for(const m of ms){
      make(m,t); const v=-search(3-t,depth-1,-be,-al,ply+1); undo(m,t);
      if(v>best){best=v;bm=m} if(v>al)al=v; if(al>=be)break;
    }
    if(tt.size<400000) tt.set(k,{d:depth,v:best,f:best>=be?1:best<=a0?2:0,m:bm});
    return best;
  }
  const t=s.turn;
  let root=moves(b,hand,t).map(m=>{
    const n=play(s,m);
    return {m,noise:(Math.random()-.5)*cfg.noise,win:n.over&&n.over.w===t,rep:(n.over&&n.over.w===0)||n.seen[posKey(n)]>1,v:0};
  }).sort(()=>Math.random()-.5);
  if(!root.length) return null;
  const w=root.find(x=>x.win); if(w) return w.m;
  root.sort((x,y)=>(y.m[2]>=0)-(x.m[2]>=0));
  let pick=root[0].m;
  try{
    for(let d=1;d<=cfg.depth;d++){
      let al=-Infinity;
      for(const x of root){
        if(x.rep) x.v=0;
        else{ // genaues Fenster um das Rauschen erweitern
          make(x.m,t);
          x.v=-search(3-t,d-1,-Infinity,al===-Infinity?Infinity:-(al-cfg.noise),1)+x.noise;
          undo(x.m,t);
        }
        if(x.v>al) al=x.v;
      }
      root.sort((x,y)=>y.v-x.v); pick=root[0].m; think.depth=d;
      if(Math.abs(root[0].v)>WIN/2) break;
    }
  }catch(e){if(e!=='zeit') throw e}
  return pick;
}
const api={ADJ,LINES,XY,inMill,closes,count,removable,steps,moves,fresh,play,valid,think};
if(typeof module!=='undefined'&&module.exports) module.exports=api; else root.Muehle=api;
if(typeof importScripts==='function'&&typeof document==='undefined')
  root.onmessage=e=>root.postMessage({id:e.data.id,m:think(e.data.s,e.data.level)});
})(typeof self!=='undefined'?self:this);

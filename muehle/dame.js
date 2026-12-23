// Dame nach deutschen Regeln: Regeln und Computergegner. Läuft in der Seite, im Worker und in Node.
(function(root){
// Felder 0..63 = x+8*y, y=0 oben. 1 weißer Stein, 2 schwarzer Stein, 3 weiße Dame, 4 schwarze Dame.
const DARK=[],NB=[]; // NB[feld][richtung] = Nachbarfeld oder -1; Richtungen 0,1 nach oben, 2,3 nach unten
for(let i=0;i<64;i++){
  const x=i%8,y=i>>3; if((x+y)%2) DARK.push(i);
  NB.push([[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b])=>x+a<0||x+a>7||y+b<0||y+b>7?-1:i+a+8*b));
}
const color=v=>v>2?v-2:v;
const FWD=[,[0,1],[2,3]],ALL=[0,1,2,3];
const count=(b,t)=>{let n=0;for(const i of DARK)if(b[i]&&color(b[i])===t)n++;return n};
function jumps(b,from,t,out){ // alle Schlagfolgen eines Steins, immer bis zum Ende geführt
  const v=b[from],king=v>2,path=[from],caps=[]; b[from]=0;
  (function go(at){
    let more=false;
    for(const d of king?ALL:FWD[t]){
      let j=NB[at][d]; if(king) while(j>=0&&!b[j]) j=NB[j][d];
      if(j<0||color(b[j])!==3-t||caps.includes(j)) continue;
      let z=NB[j][d];
      while(z>=0&&!b[z]){
        more=true; path.push(z); caps.push(j); go(z); path.pop(); caps.pop();
        if(!king) break; z=NB[z][d];
      }
    }
    if(!more&&caps.length) out.push({path:path.slice(),caps:caps.slice()});
  })(from);
  b[from]=v;
}
function moves(b,t){
  const out=[];
  for(const i of DARK) if(b[i]&&color(b[i])===t) jumps(b,i,t,out);
  if(out.length) return out; // Schlagzwang
  for(const i of DARK) if(b[i]&&color(b[i])===t)
    for(const d of b[i]>2?ALL:FWD[t]){
      let j=NB[i][d];
      while(j>=0&&!b[j]){out.push({path:[i,j],caps:[]}); if(b[i]<3)break; j=NB[j][d]}
    }
  return out;
}
const crown=(v,z)=>(v===1&&z<8)||(v===2&&z>55)?v+2:v;
function fresh(no=0){
  const b=Array(64).fill(0); for(const i of DARK) if(i<24)b[i]=2; else if(i>39)b[i]=1;
  return {g:'dame',no,ply:0,b,turn:1,quiet:0,seen:{},last:null,over:null};
}
const posKey=s=>s.b.join('')+s.turn;
function play(s,m){
  if(s.over||!m) return null;
  const k=JSON.stringify([m.path,m.caps]);
  if(!moves(s.b,s.turn).some(x=>JSON.stringify([x.path,x.caps])===k)) return null;
  const t=s.turn,b=s.b.slice(),a=m.path[0],z=m.path[m.path.length-1],v=b[a];
  b[a]=0; for(const c of m.caps)b[c]=0; b[z]=crown(v,z);
  const n={...s,b,ply:s.ply+1,turn:3-t,seen:{...s.seen},last:{path:m.path.slice(),caps:m.caps.slice()}};
  if(v<3||m.caps.length){n.quiet=0;n.seen={}} else n.quiet++;
  const p=posKey(n); n.seen[p]=(n.seen[p]||0)+1;
  if(!count(b,3-t)) n.over={w:t,why:'weg'};
  else if(!moves(b,3-t).length) n.over={w:t,why:'fest'};
  else if(n.seen[p]>=3) n.over={w:0,why:'dreimal'};
  else if(n.quiet>=60) n.over={w:0,why:'lang'};
  return n;
}
const isInt=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const fields=(a,min)=>Array.isArray(a)&&a.length>=min&&a.length<=13&&a.every(x=>isInt(x,0,63));
function valid(s){
  try{
    return s.g==='dame'&&isInt(s.no,0,1e6)&&isInt(s.ply,0,1e6)&&Array.isArray(s.b)&&s.b.length===64
      &&s.b.every((v,i)=>isInt(v,0,4)&&(!v||(i%8+(i>>3))%2===1))&&count(s.b,1)<=12&&count(s.b,2)<=12
      &&isInt(s.turn,1,2)&&isInt(s.quiet,0,60)&&s.seen&&typeof s.seen==='object'&&Object.keys(s.seen).length<=61
      &&(s.last===null||(fields(s.last.path,2)&&fields(s.last.caps,0)))
      &&(s.over===null||(isInt(s.over.w,0,2)&&['weg','fest','dreimal','lang','auf'].includes(s.over.why)));
  }catch{return false}
}

// ---------- Computergegner ----------
const WIN=100000, Z=[[],[],[],[],[]];
{let r=20240607; const rnd=()=>{r=Math.imul(r^r>>>15,r|1); r^=r+Math.imul(r^r>>>7,r|61); r=r+0x6D2B79F5|0; return (r^r>>>14)|0};
  for(let v=1;v<5;v++) for(let i=0;i<64;i++) Z[v].push([rnd(),rnd()])}
function side(b,t){ // Wert aus Sicht von t
  let v=0,n=0;
  for(const i of DARK){
    const p=b[i]; if(!p) continue; n++;
    const x=i%8,y=i>>3,c=color(p); let w;
    if(p>2) w=320+(x>1&&x<6&&y>1&&y<6?10:0);
    else{const adv=c===1?7-y:y; w=100+adv*adv*.8+(adv===0?9:0)+(x>1&&x<6?3:0)}
    v+=c===t?w:-w;
  }
  return v+(v>0?1:-1)*(24-n)*1.5; // wer vorn liegt, tauscht gern ab
}
function think(s,level){
  const cfg={1:{depth:1,noise:50,ms:300},2:{depth:4,noise:10,ms:900},3:{depth:40,noise:1,ms:1300}}[level]||{depth:4,noise:10,ms:900};
  const end=Date.now()+cfg.ms,tt=new Map(),b=s.b.slice(); let nodes=0;
  function make(m){const a=m.path[0],z=m.path[m.path.length-1],v=b[a],c=m.caps.map(i=>b[i]);
    b[a]=0;for(const i of m.caps)b[i]=0;b[z]=crown(v,z);return [v,c]}
  function undo(m,[v,c]){b[m.path[m.path.length-1]]=0;b[m.path[0]]=v;m.caps.forEach((i,k)=>b[i]=c[k])}
  const key=t=>{let p=t,q=t*7;for(const i of DARK)if(b[i]){const z=Z[b[i]][i];p^=z[0];q^=z[1]}return (p>>>0)*1048576+(q&1048575)};
  function search(t,depth,al,be,ply){
    if((++nodes&255)===0&&Date.now()>end) throw 'zeit';
    const ms=moves(b,t); if(!ms.length) return ply-WIN;
    if(depth<=0&&!ms[0].caps.length) return side(b,t);
    const k=key(t),e=depth>0?tt.get(k):null;
    if(e&&e.d===depth&&Math.abs(e.v)<WIN/2&&(e.f===0||(e.f===1&&e.v>=be)||(e.f===2&&e.v<=al))) return e.v;
    if(e&&e.i<ms.length&&e.i>0) ms.unshift(ms.splice(e.i,1)[0]);
    let best=-Infinity,bi=0; const a0=al;
    for(let i=0;i<ms.length;i++){
      const u=make(ms[i]),v=-search(3-t,depth-1,-be,-al,ply+1); undo(ms[i],u);
      if(v>best){best=v;bi=i} if(v>al)al=v; if(al>=be)break;
    }
    // Platz in der ursprünglichen Reihenfolge merken
    if(depth>0&&tt.size<300000) tt.set(k,{d:depth,v:best,f:best>=be?1:best<=a0?2:0,i:e&&e.i>0&&e.i<ms.length?(bi===0?e.i:bi<=e.i?bi-1:bi):bi});
    return best;
  }
  const t=s.turn,root=moves(b,t).map(m=>{const n=play(s,m);
    return {m,noise:(Math.random()-.5)*cfg.noise,win:n.over&&n.over.w===t,rep:(n.over&&n.over.w===0)||n.seen[posKey(n)]>1,v:0}}).sort(()=>Math.random()-.5);
  think.depth=0;
  if(!root.length) return null;
  const w=root.find(x=>x.win); if(w) return w.m;
  if(root.length===1) return root[0].m;
  let pick=root[0].m;
  try{
    for(let d=1;d<=cfg.depth;d++){
      let al=-Infinity;
      for(const x of root){
        if(x.rep) x.v=0;
        else{const u=make(x.m); x.v=-search(3-t,d-1,-Infinity,al===-Infinity?Infinity:-(al-cfg.noise),1)+x.noise; undo(x.m,u)}
        if(x.v>al) al=x.v;
      }
      root.sort((x,y)=>y.v-x.v); pick=root[0].m; think.depth=d;
      if(Math.abs(root[0].v)>WIN/2) break;
    }
  }catch(e){if(e!=='zeit') throw e}
  return pick;
}
const api={DARK,color,count,moves,fresh,play,valid,think};
if(typeof module!=='undefined'&&module.exports) module.exports=api; else root.Dame=api;
if(typeof importScripts==='function'&&typeof document==='undefined')
  root.onmessage=e=>root.postMessage({id:e.data.id,m:think(e.data.s,e.data.level)});
})(typeof self!=='undefined'?self:this);

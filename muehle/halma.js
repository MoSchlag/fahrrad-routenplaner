// Halma auf dem Stern (121 Felder), zwei Spieler mit je 10 Steinen: Regeln und Computergegner.
(function(root){
const Q=[],R=[],IX=new Map(),NB=[]; // Achsenkoordinaten: q schräg, r Reihe (-8 oben .. 8 unten)
for(let r=-8;r<=8;r++) for(let q=-8;q<=8;q++){const s=-q-r;
  if((q>=-4&&r>=-4&&s>=-4)||(q<=4&&r<=4&&s<=4)){IX.set(q+','+r,Q.length);Q.push(q);R.push(r)}}
const N=Q.length,RI=[[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]];
for(let i=0;i<N;i++) NB.push(RI.map(([a,b])=>{const x=IX.get((Q[i]+a)+','+(R[i]+b));return x==null?-1:x}));
const XY=Q.map((q,i)=>[q+R[i]/2,R[i]*.866]);
const HAUS=[,[],[]]; for(let i=0;i<N;i++){if(R[i]>4)HAUS[1].push(i); if(R[i]<-4)HAUS[2].push(i)}
const ziel=t=>HAUS[3-t], IN=[,new Set(HAUS[2]),new Set(HAUS[1])]; // IN[t]: Zielfelder von t
const weit=(a,b)=>{const x=Q[a]-Q[b],y=R[a]-R[b];return Math.max(Math.abs(x),Math.abs(y),Math.abs(x+y))};
const D=Array.from({length:N},(_,a)=>Array.from({length:N},(_,b)=>weit(a,b)));
const count=(b,t)=>b.reduce((n,v)=>n+(v===t),0), daheim=(b,t)=>ziel(t).filter(i=>b[i]===t).length;
function von(b,i,t){ // alle Ziele eines Steins mit kürzestem Weg
  const out=[],drin=IN[t].has(i),ok=z=>!drin||IN[t].has(z); // im Zielhaus darf man nur noch darin rücken
  for(const z of NB[i]) if(z>=0&&!b[z]&&ok(z)) out.push({path:[i,z]});
  const vor=new Map([[i,-1]]),reihe=[i]; b[i]=0;
  while(reihe.length){const a=reihe.shift();
    for(let d=0;d<6;d++){const m=NB[a][d]; if(m<0||!b[m]) continue; const z=NB[m][d]; if(z<0||b[z]||vor.has(z)) continue;
      vor.set(z,a);reihe.push(z);
      if(ok(z)&&!NB[i].includes(z)){const p=[z];let k=a;while(k>=0){p.unshift(k);k=vor.get(k)}out.push({path:p})}}}
  b[i]=t; return out;
}
function moves(b,t){const o=[];for(let i=0;i<N;i++)if(b[i]===t)o.push(...von(b,i,t));return o}
const FRUEH=80; // vorher zählen fremde Steine im Zielhaus nicht als gefüllt
function gewonnen(b,t,ply){const z=ziel(t);let n=0;for(const i of z){if(!b[i])return false;if(b[i]===t)n++}return n===10||(ply>=FRUEH&&n>0)}
function fresh(no=0){const b=Array(N).fill(0);for(const t of [1,2])for(const i of HAUS[t])b[i]=t;return {g:'halma',no,ply:0,b,turn:1,last:null,over:null}}
function play(s,m){
  if(s.over||!m) return null; const k=m.path.join();
  if(s.b[m.path[0]]!==s.turn||!von(s.b.slice(),m.path[0],s.turn).some(x=>x.path.join()===k)) return null;
  const b=s.b.slice(),t=s.turn; b[m.path[0]]=0;b[m.path[m.path.length-1]]=t;
  const n={...s,b,ply:s.ply+1,turn:3-t,last:{path:m.path.slice()}};
  if(gewonnen(b,t,n.ply)) n.over={w:t,why:'haus'};
  else if(gewonnen(b,3-t,n.ply)) n.over={w:3-t,why:'haus'};
  else if(n.ply>=500) n.over={w:0,why:'halmalang'};
  else if(!moves(b,3-t).length) n.turn=t; // wer nicht ziehen kann, setzt aus
  return n;
}
const isInt=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
function valid(s){try{return s.g==='halma'&&isInt(s.no,0,1e6)&&isInt(s.ply,0,1e6)&&Array.isArray(s.b)&&s.b.length===N&&s.b.every(v=>isInt(v,0,2))&&count(s.b,1)===10&&count(s.b,2)===10
  &&isInt(s.turn,1,2)&&(s.last===null||(Array.isArray(s.last.path)&&isInt(s.last.path.length,2,60)&&s.last.path.every(x=>isInt(x,0,N-1))))
  &&(s.over===null||(isInt(s.over.w,0,2)&&['haus','halmalang','auf'].includes(s.over.why)))}catch{return false}}
// ---------- Computergegner ----------
const SPITZE=[,IX.get('4,-8'),IX.get('-4,8')];
const TIEF=[,[...HAUS[2]].sort((a,b)=>D[a][SPITZE[1]]-D[b][SPITZE[1]]),[...HAUS[1]].sort((a,b)=>D[a][SPITZE[2]]-D[b][SPITZE[2]])];
function lage(b,t){ // kleiner Rückstand ist gut
  let frei=TIEF[t].find(i=>!b[i]); if(frei==null)frei=SPITZE[t]; let v=0,max=0;
  for(let i=0;i<N;i++) if(b[i]===t){
    if(IN[t].has(i)) v+=D[i][SPITZE[t]]*.6-3;
    else{const d=D[i][frei];v+=d*2+Math.abs(XY[i][0])*.15;if(d>max)max=d}
  }
  return v+max*.8;
}
function think(s,level){
  const cfg={1:{depth:1,noise:5,ms:300},2:{depth:2,noise:1.2,ms:900},3:{depth:8,noise:.1,ms:1300}}[level]||{depth:2,noise:1.2,ms:900};
  const end=Date.now()+cfg.ms,b=s.b.slice(); let nodes=0;
  const sinn=t=>{const vz=t===1?-1:1,l=moves(b,t);for(const m of l){const a=m.path[0],z=m.path[m.path.length-1];m.f=(R[z]-R[a])*vz}
    l.sort((x,y)=>y.f-x.f); const g=l.filter(m=>m.f>=0); return g.length?g:l};
  const wert=(t)=>lage(b,3-t)-lage(b,t);
  function such(t,d,al,be,ply){
    if((++nodes&63)===0&&Date.now()>end) throw 'zeit';
    if(gewonnen(b,3-t,s.ply+ply)) return ply*50-9000;
    if(d<=0) return wert(t);
    let best=-1e9; for(const m of sinn(t)){const a=m.path[0],z=m.path[m.path.length-1];b[a]=0;b[z]=t;const v=-such(3-t,d-1,-be,-al,ply+1);b[z]=0;b[a]=t;
      if(v>best)best=v;if(v>al)al=v;if(al>=be)break}
    return best===-1e9?wert(t):best;
  }
  const t=s.turn; let w=sinn(t).map(m=>({m,n:(Math.random()-.5)*cfg.noise*2,v:0})); if(!w.length) return null;
  let pick=w[0].m; think.depth=0;
  const voll=b.slice();
  try{for(let d=1;d<=cfg.depth;d++){let al=-1e9;
    for(const x of w){const a=x.m.path[0],z=x.m.path[x.m.path.length-1];b[a]=0;b[z]=t;
      x.v=gewonnen(b,t,s.ply+1)?1e6:-such(3-t,d-1,-1e9,al===-1e9?1e9:-(al-cfg.noise*2),1)+x.n; b[z]=0;b[a]=t; if(x.v>al)al=x.v}
    w.sort((x,y)=>y.v-x.v);pick=w[0].m;think.depth=d;if(w[0].v>=8000)break}
  }catch(e){if(e!=='zeit')throw e; for(let i=0;i<N;i++)b[i]=voll[i]}
  return pick;
}
const api={N,NB,XY,HAUS,count,daheim,moves,fresh,play,valid,think};
if(typeof module!=='undefined'&&module.exports) module.exports=api; else root.Halma=api;
if(typeof importScripts==='function'&&typeof document==='undefined') root.onmessage=e=>root.postMessage({id:e.data.id,m:think(e.data.s,e.data.level)});
})(typeof self!=='undefined'?self:this);

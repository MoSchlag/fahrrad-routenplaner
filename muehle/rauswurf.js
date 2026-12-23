// Rauswerfen: Regeln. Figurenstand: -1 im Haus, 0..39 Schritte ab eigenem Start, 40..43 Ziel.
(function(root){
const feld=(farbe,p)=>(farbe*10+p)%40;
function zuege(s,w){ // erlaubte Figuren eines Spielers für den Wurf w
  const eigen=p=>s.fig.includes(p), kann=i=>{
    const p=s.fig[i]; if(p<0) return w===6&&!eigen(0);
    const z=p+w; if(z>43||eigen(z)) return false;
    for(let k=Math.max(40,p+1);k<z;k++) if(eigen(k)) return false; // im Ziel nicht überspringen
    return true;
  };
  const alle=[0,1,2,3].filter(kann), haus=s.fig.includes(-1);
  if(haus){
    const raus=alle.filter(i=>s.fig[i]<0); if(raus.length) return raus.slice(0,1); // mit einer 6 muss man raus
    const st=s.fig.indexOf(0); if(st>=0&&alle.includes(st)) return [st]; // Startfeld räumen
  }
  return alle.filter(i=>s.fig[i]>=0);
}
const dreimal=s=>!s.fig.some(p=>p>=0&&p<40)&&![1,2,3].some(w=>zuege(s,w).length);
const fertig=s=>s.fig.every(p=>p>=40);
function neu(sitze){const g={sitze:sitze.map(x=>({...x,fig:[-1,-1,-1,-1]})),dran:0,wurf:0,nr:0,wnr:0,rest:1,stufe:'wurf',plaetze:[],log:null,zug:null,ab:0};
  g.dran=Math.floor(Math.random()*sitze.length);g.rest=dreimal(g.sitze[g.dran])?3:1;return g}
function weiter(g){
  const offen=g.sitze.filter(s=>!fertig(s));
  if(offen.length<=1||offen.every(s=>s.pc&&!s.id)){g.stufe='ende';for(const s of offen)g.plaetze.push(g.sitze.indexOf(s));return}
  do g.dran=(g.dran+1)%g.sitze.length; while(fertig(g.sitze[g.dran]));
  g.rest=dreimal(g.sitze[g.dran])?3:1; g.wurf=0; g.stufe='wurf';
}
function wuerfeln(g,jetzt,zahl){
  if(g.stufe!=='wurf') return false;
  const s=g.sitze[g.dran],w=g.wurf=zahl||1+Math.floor(crypto.getRandomValues(new Uint32Array(1))[0]/4294967296*6); g.wnr++; g.rest--;
  if(zuege(s,w).length){g.stufe='zug';g.log={a:'wurf',s:g.dran,w};g.ab=jetzt+900}
  else{g.stufe='pause';g.log={a:'nichts',s:g.dran,w,rest:w===6?1:g.rest};g.ab=jetzt+1500}
  return true;
}
function pause(g){ // nach einem Wurf ohne Zug
  if(g.wurf===6||g.rest>0){if(g.wurf===6)g.rest=dreimal(g.sitze[g.dran])?3:1;g.stufe='wurf'} else weiter(g);
}
function ziehen(g,i,jetzt){
  const s=g.sitze[g.dran]; if(g.stufe!=='zug'||!zuege(s,g.wurf).includes(i)) return false;
  const von=s.fig[i],nach=von<0?0:von+g.wurf; s.fig[i]=nach; let raus=null;
  if(nach<40) g.sitze.forEach((t,ti)=>{if(ti!==g.dran)t.fig.forEach((p,k)=>{if(p>=0&&p<40&&feld(t.farbe,p)===feld(s.farbe,nach)){t.fig[k]=-1;raus=[ti,k]}})});
  g.nr++; g.zug={s:g.dran,i,von,nach,raus}; g.log={a:raus?'raus':fertig(s)?'fertig':nach>=40&&von<40?'ziel':von<0?'start':'zug',s:g.dran,w:g.wurf,o:raus&&raus[0]};
  g.ab=jetzt+(von<0?1:g.wurf)*150+650;
  if(fertig(s)){g.plaetze.push(g.dran);weiter(g)}
  else if(g.wurf===6){g.rest=1;g.wurf=0;g.stufe='wurf'} else weiter(g);
  return true;
}
function waehle(g){ // Computer: rauswerfen, ins Ziel, Gefahr meiden, sonst vorrücken
  const s=g.sitze[g.dran], gefahr=p=>p>=0&&p<40&&g.sitze.some((t,ti)=>ti!==g.dran&&t.fig.some(q=>{if(q<0||q>39)return false;const d=(feld(s.farbe,p)-feld(t.farbe,q)+40)%40;return d>0&&d<=6&&q+d<40}))?1:0;
  let best=null;
  for(const i of zuege(s,g.wurf)){
    const p=s.fig[i],z=p<0?0:p+g.wurf; let v=Math.random()*3+z*.1;
    if(z<40&&g.sitze.some((t,ti)=>ti!==g.dran&&t.fig.some(q=>q>=0&&q<40&&feld(t.farbe,q)===feld(s.farbe,z)))) v+=30;
    if(z>=40&&p<40) v+=22; v+=gefahr(p)*(6+p*.2)-gefahr(z)*(6+z*.2);
    if(!best||v>best.v) best={v,i};
  }
  return best.i;
}
const api={feld,zuege,dreimal,fertig,neu,weiter,wuerfeln,pause,ziehen,waehle};
if(typeof module!=='undefined'&&module.exports) module.exports=api; else root.RW=api;
})(typeof self!=='undefined'?self:this);

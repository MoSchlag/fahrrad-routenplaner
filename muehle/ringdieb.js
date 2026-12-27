// Der Ringdieb: Regeln. Alle spielen zusammen gegen die Uhr. Zimmer 0..11 liegen in drei Reihen zu vier.
(function(root){
const RAUM=['Turm','Bibliothek','Kinderzimmer','Musikzimmer','Küche','Große Halle','Thronsaal','Kaminzimmer','Stall','Garten','Hof','Keller'];
const HEIM=2, HALLE=5;
const TIER={0:'Eule',3:'Maus',7:'Katze',8:'Pferd',10:'Hund'}, SUCH=[1,4,6,9,11], TIERE=Object.keys(TIER).map(Number);
const FUTTER=['Käse','Apfel','Wurst','Möhre','Keks'], HUNGER=['ein Stück Käse','einen Apfel','eine Wurst','eine Möhre','einen Keks'], FUND=['ein Stück Käse','ein Apfel','eine Wurst','eine Möhre','ein Keks'];
const TUER=[[0,1],[2,3],[4,5],[5,6],[9,10],[10,11],[0,4],[1,5],[2,6],[3,7],[4,8],[5,9],[6,10],[7,11]];
const NACHBAR=RAUM.map((_,i)=>TUER.flatMap(([a,b])=>a===i?[b]:b===i?[a]:[]));
// Merkmale: Hut, Bart, Brille, roter Umhang (sonst blau), helle Haare (sonst dunkel)
const LEUTE=[['Balduin',[1,1,0,0,1]],['Flora',[1,0,0,1,1]],['Kunibert',[0,1,0,1,0]],['Mina',[0,0,1,0,1]],['Jockel',[1,0,1,1,0]],['Ada',[0,0,1,1,0]],['Veit',[1,1,1,0,0]],['Linus',[0,1,1,1,1]],['Gustav',[1,1,0,0,0]],['Runa',[0,0,0,0,0]]].map(([name,m])=>({name,m}));
const SAGT=[['keinen Hut','einen Hut'],['keinen Bart','einen Bart'],['keine Brille','eine Brille'],['einen blauen Umhang','einen roten Umhang'],['dunkle Haare','helle Haare']];
const satz=([m,v])=>(m===4?'Wer den Ring hat, hat ':'Wer den Ring hat, trägt ')+SAGT[m][v]+'.';
const STUFE={1:{mal:2.5,geist:1},2:{mal:1.8,geist:1},3:{mal:1.35,geist:2}};
const STRAFE=4, KORB=2;
const rnd=n=>Math.floor(Math.random()*n), aus=a=>a[rnd(a.length)];
const misch=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
function weite(von){const d=Array(12).fill(99),q=[von];d[von]=0;for(const x of q)for(const y of NACHBAR[x])if(d[y]>90){d[y]=d[x]+1;q.push(y)}return d}
const ziele=g=>{const d=weite(g.sitze[g.dran].ort);return RAUM.map((_,i)=>i).filter(i=>d[i]<=g.wurf)};
const passt=(i,hin)=>hin.every(([m,v])=>LEUTE[i].m[m]===v);
const offen=g=>LEUTE.map((_,i)=>i).filter(i=>passt(i,g.hinweise)&&!g.falsch.includes(i));
function neu(sitze,stufe){
  const r=misch([...SUCH,...TIERE]),f=misch([0,1,2,3,4]),w=misch([0,1,2,3,4]);
  return {sitze:sitze.map((s,i)=>({...s,farbe:i,ort:HEIM,korb:[]})),level:stufe,dran:rnd(sitze.length),nr:0,wnr:0,wurf:0,stufe:'wurf',geistwurf:false,ab:0,
    geist:11,geistvor:-1,zeit:0,max:Math.round((16+4*sitze.length)*STUFE[stufe].mal),dieb:rnd(LEUTE.length),wo:r,futter:Object.fromEntries(SUCH.map((s,i)=>[s,f[i]])),wunsch:Object.fromEntries(TIERE.map((s,i)=>[s,w[i]])),
    kenntF:{},kenntW:{},hinweise:[],falsch:[],satt:[],weg:[],schluessel:0,leer:0,sieg:null,
    meld:{n:0,art:'truhe',kopf:'Die magische Truhe',text:'Der Zauberring ist weg! Findet ihn, bevor es Mitternacht schlägt.',ton:['start']}};
}
const melde=(g,art,kopf,text,...ton)=>{g.meld={n:g.meld.n+1,art,kopf,text,ton}}; // ton: Aufnahmen aus SPRUCH
function spuk(g){ // der Geist geht weiter und schickt Kinder ins Kinderzimmer
  const heim=[];
  for(let k=0;k<STUFE[g.level].geist;k++){
    const alle=NACHBAR[g.geist].filter(x=>x!==HEIM),n=alle.filter(x=>x!==g.geistvor);
    g.geistvor=g.geist; g.geist=aus(n.length?n:alle);
    for(const s of g.sitze) if(s.ort===g.geist){s.ort=HEIM;heim.push(s.name)}
  }
  melde(g,'geist','Huhu, der Geist!',`Er spukt jetzt hier: ${RAUM[g.geist]}.`+(heim.length?` Zurück ins Kinderzimmer: ${heim.join(', ')}.`:''),'geist-'+g.geist,...heim.length?['heim']:[]);
}
function wuerfeln(g,t,zahl){
  if(g.stufe!=='wurf') return false;
  const w=zahl!=null?zahl:g.geistwurf?1+rnd(3):[1,1,2,2,3,0][rnd(6)];
  g.nr++;g.wnr++;g.wurf=w;
  if(w===0){spuk(g);g.geistwurf=true;g.ab=t+3200}
  else{g.stufe='zug';g.ab=t+1100}
  return true;
}
function ziehen(g,z,t){
  if(g.stufe!=='zug'||!ziele(g).includes(z)) return false;
  g.sitze[g.dran].ort=z;g.nr++;g.stufe='tat';g.ab=t+1000;
  if(!taten(g).length) weiter(g);
  return true;
}
const verdacht=(g,o)=>g.wo.indexOf(o); // wer wohnt in diesem Zimmer
function taten(g){
  const o=g.sitze[g.dran].ort,a=[];
  if(o in TIER&&!g.satt.includes(o)) a.push('tier'); if(SUCH.includes(o)) a.push('such');
  if(g.schluessel>0&&verdacht(g,o)>=0&&!g.falsch.includes(verdacht(g,o))) a.push('truhe');
  return a;
}
function weiter(g){
  g.zeit++; if(g.zeit>=g.max){g.zeit=g.max;g.stufe='ende';g.sieg=false;return}
  g.dran=(g.dran+1)%g.sitze.length;g.stufe='wurf';g.wurf=0;g.geistwurf=false;
}
function tun(g,a,t){
  if(g.stufe!=='tat'||a!=='nix'&&!taten(g).includes(a)) return false;
  const s=g.sitze[g.dran],o=s.ort; g.nr++; g.ab=t+(a==='nix'?500:4200);
  if(a==='tier'){
    const w=g.wunsch[o],i=s.korb.indexOf(w); g.kenntW[o]=true;
    if(i<0) melde(g,'tier'+o,TIER[o],`Ich habe Hunger! Bring mir ${HUNGER[w]}, dann verrate ich dir etwas.`,`hunger-${o}-${w}`);
    else{
      s.korb.splice(i,1);
      const n=offen(g),frei=[0,1,2,3,4].map(m=>[m,LEUTE[g.dieb].m[m]]).filter(h=>n.some(p=>!passt(p,[h])));
      if(frei.length){const zahl=h=>n.filter(p=>!passt(p,[h])).length,min=Math.min(...frei.map(zahl)),h=aus(frei.filter(h=>zahl(h)===min));g.hinweise.push(h);melde(g,'tier'+o,TIER[o],'Vielen Dank! '+satz(h),`danke-${o}-${h[0]}${h[1]}`);g.ab=t+7000}
      else melde(g,'tier'+o,TIER[o],'Vielen Dank! Mehr weiß ich auch nicht. Ihr habt schon alle Hinweise.','satt-'+o);
      g.satt.push(o); g.kenntW[o]=false;
    }
  }else if(a==='such'){
    const f=g.futter[o]; g.kenntF[o]=true; let x='';
    if(!s.korb.includes(f)){s.korb.push(f);if(s.korb.length>KORB)s.korb.shift()}
    if(g.schluessel<2&&(g.leer>=3||rnd(3)===0)){g.schluessel++;g.leer=0;x=' Und da liegt ein Schlüssel!'} else g.leer++;
    melde(g,'futter'+f,RAUM[o],`Hier liegt ${FUND[f]}.`+x,'such-'+f,...x?['schluessel']:[]);
  }else if(a==='truhe'){
    const v=verdacht(g,o); g.schluessel--;
    if(v===g.dieb){g.sieg=true;g.stufe='ende';melde(g,'ring','Der Ring ist gefunden!',`Er lag in der Truhe von ${LEUTE[v].name}. Das Schloss ist gerettet!`,'ring-'+v);return true}
    g.falsch.push(v); g.zeit=Math.min(g.max-1,g.zeit+STRAFE);
    melde(g,'truhe','Die Truhe ist leer',`${LEUTE[v].name} hat den Ring nicht. Das hat Zeit gekostet, und der Schlüssel ist abgebrochen.`,'leer-'+v);
  }
  weiter(g);
  if(g.stufe==='ende') melde(g,'geist','Mitternacht!',`Die Zeit ist um. Der Ring war bei ${LEUTE[g.dieb].name}.`,'aus-'+g.dieb);
  return true;
}
// Computer: nutzt nur, was alle schon wissen. Truhen öffnet er nicht, das bleibt den Kindern (mutig: nur für Tests).
function plan(g,mutig){
  const s=g.sitze[g.dran],d=weite(s.ort),o=offen(g),wert=Array(12).fill(0);
  const fertig=o.length===1;
  if(mutig&&fertig&&g.schluessel) wert[g.wo[o[0]]]=100;
  if(!g.schluessel) for(const r of SUCH) wert[r]=fertig?60:6;
  if(!fertig){
    const hat=(f,ohne)=>g.sitze.some(x=>x!==ohne&&x.korb.includes(f));
    for(const r of TIERE){
      if(g.satt.includes(r)) continue;
      if(!g.kenntW[r]) wert[r]=Math.max(wert[r],22);
      else if(s.korb.includes(g.wunsch[r])) wert[r]=70;
      else for(const q of SUCH) if(g.kenntF[q]&&g.futter[q]===g.wunsch[r]) wert[q]=Math.max(wert[q],hat(g.wunsch[r],s)?20:40);
    }
    for(const q of SUCH) if(!g.kenntF[q]) wert[q]=Math.max(wert[q],26);
  }
  let b=null; for(let r=0;r<12;r++) if(wert[r]){const v=wert[r]-d[r]*5+Math.random()*4; if(!b||v>b.v)b={v,r}}
  return b?b.r:s.ort;
}
function waehle(g,mutig){const z=plan(g,mutig),d=weite(z),m=ziele(g);const min=Math.min(...m.map(i=>d[i]));return aus(m.filter(i=>d[i]===min))}
function tat(g,mutig){const a=taten(g),o=offen(g);
  if(mutig&&a.includes('truhe')&&o.length===1&&verdacht(g,g.sitze[g.dran].ort)===o[0]) return 'truhe';
  if(o.length===1&&(g.schluessel||!a.includes('such'))) return 'nix'; // Hinweis stehen lassen
  return a.includes('tier')?'tier':a.includes('such')?'such':'nix'}
function sicht(g){ // was die Geräte wissen dürfen: Dieb, Futterplätze und Wünsche bleiben geheim
  const {dieb,futter,wunsch,kenntF,kenntW,leer,ab,geistvor,...r}=g,l=g.level;
  r.hinweise=l<3?g.hinweise:[]; r.anzahl=g.hinweise.length;
  const nur=(k,w)=>Object.fromEntries(Object.keys(k).filter(x=>k[x]).map(x=>[x,w[x]]));
  r.futter=l===1?nur(kenntF,futter):{}; r.wunsch=l===1?nur(kenntW,wunsch):{};
  r.dieb=g.stufe==='ende'?dieb:null; r.ziele=g.stufe==='zug'?ziele(g):[]; r.taten=g.stufe==='tat'?taten(g):[];
  return r;
}
// Alles, was gesprochen wird: Kennung -> [Rolle, Satz]. Die Aufnahmen liegen in ton/<Kennung>.mp3.
const IM=['im Turm','in der Bibliothek','','im Musikzimmer','in der Küche','in der großen Halle','im Thronsaal','im Kaminzimmer','im Stall','im Garten','im Hof','im Keller'];
const SPRUCH={start:['truhe','Der Zauberring ist weg! Findet ihn, bevor es Mitternacht schlägt.'],heim:['truhe','Oh je! Zurück ins Kinderzimmer!'],schluessel:['truhe','Und da liegt ein Schlüssel!']};
FUND.forEach((f,i)=>SPRUCH['such-'+i]=['truhe',`Hier liegt ${f}.`]);
IM.forEach((x,i)=>{if(x)SPRUCH['geist-'+i]=['geist',`Huhu! Ich spuke jetzt ${x}.`]});
LEUTE.forEach((l,i)=>{SPRUCH['ring-'+i]=['truhe',`Der Ring ist gefunden! Er lag in der Truhe von ${l.name}. Das Schloss ist gerettet!`];
  SPRUCH['leer-'+i]=['truhe',`Die Truhe ist leer. ${l.name} hat den Ring nicht.`];SPRUCH['aus-'+i]=['truhe',`Mitternacht! Die Zeit ist um. Der Ring war bei ${l.name}.`]});
for(const o of TIERE){HUNGER.forEach((x,w)=>SPRUCH[`hunger-${o}-${w}`]=['tier'+o,`Ich habe Hunger! Bring mir ${x}, dann verrate ich dir etwas.`]);
  SAGT.forEach((x,m)=>x.forEach((_,v)=>SPRUCH[`danke-${o}-${m}${v}`]=['tier'+o,'Vielen Dank! '+satz([m,v])]));SPRUCH['satt-'+o]=['tier'+o,'Vielen Dank! Mehr weiß ich auch nicht. Ihr habt schon alle Hinweise.']}
const api={SPRUCH,RAUM,HEIM,HALLE,TIER,SUCH,TIERE,FUTTER,TUER,LEUTE,SAGT,STUFE,KORB,satz,weite,ziele,passt,offen,neu,wuerfeln,ziehen,taten,tun,waehle,tat,sicht,verdacht};
if(typeof module!=='undefined'&&module.exports) module.exports=api; else root.RD=api;
})(typeof self!=='undefined'?self:this);

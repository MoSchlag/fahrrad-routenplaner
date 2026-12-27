// Der Ringdieb: Regeln. Alle spielen zusammen gegen die Uhr (12 bis 18 Uhr).
(function(root){
const RAUM=['Verlies','Küche','Kinderzimmer','Turm','Waffenkammer','Großer Saal','Kapelle','Schmiede','Schlosshof','Stall'];
const IM=['im Verlies','in der Küche','im Kinderzimmer','im Turm','in der Waffenkammer','im Großen Saal','in der Kapelle','in der Schmiede','im Schlosshof','im Stall'];
const TIER=['Drache','Ziege','Schaukelpferd','Eule','Wildschwein','Hund','Schlange','Esel','Pfau','Pferd'];
const KUECHE=1,HEIM=2,SAAL=5,HOF=8, FERN=[0,3]; // Verlies und Turm: im leichten Spiel zu
const RUNDE=[8,7,4,5,1,2,6,9]; // Rundgang des Geistes
const WEG=[...RUNDE.map((a,i)=>[a,RUNDE[(i+1)%8]])];
const TUER=[[0,4],[3,6],[5,8],[5,6]], TUERN=['zum Verlies','zum Turm','zwischen Saal und Hof','zwischen Saal und Kapelle'];
const ZAUBER=[3,7,9]; // Zimmer mit verzaubertem Gegenstand
const FUTTER=['Käse','Apfel','Möhre','Birne','Brot','Nüsse','Kirschen','Pilze','Trauben'];
const DEN=['den Käse','den Apfel','die Möhre','die Birne','das Brot','die Nüsse','die Kirschen','die Pilze','die Trauben'];
// Merkmale: Hut, Bart, Brille, roter Umhang (sonst blau), helle Haare (sonst dunkel). Person i hat ihre Truhe in Zimmer WO[i].
const LEUTE=[['Balduin',[1,1,0,0,1]],['Flora',[1,0,0,1,1]],['Kunibert',[0,1,0,1,0]],['Mina',[0,0,1,0,1]],['Jockel',[1,0,1,1,0]],['Ada',[0,0,1,1,0]],['Veit',[1,1,1,0,0]],['Linus',[0,1,1,1,1]],['Gustav',[1,1,0,0,0]],['Runa',[0,0,0,0,0]]].map(([name,m])=>({name,m}));
const WO=[1,8,4,2,5,3,0,6,7,9];
const SAGT=[['keinen Hut','einen Hut'],['keinen Bart','einen Bart'],['keine Brille','eine Brille'],['einen blauen Umhang','einen roten Umhang'],['dunkle Haare','helle Haare']];
const satz=([m,v])=>(m===4?'Wer den Ring hat, hat ':'Wer den Ring hat, trägt ')+SAGT[m][v]+'.';
// Zwischenrufe nach einem Zug: Fee schenkt einen Zug, Geist läuft los, Zauberer raubt Zeit
const STUFE={1:{fee:.16,geist:.07,zauberer:.02,boese:.2},2:{fee:.12,geist:.12,zauberer:.05,boese:.35},3:{fee:.05,geist:.2,zauberer:.1,boese:.5}};
const ENDE=360, PLATZ=2;
const rnd=n=>Math.floor(Math.random()*n), aus=a=>a[rnd(a.length)];
const misch=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
function weite(g,von,frei){ // Schritte durch offene Türen; das Zimmer des Geistes ist gesperrt
  const d=Array(10).fill(99),q=[von],k=[...WEG,...TUER.filter((_,i)=>!g.zu.includes(i))];d[von]=0;
  for(const x of q)for(const [a,b] of k){const y=a===x?b:b===x?a:-1;if(y>=0&&d[y]>90&&(frei||y!==g.geist)){d[y]=d[x]+1;q.push(y)}}
  return d;
}
const ziele=g=>{const d=weite(g,g.sitze[g.dran].ort);return d.map((_,i)=>i).filter(i=>d[i]<=g.wurf)};
const passt=(i,hin)=>hin.every(([m,v])=>LEUTE[i].m[m]===v);
const offen=g=>LEUTE.map((_,i)=>i).filter(i=>passt(i,g.hinweise)&&!g.falsch.includes(i));
const wer=o=>WO.indexOf(o);
function neu(sitze,level,merk,erst){
  const leicht=level===1,nah=misch(RAUM.map((_,i)=>i).filter(i=>!FERN.includes(i))),f=misch(DEN.map((_,i)=>i));
  const hin=leicht?nah.slice(0,5):[...FERN,...nah.slice(0,3)],rest=nah.filter(i=>!hin.includes(i)),rolle={};
  hin.forEach((o,i)=>rolle[o]={a:'will',f:f[i]}); rest.forEach((o,i)=>rolle[o]=!leicht&&i<2?{a:'tuer',t:i}:{a:'tipp'});
  const zi=leicht?nah:misch([...nah,...FERN]),versteck=Object.fromEntries(zi.map(o=>[o,[]]));
  misch([...f,'s','s','s','s']).forEach((x,i)=>versteck[zi[i%zi.length]].push(x));
  const raus=leicht?LEUTE.map((_,i)=>i).filter(i=>FERN.includes(WO[i])):[],kann=LEUTE.map((_,i)=>i).filter(i=>!raus.includes(i));
  return {sitze:sitze.map((s,i)=>({...s,farbe:i,ort:HEIM})),level,merk:!!merk,dran:erst>=0?erst:rnd(sitze.length),nr:0,wnr:0,wurf:0,stufe:'wurf',nochmal:false,ab:0,
    geist:HOF,zeit:0,frei:false,dieb:aus(kann),zu:[0,1,2,3],rolle,versteck,tasche:[],kammer:[],schluessel:0,hinweise:[],falsch:raus,weg:[],satt:[],sieg:null,
    kWill:{},kTipp:{},kRede:[],kLeer:[],
    meld:{n:0,art:'katze',kopf:'Die Katze',text:'Der Zauberring ist weg! Findet den Dieb, bevor es sechs Uhr schlägt.',ton:['start']}};
}
const melde=(g,art,kopf,text,...ton)=>{g.meld={n:g.meld.n+1,art,kopf,text,ton}}; // ton: Aufnahmen aus SPRUCH
const dazu=(g,art,kopf,text,...ton)=>{g.meld.mehr={art,kopf,text};g.meld.ton.push(...ton)};
function spuk(g,n){ // der Geist geht seinen Rundgang und schickt Kinder ins Kinderzimmer
  const heim=[]; for(;n>0;n--){g.geist=RUNDE[(RUNDE.indexOf(g.geist)+1)%8]; if(g.geist!==HEIM)for(const s of g.sitze)if(s.ort===g.geist){s.ort=HEIM;heim.push(s.name)}}
  return heim.length?` Zurück ins Kinderzimmer: ${heim.join(', ')}.`:'';
}
function geistRuf(g,sag){ // „Ich gehe ... Räume weiter“ oder „bis in deinen Raum“
  const o=g.sitze[g.dran].ort,r=RUNDE.indexOf(o),bis=r>=0&&o!==g.geist&&rnd(3)===0,n=bis?(r-RUNDE.indexOf(g.geist)+8)%8:1+rnd(4),x=spuk(g,n);
  sag(g,'geist','Der Geist',(bis?'Huhu! Ich gehe bis in deinen Raum!':`Huhu! Ich gehe ${n===1?'einen Raum':n+' Räume'} weiter!`)+x,bis?'geist-bis':'geist-'+n,...x?['heim']:[]);
}
function wuerfeln(g,t,zahl){
  if(g.stufe!=='wurf') return false;
  const w=zahl!=null?zahl:rnd(5); g.nr++;g.wnr++;g.wurf=w;
  if(w===0){const x=spuk(g,1);melde(g,'geist','Der Geist',`Huhu! Ich bin jetzt ${IM[g.geist]}.`+x,'spuk-'+g.geist,...x?['heim']:[]);g.nochmal=true;g.ab=t+(x?4500:3000)}
  else{g.stufe='zug';g.ab=t+1100}
  return true;
}
function ziehen(g,z,t){
  if(g.stufe!=='zug'||!ziele(g).includes(z)) return false;
  g.sitze[g.dran].ort=z;g.nr++;g.stufe='tat';g.ab=t+1000; return true;
}
function taten(g){
  const o=g.sitze[g.dran].ort; if(g.stufe==='geben') return ['geben','nix']; if(g.stufe!=='tat') return [];
  return ['such','rede',...ZAUBER.includes(o)?['zauber']:[],...g.schluessel>0&&!g.falsch.includes(wer(o))?['truhe']:[]];
}
function finde(g,x){ // Fund einsortieren: Schlüssel und zwei Futterstücke trägt die Katze, der Rest kommt in die Speisekammer
  if(x==='s'){g.schluessel++;return true} if(g.tasche.length<PLATZ){g.tasche.push(x);return true} g.kammer.push(x);return false}
const gesucht=g=>Object.keys(g.rolle).map(Number).filter(o=>g.rolle[o].a==='will'&&!g.satt.includes(o)).map(o=>g.rolle[o].f);
function tipp(g){ // wo liegt etwas Brauchbares?
  const wo=x=>Object.keys(g.versteck).map(Number).find(o=>g.versteck[o].includes(x));
  const l=offen(g).length>1?gesucht(g).filter(f=>wo(f)!=null&&g.kTipp[f]==null):[];
  if(l.length){const f=aus(l),o=wo(f);g.kTipp[f]=o;return [`Sucht ${DEN[f]} ${IM[o]}!`,`sucht-${f}-${o}`]}
  if(!g.schluessel&&g.kTipp.s==null&&wo('s')!=null){const o=wo('s');g.kTipp.s=o;return [`Sucht einen Schlüssel ${IM[o]}!`,'sucht-s-'+o]}
  return null;
}
function fertig(g,t,ohne){ // Zug zu Ende: Zeit läuft, manchmal meldet sich noch jemand
  const s=STUFE[g.level],frei=g.frei; g.frei=false;
  if(!frei) g.zeit+=g.minuten=4+rnd(4); else g.minuten=0;
  let nochmal=false;
  if(!ohne&&g.zeit<ENDE){const r=Math.random();
    if(r<s.fee){nochmal=true;g.frei=true;dazu(g,'fee','Die Fee','Mach noch einen Zug! Er kostet keine Zeit.','fee')}
    else if(r<s.fee+s.geist) geistRuf(g,dazu);
    else if(r<s.fee+s.geist+s.zauberer){g.zeit+=15;dazu(g,'zauberer','Der Zauberer','Hahaha! Ich drehe eure Uhr vor!','zauberer')}
    if(r<s.fee+s.geist+s.zauberer) g.ab+=3500}
  if(g.zeit>=ENDE){g.zeit=ENDE;g.stufe='ende';g.sieg=false;delete g.meld.mehr;melde(g,'zauberer','Sechs Uhr!',`Die Zeit ist um. Der Ring war bei ${LEUTE[g.dieb].name}.`,'aus-'+g.dieb);return}
  if(!nochmal) g.dran=(g.dran+1)%g.sitze.length;
  g.stufe='wurf';g.wurf=0;g.nochmal=false;
}
function tun(g,a,t){
  if(!taten(g).includes(a)) return false;
  const o=g.sitze[g.dran].ort,r=g.rolle[o],T=TIER[o],bild='tier'+o; g.nr++; g.ab=t+4200;
  if(a==='nix'){g.ab=t+500;fertig(g,t,true);return true}
  if(a==='such'){
    const x=(g.versteck[o]||[]).shift();
    if(x==null){if(!g.kLeer.includes(o))g.kLeer.push(o);melde(g,'katze','Die Katze','Hier ist nichts mehr zu finden.','nichts')}
    else{const k=finde(g,x); if(g.kTipp[x]===o)delete g.kTipp[x];
      if(x==='s') melde(g,'schluessel','Gefunden!','Ihr findet einen Schlüssel!','find-s');
      else melde(g,'futter'+x,'Gefunden!',`Ihr findet ${DEN[x]}!`+(k?'':' Die Katze ist voll. Ab in die Speisekammer damit.'),'find-'+x,...k?[]:['voll'])}
  }else if(a==='rede'){
    if(!g.kRede.includes(o))g.kRede.push(o);
    if(r.a==='will'&&!g.satt.includes(o)){
      g.kWill[o]=r.f; melde(g,bild,T,`Ich möchte gern ${DEN[r.f]} fressen, bitte!`,`will-${o}-${r.f}`);
      if(g.tasche.includes(r.f)){g.stufe='geben';g.ab=t+3000;return true}
    }else if(r.a==='tuer'&&g.zu.includes(r.t)){g.zu=g.zu.filter(x=>x!==r.t);melde(g,bild,T,`Ich öffne euch die Tür ${TUERN[r.t]}!`,'freund-'+o,'auf-'+r.t)}
    else{const x=r.a==='will'?null:tipp(g); if(x)melde(g,bild,T,'Ich habe etwas gesehen! '+x[0],'gesehen-'+o,...x.slice(1)); else melde(g,bild,T,'Mehr weiß ich leider nicht.','leider-'+o)}
  }else if(a==='geben'){
    g.tasche.splice(g.tasche.indexOf(r.f),1);g.satt.push(o);delete g.kWill[o];
    const n=offen(g),frei=[0,1,2,3,4].map(m=>[m,LEUTE[g.dieb].m[m]]).filter(h=>n.some(p=>!passt(p,[h])));
    if(frei.length){const zahl=h=>n.filter(p=>!passt(p,[h])).length,min=Math.min(...frei.map(zahl)),h=aus(frei.filter(h=>zahl(h)===min));g.hinweise.push(h);melde(g,bild,T,'Vielen Dank! '+satz(h),`danke-${o}-${h[0]}${h[1]}`);g.ab=t+6000}
    else melde(g,bild,T,'Mehr weiß ich leider nicht.','leider-'+o);
  }else if(a==='zauber'){
    const zu=g.zu.filter(x=>g.level>1||x>1);
    if(Math.random()<STUFE[g.level].boese){if(rnd(3))geistRuf(g,melde);else{g.zeit+=15;melde(g,'zauberer','Der Zauberer','Hahaha! Ich drehe eure Uhr vor!','zauberer')}}
    else if(zu.length&&rnd(3)){const x=aus(zu);g.zu=g.zu.filter(y=>y!==x);melde(g,'stern','Simsalabim!',`Die Tür ${TUERN[x]} geht auf!`,'zauber','auf-'+x)}
    else{const x=tipp(g);if(x)melde(g,'stern','Simsalabim!',x[0],'zauber',...x.slice(1));else melde(g,'stern','Simsalabim!','Es funkelt nur ein bisschen.','funkel')}
  }else if(a==='truhe'){
    const v=wer(o); g.schluessel--;
    if(v===g.dieb){g.sieg=true;g.stufe='ende';melde(g,'ring','Der Ring ist gefunden!',`Er lag in der Truhe von ${LEUTE[v].name}. Das Königreich ist gerettet!`,'ring-'+v);return true}
    g.falsch.push(v); const wo=aus(Object.keys(g.versteck));g.versteck[wo].push('s');g.kLeer=g.kLeer.filter(x=>x!==+wo); // der Schlüssel taucht anderswo wieder auf
    melde(g,'truhe','Die Truhe ist leer',`${LEUTE[v].name} hat den Ring nicht. Der Schlüssel ist weg, aber irgendwo liegt wieder einer.`,'leer-'+v);
  }
  fertig(g,t); return true;
}
// Wer in der Küche steht, darf zwischen Katze und Speisekammer tauschen. ort: 'kammer' oder 'tasche'
function tausch(g,ort,f){
  const von=g[ort],i=von?von.indexOf(f):-1; if(i<0||g.stufe==='ende'||g.stufe==='geben') return false; von.splice(i,1);
  if(ort==='tasche') g.kammer.push(f); else{if(g.tasche.length>=PLATZ)g.kammer.push(g.tasche.shift());g.tasche.push(f)} return true;
}
// Computer: nutzt nur, was alle schon wissen. Truhen öffnet er nicht, das bleibt den Kindern (mutig: nur für Tests).
function plan(g,mutig){
  const o=offen(g),klar=o.length===1,l=[],add=(r,a,v)=>l.push({r,a,v}),wollen=Object.values(g.kWill);
  if(klar&&g.schluessel&&mutig) add(WO[o[0]],'truhe',200);
  for(let r=0;r<10;r++){
    if(g.level===1&&FERN.includes(r)) continue;
    if(!g.kLeer.includes(r)) add(r,'such',klar&&!g.schluessel?60:18);
    else add(r,'such',1);
    if(!klar&&!g.kRede.includes(r)) add(r,'rede',26);
    if(!klar&&g.kWill[r]!=null&&g.tasche.includes(g.kWill[r])) add(r,'rede',75);
    if(!klar&&g.zu.some(t=>t<2||g.level>1)&&ZAUBER.includes(r)) add(r,'zauber',6);
  }
  if(!klar&&g.kammer.some(f=>wollen.includes(f))) add(KUECHE,'such',45);
  for(const f in g.kTipp) if(f==='s'?klar&&!g.schluessel:wollen.includes(+f)||!klar) add(g.kTipp[f],'such',f==='s'?80:wollen.includes(+f)?50:32);
  return l;
}
function waehle(g,mutig){
  const l=plan(g,mutig),d=weite(g,g.sitze[g.dran].ort),m=ziele(g); let b=null;
  for(const x of l) if(d[x.r]<90){const v=x.v-d[x.r]*3+Math.random()*4;if(!b||v>b.v)b={v,r:x.r}}
  if(!b) return aus(m);
  const e=weite(g,b.r),min=Math.min(...m.map(i=>e[i]));return aus(m.filter(i=>e[i]===min));
}
function tat(g,mutig){
  if(g.stufe==='geben') return 'geben';
  const o=g.sitze[g.dran].ort,k=taten(g);
  if(o===KUECHE) for(const f of g.kammer.filter(f=>Object.values(g.kWill).includes(f))) if(g.tasche.length<PLATZ||g.tasche.some(x=>!Object.values(g.kWill).includes(x))){
    if(g.tasche.length>=PLATZ) tausch(g,'tasche',g.tasche.find(x=>!Object.values(g.kWill).includes(x))); tausch(g,'kammer',f)}
  return plan(g,mutig).filter(x=>x.r===o&&k.includes(x.a)).sort((a,b)=>b.v-a.v)[0]?.a||'such';
}
function sicht(g){ // was die Geräte wissen dürfen: Dieb, Verstecke und Rollen der Tiere bleiben geheim
  const {dieb,versteck,rolle,kWill,kTipp,kRede,kLeer,ab,satt,...r}=g;
  r.anzahl=g.hinweise.length; r.hinweise=g.merk?g.hinweise:[]; r.wunsch=g.merk?kWill:{}; r.tipps=g.merk?kTipp:{}; r.satt=g.merk?satt:[];
  r.dieb=g.stufe==='ende'?dieb:null; r.ziele=g.stufe==='zug'?ziele(g):[]; r.taten=taten(g);
  return r;
}
// Alles, was gesprochen wird: Kennung -> [Rolle, Satz]. Die Aufnahmen liegen in ton/<Kennung>.mp3.
const SPRUCH={start:['katze','Der Zauberring ist weg! Findet den Dieb, bevor es sechs Uhr schlägt.'],heim:['katze','Oh je! Zurück ins Kinderzimmer!'],nichts:['katze','Hier ist nichts mehr zu finden.'],voll:['katze','Meine Tasche ist voll. Ab in die Speisekammer damit.'],
  'find-s':['katze','Ihr findet einen Schlüssel!'],'geist-1':['geist','Huhu! Ich gehe einen Raum weiter!'],'geist-2':['geist','Huhu! Ich gehe zwei Räume weiter!'],'geist-3':['geist','Huhu! Ich gehe drei Räume weiter!'],'geist-4':['geist','Huhu! Ich gehe vier Räume weiter!'],'geist-bis':['geist','Huhu! Ich gehe bis in deinen Raum!'],
  fee:['fee','Mach noch einen Zug! Er kostet keine Zeit.'],zauberer:['zauberer','Hahaha! Ich drehe eure Uhr vor!'],zauber:['fee','Jetzt wird gezaubert!'],funkel:['fee','Simsalabim! Es funkelt nur ein bisschen.']};
DEN.forEach((f,i)=>{SPRUCH['find-'+i]=['katze',`Ihr findet ${f}!`];IM.forEach((x,o)=>SPRUCH[`sucht-${i}-${o}`]=['katze',`Sucht ${f} ${x}!`])});
IM.forEach((x,i)=>{SPRUCH['sucht-s-'+i]=['katze',`Sucht einen Schlüssel ${x}!`]}); RUNDE.forEach(i=>SPRUCH['spuk-'+i]=['geist',`Huhu! Ich bin jetzt ${IM[i]}.`]);
['Die Tür zum Verlies ist offen!','Die Tür zum Turm ist offen!','Die Tür zwischen Saal und Hof ist offen!','Die Tür zwischen Saal und Kapelle ist offen!'].forEach((x,i)=>SPRUCH['auf-'+i]=['katze',x]);
LEUTE.forEach((l,i)=>{SPRUCH['ring-'+i]=['katze',`Der Ring ist gefunden! Er lag in der Truhe von ${l.name}. Das Königreich ist gerettet!`];
  SPRUCH['leer-'+i]=['katze',`Die Truhe ist leer. ${l.name} hat den Ring nicht.`];SPRUCH['aus-'+i]=['zauberer',`Die Zeit ist um! Der Ring war bei ${l.name}.`]});
TIER.forEach((_,o)=>{const r='tier'+o;DEN.forEach((x,f)=>SPRUCH[`will-${o}-${f}`]=[r,`Ich möchte gern ${x} fressen, bitte.`]);SAGT.forEach((x,m)=>x.forEach((_,v)=>SPRUCH[`danke-${o}-${m}${v}`]=[r,'Vielen Dank! '+satz([m,v])]));
  SPRUCH['gesehen-'+o]=[r,'Ich habe etwas gesehen!'];SPRUCH['freund-'+o]=[r,'Ich helfe euch gern!'];SPRUCH['leider-'+o]=[r,'Mehr weiß ich leider nicht.']});
SPRUCH['sucht-5-3'][1]='Im Turm findet ihr die Nüsse!'; SPRUCH['sucht-7-3'][1]='Geht zum Turm und sucht dort die Pilze!'; // so deutlicher zu verstehen
const api={RAUM,IM,TIER,KUECHE,HEIM,FERN,RUNDE,WEG,TUER,TUERN,ZAUBER,FUTTER,DEN,LEUTE,WO,SAGT,ENDE,PLATZ,SPRUCH,satz,weite,ziele,passt,offen,wer,neu,wuerfeln,ziehen,taten,tun,tausch,waehle,tat,sicht};
if(typeof module!=='undefined'&&module.exports) module.exports=api; else root.RD=api;
})(typeof self!=='undefined'?self:this);

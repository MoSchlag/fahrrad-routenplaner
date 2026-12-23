// Stadt, Land, Fluss: Antworten prüfen, nachsichtig bei der Rechtschreibung.
(function(root){
const KAT=[['stadt','Stadt'],['land','Land'],['fluss','Fluss'],['tier','Tier'],['name','Name'],['beruf','Beruf']];
const norm=s=>s.toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/ø/g,'oe').replace(/æ/g,'ae').replace(/ł/g,'l').normalize('NFD').replace(/[^a-z]/g,'');
const erster=s=>(s.trim().normalize('NFD').replace(/[^A-Za-zØøŁł]/g,'')[0]||'').toUpperCase().replace('Ø','O').replace('Ł','L');
function kph(s){ // Kölner Phonetik
  let o='';
  for(let i=0;i<s.length;i++){
    const c=s[i],n=s[i+1]||'',p=s[i-1]||''; let x='';
    if('aeijouy'.includes(c)) x='0'; else if(c==='b') x='1'; else if(c==='p') x=n==='h'?'3':'1';
    else if('dt'.includes(c)) x='csz'.includes(n)&&n?'8':'2'; else if('fvw'.includes(c)) x='3'; else if('gkq'.includes(c)) x='4';
    else if(c==='c') x=i===0?('ahkloqrux'.includes(n)&&n?'4':'8'):('sz'.includes(p)?'8':('ahkoqux'.includes(n)&&n?'4':'8'));
    else if(c==='x') x='ckq'.includes(p)&&p?'8':'48'; else if(c==='l') x='5'; else if('mn'.includes(c)) x='6'; else if(c==='r') x='7'; else if('sz'.includes(c)) x='8';
    o+=x;
  }
  o=o.replace(/(.)\1+/g,'$1'); return (o[0]||'')+o.slice(1).replace(/0/g,'');
}
function abstand(a,b,max){ // Tippfehler zählen, auch vertauschte Buchstaben
  if(Math.abs(a.length-b.length)>max) return 99;
  let pp=null,p=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    const c=[i]; let m=i;
    for(let j=1;j<=b.length;j++){
      let v=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));
      if(pp&&i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1]) v=Math.min(v,pp[j-2]+1);
      c.push(v); if(v<m)m=v;
    }
    if(m>max) return 99; pp=p;p=c;
  }
  return p[b.length];
}
const lager={};
function liste(k){
  if(lager[k]) return lager[k];
  const map=new Map(), topf={};
  root.LISTEN[k].split('\n').forEach((z,r)=>z.split('|').forEach(w=>{
    const n=norm(w); if(!n||map.has(n)) return;
    const e={n,w,key:norm(z.split('|')[0]),r}; map.set(n,e); const l=erster(w); (topf[l]=topf[l]||[]).push(e);
  }));
  return lager[k]={map,topf};
}
const ENDE={tier:'affe adler ameise antilope baer barsch biene bock kaefer eule falke falter fink fisch fliege forelle frosch fuchs gans geier hecht hering hirsch huhn hund katze krabbe krebs kroete maus marder meise moewe muecke muschel natter otter papagei pferd pinguin qualle ratte reiher rind robbe schaf schildkroete schlange schnecke schrecke schwalbe schwan schwein specht spinne storch taube vogel wanze wespe wolf wurm ziege echse drossel lerche kranich zecke krokodil salamander viper terrier hai wal ente'.split(' '),
  beruf:'arzt bauer haendler verkaeufer fahrer lehrer leiter macher mechaniker mechatroniker meister pfleger schmied techniker therapeut waerter wirt zuechter forscher fuehrer ingenieur kaufmann designer berater trainer spieler kuenstler musiker beamter assistent anwalt schneider reiniger wissenschaftler direktor redakteur zeichner arbeiter gaertner helfer saenger taenzer informatiker entwickler vertreter betreuer manager putzer sprecher'.split(' ')};
function formen(k,n){ // weibliche Berufe und Mehrzahl auf die Grundform bringen
  const f=[n];
  if(k==='beruf'){
    if(n.endsWith('innen')) f.push(n.slice(0,-5));
    if(n.endsWith('in')){const s=n.slice(0,-2); f.push(s,s+'e'); if(s.endsWith('aerzt'))f.push(s.slice(0,-5)+'arzt'); if(s.endsWith('waelt'))f.push(s.slice(0,-5)+'walt'); if(s==='koech')f.push('koch'); if(s.endsWith('baeuer'))f.push(s.slice(0,-6)+'bauer')}
    if(n.endsWith('frau')) f.push(n.slice(0,-4)+'mann'); if(n.endsWith('te')) f.push(n+'r'); if(n.endsWith('leute')) f.push(n.slice(0,-5)+'mann');
  }
  if(k==='tier') for(const e of ['en','n','e','s']) if(n.length>e.length+3&&n.endsWith(e)) f.push(n.slice(0,-e.length));
  if(k==='fluss') f.push(n.replace(/^(der|die|das)(?=.{3})/,''));
  return f;
}
// Ergebnis st: leer | falsch (anderer Buchstabe) | ok | meinst (Rückfrage mit Vorschlag) | fremd (unbekannt)
function pruefe(k,b,text){
  const t=(text||'').trim().replace(/^(der|die|das)\s+(?=\S)/i,''); if(!t) return {st:'leer'};
  let n=norm(t); if(!n) return {st:'leer'};
  if(erster(t)!==b) return {st:'falsch'};
  if(t.replace(/[^\p{L}]/gu,'').length<2) return {st:'fremd',w:t};
  const L=liste(k);
  for(const f of formen(k,n)){const e=L.map.get(f); if(e&&(f===n||erster(e.w)===b)) return {st:'ok',w:e.n===n?e.w:t,key:e.key,genau:e.n===n}}
  const max=n.length<4?0:n.length<7?1:n.length<10?2:3, ph=kph(n); let best=null;
  for(const g of formen(k,n)) for(const e of L.topf[b]||[]){
    const d0=abstand(g,e.n,max+1); if(d0>max+1) continue;
    const laut=g===n?kph(e.n)===ph:kph(e.n)===kph(g); if(d0>max&&!laut) continue;
    if(n.length<4&&!laut) continue;
    const s=d0*2-(laut?1.5:0)+e.r/1e6+(g===n?0:.3);
    if(!best||s<best.s) best={s,e,d:d0,laut};
  }
  const zus=(ENDE[k]||[]).some(x=>formen(k,n).some(f=>f.endsWith(x)&&f.length>=x.length+3));
  if(best&&(best.d<=1||best.laut)) return {st:'ok',w:best.e.w,key:best.e.key};
  if(zus) return {st:'ok',w:t,key:formen(k,n).pop()};
  if(best) return {st:'meinst',w:best.e.w,key:best.e.key};
  return {st:'fremd',w:t};
}
// Nur ein Zahlenwert verlässt das Gerät, nie das geschriebene Wort
function wert(key){let h=2166136261;for(const c of key){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return (h>>>0)||1}
const api={KAT,pruefe,wert,norm,kph,abstand,erster,liste};
if(typeof module!=='undefined'&&module.exports) module.exports=api; else root.Pruef=api;
})(typeof globalThis!=='undefined'?globalThis:self);

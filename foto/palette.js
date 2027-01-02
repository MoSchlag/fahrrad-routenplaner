// Ebenen-Palette rechts unten: zeigt, was am Foto gemacht wurde, jedes mit Auge zum Ausschalten.
// Echte Ebenen liegen oben, darunter Gesicht, Masken, Retusche, Licht und Farbe und ganz unten das Foto.
import {legeEbenen,ebenenname,verlege,schiebe,kette,mitglieder} from './ebenen.js';
import {EFFEKT,hatFx} from './effekte.js';
import {punkt,umkehr} from './entwickeln.js';
import {kasten} from './gesicht.js';
import {neu,ZAHLEN} from './xmp.js';
import {aktiv,EFFEKTE} from './allerlei.js';
const el=(t,a={},...k)=>{const e=document.createElement(t);for(const n in a) n in e&&n!=='style'?e[n]=a[n]:e.setAttribute(n,a[n]);e.append(...k);return e};
export const gesichtname=(n,i)=>n===1?'Gesicht':n===2?['Linkes Gesicht','Rechtes Gesicht'][i]:`Gesicht ${i+1} von links`;
const LICHT=['kurven','ConvertToGrayscale','Temperature','Tint',...Object.keys(ZAHLEN)];
export const lichtstand=s=>JSON.stringify(LICHT.map(k=>s[k]));
const AUGE='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8" fill="currentColor"/></svg>';
const HALB='<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/></svg>';
export class Palette{
  constructor(l){
    this.l=l;this.zu=new Set(['fx']);this.bilder=new Map();this.ort=document.querySelector('#palette');let offen=null;try{offen=localStorage.getItem('fw-palette')}catch{}
    this.hoehe=0;try{this.hoehe=+localStorage.getItem('fw-palettenhoehe')||0}catch{}this.offen=offen===null?innerHeight>=700&&innerWidth>760:offen==='1';
  }
  klappe(){this.offen=!this.offen;try{localStorage.setItem('fw-palette',this.offen?'1':'0')}catch{}this.stand='';this.l.panel()}
  melde(){if(!this.uhr) this.uhr=requestAnimationFrame(()=>{this.uhr=0;try{this.male()}catch(e){console.warn('Palette',e)}})}
  bild(k,f){let c=this.bilder.get(k);if(!c){c=document.createElement('canvas');c.width=80;c.height=60;f(c.getContext('2d'),c);this.bilder.set(k,c);if(this.bilder.size>120) this.bilder.delete(this.bilder.keys().next().value)}
    const d=document.createElement('canvas');d.width=80;d.height=60;d.getContext('2d').drawImage(c,0,0);d.className='pbild';return d}
  zeichen(t){const e=el('span',{className:'pbild pz',textContent:t,'aria-hidden':'true'});if(t==='◐') e.innerHTML=HALB;return e}
  // aufrechtes Foto ohne Bearbeitung, einmal je Foto
  foto(){const l=this.l;if(!l.bereit) return null;if(this.klein?.foto!==l.foto) this.klein={foto:l.foto,...l.aufrecht(null,1000)};return this.klein}
  ausschnitt(q){return (x)=>{const f=this.foto();if(!f) return;const {c}=f,b=q?[q.x*c.width,q.y*c.height,q.w*c.width,q.h*c.height]:[0,0,c.width,c.height],z=q?Math.max(80/b[2],60/b[3]):Math.min(80/b[2],60/b[3]),w=b[2]*z,h=b[3]*z;x.imageSmoothingQuality='high';x.drawImage(c,...b,(80-w)/2,(60-h)/2,w,h)}}
  lage(l){const G=this.foto()?.G;if(!G) return null;const u=umkehr(G.m),P=[[l.x,l.y],[l.x+l.w,l.y+l.h]].map(p=>punkt(u,...p)),x=Math.min(P[0][0],P[1][0]),y=Math.min(P[0][1],P[1][1]);return {x,y,w:Math.abs(P[1][0]-P[0][0]),h:Math.abs(P[1][1]-P[0][1])}}
  // o: {name,auge (Funktion),aus,bild,tief,an,tipp,klapp,hinweis}
  zeile(o){
    const z=el('div',{className:'pzeile'+(o.an?' an':'')+(o.aus||o.matt?' aus':'')});z.style.setProperty('--tief',o.tief||0);
    const a=o.auge?el('button',{type:'button',className:'pauge','aria-label':`${o.name} ${o.aus?'einschalten':'ausschalten'}`,title:o.aus?'Einschalten':'Ausschalten','aria-pressed':!o.aus,onclick:()=>{o.auge();this.l.fest();this.l.panel();this.l.mal()}}):el('span',{className:'pauge'});if(o.auge&&!o.aus) a.innerHTML=AUGE;
    const k=o.klapp?el('button',{type:'button',className:'ppfeil','aria-label':this.zu.has(o.klapp)?'Aufklappen':'Zuklappen','aria-expanded':!this.zu.has(o.klapp),textContent:this.zu.has(o.klapp)?'▸':'▾',onclick:()=>{this.zu.has(o.klapp)?this.zu.delete(o.klapp):this.zu.add(o.klapp);this.stand='';this.male()}}):el('span',{className:'ppfeil'});
    const n=el('button',{type:'button',className:'pname',title:o.name,'aria-pressed':!!o.an,onclick:()=>o.tipp?.()},...(o.bild?[o.bild]:[]),el('span',{textContent:o.name}),...(o.hinweis?[el('small',{textContent:o.hinweis})]:[]));z.append(a,k,n);if(o.unter!==undefined) z.dataset.u=o.unter;
    if(o.ebene!==undefined){z.dataset.i=o.ebene;const g=el('button',{type:'button',className:'pgriff',title:'Ziehen zum Verschieben','aria-label':`${o.name} verschieben, auch mit Pfeil nach oben und unten`,textContent:'≡'});z.append(g);
      g.onpointerdown=e=>this.ziehe(e,z,g,0);n.onpointerdown=e=>{if(e.pointerType==='mouse'&&!e.button) this.ziehe(e,z,n,5)};n.addEventListener('click',e=>{if(this.gezogenE){this.gezogenE=false;e.stopImmediatePropagation()}},true);
      g.onkeydown=e=>{const d={ArrowUp:1,ArrowDown:-1}[e.key];if(!d) return;e.preventDefault();const E=this.l.E,q=E[o.ebene];if(schiebe(E,q,d)){this.fertig(q);requestAnimationFrame(()=>requestAnimationFrame(()=>this.ort.querySelector(`.pzeile[data-i="${E.indexOf(q)}"] .pgriff`)?.focus()))}}}
    return z;
  }
  fertig(e){const l=this.l;l.wahl.ebene=l.E.indexOf(e);l.reiter='ebenen';l.ebmal=l.verform=null;for(const k of [...this.zu]) if(/^fx\d/.test(k)) this.zu.delete(k);this.gesehen=null;l.fest();l.panel();l.mal()}
  // Zeile ziehen: eine Linie zeigt, wohin; auf eine Gruppe gezogen kommt die Ebene hinein
  ziehe(ev,z,griff,ab){
    const E=this.l.E,e=E[+z.dataset.i],L=this.ort.querySelector('.pliste');if(!e||!L) return;const y0=ev.clientY;const dabei=new Set([e,...mitglieder(E,e)]);let an=false,ziel=null,y=y0,takt=0;this.gezogenE=false;
    const Z=[...L.querySelectorAll('[data-i],[data-u]')],weg=()=>{for(const q of Z) q.classList.remove('pueber','punter','phinein')},eigen=q=>{const k=E[+(q.dataset.i??q.dataset.u)];return dabei.has(k)};
    const such=()=>{weg();ziel=null;const a=Z[0].getBoundingClientRect(),b=Z.at(-1).getBoundingClientRect();let q,wo;if(y>=b.bottom){const k=Z.at(-1);ziel=[null,''];if(!eigen(k)||E.indexOf(e)) k.classList.add('punter','pflach');return}
      q=y<a.top?Z[0]:Z.find(q=>{const r=q.getBoundingClientRect();return y<r.bottom})||Z.at(-1);const r=q.getBoundingClientRect(),t=(y-r.top)/r.height,k=E[+(q.dataset.i??q.dataset.u)],zu=this.zu.has(k.id);
      wo=q.dataset.u!==undefined?'unter':k.art==='gruppe'?t<.3?'ueber':zu&&t>.75?'unter':'hinein':t<.5?'ueber':'unter';if(eigen(q)) return;ziel=[k,wo];q.classList.add('p'+wo)};
    const rolle=()=>{const r=L.getBoundingClientRect(),d=y<r.top+28&&y<y0-4?-1:y>r.bottom-28&&y>y0+4?1:0;if(d){L.scrollTop+=d*7;such()}takt=requestAnimationFrame(rolle)};
    const zieh=n=>{y=n.clientY;if(!an){if(Math.abs(y-y0)<Math.max(ab,2)) return;an=true;this.gezogenE=griff.classList.contains('pname');z.classList.add('pzieht');L.classList.add('pnimmt');rolle()}n.preventDefault();such()};
    const aus=n=>{griff.onpointermove=griff.onpointerup=griff.onpointercancel=null;cancelAnimationFrame(takt);weg();for(const q of Z) q.classList.remove('pflach');z.classList.remove('pzieht');L.classList.remove('pnimmt');setTimeout(()=>this.gezogenE=false,0);if(!an||n.type==='pointercancel'||!ziel) return;if(E===this.l.E&&E.includes(e)&&verlege(E,e,...ziel)) this.fertig(e)};
    try{griff.setPointerCapture(ev.pointerId)}catch{}griff.onpointermove=zieh;griff.onpointerup=griff.onpointercancel=aus;
  }
  ebenen(E,matt){
    const l=this.l,r=[],G=new Map(E.filter(e=>e.art==='gruppe').map(e=>[e.id,e])),geh=i=>{l.reiter='ebenen';l.motivAn=l.motivAn&&l.reiter==='ebenen';l.wahl.ebene=l.wahl.ebene===i?-1:i;l.ebmal=l.verform=null;l.panel()};
    for(let i=E.length-1;i>=0;i--){const e=E[i],um=kette(G,e);if(um.some(g=>this.zu.has(g.id))) continue;const gr=e.art==='gruppe',tief=um.length;
      const q={...e,in:null,aus:false,schnitt:false,hinter:false,misch:null,wenn:null,deck:100},bild=gr?this.zeichen('🗀'):e.art==='text'?this.zeichen('T'):e.art==='farbe'?this.zeichen('◐'):this.bild('e'+JSON.stringify([q,l.bilder.has(e.id)]),x=>{const H=l.geo().h/l.geo().w*80,k=document.createElement('canvas');k.width=80;k.height=Math.max(1,Math.round(H));legeEbenen(k.getContext('2d'),{ebenen:[q],smart:l.s.smart},l.bilder,80,H);const z=Math.min(1,60/k.height);x.drawImage(k,(80-80*z)/2,(60-k.height*z)/2,80*z,k.height*z)});
      const fx='fx'+i,teile=[e.schnitt&&'↳',e.maske&&'Maske',e.hinter&&'hinter Motiv',e.smart&&'Smart'].filter(Boolean).join(' · '),hat=!!e.fx||!!e.filter;if(hat&&!this.gesehen?.has(fx)){(this.gesehen??=new Set()).add(fx);this.zu.add(fx)}
      r.push(this.zeile({name:ebenenname(e),bild,tief,ebene:i,an:l.reiter==='ebenen'&&l.wahl.ebene===i,aus:!!e.aus,matt:matt||um.some(g=>g.aus),auge:()=>e.aus=!e.aus,tipp:()=>geh(i),klapp:gr?e.id:hat?fx:null,hinweis:teile||(hat?'fx':'')}));
      if(hat&&!this.zu.has(fx)){for(const [k,f] of Object.entries(e.fx||{})) if(EFFEKT[k]) r.push(this.zeile({name:EFFEKT[k][0],tief:tief+1,unter:i,aus:!!f.aus,matt:!!e.aus,auge:()=>f.aus=!f.aus,tipp:()=>{l.reiter='ebenen';l.wahl.ebene=i;l.fxwahl=k;l.panel()}}));
        if(e.filter) r.push(this.zeile({name:'Filter',tief:tief+1,unter:i,aus:!!e.filter.aus,matt:!!e.aus,auge:()=>e.filter.aus=!e.filter.aus,tipp:()=>{l.reiter='ebenen';l.wahl.ebene=i;l.filterAuf=true;l.panel()}}))}
    }return r;
  }
  bearbeitung(){ // alles, was keine eigene Ebene ist
    const l=this.l,s=l.s,r=[],R=s.ruht||{},schalt=k=>()=>{const q={...(s.ruht||{})};if(q[k]) delete q[k];else q[k]=true;s.ruht=Object.keys(q).length?q:null},zu=(k,f)=>()=>{l.reiter=k;f?.();l.panel()};
    const gruppe=(k,name,zahl,tipp,zeilen)=>{r.push(this.zeile({name,hinweis:String(zahl),bild:this.zeichen('🗀'),klapp:k,aus:!!R[k],auge:schalt(k),tipp}));if(!this.zu.has(k)) r.push(...zeilen())};
    const A=s.gesicht;if(A?.l.length) gruppe('gesicht','Gesicht',A.l.length,zu('retusche',()=>l.wahl.gesicht=-1),()=>A.l.map((f,i)=>{const K=this.lage(kasten(f));return this.zeile({name:gesichtname(A.l.length,i),tief:1,bild:K&&this.bild('g'+[l.foto.key,f.p.slice(0,6)].join(),this.ausschnitt(K)),an:l.reiter==='retusche'&&l.wahl.gesicht===i,aus:!!f.aus,matt:!!R.gesicht,auge:()=>f.aus=!f.aus,tipp:zu('retusche',()=>l.wahl.gesicht=l.wahl.gesicht===i?-1:i),hinweis:f.falten!==undefined||f.haut!==undefined||f.augen!==undefined||f.hals!==undefined?'eigene Werte':''})}));
    const M=s.masken;if(M.length) gruppe('masken','Masken',M.length,zu('masken',()=>l.wahl.maske=-1),()=>M.map((m,i)=>this.zeile({name:m.name||'Maske',tief:1,bild:this.bild('m'+l.foto.key+JSON.stringify({...m,werte:0,aus:0,name:0}),x=>{x.fillStyle='#000';x.fillRect(0,0,80,60);const G=this.foto()?.G;if(!G||m.art==='ki'&&!m.ki) return;const d=l.w.maskenbild(m),w=l.w.mw,h=l.w.mh,z=Math.min(80/G.w,60/G.h),b=Math.round(G.w*z),H=Math.round(G.h*z),I=new ImageData(b,H);for(let y=0;y<H;y++)for(let X=0;X<b;X++){const p=punkt(G.m,(X+.5)/b,(y+.5)/H),v=d[Math.max(0,Math.min(h-1,Math.floor(p[1]*h)))*w+Math.max(0,Math.min(w-1,Math.floor(p[0]*w)))],j=(y*b+X)*4;I.data[j]=I.data[j+1]=I.data[j+2]=m.um?255-v:v;I.data[j+3]=255}x.putImageData(I,(80-b)/2,(60-H)/2)}),an:l.reiter==='masken'&&l.wahl.maske===i,aus:!!m.aus,matt:!!R.masken,auge:()=>{if(m.aus) delete m.aus;else m.aus=true},tipp:zu('masken',()=>{l.pipette=false;l.wahl.maske=l.wahl.maske===i?-1:i})})).reverse());
    const W=s.entfernt||[],F=s.flecken;if(W.length+F.length) gruppe('retusche','Retusche',W.length+F.length,zu('retusche',()=>l.wahl.gesicht=-1),()=>[...F.map((f,i)=>this.zeile({name:`${f.art==='kopie'?'Kopiert':'Repariert'} ${i+1}`,tief:1,aus:!!f.aus,matt:!!R.retusche,an:l.reiter==='retusche'&&l.wegart==='kreis'&&l.wahl.fleck===i,auge:()=>{if(f.aus) delete f.aus;else f.aus=true},tipp:zu('retusche',()=>{l.wegart='kreis';l.wahl.fleck=i})})),...W.map((f,i)=>this.zeile({name:`Entfernt ${i+1}`,tief:1,aus:!!f.aus,matt:!!R.retusche,auge:()=>{if(f.aus) delete f.aus;else f.aus=true},tipp:zu('retusche',()=>{if(l.wegart==='kreis') l.wegart='malen'})}))]);
    if(lichtstand(s)!==lichtstand(neu())) r.push(this.zeile({name:'Licht und Farbe',bild:this.zeichen('◐'),aus:!!R.licht,auge:schalt('licht'),tipp:zu(document.body.classList.contains('lr')?'grund':'licht')}));
    // Rahmen und Effekte sieht man nur in ihrem Reiter, deshalb geht es beim Umschalten dorthin; beim Zuschnitt umgekehrt heraus aus „Zuschnitt“
    const haupt=document.body.classList.contains('lr')?'grund':'licht',zeig=(k,wo)=>()=>{schalt(k)();l.einpassen();l.reiter=wo},ef=aktiv(s);
    if(s.rahmen) r.push(this.zeile({name:'Rahmen',bild:this.zeichen('▢'),an:l.reiter==='rahmen',aus:!!R.rahmen,auge:zeig('rahmen','rahmen'),tipp:zu('rahmen')}));
    if(ef) r.push(this.zeile({name:EFFEKTE[ef]||'Effekt',hinweis:'Allerlei',bild:this.zeichen('✦'),an:l.reiter==='allerlei',aus:!!R.effekt,auge:zeig('effekt','allerlei'),tipp:zu('allerlei')}));
    if(s.crop&&!s.crop.auto) r.push(this.zeile({name:'Zuschnitt',bild:this.zeichen('⌗'),an:l.reiter==='schnitt',aus:!!R.crop,auge:()=>{schalt('crop')();l.einpassen();if(/^(schnitt|rahmen|allerlei|info)$/.test(l.reiter)) l.reiter=haupt},tipp:zu('schnitt')}));
    r.push(this.zeile({name:'Foto',bild:this.bild('f'+l.foto.key+l.bereit,this.ausschnitt(null)),hinweis:'🔒',tipp:zu(document.body.classList.contains('lr')?'grund':'licht')}));return r;
  }
  male(){
    const l=this.l,o=this.ort;if(!l.foto) return;const st=JSON.stringify([l.s,l.foto.key,l.wahl,l.reiter,l.bereit,this.offen,l.fxwahl,l.innen,l.bilder.size]);if(st===this.stand) return;this.stand=st;if(l.bereit&&this.offen) this.foto();
    const liste=o.querySelector('.pliste'),y=liste?.scrollTop||0,kopf=el('button',{type:'button',className:'pkopf','aria-expanded':this.offen,title:'Tippen klappt auf und zu, Ziehen ändert die Höhe',onclick:()=>{if(!this.gezogen) this.klappe();this.gezogen=false}},el('span',{textContent:this.offen?'▾':'▸'}),' Ebenen');o.classList.toggle('offen',this.offen);o.style.flexBasis=this.offen&&this.hoehe?this.hoehe+'%':'';
    kopf.onpointerdown=e=>{if(!this.offen) return;this.gezogen=false;const y0=e.clientY,a=o.parentNode.getBoundingClientRect(),h0=o.getBoundingClientRect().height/a.height*100,zieh=n=>{if(!this.gezogen&&Math.abs(n.clientY-y0)<6) return;this.gezogen=true;this.hoehe=Math.round(Math.max(18,Math.min(75,h0-(n.clientY-y0)/a.height*100)));o.style.flexBasis=this.hoehe+'%'},aus=()=>{kopf.onpointermove=kopf.onpointerup=kopf.onpointercancel=null;if(this.gezogen) try{localStorage.setItem('fw-palettenhoehe',this.hoehe)}catch{}};kopf.setPointerCapture(e.pointerId);kopf.onpointermove=zieh;kopf.onpointerup=kopf.onpointercancel=aus};if(!this.offen) return o.replaceChildren(kopf);
    const neue=el('div',{className:'pliste'},...this.ebenen(l.E),...(l.S?[]:this.bearbeitung())),e=l.reiter==='ebenen'&&l.E[l.wahl.ebene],g=l.reiter==='retusche'&&l.s.gesicht?.l[l.wahl.gesicht],m=l.reiter==='masken'&&l.s.masken[l.wahl.maske],kn=(t,n,f,aus)=>el('button',{type:'button',textContent:t,title:n,'aria-label':n,disabled:!!aus,onclick:f}),dazu=q=>{l.reiter='ebenen';l.panel();l.neueEbene(q)};
    o.replaceChildren(kopf,neue,el('div',{className:'pfuss'},...(l.S?[kn('Zurück','Inhalt des Smart Objects verlassen',()=>l.hinaus())]:[kn('☺ Gesicht','Gesicht auffrischen',()=>{l.reiter='retusche';l.panel();if(!l.s.gesicht) l.frischeAuf()},!l.bereit)]),kn('T','Text hinzufügen',()=>dazu({art:'text',text:'Dein Text',x:.5,y:.5,gr:.07,w:0,farbe:'#ffffff',deck:100,fett:true,schatten:true})),Object.assign(kn('','Einstellungsebene hinzufügen',()=>dazu({art:'farbe',deck:100,werte:{}})),{innerHTML:HALB}),kn('🗑','Ausgewähltes löschen',()=>{if(e) l.loescheEbene(e);else if(g){const A=l.s.gesicht;A.l.splice(l.wahl.gesicht,1);l.wahl.gesicht=-1;if(!A.l.length) l.s.gesicht=null}else if(m){l.s.masken.splice(l.wahl.maske,1);l.wahl.maske=-1}l.fest();l.panel();l.mal()},!(e||g||m))));
    neue.scrollTop=y;const an=neue.querySelector('.pzeile.an'),w=JSON.stringify([l.wahl,l.reiter]);if(an&&w!==this.letzte){const a=an.getBoundingClientRect(),b=neue.getBoundingClientRect();if(a.top<b.top||a.bottom>b.bottom) neue.scrollTop+=(a.top-b.top-b.height/2+a.height/2)/(a.height/an.offsetHeight||1)}this.letzte=w;
  }
}

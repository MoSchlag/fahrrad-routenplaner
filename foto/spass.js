// Steckbrief und Comicbild für „Allerlei“.
// settings.steckbrief = {kopf,name,grund1,lohn,unten,spuren,kaffee,pfoten,nagel,rand,schief,grund,grundfarbe,saat}
// settings.comic = {oben,blase,bx,by,knall,kx,ky,punkte,rand,schief,grund,grundfarbe,saat}
import {leinwand,lege,huelle,grundieren,passe} from './post.js';
import {rechne,ausgleich} from './papier.js';
import {benutzt,folge} from './gebrauch.js';
const WEST='"Rockwell", "American Typewriter", "Copperplate", "Courier New", serif',COMIC='"Chalkboard SE", "Marker Felt", "Comic Sans MS", cursive';
export const neuerSteckbrief=()=>({kopf:'GESUCHT',name:'',grund1:'',lohn:'',unten:'',spuren:55,kaffee:false,pfoten:false,nagel:true,rand:9,schief:-2,grund:'holz',grundfarbe:'#8a2f2f',saat:1});
export const STECK={name:'DAS UNGEHEUER',grund1:'wegen Diebstahls von drei Würstchen',lohn:'10.000 LECKERLI',unten:'Vorsicht! Schaut sehr unschuldig. Hinweise an jedes Sheriffbüro.'};
const brief=(B,H)=>{const w=Math.max(B,H*.8)*1.28;return {w,h:w*1.38}};
export function steckbriefmass(p,B,H){const f=brief(B,H),[w,h]=huelle(f.w,f.h,p.schief),l=f.w*p.rand/100;return {W:w+2*l,H:h+2*l}}
export function steckbrief(foto,p,{leer,motiv}={}){
  const B=foto.width,H=foto.height,{w,h}=brief(B,H),M=steckbriefmass(p,B,H),[E,x]=leinwand(w,h),z=folge(p.saat+5),tinte='#2e1c0f',T=k=>p[k]||STECK[k];x.fillStyle='#dfc693';x.fillRect(0,0,w,h);
  const g=x.createRadialGradient(w/2,h/2,w*.3,w/2,h/2,w*.95);g.addColorStop(0,'rgba(120,75,25,0)');g.addColorStop(1,'rgba(120,75,25,.5)');x.fillStyle=g;x.fillRect(0,0,w,h);x.strokeStyle=x.fillStyle=tinte;x.lineWidth=w*.006;x.strokeRect(w*.045,w*.045,w*.91,h-w*.09);x.lineWidth=w*.002;x.strokeRect(w*.056,w*.056,w*.888,h-w*.112);
  x.textAlign='center';x.textBaseline='alphabetic';const zeile=(t,px,y,br=.82,stil='800',art=WEST)=>{passe(x,t,px,w*br,stil,art);x.fillText(t,w/2,y)};zeile(p.kopf||'GESUCHT',w*.185,h*.165,.8);
  // Bild: freigestelltes Motiv auf leerem Grund, sonst das ganze Foto
  const bw=w*.70,bh=h*.43,bx=(w-bw)/2,by=h*.195,[q,y]=leinwand(bw,bh);if(motiv){y.fillStyle='#cdb083';y.fillRect(0,0,bw,bh);const k=Math.min(1,160/Math.max(B,H)),[s,t]=leinwand(B*k,H*k);t.drawImage(motiv,0,0,s.width,s.height);const d=t.getImageData(0,0,s.width,s.height).data;let l=s.width,r=0,o=s.height,u=0;for(let j=0;j<s.height;j++)for(let i=0;i<s.width;i++) if(d[(j*s.width+i)*4+3]>70){l=Math.min(l,i);r=Math.max(r,i+1);o=Math.min(o,j);u=Math.max(u,j+1)}if(r<=l){l=o=0;r=s.width;u=s.height}const mw=(r-l)/k,mh=(u-o)/k,m=Math.max(bw*.62/mw,Math.min(bh*.94/mh,bw*.9/mw));y.drawImage(motiv,l/k,o/k,mw,mh,(bw-mw*m)/2,mh*m>bh*.94?bh*.06:bh-mh*m,mw*m,mh*m)}
  else{const m=Math.max(bw/B,bh/H);y.drawImage(foto,(bw-B*m)/2,(bh-H*m)*.35,B*m,H*m)}
  y.globalCompositeOperation='color';y.fillStyle='#8a6232';y.fillRect(0,0,bw,bh);y.globalCompositeOperation='source-over';x.save();x.globalCompositeOperation='multiply';x.drawImage(q,bx,by);x.restore();x.lineWidth=w*.005;x.strokeRect(bx,by,bw,bh);
  zeile(T('name'),w*.105,h*.705);zeile(T('grund1'),w*.040,h*.745,.8,'600');x.fillRect(w*.3,h*.765,w*.4,h*.0022);zeile('BELOHNUNG',w*.055,h*.812,.5,'700');zeile(T('lohn'),w*.12,h*.888);zeile(T('unten'),w*.028,h*.926,.8,'italic 500','Georgia, serif');
  x.save();x.fillStyle='rgba(223,198,147,.6)';for(let i=0;i<700;i++){x.beginPath();x.arc(z()*w,z()*h,w*.0016*(.3+1.6*z()),0,7);x.fill()}x.restore();
  benutzt(x,w,h,p.spuren/100,z,{kaffee:p.kaffee,pfoten:p.pfoten});
  const [c,d]=leinwand(M.W,M.H);grundieren(d,c,w,p,leer);lege(d,E,c.width/2,c.height/2,p.schief,w*.6);
  if(p.nagel){const a=p.schief*Math.PI/180,oy=-h/2+w*.028,X=c.width/2-oy*Math.sin(a),Y=c.height/2+oy*Math.cos(a),R=w*.014;d.fillStyle='rgba(0,0,0,.45)';d.beginPath();d.ellipse(X+R*.7,Y+R*.9,R*1.2,R,0,0,7);d.fill();const v=d.createRadialGradient(X-R*.4,Y-R*.4,0,X,Y,R);v.addColorStop(0,'#d9d4cc');v.addColorStop(.6,'#7d766c');v.addColorStop(1,'#37322c');d.fillStyle=v;d.beginPath();d.arc(X,Y,R,0,7);d.fill()}
  return c;
}

// ---- Comic
export const neuerComic=()=>({oben:'Zur gleichen Zeit auf dem Sofa …',blase:'Wer hat hier „Leckerli“ gesagt?',bx:.70,by:.20,knall:'',kx:.24,ky:.80,punkte:55,rand:0,schief:0,grund:'farbe',grundfarbe:'#ffffff',saat:1});
const bild=(B,H)=>{const k=Math.min(B,H),r=k*.05;return {k,r,w:B+2*r,h:H+2*r}};
export function comicmass(p,B,H){const f=bild(B,H),[w,h]=huelle(f.w,f.h,p.schief),l=f.k*p.rand/100;return {W:w+2*l,H:h+2*l}}
const umbruch=(x,t,b)=>{const aus=[];for(const a of String(t).split('\n')){let z='';for(const w of a.split(/[ \t]+/)){const n=z?z+' '+w:w;if(z&&x.measureText(n).width>b){aus.push(z);z=w}else z=n}aus.push(z)}return aus};
export function comic(foto,p,{leer}={}){
  const B=foto.width,H=foto.height,{k,r,w,h}=bild(B,H),M=comicmass(p,B,H),[E,x]=leinwand(w,h);x.fillStyle='#fbf7ec';x.fillRect(0,0,w,h);x.drawImage(rechne(foto,5,{kraft:p.punkte/50,gamma:ausgleich(foto,.5),saat:p.saat}),r,r,B,H);x.strokeStyle=x.fillStyle='#111';x.lineJoin='round';x.lineWidth=k*.009;x.strokeRect(r,r,B,H);
  if(p.oben){let px=k*.045,z;do{x.font=`700 ${px}px ${COMIC}`;z=umbruch(x,p.oben.replace(/ …/g,'\u00a0…'),B*.62);if(z.length<3) break;px*=.93}while(px>k*.02);const b=Math.max(...z.map(t=>x.measureText(t).width))+px*1.3,q=z.length*px*1.25+px*.8;x.fillStyle='#ffe066';x.fillRect(r,r,b,q);x.lineWidth=k*.006;x.strokeRect(r,r,b,q);x.fillStyle='#111';x.textAlign='left';x.textBaseline='middle';z.forEach((t,i)=>x.fillText(t,r+px*.65,r+px*.4+px*1.25*(i+.5)))}
  if(p.blase){let X=r+p.bx*B,Y=r+p.by*H,px=k*.055,z;do{x.font=`700 ${px}px ${COMIC}`;z=umbruch(x,p.blase,B*.36);if(z.length<5) break;px*=.93}while(px>k*.022);const a=Math.max(...z.map(t=>x.measureText(t).width))/2*1.32+px*.6,b=z.length*px*.62*1.25+px*.95,o=p.by>.55?-1:1;X=Math.max(a+k*.02,Math.min(w-a-k*.02,X));Y=Math.max(b+k*.02,Math.min(h-b-k*.02,Y));const zx=X+(B*.5+r-X)*.55,zy=Y+o*(b+k*.10); // der Zipfel zeigt zur Bildmitte
    const form=()=>{x.beginPath();x.ellipse(X,Y,a,b,0,0,7)},keil=()=>{const s=Math.sign(zx-X)||1;x.beginPath();x.moveTo(X+s*a*.12,Y+o*b*.90);x.quadraticCurveTo(X+s*a*.25,Y+o*b*1.25,zx,zy);x.quadraticCurveTo(X+s*a*.5,Y+o*b*1.15,X+s*a*.48,Y+o*b*.80);x.closePath()};x.fillStyle='#fff';x.strokeStyle='#111';x.lineWidth=k*.014;form();x.stroke();keil();x.stroke();form();x.fill();keil();x.fill();x.fillStyle='#111';x.textAlign='center';x.textBaseline='middle';z.forEach((t,i)=>x.fillText(t,X,Y+(i-(z.length-1)/2)*px*1.25))}
  if(p.knall){x.save();let px=passe(x,p.knall,k*.14,B*.42,'900','Impact, "Marker Felt", "Arial Black", sans-serif');const a=x.measureText(p.knall).width*.72+px*.3,b=px*1.05,stern=(f,s)=>{const q=folge(p.saat+9);x.beginPath();for(let i=0;i<28;i++){const t=i/28*Math.PI*2,m=(i%2?.66:1+.22*q())*s;x.lineTo(Math.cos(t)*a*m,Math.sin(t)*b*m)}x.closePath();x.fillStyle=f;x.fill()};const X=Math.max(a*1.18,Math.min(w-a*1.18,r+p.kx*B)),Y=Math.max(b*1.25,Math.min(h-b*1.25,r+p.ky*H));x.translate(X,Y);x.rotate(-.14);stern('#111',1.07);stern('#e8322a',1);stern('#ffd21f',.78);x.textAlign='center';x.textBaseline='middle';x.lineWidth=px*.16;x.strokeStyle='#111';x.strokeText(p.knall,0,px*.03);x.fillStyle='#fff';x.fillText(p.knall,0,px*.03);x.restore()}
  const [c,d]=leinwand(M.W,M.H);if(!p.rand&&!p.schief){d.drawImage(E,0,0,c.width,c.height);return c}grundieren(d,c,k,p,leer);lege(d,E,c.width/2,c.height/2,p.schief,k);return c;
}

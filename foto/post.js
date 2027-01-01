// Briefmarke und Postkarte für „Allerlei“.
// settings.marke = {wert,land,text,farbe,stempel,ort,datum,tinte,sx,sy,schief,rand,grund,grundfarbe,saat}; sx,sy: Mitte des Stempels im Gesamtbild (0..1)
// settings.karte = {seite,gruss,ort,farbe,gr,gx,gy,weiss,text,adresse,wert,stempel,datum,schief,rand,grund,grundfarbe,saat}
import {untergrund} from './rahmen.js';
const heute=()=>new Date().toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'});
export const neueMarke=()=>({wert:'80',land:'FOTOPOST',text:'',farbe:'#ffffff',stempel:true,ort:'FOTOWERKSTATT',datum:heute(),tinte:'#15151c',sx:.2,sy:.78,schief:-3,rand:16,grund:'papier',grundfarbe:'#8a2f2f',saat:1});
export const neueKarte=()=>({seite:'vorn',gruss:'Grüße aus',ort:'',farbe:'#ffffff',gr:100,gx:.5,gy:.16,weiss:4,text:'Liebe Grüße!',adresse:'',wert:'95',stempel:true,datum:heute(),schief:-2,rand:10,grund:'holz',grundfarbe:'#8a2f2f',saat:1});
export const SEITEN={vorn:'Vorderseite',hinten:'Rückseite',beide:'Beide Seiten'};
const HAND='"Bradley Hand", "Noteworthy", "Segoe Print", "Comic Sans MS", cursive',SCHWUNG='"Snell Roundhand", "Segoe Script", "Brush Script MT", cursive';
export const leinwand=(b,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(b));c.height=Math.max(1,Math.round(h));const x=c.getContext('2d');if(!x) throw new Error('zu groß für dieses Gerät, bitte kleinere Größe wählen');x.imageSmoothingQuality='high';return [c,x]};
export const huelle=(w,h,g)=>{const a=Math.abs(g)*Math.PI/180;return [w*Math.cos(a)+h*Math.sin(a),h*Math.cos(a)+w*Math.sin(a)]};
export const passe=(x,text,px,max,stil,art)=>{x.font=`${stil} ${px}px ${art}`;const b=x.measureText(text).width;if(b>max){px*=max/b;x.font=`${stil} ${px}px ${art}`}return px};
export function lege(x,c,X,Y,g,k){x.save();x.translate(X,Y);x.rotate(g*Math.PI/180);x.shadowColor='rgba(0,0,0,.5)';x.shadowBlur=k*.035;x.shadowOffsetX=k*.008;x.shadowOffsetY=k*.014;x.drawImage(c,-c.width/2,-c.height/2);x.restore()}
export const grundieren=(x,c,k,p,leer)=>{if(!(p.grund==='leer'&&leer)) untergrund(x,c.width,c.height,k,{grund:p.grund,farbe:p.grundfarbe,saat:p.saat})};

// ---- Briefmarke
const papier=(B,H)=>{const k=Math.min(B,H),r=k*.075;return {k,r,w:B+2*r,h:H+2*r}};
function marke(foto,B,H,m){ // Marke in der Größe B×H des Bildfelds
  const {k,r,w,h}=papier(B,H),[c,x]=leinwand(w,h);x.fillStyle='#fbf8ef';x.fillRect(0,0,w,h);x.drawImage(foto,r,r,B,H);x.strokeStyle='rgba(0,0,0,.25)';x.lineWidth=Math.max(.5,k*.002);x.strokeRect(r,r,B,H);
  const e=k*.045;x.fillStyle=m.farbe;x.shadowColor=/^#[89a-f]/i.test(m.farbe)?'rgba(0,0,0,.65)':'rgba(255,255,255,.6)';x.shadowBlur=k*.018;
  if(m.wert){x.textAlign='right';x.textBaseline='top';passe(x,m.wert,k*.17,B*.5,'700','"Futura", "Avenir Next", "Helvetica Neue", Arial, sans-serif');x.fillText(m.wert,r+B-e,r+e*.8)}
  if(m.land){x.textAlign='left';x.textBaseline='alphabetic';passe(x,m.land,k*.07,B*(m.text?.56:.9),'600','"Futura", "Avenir Next", "Helvetica Neue", Arial, sans-serif');x.fillText(m.land,r+e,r+H-e)}
  if(m.text){x.textAlign='right';x.textBaseline='alphabetic';passe(x,m.text,k*.05,B*.34,'italic 400','Georgia, serif');x.fillText(m.text,r+B-e,r+H-e)}
  x.shadowColor='transparent';x.globalCompositeOperation='destination-out'; // Zähnung
  const loch=(n,f)=>{for(let i=0;i<=n;i++){const [a,b]=f(i/n);x.beginPath();x.arc(a,b,k*.0135,0,7);x.fill()}},nx=Math.round(w/(k*.043)),ny=Math.round(h/(k*.043));loch(nx,t=>[t*w,0]);loch(nx,t=>[t*w,h]);loch(ny,t=>[0,t*h]);loch(ny,t=>[w,t*h]);return c;
}
// Poststempel mit etwas ungleichmäßiger Tinte
function stempel(x,X,Y,R,m,g=-12){
  const [c,y]=leinwand(R*5.2,R*2.4),f=y.fillStyle=y.strokeStyle=m.tinte||'#15151c';y.translate(R*1.2,R*1.2);y.lineWidth=R*.045;for(const q of [1,.66]){y.beginPath();y.arc(0,0,R*q,0,7);y.stroke()}
  const bogen=(t,oben)=>{t=t.toUpperCase();let px=R*.22;y.font=`700 ${px}px "Helvetica Neue", Arial, sans-serif`;const r=R*.83,max=Math.PI*(oben?1.25:.7),br=()=>[...t].map(z=>y.measureText(z).width+px*.12),l=br().reduce((s,v)=>s+v,0)/r;if(l>max){px*=max/l;y.font=`700 ${px}px "Helvetica Neue", Arial, sans-serif`}const b=br(),sum=b.reduce((s,v)=>s+v,0)/r;let a=-sum/2;y.textAlign='center';y.textBaseline='middle';[...t].forEach((z,i)=>{const h=b[i]/r;a+=h/2;y.save();y.rotate(oben?a:-a);y.translate(0,oben?-r:r);y.fillText(z,0,0);y.restore();a+=h/2})};
  bogen(m.ort||'FOTOWERKSTATT',1);if(m.unten) bogen(m.unten,0);y.textAlign='center';y.textBaseline='middle';passe(y,m.datum||'',R*.27,R*1.08,'700','"Helvetica Neue", Arial, sans-serif');y.fillText(m.datum||'',0,R*.01);for(const v of [-.24,.26]){y.beginPath();y.moveTo(-R*.56,R*v);y.lineTo(R*.56,R*v);y.lineWidth=R*.025;y.stroke()}
  y.lineWidth=R*.05;for(let i=0;i<5;i++){y.beginPath();for(let t=0;t<=40;t++){const a=R*1.08+t/40*R*2.7,b=(i-2)*R*.33+Math.sin(t/40*Math.PI*5)*R*.07;t?y.lineTo(a,b):y.moveTo(a,b)}y.stroke()}
  y.globalCompositeOperation='destination-out';let z=(m.saat||1)*7919+13;const w=()=>(z=z*16807%2147483647)/2147483647;for(let i=0;i<420;i++){y.globalAlpha=.25+.6*w();y.beginPath();y.arc((w()*5.2-1.2)*R,(w()*2.4-1.2)*R,R*(.006+.028*w()**3),0,7);y.fill()}
  x.save();x.translate(X,Y);x.rotate(g*Math.PI/180);x.globalAlpha=.82;x.drawImage(c,-R*1.2,-R*1.2);x.restore();
}
export function markenmass(m,B,H){const q=papier(B,H),[w,h]=huelle(q.w,q.h,m.schief),l=q.k*m.rand/100;return {W:w+2*l,H:h+2*l}}
export const stempelradius=(B,H)=>Math.min(B,H)*.19;
export function briefmarke(foto,m,{leer}={}){
  const B=foto.width,H=foto.height,M=markenmass(m,B,H),k=Math.min(B,H),[c,x]=leinwand(M.W,M.H);grundieren(x,c,k,m,leer);lege(x,marke(foto,B,H,m),c.width/2,c.height/2,m.schief,k);if(m.stempel) stempel(x,m.sx*c.width,m.sy*c.height,stempelradius(B,H),m);return c;
}

// ---- Postkarte
const vornmass=(p,B,H)=>{const r=Math.min(B,H)*p.weiss/100;return {r,w:B+2*r,h:H+2*r}};
const hintenmass=(p,B,H)=>{const v=vornmass(p,B,H),w=Math.max(v.w,v.h),h=Math.min(v.w,v.h);return {w,h:Math.max(w*.62,Math.min(h,w*.74))}}; // die Rückseite liegt immer quer
function vorn(foto,p){
  const B=foto.width,H=foto.height,{r,w,h}=vornmass(p,B,H),k=Math.min(B,H),[c,x]=leinwand(w,h);x.fillStyle='#fdfcf8';x.fillRect(0,0,w,h);x.drawImage(foto,r,r,B,H);
  const g=p.gr/100,X=r+p.gx*B,Y=r+p.gy*H;x.textAlign='center';x.lineJoin='round';x.fillStyle=p.farbe;const schrift=(t,px,stil,art,y)=>{if(!t) return 0;px=passe(x,t,px,B*.94,stil,art);x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=k*.03;x.shadowOffsetX=x.shadowOffsetY=k*.006;x.fillText(t,X,y);x.shadowColor='transparent';return px};
  x.textBaseline='alphabetic';schrift(p.gruss,k*.13*g,'400',SCHWUNG,Y);x.textBaseline='top';schrift(p.ort,k*.17*g,'800','"Futura", "Avenir Next", "Helvetica Neue", Arial, sans-serif',Y+k*.03*g);
  const gl=x.createLinearGradient(0,0,w,h);gl.addColorStop(0,'rgba(255,255,255,.10)');gl.addColorStop(.45,'rgba(255,255,255,0)');gl.addColorStop(1,'rgba(0,0,0,.08)');x.fillStyle=gl;x.fillRect(0,0,w,h);return c;
}
function umbruch(x,text,b){const aus=[];for(const a of String(text).split('\n')){let z='';for(const w of a.split(' ')){const t=z?z+' '+w:w;if(z&&x.measureText(t).width>b){aus.push(z);z=w}else z=t}aus.push(z)}return aus}
function hinten(foto,p){
  const {w,h}=hintenmass(p,foto.width,foto.height),[c,x]=leinwand(w,h),e=h*.07,mitte=w*.54;x.fillStyle='#f4eddb';x.fillRect(0,0,w,h);const v=x.createRadialGradient(w/2,h/2,h*.3,w/2,h/2,w*.65);v.addColorStop(0,'rgba(120,80,30,0)');v.addColorStop(1,'rgba(120,80,30,.16)');x.fillStyle=v;x.fillRect(0,0,w,h);
  x.strokeStyle=x.fillStyle='rgba(70,55,40,.6)';x.lineWidth=Math.max(1,h*.003);x.beginPath();x.moveTo(mitte,e);x.lineTo(mitte,h-e);x.stroke();
  const ort=[p.gruss,p.ort].filter(Boolean).join(' ');if(ort&&p.ort){x.textAlign='left';x.textBaseline='alphabetic';passe(x,ort,h*.026,mitte-2*e,'400','Georgia, serif');x.fillText(ort,e,h-e*.45)}
  // Nachricht in Handschrift, so groß wie sie hineinpasst
  x.fillStyle='#1d3a78';x.textAlign='left';x.textBaseline='top';let px=h*.085,z;do{x.font=`400 ${px}px ${HAND}`;z=umbruch(x,p.text,mitte-2*e);if(z.length*px*1.35<=h-2.4*e&&Math.max(...z.map(t=>x.measureText(t).width))<=mitte-1.9*e) break;px*=.94}while(px>h*.018);z.forEach((t,i)=>x.fillText(t,e,e+i*px*1.35));
  const ax=mitte+e*.9,ab=w-e-ax,az=String(p.adresse||'').split('\n').slice(0,5),n=Math.max(4,az.length),zh=h*.09;x.lineWidth=Math.max(1,h*.0025);x.strokeStyle='rgba(70,55,40,.55)';for(let i=0;i<n;i++){const Y=h-e-(n-1-i)*zh;x.beginPath();x.moveTo(ax,Y);x.lineTo(ax+ab,Y);x.stroke();if(az[i]){x.textBaseline='alphabetic';passe(x,az[i],h*.065,ab*.98,'400',HAND);x.fillText(az[i],ax+ab*.01,Y-zh*.14)}}
  const s=Math.min(h*.3/foto.height,w*.2/foto.width),mb=foto.width*s,mh=foto.height*s,m=marke(foto,mb,mh,{wert:p.wert,land:'',text:'',farbe:'#ffffff'}),X=w-e*.7-m.width/2,Y=e*.7+m.height/2;lege(x,m,X,Y,1.2,h*.35);if(p.stempel) stempel(x,X-m.width*.62,Y+m.height*.1,h*.13,{ort:p.ort||'FOTOWERKSTATT',datum:p.datum,tinte:'#15151c',saat:p.saat},-8);return c;
}
function plan(p,B,H){ // Lage der Karten: Mitte, Größe, Drehung
  const v=vornmass(p,B,H),r=hintenmass(p,B,H),k=Math.min(B,H),l=k*p.rand/100,t=[];
  if(p.seite!=='hinten') t.push({a:'vorn',X:0,Y:0,w:v.w,h:v.h,g:p.schief});if(p.seite!=='vorn') t.push({a:'hinten',X:p.seite==='beide'?Math.min(v.w,r.w)*.34:0,Y:p.seite==='beide'?(v.h+r.h)/2*.84:0,w:r.w,h:r.h,g:p.seite==='beide'?p.schief+6:p.schief});
  let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const q of t){const [w,h]=huelle(q.w,q.h,q.g);a=Math.min(a,q.X-w/2);b=Math.max(b,q.X+w/2);c=Math.min(c,q.Y-h/2);d=Math.max(d,q.Y+h/2)}return {t:t.map(q=>({...q,X:q.X-a+l,Y:q.Y-c+l})),W:b-a+2*l,H:d-c+2*l,k};
}
export const kartenmass=(p,B,H)=>{const {W,H:h}=plan(p,B,H);return {W,H:h}};
export function postkarte(foto,p,{leer}={}){const q=plan(p,foto.width,foto.height),[c,x]=leinwand(q.W,q.H);grundieren(x,c,q.k,p,leer);for(const t of q.t) lege(x,t.a==='vorn'?vorn(foto,p):hinten(foto,p),t.X,t.Y,t.g,q.k);return c}

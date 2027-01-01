// Zeitungsseite und Zeichnung für „Allerlei“.
// settings.zeitung = {name,held,titel,unter,bildtext,text,kasten,datum,farbig,alter,rand,schief,grund,grundfarbe,saat}
// settings.zeichnung = {art,kraft,hell,rand2,auslauf,nur,name,rand,schief,grund,grundfarbe,saat}
import {leinwand,lege,huelle,grundieren,passe} from './post.js';
import {benutzt,folge} from './gebrauch.js';

// ---- Strich und Raster auf der Grafikkarte. Alle Maße in Einheiten der kurzen Seite, damit Vorschau und Export gleich aussehen
const VS=`#version 300 es
in vec2 p;out vec2 v;void main(){v=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0,1);}`,FS=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D uF,uA,uB;uniform vec4 uT;uniform vec2 uE;uniform int uArt;uniform float uK,uG,uR,uR0,uS,uPx;
const vec3 L=vec3(.2126,.7152,.0722);
float hash(vec2 p){p=fract(p*vec2(123.34,456.21)+uS*.137);p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+17.1;a*=.5;}return s;}
float ton(vec3 c){return pow(clamp(dot(c,L),0.,1.),uG);}
// Schraffur: lang gezogenes Rauschen in einer Richtung
float strich(vec2 q,float w,float dicht){float c=cos(w),s=sin(w);vec2 r=vec2(c*q.x+s*q.y,-s*q.x+c*q.y);r.y+=.010*n2(r*4.);float z=floor(r.y*dicht);return .62*n2(vec2(r.x*15.+z*3.7,r.y*dicht))+.38*n2(vec2(r.x*44.+z*1.9,r.y*dicht*1.9));}
// so viel Strich, wie der Ton verlangt
float lage(float t,float s,float w){float g=mix(.86,.16,t);return smoothstep(g-w,g+w,s)*smoothstep(0.,.06,t);}
void main(){
 vec2 u=uT.xy+v*uT.zw,q=u*uE;
 if(uArt==3||uArt==4){vec3 c=texture(uF,u).rgb;float y=ton(c);y=clamp((y-.5)*1.18+.53,0.,1.);float z=uE.x*0.+150.;vec2 r=vec2(q.x+q.y,q.y-q.x)*.7071*z*3.14159;float d=(cos(r.x)*cos(r.y));float fein=clamp(uPx/z-2.2,0.,1.);
  if(uArt==4){c=mix(vec3(dot(c,L)),pow(c,vec3(uG)),.72);c*=.93+.10*d*fein;o=vec4(mix(vec3(.13,.12,.11),vec3(.93,.9,.83),c),1);return;}
  float k=mix(y,smoothstep(-.32,.32,y-.5-d*.46),.62*fein);o=vec4(mix(vec3(.11,.10,.09),vec3(.925,.895,.82),k),1);return;}
 if(uArt==6){ // Öl: ruhigster von acht Nachbarbereichen, dazu Pinselrelief und Leinwand
  float R=.0022+.0042*uK;vec3 best=texture(uF,u).rgb;float bv=1e9;float dreh=n2(q*7.)*3.;
  for(int s=0;s<8;s++){float w0=float(s)*.7854+dreh;vec3 m=vec3(0),m2=vec3(0);for(int i=1;i<4;i++)for(int j=-1;j<2;j++){float w=w0+float(j)*.30;vec3 c=texture(uF,u+vec2(cos(w),sin(w))*R*float(i)*.6/uE).rgb;m+=c;m2+=c*c;}m/=9.;vec3 v=abs(m2/9.-m*m);float t=v.r+v.g+v.b;if(t<bv){bv=t;best=m;}}
  vec3 c=pow(max(best,0.),vec3(uG));float y=dot(c,L);c=y+(c-y)*1.28;vec2 dir=vec2(cos(fbm(q*3.)*9.),sin(fbm(q*3.)*9.));vec2 pq=vec2(dot(q,dir),dot(q,vec2(-dir.y,dir.x)));float h1=n2(vec2(pq.x*26.,pq.y*230.)),h2=n2(vec2(pq.x*26.+.35,pq.y*230.+.8));float web=.5+.5*sin(q.x*1150.)*sin(q.y*1150.);
  c*=1.+(h1-h2)*.30*uK;c+=.05*uK*smoothstep(.72,.95,h1);c*=.975+.04*web*clamp(uPx/900.,0.,1.);c*=vec3(1.03,1.,.93);o=vec4(clamp(c,0.,1.),1);return;}
 if(uArt==7){ // Buntglas: jede Scherbe in der Farbe ihrer Mitte, Blei dazwischen
  float z=mix(50.,13.,clamp(uK*.5,0.,1.));vec2 g=q*z,i0=floor(g);float d1=9.,d2=9.;vec2 mi=vec2(0),m1=vec2(0);for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 i=i0+vec2(a,b),p=i+.5+(vec2(hash(i),hash(i+31.7))-.5)*.86;float d=length(p-g);if(d<d1){d2=d1;d1=d;mi=p;}else if(d<d2)d2=d;}
  float rand=9.;for(int a=-2;a<3;a++)for(int b=-2;b<3;b++){vec2 i=i0+vec2(a,b),p=i+.5+(vec2(hash(i),hash(i+31.7))-.5)*.86;vec2 e=p-mi;if(dot(e,e)>.0001)rand=min(rand,dot((mi+p)*.5-g,normalize(e)));}
  vec2 um=clamp(mi/z/uE,0.,1.);vec3 c=mix(texture(uA,um).rgb,texture(uF,u).rgb,.66);c=pow(max(c,0.),vec3(uG));float y=dot(c,L);c=clamp(y+(c-y)*2.1,0.,1.);c=c*.90+.07;c*=.90+.24*hash(floor(mi*7.));c*=.93+.16*fbm(q*26.+mi);c+=.10*smoothstep(.45,0.,d1);
  float blei=.036+.010*n2(q*40.);float f=smoothstep(blei+.030,blei,rand);float gl=smoothstep(blei+.16,blei+.03,rand)*(1.-f);c*=1.-.28*gl;vec3 pb=vec3(.085,.083,.09)+.16*smoothstep(blei*.55,0.,rand);o=vec4(clamp(mix(c,pb,f),0.,1.),1);return;}
 if(uArt==5){ // Comic: wenige Farben, Druckpunkte, schwarze Umrisse
  vec3 c=pow(max(mix(texture(uA,u).rgb,texture(uF,u).rgb,.35),0.),vec3(uG));float y=dot(c,L);c=clamp(y+(c-y)*1.75,0.,1.);float st=5.,m=max(c.r,max(c.g,c.b))+1e-4,ms=(floor(m*st)+smoothstep(.35,.65,fract(m*st)))/st;c*=ms/m;
  float z=105.,sch=1.-dot(c,L);vec2 r=vec2(q.x+q.y,q.y-q.x)*.7071*z*3.14159;float d=.5+.5*cos(r.x)*cos(r.y),fein=clamp(uPx/z-2.,0.,1.);float pk=smoothstep(.55,.72,d*.55+sch*.62)*fein;c=mix(c,c*vec3(.55,.52,.66),pk*.75*uK*smoothstep(.15,.5,sch));c=mix(c,vec3(1.,.98,.92),.35*(1.-smoothstep(.0,.30,sch)));
  vec2 e5=vec2(.0026)/uE;float hx=ton(texture(uA,u+vec2(e5.x,0)).rgb)-ton(texture(uA,u-vec2(e5.x,0)).rgb),hy=ton(texture(uA,u+vec2(0,e5.y)).rgb)-ton(texture(uA,u-vec2(0,e5.y)).rgb),li=smoothstep(.13,.30,length(vec2(hx,hy)))+smoothstep(.06,.16,ton(texture(uB,u).rgb)-ton(texture(uA,u).rgb))*.8;c*=1.-clamp(li,0.,1.)*.93;o=vec4(c,1);return;}
 vec3 ca=texture(uA,u).rgb,cf=texture(uF,u).rgb;float a=ton(ca),b=ton(texture(uB,u).rgb),f=ton(cf);vec2 e=vec2(.0021)/uE;
 float gx=ton(texture(uA,u+vec2(e.x,0)).rgb)-ton(texture(uA,u-vec2(e.x,0)).rgb),gy=ton(texture(uA,u+vec2(0,e.y)).rgb)-ton(texture(uA,u-vec2(0,e.y)).rgb);
 float kohle=uArt==2?1.:0.,k=uK;
 float wackel=.65+.7*n2(q*30.);float linie=smoothstep(.05,.34,length(vec2(gx,gy))*wackel)*.55+smoothstep(.02,.20,b-a)*.38+smoothstep(.025,.16,a-f)*.55;
 float t=clamp(1.-mix(a,f,.72),0.,1.),dicht=mix(270.,120.,kohle),w=mix(.20,.26,kohle);
 float s1=lage(smoothstep(.06,.95,t),strich(q,.82,dicht),w),s2=lage(smoothstep(.34,1.05,t),strich(q+3.,.55,dicht*1.1),w),s3=lage(smoothstep(.52,1.12,t),strich(q+7.,-.70,dicht*.95),w);
 float D=(1.-.46*s1)*(1.-.44*s2)*(1.-.50*s3)*(1.-.34*pow(t,1.3))*(1.-kohle*.30*smoothstep(.35,.95,t));
 float ink=(1.-D)*(.62+.66*k)+clamp(linie,0.,1.)*(.35+.5*k)*(1.-.35*t);ink*=.78+.40*n2(q*vec2(520.,500.));ink=clamp(ink,0.,.96);
 vec3 papier=vec3(.972,.957,.922)*(.975+.035*fbm(q*9.)+.018*n2(q*380.));
 vec3 stift=mix(vec3(.20,.20,.225),vec3(.075,.07,.07),kohle);
 if(uArt==1){vec3 c=pow(max(mix(ca,cf,.5),0.),vec3(uG));float y=dot(c,L);c=clamp(y+(c-y)*1.55,0.,1.);stift=mix(c*.78,stift,clamp(linie*.5,0.,.7));ink=clamp(ink*1.05+.46*smoothstep(.015,.20,length(c-y))*(.5+.85*strich(q,.82,dicht)),0.,.96);}
 if(uR>0.){vec2 m=min(q,uE-q);float d=min(m.x,m.y)-uR0-.004-uR*.55*fbm(q*5.)-uR*.30*strich(q,.82,60.);ink*=smoothstep(0.,uR*.35+.004,d);}
 o=vec4(mix(papier,stift,ink),1);
}`;
let werk;
export function rechne(foto,art,{kraft=.5,gamma=1,rand=0,weiss=0,saat=1}){
  if(werk?.g.isContextLost()) werk=null;
  if(!werk){const c=document.createElement('canvas'),g=c.getContext('webgl2',{alpha:false,preserveDrawingBuffer:true});if(!g) throw new Error('Dieses Gerät bietet kein WebGL 2.');const p=g.createProgram();for(const [t,q] of [[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,FS]]){const x=g.createShader(t);g.shaderSource(x,q);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)||'Zeichnung');g.attachShader(p,x)}
    g.bindAttribLocation(p,0,'p');g.linkProgram(p);g.useProgram(p);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);werk={c,g,p}}
  const {c,g,p}=werk,B=foto.width,H=foto.height,k=Math.min(B,H),u=n=>g.getUniformLocation(p,n),klein=(q,s)=>{let b=q;for(let z=Math.min(q.width,q.height);z>s*2;z/=2){const [d,x]=leinwand(b.width/2,b.height/2);x.drawImage(b,0,0,d.width,d.height);b=d}const f=Math.min(1,s/Math.min(b.width,b.height)),[d,x]=leinwand(b.width*f,b.height*f);x.drawImage(b,0,0,d.width,d.height);return d};
  const fein=klein(foto,1500),A=klein(fein,620),t=[fein,A,klein(A,170)].map((q,i)=>{const t=g.createTexture();g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,q);for(const [a,b] of [[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]]) g.texParameteri(g.TEXTURE_2D,a,b);return t});
  ['uF','uA','uB'].forEach((n,i)=>g.uniform1i(u(n),i));g.uniform2f(u('uE'),B/k,H/k);g.uniform1i(u('uArt'),art);g.uniform1f(u('uK'),kraft);g.uniform1f(u('uG'),gamma);g.uniform1f(u('uR'),rand);g.uniform1f(u('uR0'),weiss);g.uniform1f(u('uS'),saat);g.uniform1f(u('uPx'),k);
  const [E,y]=leinwand(B,H),K=2048;for(let b=0;b<H;b+=K)for(let a=0;a<B;a+=K){const w=Math.min(K,B-a),h=Math.min(K,H-b);if(c.width!==w||c.height!==h){c.width=w;c.height=h}g.viewport(0,0,w,h);g.uniform4f(u('uT'),a/B,b/H,w/B,h/H);g.drawArrays(g.TRIANGLE_STRIP,0,4);y.drawImage(c,a,b)}t.forEach(x=>g.deleteTexture(x));return E;
}
// dunkle Fotos aufhellen: Exponent so wählen, dass die mittlere Helligkeit passt. alpha: nur das Motiv zählen
export function ausgleich(c,ziel){const z=Math.min(1,90/Math.max(c.width,c.height)),[k,x]=leinwand(c.width*z,c.height*z);x.drawImage(c,0,0,k.width,k.height);const d=x.getImageData(0,0,k.width,k.height).data;let s=0,n=0;for(let i=0;i<d.length;i+=4) if(d[i+3]>150){s+=Math.log(Math.max(.012,(d[i]*.2126+d[i+1]*.7152+d[i+2]*.0722)/255));n++}return n?Math.max(.38,Math.min(1.5,Math.log(ziel)/Math.min(-.05,s/n))):1}

// ---- Zeichnung
export const STIFTE={blei:'Bleistift',bunt:'Buntstift',kohle:'Kohle'};
export const neueZeichnung=()=>({art:'blei',kraft:55,hell:0,rand2:7,auslauf:40,nur:true,name:'',rand:0,schief:0,grund:'holz',grundfarbe:'#8a2f2f',saat:1});
const blatt=(p,B,H)=>{const r=Math.min(B,H)*p.rand2/100;return {r,w:B+2*r,h:H+2*r}};
export function zeichnungmass(p,B,H){const b=blatt(p,B,H),[w,h]=huelle(b.w,b.h,p.schief),l=Math.min(B,H)*p.rand/100;return {W:w+2*l,H:h+2*l}}
export function zeichnung(foto,p,{leer,motiv}={}){
  const B=foto.width,H=foto.height,k=Math.min(B,H),b=blatt(p,B,H),M=zeichnungmass(p,B,H),solo=p.nur&&motiv,[q,x]=leinwand(b.w,b.h);x.fillStyle='#fff';x.fillRect(0,0,q.width,q.height);x.drawImage(solo?motiv:foto,b.r,b.r,B,H);
  const g=ausgleich(solo?motiv:foto,(solo?.56:.55)-(p.art==='bunt'?.11:0))*Math.pow(2,-p.hell/60);if(!solo&&b.r){x.globalCompositeOperation='source-over'} // der Papierrand bleibt weiß
  const E=rechne(q,{blei:0,bunt:1,kohle:2}[p.art]||0,{kraft:p.kraft/50,gamma:g,rand:solo?0:.008+p.auslauf/100*.17,weiss:b.r/Math.min(b.w,b.h),saat:p.saat});
  if(p.name){const y=E.getContext('2d');y.save();y.translate(b.w-b.r-k*.03,b.h-Math.max(b.r,k*.03)*.9);y.rotate(-.05);y.textAlign='right';y.textBaseline='alphabetic';passe(y,p.name,k*.06,B*.5,'400','"Bradley Hand", "Snell Roundhand", "Segoe Script", cursive');y.fillStyle='rgba(45,45,52,.85)';y.fillText(p.name,0,0);y.restore()}
  const [c,y]=leinwand(M.W,M.H);if(!p.rand&&!p.schief){y.drawImage(E,0,0,c.width,c.height);return c}grundieren(y,c,k,p,leer);lege(y,E,c.width/2,c.height/2,p.schief,k);return c;
}

// ---- Zeitung
export const neueZeitung=()=>({name:'Der Fotokurier',held:'',titel:'',unter:'',bildtext:'',text:'',kasten:'',datum:new Date().toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long',year:'numeric'}),farbig:false,alter:40,spuren:50,kaffee:true,pfoten:false,rand:5,schief:-1.5,grund:'holz',grundfarbe:'#8a2f2f',saat:1});
export const vorgabe=p=>{const h=p.held||'Unser Star';return {titel:`${h} ist in aller Munde!`,unter:'Ein Foto bewegt die Stadt. Augenzeugen berichten, Nachbarn staunen.',bildtext:`${h}, aufgenommen von unserem Fotografen. Foto: Fotowerkstatt`,kasten:'WETTER\nHeiter bis wolkig, am Nachmittag Aussicht auf Leckerli.\n\nKLEINANZEIGE\nTausche altes Stöckchen gegen neuen Ball. Zuschriften an die Redaktion.'}};
const artikel=h=>[`Es war ein ganz gewöhnlicher Tag, bis ${h} ins Bild kam. „Ich habe sofort gewusst, dass das etwas Besonderes wird“, sagt ein Anwohner, der zufällig vorbeiging und seinen Namen nicht nennen möchte.`,
  `Nach Angaben der Redaktion entstand die Aufnahme ohne jede Vorbereitung. ${h} blieb dabei vollkommen ruhig, blickte kurz in die Kamera und gab keinen weiteren Kommentar ab. Die Experten sind sich einig: So einen Blick kann man nicht üben.`,
  `In der Nachbarschaft ist die Freude groß. Der Bäcker an der Ecke plant bereits ein eigenes Gebäck, und im Rathaus wird über ein Denkmal beraten. Ob es groß genug ausfallen wird, ist allerdings noch offen.`,
  `Auf die Frage nach den nächsten Plänen hüllte sich ${h} in Schweigen. Aus gut unterrichteten Kreisen ist jedoch zu hören, dass zunächst ein ausgedehntes Nickerchen vorgesehen ist. Danach sei alles möglich.`,
  `Die Redaktion bleibt an der Sache dran. Wer Hinweise geben kann oder selbst ein schönes Bild besitzt, ist herzlich eingeladen, sich zu melden. Eine Fortsetzung folgt in der nächsten Ausgabe.`,
  `Fachleute weisen darauf hin, dass gute Bilder Zeit brauchen. Man müsse warten können, heißt es, und im richtigen Augenblick auf den Auslöser drücken. Genau das sei hier gelungen, und zwar auf ganzer Linie.`,
  `Auch aus den umliegenden Orten treffen inzwischen Glückwünsche ein. Eine Leserin schreibt, sie habe das Bild ausgeschnitten und an den Kühlschrank gehängt. Es mache ihr jeden Morgen gute Laune.`,
  `Zum Schluss noch ein Wort in eigener Sache: Der Verkauf dieser Ausgabe läuft besser als erwartet. Wir bitten um Verständnis, falls sie an einigen Kiosken bereits vergriffen ist.`];
const MELDUNGEN=[['Kater meldet sich zurück','Der seit Dienstag vermisste Kater Moritz saß die ganze Zeit im Wäschekorb. Die Besitzerin ist erleichtert, der Kater unbeeindruckt.'],['Radweg bleibt beliebt','An sonnigen Tagen wird es eng. Geklingelt wird freundlich, gegrüßt noch viel mehr.'],['Kuchenbasar ausverkauft','Nach nur zwanzig Minuten war der letzte Krümel weg. Im nächsten Jahr soll es doppelt so viel Streuselkuchen geben.'],['Ente überquert Straße','Der Verkehr stand für vier Minuten still. Niemand beschwerte sich.'],['Chor sucht Stimmen','Geprobt wird donnerstags. Wer nur unter der Dusche singt, ist ebenfalls willkommen.'],['Rätsel gelöst','Der einzelne Handschuh am Gartenzaun hat seinen Besitzer wiedergefunden.'],['Brunnen läuft wieder','Nach gründlicher Reinigung plätschert es auf dem Marktplatz wie früher. Gefunden wurden drei Mark und eine Brille.'],['Wette verloren','Ein Gärtner aus dem Ort hatte den größten Kürbis versprochen. Nun gibt es für alle Suppe.']];
const SCHRIFT='"Times New Roman", Times, Georgia, serif';
const seite=(B,H)=>{const v=B/H,breit=v>1.2,w=breit?B/.9:B/(v>.95?.66:.5);return {v,breit,w,h:w*1.42}};
export function zeitungmass(p,B,H){const s=seite(B,H),[w,h]=huelle(s.w,s.h,p.schief),l=s.w*p.rand/100;return {W:w+2*l,H:h+2*l}}
const zeilen=(x,t,b)=>{const aus=[];for(const a of String(t).split('\n')){let z='';for(const w of a.split(/\s+/)){const n=z?z+' '+w:w;if(z&&x.measureText(n).width>b){aus.push(z);z=w}else z=n}aus.push(z)}return aus};
export function zeitung(foto,p,{leer}={}){
  const B=foto.width,H=foto.height,{v,breit,w,h}=seite(B,H),M=zeitungmass(p,B,H),[E,x]=leinwand(w,h),e=w*.05,V=vorgabe(p),T=k=>p[k]||V[k],ink='#1c1916',al=p.alter/100;
  x.fillStyle='#ece5d3';x.fillRect(0,0,w,h);x.fillStyle=x.strokeStyle=ink;const linie=(y,d,a=e,b=w-e)=>{x.lineWidth=d;x.beginPath();x.moveTo(a,y);x.lineTo(b,y);x.stroke()};
  // Kopf
  let y=e*.9;x.textAlign='center';x.textBaseline='alphabetic';const kopf=passe(x,p.name||' ',w*.115,w*.86,'700','"Didot", "Bodoni 72", '+SCHRIFT);y+=kopf*.8;x.fillText(p.name||'',w/2,y);y+=w*.022;linie(y,w*.0035);y+=w*.021;x.font=`400 ${w*.0155}px ${SCHRIFT}`;x.textAlign='left';x.fillText(`Nr. ${p.saat}`,e,y);x.textAlign='center';x.fillText(p.datum||'',w/2,y);x.textAlign='right';x.fillText('Preis: 1 Lächeln',w-e,y);y+=w*.009;linie(y,w*.0012);
  // Schlagzeile, höchstens zwei Zeilen
  x.textAlign='center';let px=w*.096,z;const art='800';do{x.font=`${art} ${px}px ${SCHRIFT}`;z=zeilen(x,T('titel'),w-2*e);if(z.length<=2&&Math.max(...z.map(t=>x.measureText(t).width))<=w-2*e) break;px*=.94}while(px>w*.03);y+=px*.98;for(const t of z){x.fillText(t,w/2,y);y+=px*1.0}y-=px*.62;
  if(T('unter')){let q=w*.027,l;do{x.font=`italic 400 ${q}px ${SCHRIFT}`;l=zeilen(x,T('unter'),w*.84);if(l.length<3) break;q*=.94}while(q>w*.014);y+=q*.9;for(const t of l){x.fillText(t,w/2,y);y+=q*1.25}y-=q*.4}y+=w*.012;linie(y,w*.0012);y+=w*.018;
  // Bild und Spalten
  const n=4,luft=w*.018,sb=(w-2*e-(n-1)*luft)/n,sp=i=>e+i*(sb+luft),uber=breit?4:v>.95?3:2,bw=uber*sb+(uber-1)*luft,frei=h-e-y,bh=Math.min(bw/v,frei*(breit?.64:.74)),[q,r]=leinwand(bw,bh),m=Math.max(bw/B,bh/H);r.drawImage(foto,(bw-B*m)/2,(bh-H*m)*.4,B*m,H*m);
  x.drawImage(rechne(q,p.farbig?4:3,{gamma:ausgleich(q,.42),saat:p.saat}),e,y,bw,bh);x.lineWidth=w*.001;x.strokeRect(e,y,bw,bh);let by=y+bh+w*.019;x.textAlign='left';x.font=`italic 400 ${w*.0158}px ${SCHRIFT}`;for(const t of zeilen(x,T('bildtext'),bw).slice(0,2)){x.fillText(t,e,by);by+=w*.0195}by+=w*.004;
  const fl=[];for(let i=0;i<n;i++) fl.push({x:sp(i),y:i<uber?by:y,u:h-e});for(let i=1;i<n;i++){x.lineWidth=w*.0008;const a=i<uber?by:y;x.beginPath();x.moveTo(sp(i)-luft/2,a);x.lineTo(sp(i)-luft/2,h-e);x.stroke()}
  // Kasten unten in der letzten Spalte
  const fs=w*.0172,zh=fs*1.24;if(T('kasten')&&T('kasten')!=='-'){x.font=`400 ${fs*.96}px ${SCHRIFT}`;const inn=sb-luft*1.2,l=zeilen(x,T('kasten'),inn),hoch=Math.min(l.length*zh+luft*1.2,(h-e-fl[n-1].y)*.72),oben=h-e-hoch;x.strokeStyle=ink;x.lineWidth=w*.0016;x.strokeRect(fl[n-1].x,oben,sb,hoch);l.slice(0,Math.floor((hoch-luft)/zh)).forEach((t,i)=>{x.font=`${t&&t===t.toUpperCase()?700:400} ${fs*.96}px ${SCHRIFT}`;x.fillText(t,fl[n-1].x+luft*.6,oben+luft*.6+fs*.85+i*zh)});fl[n-1].u=oben-zh*.6}
  // Artikel im Blocksatz durch die Spalten laufen lassen
  const ab=p.text?String(p.text).split(/\n+/):artikel(p.held||'unser Star');let si=0,Y=fl[0].y+fs,erst=true;x.textAlign='left';
  const setze=(t,voll,ein)=>{const c=fl[si];x.font=`400 ${fs}px ${SCHRIFT}`;const wo=t.split(' '),b=wo.reduce((s,a)=>s+x.measureText(a).width,0),l=(sb-ein-b)/Math.max(1,wo.length-1),g=voll&&l<fs*2.1?l:fs*.27;let X=c.x+ein;for(const a of wo){x.fillText(a,X,Y);X+=x.measureText(a).width+g}};
  aussen:for(const a of ab){let rest=a.trim().split(/\s+/),start=true;if(!a.trim()) continue;
    let ini=0;if(erst){erst=false;const b=rest[0].match(/[A-Za-zÄÖÜäöü0-9]/)?.[0];if(b&&rest[0][0]===b){const g=zh*3.05;x.font=`700 ${g}px ${SCHRIFT}`;ini=x.measureText(b).width+fs*.25;x.fillText(b,fl[0].x,Y+zh*2-fs*.02);rest[0]=rest[0].slice(1)||rest.splice(0,1)&&rest[0]||''}}let nr=0;
    while(rest.length){if(Y>fl[si].u){si++;if(si>=n) break aussen;Y=fl[si].y+fs}const ein=ini&&nr<3?ini:start&&!ini?fs:0;x.font=`400 ${fs}px ${SCHRIFT}`;let t=rest[0],i=1;while(i<rest.length&&x.measureText(t+' '+rest[i]).width<=sb-ein){t+=' '+rest[i];i++}rest=rest.slice(i);setze(t,rest.length>0,ein);start=false;nr++;Y+=zh}}
  // Rest der Seite mit kurzen Meldungen füllen
  let mi=p.saat%MELDUNGEN.length;for(let v=0;v<40&&si<n;v++){const [kopf,text]=MELDUNGEN[(mi+v)%MELDUNGEN.length];x.font=`700 ${fs*1.12}px ${SCHRIFT}`;const kz=zeilen(x,kopf,sb);x.font=`400 ${fs}px ${SCHRIFT}`;const tz=zeilen(x,text,sb),brauch=(kz.length+tz.length+1.1)*zh;
    if(Y+brauch>fl[si].u+zh*.5){if(si+1>=n||fl[si+1].u-fl[si+1].y<brauch) break;si++;Y=fl[si].y+fs}else if(Y>fl[si].y+fs*1.5){x.lineWidth=w*.0008;x.beginPath();x.moveTo(fl[si].x+sb*.3,Y-fs*.35);x.lineTo(fl[si].x+sb*.7,Y-fs*.35);x.stroke();Y+=zh*.75}
    x.font=`700 ${fs*1.12}px ${SCHRIFT}`;for(const t of kz){x.fillText(t,fl[si].x,Y);Y+=zh*1.05}tz.forEach((t,i)=>{setze(t,i<tz.length-1,0);Y+=zh});Y+=zh*.35}
  // Alterung: vergilbt, Falz in der Mitte, abgegriffene Ränder
  if(al){x.globalCompositeOperation='multiply';x.fillStyle=`rgba(222,190,125,${al*.55})`;x.fillRect(0,0,w,h);const g=x.createRadialGradient(w/2,h/2,w*.45,w/2,h/2,w*.95);g.addColorStop(0,'rgba(150,105,45,0)');g.addColorStop(1,`rgba(150,105,45,${al*.55})`);x.fillStyle=g;x.fillRect(0,0,w,h);x.globalCompositeOperation='source-over'}
  const f=x.createLinearGradient(0,h*.5-w*.03,0,h*.5+w*.03);f.addColorStop(0,'rgba(0,0,0,0)');f.addColorStop(.47,'rgba(60,40,20,.20)');f.addColorStop(.52,'rgba(255,250,235,.35)');f.addColorStop(1,'rgba(255,250,235,0)');x.fillStyle=f;x.fillRect(0,h*.5-w*.03,w,w*.06);
  benutzt(x,w,h,(p.spuren??50)/100,folge(p.saat+2),{kaffee:p.kaffee??true,pfoten:p.pfoten});
  const [c,d]=leinwand(M.W,M.H);grundieren(d,c,w,p,leer);lege(d,E,c.width/2,c.height/2,p.schief,w*.5);return c;
}

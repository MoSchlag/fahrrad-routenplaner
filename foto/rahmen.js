// Ränder wie bei Papierfotos: weißer Rand, Alterung, gerissene Kanten, hochgebogene Ecken, Schatten auf einem Untergrund.
// settings.rahmen = {art,breite,alter,welle,schief,luft,ecken:[ol,or,ul,ur],grund,farbe,text,saat}. Längen in Prozent der kurzen Fotoseite.
export const RAHMEN={
  alt:['Altes Foto',{breite:6,alter:65,welle:45,schief:-1.5,luft:9,ecken:[10,45,0,30],grund:'holz'}],
  riss:['Gerissen',{breite:4,alter:50,welle:35,schief:1,luft:9,ecken:[0,25,20,0],grund:'papier'}],
  sofort:['Sofortbild',{breite:6,alter:15,welle:12,schief:-2,luft:10,ecken:[0,0,0,15],grund:'holz'}],
  glatt:['Weißer Rand',{breite:5,alter:0,welle:0,schief:0,luft:0,ecken:[0,0,0,0],grund:'farbe'}],
};
export const GRUND={holz:'Holztisch',papier:'Altes Papier',farbe:'Eine Farbe',leer:'Durchsichtig (nur PNG)'};
export const neuerRahmen=art=>({art,...structuredClone(RAHMEN[art][1]),farbe:'#ffffff',text:'',saat:1,nadel:'',nadelfarbe:'#d32f2f'});
// für ein eingefügtes Bild: ohne Untergrund, nur der Schatten fällt auf das Foto
export const bildRahmen=art=>({...neuerRahmen(art),grund:'leer',schief:0,luft:9});
export const NADELN={'':'Ohne Nadel',mitte:'Eine oben in der Mitte',zwei:'Zwei oben in den Ecken',vier:'Vier, in jeder Ecke'};
// Ort auf dem Abzug (Einheiten ab Mitte), mit angehobener Ecke und Schieflage
export function ecke(r,m,n,ein){const t=r.ecken[n]/100,e=t*(.13+.33*t)*.36+ein,x=(n%2?1:-1)*(m.dw/2-e*.7071),y=(n<2?-1:1)*(m.dh/2-e*.7071);return drehe(r,x,y)}
const drehe=(r,x,y)=>{const a=r.schief*Math.PI/180;return [x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]};
function nadeln(y,r,m,k,W,H){
  const gr=.021,rand=Math.max(.028,Math.min(m.b*.5,.045)),orte=r.nadel==='mitte'?[drehe(r,0,-m.dh/2+rand)]:(r.nadel==='zwei'?[0,1]:[0,1,2,3]).map(n=>ecke(r,m,n,rand*1.5));
  for(const [a,b] of orte){const X=W/2+a*k,Y=H/2+b*k,R=gr*k,kreis=(x,z,q,f)=>{y.beginPath();y.arc(x,z,q,0,7);y.fillStyle=f;y.fill()};
    const s=y.createRadialGradient(X+R*.75,Y+R*.95,0,X+R*.75,Y+R*.95,R*1.5);s.addColorStop(0,'rgba(0,0,0,.55)');s.addColorStop(.5,'rgba(0,0,0,.35)');s.addColorStop(1,'rgba(0,0,0,0)');kreis(X+R*.75,Y+R*.95,R*1.5,s);
    const ton=(f,t)=>{const c=farbe(r.nadelfarbe||'#d32f2f').map(v=>Math.round(255*(t>0?v+(1-v)*t:v*(1+t))));return `rgb(${c})`},g=(x,z,q,A,B)=>{const v=y.createRadialGradient(x-q*.4,z-q*.45,q*.05,x,z,q*1.05);v.addColorStop(0,ton(0,A));v.addColorStop(.55,ton(0,0));v.addColorStop(1,ton(0,B));return v};
    kreis(X,Y,R,g(X,Y,R,.25,-.5));kreis(X-R*.1,Y-R*.14,R*.62,g(X-R*.1,Y-R*.14,R*.62,.55,-.3));kreis(X-R*.32,Y-R*.4,R*.15,'rgba(255,255,255,.85)')}
}
// Abzug und Gesamtbild in Einheiten der kurzen Fotoseite
export function mass(r,B,H){
  const k=Math.min(B,H),b=r.breite/100,w=B/k,h=H/k,u=r.art==='sofort'?Math.max(b*3.4,.06):r.text?Math.max(b,.11):b,dw=w+2*b,dh=h+b+u,a=Math.abs(r.schief)*Math.PI/180,l=r.luft/100+(r.welle||Math.max(...r.ecken)?.015:0);
  return {k,b,u,w,h,dw,dh,W:dw*Math.cos(a)+dh*Math.sin(a)+2*l,H:dh*Math.cos(a)+dw*Math.sin(a)+2*l};
}
// um wie viel das fertige Bild größer ist als das Foto
export const faktor=(r,B,H)=>{const m=mass(r,B,H);return Math.max(m.W,m.H)*m.k/Math.max(B,H)};

const VS=`#version 300 es
in vec2 p;out vec2 v;void main(){v=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0,1);}`;
const FS=`#version 300 es
precision highp float;in vec2 v;out vec4 o;
uniform sampler2D uDruck;uniform vec2 uAbzug,uGanz;uniform vec4 uTeil,uEcken;uniform float uAlter,uWelle,uSchief,uSaat,uPx;uniform int uArt,uGrund;uniform bool uNur;uniform vec3 uFarbe;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21)+uSaat*.137);p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n2(p);p=p*2.03+17.1;a*=.5;}return s;}
// Höhe der Oberfläche und Versatz nach innen an hochgebogenen Ecken
vec3 biege(vec2 p){vec3 r=vec3(0);vec2 h=uAbzug*.5;
 for(int i=0;i<4;i++){float e=uEcken[i];if(e<=0.)continue;vec2 c=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.);float R=.13+.33*e,d=dot(c*h-p,c)*.7071,t=clamp(1.-d/R,0.,1.);r.z+=e*R*.95*t*t;r.xy-=c*.7071*e*R*.36*t*t;}
 float w=uWelle;r.z+=w*.05*(n2(p*1.6+3.)-.5);r.xy+=w*.016*(vec2(n2(p*1.9+9.),n2(p*1.9+31.))-.5);return r;}
vec2 zurueck(vec2 q){vec2 p=q;for(int i=0;i<14;i++)p=q-biege(p).xy;return p;}
float kante(vec2 p){ // Abstand zum Papierrand, innen negativ
 vec2 h=uAbzug*.5,a=abs(p);float s=a.x-h.x>a.y-h.y?p.y+sign(p.x)*7.:p.x+sign(p.y)*13.,z=0.;
 if(uArt==1)z=.0055*abs(sin(s*62.))+.006*(fbm(vec2(s*9.,2.))-.5);if(uArt==2)z=.05*fbm(vec2(s*5.,4.))+.014*fbm(vec2(s*42.,8.))-.004;
 float r=uArt==2?.004:.006+uAlter*.022*n2(sign(p)*5.+2.);vec2 d=a-h+r;float b=length(max(d,0.))+min(max(d.x,d.y),0.)-r;
 float ecke=smoothstep(.16,0.,length(a-h));return b+z+uAlter*ecke*.02*fbm(p*30.);}
vec4 grund(vec2 q){
 if(uGrund==3)return vec4(0);if(uGrund==0)return vec4(uFarbe,1);
 if(uGrund==1){float y=q.y*3.1+uSaat*.31+40.,b=floor(y),f=fract(y);vec2 g=vec2(q.x*1.3+b*7.3,q.y*26.+b*3.);float m=fbm(g+vec2(0,fbm(vec2(q.x*2.,b))*3.)),l=fbm(vec2(q.x*5.,q.y*160.));
  vec3 c=mix(vec3(.24,.145,.085),vec3(.47,.31,.19),m)*(.86+.28*l)*(.84+.3*hash(vec2(b,3.)));c*=smoothstep(0.,.022,f)*smoothstep(1.,.985,f)*.75+.25;return vec4(c,1);}
 float m=fbm(q*3.),l=fbm(q*70.);return vec4(mix(vec3(.80,.71,.55),vec3(.91,.85,.72),m)*(.93+.12*l),1);}
void main(){
 vec2 q=(uTeil.xy+v*uTeil.zw-.5)*uGanz;if(uNur){o=grund(q);return;}float C=cos(uSchief),S=sin(uSchief);vec2 qd=vec2(C*q.x+S*q.y,-S*q.x+C*q.y);
 vec2 p=zurueck(qd);float d=kante(p),px=1./uPx;vec3 g=biege(p);vec4 bg=grund(q);const vec2 L=vec2(-.6,-.8);
 // Schatten: Licht von links oben, je höher das Papier, desto weiter und weicher
 float hoch=max(0.,g.z);vec2 ps=zurueck(qd+L*(.010+hoch*.55));float hs=max(0.,biege(ps).z),weich=.012+hs*.35,sch=(1.-smoothstep(-weich,weich,kante(ps)))*.55/(1.+hs*3.);
 float fl=kante(qd),unten=(1.-smoothstep(-.05,.012,fl))*.45;float dunkel=max(sch,unten);
 if(uGrund==3)bg=vec4(0,0,0,dunkel*.75);else bg.rgb*=1.-dunkel;
 float deck=1.-smoothstep(-px,px,d);if(deck<=0.){o=bg;return;}
 vec2 uv=p/uAbzug+.5;vec3 c=texture(uDruck,clamp(uv,.0005,.9995)).rgb;vec3 papier=vec3(.965,.95,.915);
 if(uArt==2){float f=.008+.014*fbm(p*24.);c=mix(c,papier*(.93+.12*fbm(p*90.)),smoothstep(-f-.005,-f+.003,d));}
 float A=uAlter;
 if(A>0.){
  c=mix(c,vec3(.52,.46,.37),A*.12);c*=mix(vec3(1),vec3(1.0,.925,.755),A*.85);
  float m=smoothstep(.52,.78,fbm(p*2.6+5.));c*=1.-A*m*vec3(.10,.17,.27);float rand=smoothstep(-.16,0.,d);c*=1.-A*rand*vec3(.08,.13,.21)*(.5+fbm(p*6.));
  float fl2=smoothstep(.80,.93,n2(p*95.))*smoothstep(.5,.75,n2(p*6.+3.));c=mix(c,c*vec3(.72,.6,.44),fl2*A*.55);
  float ab=smoothstep(-.028*A-.002,0.,d+.022*(fbm(p*34.)-.5));c=mix(c,papier,ab*A*.85);
  for(int i=0;i<5;i++){float k=float(i),w=hash(vec2(k,1.))*6.28;vec2 r=vec2(cos(w),sin(w)),m0=(vec2(hash(vec2(k,2.)),hash(vec2(k,3.)))-.5)*uAbzug;float l=dot(p-m0,r),t=dot(p-m0,vec2(-r.y,r.x))+.006*(n2(p*14.)-.5),len=.08+.22*hash(vec2(k,4.));float z=smoothstep(.0011+px*.6,.0004,abs(t))*smoothstep(len,len*.6,abs(l))*step(.35,n2(vec2(l*60.,k)));c=mix(c,papier,z*A*.6);}
 }
 // Knick dort, wo eine Ecke hochgebogen ist
 for(int i=0;i<4;i++){float e=uEcken[i];if(e<.15)continue;vec2 s=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.);float R=.13+.33*e,f=dot(s*uAbzug*.5-p,s)*.7071-R*.62+.012*(n2(p*9.)-.5);float z=smoothstep(.0022+px,.0003,abs(f))*smoothstep(.25,.6,fbm(p*26.));c=mix(c,papier,z*(.2+.6*A)*smoothstep(.15,.6,e));}
 // Licht auf der gewölbten Fläche
 float s0=.004;vec2 gr=vec2(biege(p+vec2(s0,0)).z-biege(p-vec2(s0,0)).z,biege(p+vec2(0,s0)).z-biege(p-vec2(0,s0)).z)/(2.*s0);float li=dot(gr,L);
 c*=clamp(1.-li*.42,.45,1.28);c+=.10*pow(clamp(1.-abs(li+.55)*2.6,0.,1.),2.)*min(1.,length(gr)*1.5);
 c*=.985+.03*fbm(p*120.);if(uArt==0&&uAlter==0.&&uWelle==0.)c/=.985+.03*fbm(p*120.);
 c=clamp(c,0.,1.);float a=mix(bg.a,1.,deck);o=vec4(mix(bg.rgb*bg.a,c,deck)/max(a,1e-4),a);
}`;

class Werk{
  constructor(){this.c=document.createElement('canvas');const g=this.g=this.c.getContext('webgl2',{alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:true});if(!g) throw new Error('Dieses Gerät bietet kein WebGL 2.');
    const p=this.p=g.createProgram();for(const [t,s] of [[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,FS]]){const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)||'Rahmen');g.attachShader(p,x)}
    g.bindAttribLocation(p,0,'p');g.linkProgram(p);g.useProgram(p);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
    this.max=Math.min(8192,g.getParameter(g.MAX_TEXTURE_SIZE));}
}
let werk;
const farbe=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
// nur den Untergrund malen; k: Bildpunkte je Einheit, r: {grund,farbe,saat}
export function untergrund(x,W,H,k,r){
  if(r.grund==='farbe'||r.grund==='leer'){x.fillStyle=r.grund==='leer'?'#ffffff':r.farbe;x.fillRect(0,0,W,H);return}
  if(werk?.g.isContextLost()) werk=null;werk??=new Werk();const {g,p,c}=werk,u=n=>g.getUniformLocation(p,n);g.uniform1i(u('uNur'),1);g.uniform2f(u('uGanz'),W/k,H/k);g.uniform1f(u('uSaat'),r.saat||1);g.uniform1i(u('uGrund'),r.grund==='holz'?1:2);
  const K=2048;for(let b=0;b<H;b+=K)for(let a=0;a<W;a+=K){const w=Math.min(K,W-a),h=Math.min(K,H-b);if(c.width!==w||c.height!==h){c.width=w;c.height=h}g.viewport(0,0,w,h);g.uniform4f(u('uTeil'),a/W,b/H,w/W,h/H);g.drawArrays(g.TRIANGLE_STRIP,0,4);x.drawImage(c,a,b)}
}
// foto: Canvas mit dem fertigen Foto. Ergebnis: neues Canvas mit Rand und Untergrund. leer: Durchsichtigkeit behalten
export function rahme(foto,r,{leer}={}){
  if(werk?.g.isContextLost()) werk=null;werk??=new Werk();const {g,p,c}=werk,m=mass(r,foto.width,foto.height);
  const z=Math.min(1,werk.max/(Math.max(m.W,m.H,m.dw,m.dh)*m.k)),k=m.k*z,D=document.createElement('canvas');D.width=Math.max(2,Math.round(m.dw*k));D.height=Math.max(2,Math.round(m.dh*k));
  const x=D.getContext('2d');x.imageSmoothingQuality='high';x.fillStyle=r.art==='glatt'&&!r.alter?'#ffffff':'#f7f3ea';x.fillRect(0,0,D.width,D.height);x.drawImage(foto,m.b*k,m.b*k,m.w*k,m.h*k);
  if(r.text){const hb=m.u*k;let gr=hb*.5;const F=()=>x.font=`${gr}px "Bradley Hand", "Noteworthy", "Segoe Print", "Comic Sans MS", cursive`;F();const b=x.measureText(r.text).width,pl=D.width*.9;if(b>pl){gr*=pl/b;F()}x.fillStyle='#35302b';x.textAlign='center';x.textBaseline='middle';x.fillText(r.text,D.width/2,D.height-hb*.5)}
  const u=n=>g.getUniformLocation(p,n),t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,D);for(const [a,b] of [[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]]) g.texParameteri(g.TEXTURE_2D,a,b);D.width=D.height=1;
  const W=Math.max(2,Math.round(m.W*k)),H=Math.max(2,Math.round(m.H*k)),aus=document.createElement('canvas');aus.width=W;aus.height=H;const y=aus.getContext('2d');if(!y) throw new Error('zu groß für dieses Gerät, bitte kleinere Größe wählen');
  g.uniform2f(u('uAbzug'),m.dw,m.dh);g.uniform2f(u('uGanz'),m.W,m.H);g.uniform4fv(u('uEcken'),r.ecken.map(e=>e/100));g.uniform1f(u('uAlter'),r.alter/100);g.uniform1f(u('uWelle'),r.welle/100);g.uniform1f(u('uSchief'),r.schief*Math.PI/180);g.uniform1f(u('uSaat'),r.saat||1);g.uniform1f(u('uPx'),k);
  g.uniform1i(u('uArt'),{glatt:0,alt:1,riss:2,sofort:3}[r.art]||0);g.uniform1i(u('uGrund'),{farbe:0,holz:1,papier:2,leer:leer?3:0}[r.grund]??0);g.uniform3fv(u('uFarbe'),r.grund==='leer'?[1,1,1]:farbe(r.farbe||'#ffffff'));
  g.uniform1i(u('uNur'),0);const K=2048;for(let b=0;b<H;b+=K)for(let a=0;a<W;a+=K){const w=Math.min(K,W-a),h=Math.min(K,H-b);if(c.width!==w||c.height!==h){c.width=w;c.height=h}g.viewport(0,0,w,h);g.uniform4f(u('uTeil'),a/W,b/H,w/W,h/H);g.drawArrays(g.TRIANGLE_STRIP,0,4);y.drawImage(c,a,b)}
  g.deleteTexture(t);if(r.nadel) nadeln(y,r,m,k,W,H);return aus;
}

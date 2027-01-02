// Filter für Ebenen: weich, scharf, Bewegung, Mosaik, Rauschen. e.filter, Längen als Anteil der Bildbreite.
export const FILTER={weich:['Weichzeichnen',0,8,.02],scharf:['Scharfzeichnen',0,300,1],laenge:['Bewegungsunschärfe',0,15,.05],mosaik:['Mosaik',0,15,.05],rausch:['Rauschen',0,100,1],kasten:['Gleichmäßig weich',0,8,.02],dreh:['Drehunschärfe',0,60,.5],hochpass:['Hochpass',0,5,.01],praeg:['Prägung',0,2,.01]};
const REIHE=['tonwert','kurven','farbton','balance','sw','weich','kasten','laenge','dreh','mosaik','scharf','hochpass','praeg','rausch'];
export const istUnscharf=f=>!!f&&['weich','kasten','laenge','dreh'].some(k=>f[k]>0);
// Farbkorrekturen als Filter: kurven, tonwert {rgb,r,g,b: [Schwarz, Gamma, Weiß, Ausgabe dunkel, Ausgabe hell]}, farbton {h,s,l,farb},
// balance {s,m,h: [Cyan–Rot, Magenta–Grün, Gelb–Blau] für Tiefen, Mitten, Lichter, l: Helligkeit erhalten}, sw {w: [Rot, Gelb, Grün, Cyan, Blau, Magenta], ton}
export const FARBFILTER=['tonwert','kurven','farbton','balance','sw'],neueBalance=()=>({s:[0,0,0],m:[0,0,0],h:[0,0,0],l:true}),neuesSW=()=>({w:[40,60,40,60,20,80]}),neuerTonwert=()=>Object.fromEntries(['rgb','r','g','b'].map(k=>[k,[0,1,255,0,255]]));
const an=(f,k)=>FARBFILTER.includes(k)?!!f[k]:f[k]>0;
export const filterDa=e=>!!e.filter&&REIHE.some(k=>an(e.filter,k)); // auch wenn er ausgeschaltet ist
export const hatFilter=e=>!!e.filter&&!e.filter.aus&&REIHE.some(k=>an(e.filter,k));
export const filterRand=e=>hatFilter(e)?(e.filter.weich||0)*2.6+(e.filter.laenge||0)/2+(e.filter.mosaik||0)+(e.filter.kasten||0)*1.1+(e.filter.dreh>0?.25:0):0;
const VS=`#version 300 es
in vec2 p;out vec2 v;void main(){v=p;gl_Position=vec4(p*2.-1.,0,1);}`,FS=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D t,u;uniform int art;uniform vec2 px,r,ort;uniform float s,w;uniform vec4 Q[8];
float rampe(float x,vec4 q){return (x<q.x?0.:x<q.y?(x-q.x)/(q.y-q.x):1.)*(x>q.w?0.:x>q.z?(q.w-x)/(q.w-q.z):1.);}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
// Farbe auf eine bestimmte Helligkeit bringen, ohne aus dem Farbraum zu laufen
vec3 aufhell(vec3 c,float l){const vec3 g=vec3(.3,.59,.11);c+=l-dot(c,g);float m=dot(c,g),a=min(c.r,min(c.g,c.b)),b=max(c.r,max(c.g,c.b));if(a<0.)c=m+(c-m)*m/max(m-a,1e-5);if(b>1.)c=m+(c-m)*(1.-m)/max(b-m,1e-5);return c;}
float norm(vec2 z){return sqrt(-2.*log(max(1e-5,hash(z+.5))))*cos(6.2832*hash(z+17.3));}
void main(){vec4 c=texture(t,v);
 if(art==0){float g=1.;int n=int(min(48.,ceil(s*2.6)));for(int i=1;i<=n;i++){float k=exp(-float(i*i)/(2.*s*s));c+=(texture(t,v+r*px*float(i))+texture(t,v-r*px*float(i)))*k;g+=2.*k;}o=c/g;}
 else if(art==1){vec4 q=vec4(0);for(int i=0;i<48;i++)q+=texture(t,v+r*px*(float(i)/47.-.5));o=q/48.;}
 else if(art==2){vec4 b=texture(u,v);vec3 k=c.a>0.?c.rgb/c.a:vec3(0),l=b.a>0.?b.rgb/b.a:k;vec3 d=k-l;d*=step(s-1.,abs(d)*255.+.001);o=vec4(clamp(k+d*w,0.,1.)*c.a,c.a);}
 else if(art==3){vec2 z=(floor((v/px+ort)/s)+.5)*s-ort;vec4 q=vec4(0);for(int j=0;j<4;j++)for(int i=0;i<4;i++)q+=texture(t,clamp((z+(vec2(i,j)/3.-.5)*s*.8)*px,px*.5,1.-px*.5));o=q/16.;}
 else if(art==4||art==6){vec2 z=floor((v/px+ort)/s);vec3 n=vec3(norm(z));if(art==6)n=vec3(n.r,norm(z+71.7),norm(z+143.1));o=vec4(clamp(c.rgb+n*w*c.a,vec3(0),vec3(c.a)),c.a);}
 else if(art==7){int n=int(s);vec4 q=c;for(int i=1;i<=n;i++)q+=texture(t,v+r*px*float(i))+texture(t,v-r*px*float(i));o=q/float(2*n+1);}
 else if(art==8){vec4 q=vec4(0);float g=0.;vec2 p=v/px-ort;for(int i=0;i<96;i++){float a=(float(i)/95.-.5)*s,C=cos(a),S=sin(a);vec2 z=(ort+vec2(C*p.x-S*p.y,S*p.x+C*p.y))*px;if(z==clamp(z,0.,1.)){q+=texture(t,z);g+=1.;}}o=g>0.?q/g:c;}
 else if(art==9){vec3 k=c.a>0.?c.rgb/c.a:vec3(0);o=vec4(clamp(k-texture(u,v).rgb+.502,0.,1.)*c.a,c.a);}
 else if(art==10){vec4 a=texture(t,v+r*px),b=texture(t,v-r*px);vec3 d=(a.a>0.?a.rgb/a.a:vec3(0))-(b.a>0.?b.rgb/b.a:vec3(0));o=vec4(clamp(d*w+.502,0.,1.)*c.a,c.a);}
 else if(art==11){vec3 k=c.a>0.?c.rgb/c.a:vec3(0);for(int i=0;i<3;i++){vec4 q=Q[i+1];k[i]=mix(q.z,q.w,pow(clamp((k[i]-q.x)/max(q.y-q.x,1./255.),0.,1.),1./Q[4][i+1]));}
  k=mix(vec3(Q[0].z),vec3(Q[0].w),pow(clamp((k-Q[0].x)/max(Q[0].y-Q[0].x,1./255.),0.,1.),vec3(1./Q[4].x)));o=vec4(clamp(k,0.,1.)*c.a,c.a);}
 else if(art==12){vec3 k=c.a>0.?c.rgb/c.a:vec3(0);float a=max(k.r,max(k.g,k.b)),b=min(k.r,min(k.g,k.b)),l=(a+b)*.5,d=a-b,h=0.;if(d>1e-5){if(a==k.r)h=mod((k.g-k.b)/d,6.);else if(a==k.g)h=(k.b-k.r)/d+2.;else h=(k.r-k.g)/d+4.;}float s=d>1e-5?d/(1.-abs(2.*l-1.)+1e-5):0.;
  if(Q[0].w>.5){h=Q[0].x/60.;s=Q[0].y;l=dot(k,vec3(.3,.59,.11));}else h+=Q[0].x/60.;
  vec3 n=l+min(s,1.)*(clamp(abs(mod(h+vec3(0,4,2),6.)-3.)-1.,0.,1.)-.5)*(1.-abs(2.*l-1.));
  if(Q[0].w<.5){float S=Q[0].y;if(S<0.)n=l+(n-l)*(1.+S);else if(S>0.&&s>0.){float t=S+s>=1.?s:1.-S;n+=(n-l)*(1./max(t,1e-3)-1.);}}
  n=clamp(n,0.,1.);n=Q[0].z<0.?n*(1.+Q[0].z):n+(1.-n)*Q[0].z;o=vec4(clamp(n,0.,1.)*c.a,c.a);}
 else if(art==13){vec3 k=c.a>0.?c.rgb/c.a:vec3(0),n=k+.3*(Q[0].xyz*(1.-k)*(1.-k)*min(vec3(1),k*6.)+Q[1].xyz*2.*k*(1.-k)+Q[2].xyz*k*k*min(vec3(1),(1.-k)*6.));n=clamp(n,0.,1.);if(Q[0].w>.5)n=aufhell(n,dot(k,vec3(.3,.59,.11)));o=vec4(clamp(n,0.,1.)*c.a,c.a);}
 else if(art==14){vec3 k=c.a>0.?c.rgb/c.a:vec3(0);float a=max(k.r,max(k.g,k.b)),b=min(k.r,min(k.g,k.b)),m=k.r+k.g+k.b-a-b,e,z;e=a==k.r?Q[0].x:a==k.g?Q[0].z:Q[1].x;z=b==k.b?Q[0].y:b==k.r?Q[0].w:Q[1].y;
  float g=clamp(b+(m-b)*z+(a-m)*e,0.,1.);o=vec4((Q[2].w>.5?clamp(aufhell(Q[2].xyz,g),0.,1.):vec3(g))*c.a,c.a);}
 else if(art>=19){vec4 b=texture(u,v);c*=w;vec3 S=c.a>0.?c.rgb/c.a:vec3(0),D=b.a>0.?b.rgb/b.a:vec3(0),m=S;
  if(s>1.5){vec3 g=vec3(.3,.59,.11);vec3 x=S*255.,y=D*255.;float k=rampe(dot(x,g),Q[0])*rampe(x.r,Q[2])*rampe(x.g,Q[4])*rampe(x.b,Q[6]);if(b.a>0.)k*=mix(1.,rampe(dot(y,g),Q[1])*rampe(y.r,Q[3])*rampe(y.g,Q[5])*rampe(y.b,Q[7]),b.a);c*=k;}
  if(art==19){o=c;return;}
  if(art==20)m=max(D+S-1.,0.);else if(art==21)m=clamp(D+2.*S-1.,0.,1.);else if(art==22)m=mix(1.-min(vec3(1),(1.-D)/max(2.*S,1e-4)),min(vec3(1),D/max(2.-2.*S,1e-4)),step(.5,S));
  else if(art==23)m=mix(min(D,2.*S),max(D,2.*S-1.),step(.5,S));else if(art==24)m=step(.999,D+S);else if(art==25)m=dot(S,vec3(.3,.59,.11))<dot(D,vec3(.3,.59,.11))?S:D;else if(art==26)m=dot(S,vec3(.3,.59,.11))>dot(D,vec3(.3,.59,.11))?S:D;else if(art==27)m=max(D-S,0.);else m=min(vec3(1),D/max(S,1e-4));
  o=vec4(c.rgb*(1.-b.a)+c.a*b.a*m+b.rgb*(1.-c.a),c.a+b.a*(1.-c.a));}
 else{vec4 b=texture(u,v);float a=b.a;o=c.a>0.?vec4(c.rgb/c.a*a,a):vec4(0);}}`; // 5: Farbe aus t, Deckung aus u
let G;
function bau(){
  const c=document.createElement('canvas'),g=c.getContext('webgl2',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});if(!g) throw new Error('Dieses Gerät bietet kein WebGL 2.');const p=g.createProgram();
  for(const [a,s] of [[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,FS]]){const x=g.createShader(a);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS)&&!g.isContextLost()) throw new Error(g.getShaderInfoLog(x));g.attachShader(p,x)}
  g.bindAttribLocation(p,0,'p');g.linkProgram(p);g.useProgram(p);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);const ort={};
  g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true);return {c,g,u:n=>ort[n]??=g.getUniformLocation(p,n),T:[],F:[]};
}
const leinen=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,w);c.height=Math.max(1,h);return c};
function textur(i,q,w,h){const {g,T}=G;g.activeTexture(g.TEXTURE0+(i===3?1:0));if(!T[i]){T[i]=g.createTexture();g.bindTexture(g.TEXTURE_2D,T[i]);for(const [k,v] of [[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]]) g.texParameteri(g.TEXTURE_2D,k,v)}g.bindTexture(g.TEXTURE_2D,T[i]);q?g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,q):g.texImage2D(g.TEXTURE_2D,0,g.RGBA,w,h,0,g.RGBA,g.UNSIGNED_BYTE,null)}
// einen Rechengang in Kacheln mit Überstand ausführen; zwei: zweites Bild gleicher Größe
function gang(q,schritte,rand,zwei,K=2048){
  if(!G||G.g.isContextLost()) G=bau();const {c,g,u}=G,Z=leinen(q.width,q.height),z=Z.getContext('2d');
  for(let y=0;y<q.height;y+=K)for(let x=0;x<q.width;x+=K){const l=Math.max(0,x-rand),o=Math.max(0,y-rand),w=Math.min(q.width,x+K+rand)-l,h=Math.min(q.height,y+K+rand)-o,t=leinen(w,h);t.getContext('2d').drawImage(q,-l,-o);if(c.width!==w||c.height!==h){c.width=w;c.height=h}g.viewport(0,0,w,h);
    textur(0,t);if(zwei){const b=leinen(w,h);b.getContext('2d').drawImage(zwei,-l,-o);textur(3,b);g.uniform1i(u('u'),1);b.width=1}g.uniform1i(u('t'),0);
    schritte.forEach((s,i)=>{const letzt=i===schritte.length-1;if(letzt) g.bindFramebuffer(g.FRAMEBUFFER,null);else{const n=1+i%2;textur(n,null,w,h);G.F[n]??=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,G.F[n]);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,G.T[n],0)}
      g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,G.T[i?1+(i-1)%2:0]);g.uniform1i(u('art'),s.art);g.uniform2f(u('px'),1/w,1/h);g.uniform2f(u('r'),...(s.r||[0,0]));g.uniform2f(u('ort'),l+(s.ort?.[0]||0),-(o+h)+(s.ort?.[1]||0));g.uniform1f(u('s'),s.s||1);g.uniform1f(u('w'),s.w||0);if(s.q) g.uniform4fv(u('Q'),s.q);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.drawArrays(g.TRIANGLE_STRIP,0,4)});
    const k=Math.min(K,q.width-x),m=Math.min(K,q.height-y);z.drawImage(c,x-l,y-o,k,m,x,y,k,m);t.width=1}
  return Z;
}
// Mischmodi aus Photoshop, die die Zeichenfläche des Browsers nicht kennt
const MISCHART={'linear-burn':20,'linear-light':21,'vivid-light':22,'pin-light':23,'hard-mix':24,'darker-color':25,'lighter-color':26,subtract:27,divide:28};
export const istMehr=m=>m in MISCHART;
export const mische=(unten,oben,deck,m)=>gang(oben,[{art:MISCHART[m],w:deck}],0,unten);
// „Mischen, wenn“: blendet oben je nach Helligkeit der Ebene und des Hintergrunds aus. wenn: 8×4 Werte 0..255 (Grau, R, G, B; je Ebene, Hintergrund)
export const ausblenden=(unten,oben,wenn)=>gang(oben,[{art:19,w:1,s:3,q:wenn}],0,unten);
const gauss=s=>[{art:0,r:[1,0],s},{art:0,r:[0,1],s}];
function verkleinert(q,z){if(z>=1) return q;const c=leinen(Math.round(q.width*z),Math.round(q.height*z)),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(q,0,0,c.width,c.height);return c}
function gross(q,w,h){if(q.width===w&&q.height===h) return q;const c=leinen(w,h),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(q,0,0,w,h);return c}
const weich=(q,s)=>{if(s<.25) return q;const z=Math.min(1,9/s);return gross(gang(verkleinert(q,z),gauss(s*z),Math.ceil(s*z*2.6)+2),q.width,q.height)};
const zug=(q,l,a)=>{const z=Math.min(1,90/l);return gross(gang(verkleinert(q,z),[{art:1,r:[Math.cos(a)*l*z,Math.sin(a)*l*z]}],Math.ceil(l*z/2)+2),q.width,q.height)};
// q: Leinwand. voll: Einstellungsebene, der Umriss bleibt wie er ist. ohne: Motiv, das nicht in die Unschärfe laufen soll. ort: Ursprung des Fotos auf q
export const schaerfeR=(f,B)=>f.radius>0?f.radius*B:Math.max(.6,B/2400);
export const RAUSCHEN=.245; // Streuung bei voller Stärke, als Anteil des Tonumfangs
// q: Leinwand. voll: Einstellungsebene, der Umriss bleibt wie er ist. ohne: Motiv, das nicht in die Unschärfe laufen soll. ort: Ursprung des Fotos auf q
// f.folge: andere Reihenfolge, zum Beispiel aus Photoshop. Radien, Winkel und Rauschen sind an Photoshops eigenen Ergebnissen geeicht
export function filtere(q,f,B,{voll=false,ohne=null,ort=[0,0],H=q.height,maske=null,faerbe=null}={}){
  let c=q,frei=ohne;const o=[-ort[0],ort[1]],tu={
    unscharf(r){if(frei){const t=leinen(q.width,q.height),x=t.getContext('2d');x.drawImage(c,0,0);x.globalCompositeOperation='destination-out';x.drawImage(frei,0,0);c=t;frei=null}c=r();if(voll) c=gang(c,[{art:5}],1,q)},
    weich(){tu.unscharf(()=>weich(c,f.weich*B))},laenge(){tu.unscharf(()=>zug(c,Math.max(1,f.laenge*B),(f.winkel||0)*Math.PI/180))},
    kasten(){tu.unscharf(()=>{const n=f.kasten*B,z=Math.min(1,48/n),m=Math.max(1,Math.round(n*z));return gross(gang(verkleinert(c,z),[{art:7,r:[1,0],s:m},{art:7,r:[0,1],s:m}],m+2),q.width,q.height)})},
    dreh(){tu.unscharf(()=>{const z=Math.min(1,4096/Math.max(c.width,c.height)),k=verkleinert(c,z),F=k.height/c.height;return gross(gang(k,[{art:8,s:f.dreh*Math.PI/180,ort:[(ort[0]+B/2)*F,k.height*2-(ort[1]+H/2)*F]}],0,null,4096),q.width,q.height)})},
    hochpass(){c=gang(c,[{art:9}],1,weich(c,Math.max(.3,f.hochpass*B)))},praeg(){const d=f.praeg*B/2,a=(f.praegwinkel??135)*Math.PI/180;c=gang(c,[{art:10,r:[Math.cos(a)*d,Math.sin(a)*d],w:(f.praegkraft??100)/100}],Math.ceil(d)+2)},
    tonwert(){const T=f.tonwert,L=['rgb','r','g','b'].map(k=>T[k]);c=gang(c,[{art:11,q:[...L.flatMap(t=>[t[0]/255,t[2]/255,t[3]/255,t[4]/255]),...L.map(t=>Math.max(.05,t[1])),...Array(12).fill(0)]}],0)},
    farbton(){const t=f.farbton;c=gang(c,[{art:12,q:[t.h||0,(t.s||0)/100,(t.l||0)/100,t.farb?1:0,...Array(28).fill(0)]}],0)},
    balance(){const t=f.balance,v=a=>a.map(x=>x/100);c=gang(c,[{art:13,q:[...v(t.s),t.l?1:0,...v(t.m),0,...v(t.h),...Array(21).fill(0)]}],0)},
    sw(){const t=f.sw,w=t.w.map(x=>x/100),T=t.ton?[1,3,5].map(i=>parseInt(t.ton.slice(i,i+2),16)/255):[0,0,0];c=gang(c,[{art:14,q:[...w.slice(0,4),w[4],w[5],0,0,...T,t.ton?1:0,...Array(20).fill(0)]}],0)},
    kurven(){if(faerbe){const z=leinen(q.width,q.height);faerbe(c,z,{kurven:f.kurven});c=z}},
    mosaik(){c=gang(c,[{art:3,s:Math.max(1,f.mosaik*B),ort:o}],Math.ceil(f.mosaik*B)+2)},scharf(){const r=schaerfeR(f,B);c=gang(c,[{art:2,w:f.scharf/100,s:1+(f.schwelle||0)}],1,weich(c,Math.sqrt(r*r+.2)))},
    rausch(){c=gang(c,[{art:f.bunt?6:4,s:Math.max(1,B/2200),w:f.rausch/100*RAUSCHEN,ort:o}],1)}};
  for(const k of f.folge||REIHE) if(REIHE.includes(k)&&an(f,k)){const vor=c;tu[k]();const a=f.art?.[k];if(a&&(a.deck<100||a.misch)){ // Deckkraft und Mischmodus eines einzelnen Filters
    const m=leinen(q.width,q.height),x=m.getContext('2d'),d=(a.deck??100)/100;if(a.misch){x.drawImage(vor,0,0);x.globalAlpha=d;x.globalCompositeOperation=a.misch;x.drawImage(c,0,0)}else{x.globalAlpha=1-d;x.drawImage(vor,0,0);x.globalCompositeOperation='lighter';x.globalAlpha=d;x.drawImage(c,0,0)}c=m}}
  if(maske&&c!==q){ // wo die Maske durchsichtig ist, bleibt das ungefilterte Bild
    const legt=(b,art)=>{const m=leinen(q.width,q.height),x=m.getContext('2d');x.drawImage(b,0,0);x.globalCompositeOperation=art;x.drawImage(maske,ort[0],ort[1],B,H);return m},m=legt(c,'destination-in'),x=m.getContext('2d');x.globalCompositeOperation='lighter';x.drawImage(legt(q,'destination-out'),0,0);c=m}
  return c;
}

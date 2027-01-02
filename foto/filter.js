// Filter für Ebenen: weich, scharf, Bewegung, Mosaik, Rauschen. e.filter, Längen als Anteil der Bildbreite.
export const FILTER={weich:['Weichzeichnen',0,8,.02],scharf:['Scharfzeichnen',0,300,1],laenge:['Bewegungsunschärfe',0,15,.05],mosaik:['Mosaik',0,15,.05],rausch:['Rauschen',0,100,1]};
export const hatFilter=e=>!!e.filter&&['weich','scharf','laenge','mosaik','rausch'].some(k=>e.filter[k]>0);
export const filterRand=e=>hatFilter(e)?(e.filter.weich||0)*2.6+(e.filter.laenge||0)/2+(e.filter.mosaik||0):0;
const VS=`#version 300 es
in vec2 p;out vec2 v;void main(){v=p;gl_Position=vec4(p*2.-1.,0,1);}`,FS=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D t,u;uniform int art;uniform vec2 px,r,ort;uniform float s,w;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float norm(vec2 z){return sqrt(-2.*log(max(1e-5,hash(z+.5))))*cos(6.2832*hash(z+17.3));}
void main(){vec4 c=texture(t,v);
 if(art==0){float g=1.;int n=int(min(48.,ceil(s*2.6)));for(int i=1;i<=n;i++){float k=exp(-float(i*i)/(2.*s*s));c+=(texture(t,v+r*px*float(i))+texture(t,v-r*px*float(i)))*k;g+=2.*k;}o=c/g;}
 else if(art==1){vec4 q=vec4(0);for(int i=0;i<48;i++)q+=texture(t,v+r*px*(float(i)/47.-.5));o=q/48.;}
 else if(art==2){vec4 b=texture(u,v);vec3 k=c.a>0.?c.rgb/c.a:vec3(0),l=b.a>0.?b.rgb/b.a:k;vec3 d=k-l;d*=step(s-1.,abs(d)*255.+.001);o=vec4(clamp(k+d*w,0.,1.)*c.a,c.a);}
 else if(art==3){vec2 z=(floor((v/px+ort)/s)+.5)*s-ort;vec4 q=vec4(0);for(int j=0;j<4;j++)for(int i=0;i<4;i++)q+=texture(t,clamp((z+(vec2(i,j)/3.-.5)*s*.8)*px,px*.5,1.-px*.5));o=q/16.;}
 else if(art==4||art==6){vec2 z=floor((v/px+ort)/s);vec3 n=vec3(norm(z));if(art==6)n=vec3(n.r,norm(z+71.7),norm(z+143.1));o=vec4(clamp(c.rgb+n*w*c.a,vec3(0),vec3(c.a)),c.a);}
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
function gang(q,schritte,rand,zwei){
  if(!G||G.g.isContextLost()) G=bau();const {c,g,u}=G,K=2048,Z=leinen(q.width,q.height),z=Z.getContext('2d');
  for(let y=0;y<q.height;y+=K)for(let x=0;x<q.width;x+=K){const l=Math.max(0,x-rand),o=Math.max(0,y-rand),w=Math.min(q.width,x+K+rand)-l,h=Math.min(q.height,y+K+rand)-o,t=leinen(w,h);t.getContext('2d').drawImage(q,-l,-o);if(c.width!==w||c.height!==h){c.width=w;c.height=h}g.viewport(0,0,w,h);
    textur(0,t);if(zwei){const b=leinen(w,h);b.getContext('2d').drawImage(zwei,-l,-o);textur(3,b);g.uniform1i(u('u'),1);b.width=1}g.uniform1i(u('t'),0);
    schritte.forEach((s,i)=>{const letzt=i===schritte.length-1;if(letzt) g.bindFramebuffer(g.FRAMEBUFFER,null);else{const n=1+i%2;textur(n,null,w,h);G.F[n]??=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,G.F[n]);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,G.T[n],0)}
      g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,G.T[i?1+(i-1)%2:0]);g.uniform1i(u('art'),s.art);g.uniform2f(u('px'),1/w,1/h);g.uniform2f(u('r'),...(s.r||[0,0]));g.uniform2f(u('ort'),l+(s.ort?.[0]||0),-(o+h)+(s.ort?.[1]||0));g.uniform1f(u('s'),s.s||1);g.uniform1f(u('w'),s.w||0);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.drawArrays(g.TRIANGLE_STRIP,0,4)});
    const k=Math.min(K,q.width-x),m=Math.min(K,q.height-y);z.drawImage(c,x-l,y-o,k,m,x,y,k,m);t.width=1}
  return Z;
}
const gauss=s=>[{art:0,r:[1,0],s},{art:0,r:[0,1],s}];
function verkleinert(q,z){if(z>=1) return q;const c=leinen(Math.round(q.width*z),Math.round(q.height*z)),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(q,0,0,c.width,c.height);return c}
function gross(q,w,h){if(q.width===w&&q.height===h) return q;const c=leinen(w,h),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(q,0,0,w,h);return c}
const weich=(q,s)=>{if(s<.25) return q;const z=Math.min(1,9/s);return gross(gang(verkleinert(q,z),gauss(s*z),Math.ceil(s*z*2.6)+2),q.width,q.height)};
const zug=(q,l,a)=>{const z=Math.min(1,90/l);return gross(gang(verkleinert(q,z),[{art:1,r:[Math.cos(a)*l*z,Math.sin(a)*l*z]}],Math.ceil(l*z/2)+2),q.width,q.height)};
// q: Leinwand. voll: Einstellungsebene, der Umriss bleibt wie er ist. ohne: Motiv, das nicht in die Unschärfe laufen soll. ort: Ursprung des Fotos auf q
const REIHE=['weich','laenge','mosaik','scharf','rausch'];
export const schaerfeR=(f,B)=>f.radius>0?f.radius*B:Math.max(.6,B/2400);
export const RAUSCHEN=.245; // Streuung bei voller Stärke, als Anteil des Tonumfangs
// q: Leinwand. voll: Einstellungsebene, der Umriss bleibt wie er ist. ohne: Motiv, das nicht in die Unschärfe laufen soll. ort: Ursprung des Fotos auf q
// f.folge: andere Reihenfolge, zum Beispiel aus Photoshop. Radien, Winkel und Rauschen sind an Photoshops eigenen Ergebnissen geeicht
export function filtere(q,f,B,{voll=false,ohne=null,ort=[0,0]}={}){
  let c=q,frei=ohne;const o=[-ort[0],ort[1]],tu={
    unscharf(r){if(frei){const t=leinen(q.width,q.height),x=t.getContext('2d');x.drawImage(c,0,0);x.globalCompositeOperation='destination-out';x.drawImage(frei,0,0);c=t;frei=null}c=r();if(voll) c=gang(c,[{art:5}],1,q)},
    weich(){tu.unscharf(()=>weich(c,f.weich*B))},laenge(){tu.unscharf(()=>zug(c,Math.max(1,f.laenge*B),(f.winkel||0)*Math.PI/180))},
    mosaik(){c=gang(c,[{art:3,s:Math.max(1,f.mosaik*B),ort:o}],Math.ceil(f.mosaik*B)+2)},scharf(){const r=schaerfeR(f,B);c=gang(c,[{art:2,w:f.scharf/100,s:1+(f.schwelle||0)}],1,weich(c,Math.sqrt(r*r+.2)))},
    rausch(){c=gang(c,[{art:f.bunt?6:4,s:Math.max(1,B/2200),w:f.rausch/100*RAUSCHEN,ort:o}],1)}};
  for(const k of f.folge||REIHE) if(f[k]>0&&REIHE.includes(k)) tu[k]();return c;
}

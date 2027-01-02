// Formen und Pfade als Knoten [ein x, ein y, x, y, aus x, aus y] im Rechteck der Ebene (0..1), dazu Verzerren über Ecken und Netz.
export const FORMEN={rechteck:'Rechteck',ellipse:'Ellipse',vieleck:'Vieleck',stern:'Stern',pfeil:'Pfeil',linie:'Linie',herz:'Herz',blase:'Sprechblase'};
export const neueForm=(form,v)=>({art:'vektor',form,x:.5,y:.5,gr:form==='linie'?.5:.3,hv:{rechteck:.66,pfeil:.45,linie:.1,blase:.75}[form]||1,w:0,deck:100,farbe:'#f0b429',fuell:form!=='linie',rand:form==='linie'?.01:0,randfarbe:'#ffffff',zahl:form==='stern'?5:6,rund:0,spitz:45});
const eck=l=>l.map(([x,y])=>[x,y,x,y,x,y]),K=.5523;
export function knoten(e){ // Teilpfade [{zu,k}]
  if(e.form==='pfad') return e.teile||[];const zu=k=>[{zu:true,k}],hv=e.hv||1;
  if(e.form==='linie') return [{zu:false,k:eck([[0,.5],[1,.5]])}];
  if(e.form==='ellipse') return zu([[.5-K/2,0,.5,0,.5+K/2,0],[1,.5-K/2,1,.5,1,.5+K/2],[.5+K/2,1,.5,1,.5-K/2,1],[0,.5+K/2,0,.5,0,.5-K/2]]);
  if(e.form==='vieleck'||e.form==='stern'){const n=Math.max(3,Math.round(e.zahl||5)),s=e.form==='stern',l=[];for(let i=0;i<n*(s?2:1);i++){const a=-Math.PI/2+i*Math.PI*2/(n*(s?2:1)),r=s&&i%2?(e.spitz??45)/100:1;l.push([.5+Math.cos(a)*r/2,.5+Math.sin(a)*r/2])}return zu(eck(l))}
  if(e.form==='pfeil') return zu(eck([[0,.3],[.62,.3],[.62,0],[1,.5],[.62,1],[.62,.7],[0,.7]]));
  if(e.form==='herz') return zu([[.5,.1,.5,.28,.5,.1],[.72,-.02,.78,0,.95,0],[1,.18,1,.32,1,.58],[.62,.82,.5,1,.38,.82],[0,.58,0,.32,0,.18],[.05,0,.22,0,.28,-.02]].map((q,i)=>i===0?[.44,.06,.5,.24,.56,.06]:q));
  const r=Math.min(.5,(e.form==='blase'?Math.max(18,e.rund||0):e.rund||0)/100),u=hv<1?Math.min(.5,r*hv):r,v=hv<1?r:Math.min(.5,r/hv),b=e.form==='blase'?.78:1,V=v*b,c=1-K;if(!r) return zu(eck([[0,0],[1,0],[1,1],[0,1]]));
  const l=[[u*c,0,u,0,u,0],[1-u,0,1-u,0,1-u*c,0],[1,V*c,1,V,1,V],[1,b-V,1,b-V,1,b-V*c],[1-u*c,b,1-u,b,1-u,b],...(e.form==='blase'?eck([[.42,b],[.18,1],[.25,b]]):[]),[u,b,u,b,u*c,b],[0,b-V*c,0,b-V,0,b-V],[0,V,0,V,0,V*c]];
  return zu(l);
}
export function zeichnePfad(x,T,b,h){ // x steht in der Mitte des Rechtecks
  const X=v=>(v-.5)*b,Y=v=>(v-.5)*h;x.beginPath();for(const {zu,k} of T){if(!k.length) continue;x.moveTo(X(k[0][2]),Y(k[0][3]));for(let i=1;i<k.length+(zu?1:0);i++){const a=k[i-1],c=k[i%k.length];x.bezierCurveTo(X(a[4]),Y(a[5]),X(c[0]),Y(c[1]),X(c[2]),Y(c[3]))}if(zu) x.closePath()}
}
const bez=(a,b,c,d,t)=>{const s=1-t;return s*s*s*a+3*s*s*t*b+3*s*t*t*c+t*t*t*d};
function grenzen(T){let l=1e9,r=-1e9,o=1e9,u=-1e9;const p=(x,y)=>{l=Math.min(l,x);r=Math.max(r,x);o=Math.min(o,y);u=Math.max(u,y)};for(const {zu,k} of T){k.forEach(q=>p(q[2],q[3]));for(let i=1;i<k.length+(zu?1:0);i++){const a=k[i-1],c=k[i%k.length];for(let t=.05;t<1;t+=.05) p(bez(a[2],a[4],c[0],c[2],t),bez(a[3],a[5],c[1],c[3],t))}}return {l,r,o,u}}
export function normiere(e,B,H){ // Rechteck eines gezeichneten Pfads genau um die Form legen
  if(e.maske||verzerrt(e)||!e.teile?.some(t=>t.k.length)) return;const W=e.bw===undefined?'gr':'bw',g=grenzen(e.teile),b=e[W]*B,h=b*e.hv,bu=Math.max(g.r-g.l,.004),hu=Math.max(g.u-g.o,.004),cx=((g.l+g.r)/2-.5)*b,cy=((g.o+g.u)/2-.5)*h,w=(e.w||0)*Math.PI/180,rund=v=>+v.toFixed(5);
  const l=(g.l+g.r)/2-bu/2,o=(g.o+g.u)/2-hu/2;for(const t of e.teile) t.k=t.k.map(q=>q.map((v,i)=>rund(i%2?(v-o)/hu:(v-l)/bu)));e.x+=(cx*Math.cos(w)-cy*Math.sin(w))/B;e.y+=(cx*Math.sin(w)+cy*Math.cos(w))/H;e[W]=bu*b/B;e.hv=hu*h/(bu*b);
}
// Bahnen für Texte: e.teile wie beim Pfad, e.bw Breite des Rechtecks als Anteil der Bildbreite, e.hv Höhe durch Breite
export const BAHNEN={kreis:['Kreis',1,()=>[{zu:true,k:[[.5-K/2,0,.5,0,.5+K/2,0],[1,.5-K/2,1,.5,1,.5+K/2],[.5+K/2,1,.5,1,.5-K/2,1],[0,.5+K/2,0,.5,0,.5-K/2]]}]],bogen:['Bogen',.3,()=>[{zu:false,k:[[0,1,0,1,.22,.3],[.28,0,.5,0,.72,0],[.78,.3,1,1,1,1]]}]],welle:['Welle',.25,()=>[{zu:false,k:[[0,.5,0,.5,.12,0],[.13,0,.25,0,.37,0],[.38,1,.75,1,.87,1],[.88,.5,1,.5,1,.5]]}]]};
export function linienzug(T,b,h){ // {P:[[x,y,Strecke]], l Länge, zu}, von der Mitte aus gemessen
  const P=[];let l=0,zu=false;const {k,zu:z}=T[0]||{k:[]};zu=!!z;const dazu=(x,y)=>{const a=P.at(-1);if(a) l+=Math.hypot(x-a[0],y-a[1]);P.push([x,y,l])};if(k.length<2) return null;dazu((k[0][2]-.5)*b,(k[0][3]-.5)*h);
  for(let i=1;i<k.length+(zu?1:0);i++){const a=k[i-1],c=k[i%k.length];for(let t=1;t<=32;t++) dazu((bez(a[2],a[4],c[0],c[2],t/32)-.5)*b,(bez(a[3],a[5],c[1],c[3],t/32)-.5)*h)}return {P,l,zu};
}
// ---- Verzerren. e.netz: 4×4 Stützpunkte einer Bézierfläche, e.ecken: die vier Ecken (oben links, oben rechts, unten rechts, unten links), beides in 0..1
export const verzerrt=e=>!!(e.netz||e.ecken||e.verb);
// Verkrümmen wie in Photoshop: e.verb = {art, wert, h, v, hoch}, Werte -100..100. Die Arten sind nach Augenschein nachgebaut, Adobes Formeln sind nicht öffentlich.
export const KRUMM={arc:'Torbogen',arcLower:'Bogen unten',arcUpper:'Bogen oben',arch:'Brücke',bulge:'Wulst',shellLower:'Muschel unten',shellUpper:'Muschel oben',flag:'Flagge',wave:'Schwingungen',fish:'Fisch',rise:'Ansteigend',fisheye:'Fischauge',inflate:'Aufblasen',squeeze:'Stauchen',twist:'Wirbel'};
export function krumm(q,hv=1){ // hv: Höhe durch Breite
  const b=(q.wert||0)/100,H=(q.h||0)/100,V=(q.v||0)/100;if(q.hoch) hv=1/hv;
  const f={arc(u,v){const t=b*Math.PI;if(Math.abs(t)<1e-4) return [u,v];const R=1/t,r=R+(.5-v)*hv,p=(u-.5)*t,m=R*(1-Math.cos(t/2))/2;return [.5+Math.sin(p)*r,.5+(R-Math.cos(p)*r-m)/hv]},
    arcLower:(u,v,s)=>[u,v+b*.5*v*(1-s*s)],arcUpper:(u,v,s)=>[u,v-b*.5*(1-v)*(1-s*s)],arch:(u,v,s)=>[u,v+b*.5*(s*s-.5)],bulge:(u,v,s)=>[u,.5+(v-.5)*(1+b*(1-s*s))],
    shellLower:(u,v,s)=>[.5+(u-.5)*(1+b*.3*v),v+b*.5*v*(1-s*s)],shellUpper:(u,v,s)=>[.5+(u-.5)*(1+b*.3*(1-v)),v-b*.5*(1-v)*(1-s*s)],
    flag:(u,v)=>[u,v-b*.3*Math.sin(2*Math.PI*u)],wave:(u,v)=>[u,v-b*.45*Math.sin(2*Math.PI*u)*Math.sin(Math.PI*v)],fish:(u,v)=>[u,.5+(v-.5)*(1+b*.7*Math.sin(2*Math.PI*u))],rise:(u,v)=>[u,v-b*.5*(u*u*(3-2*u)*2-1)],
    fisheye(u,v,s,t){const k=Math.max(0,1-s*s)*Math.max(0,1-t*t)*b*.45,z=1+k;return [.5+(u-.5)*z,.5+(v-.5)*z]},inflate:(u,v,s,t)=>[.5+(u-.5)*(1+b*.35*(1-t*t)),.5+(v-.5)*(1+b*.35*(1-s*s))],
    squeeze:(u,v,s,t)=>[.5+(u-.5)*(1-b*.4*(1-t*t)),.5+(v-.5)*(1+b*.4*(1-s*s))],twist(u,v,s,t){const r=Math.min(1,Math.hypot(s,t)/1.414),a=b*Math.PI*(1-r)**2,x=u-.5,y=(v-.5)*hv;return [.5+x*Math.cos(a)-y*Math.sin(a),.5+(x*Math.sin(a)+y*Math.cos(a))/hv]}}[q.art]||((u,v)=>[u,v]);
  return (u,v)=>{if(q.hoch) [u,v]=[v,u];let [x,y]=f(u,v,2*u-1,2*v-1);const a=1+H*(2*x-1)*.5,c=1+V*(2*y-1)*.5;[x,y]=[.5+(x-.5)*c,.5+(y-.5)*a];return q.hoch?[y,x]:[x,y]};
}
const flaeche=(e,hv)=>e.verb?krumm(e.verb,hv):e.netz?(u,v)=>imNetz(e.netz,u,v):null;
export const geradesNetz=()=>Array.from({length:16},(_,i)=>[i%4/3,(i>>2)/3]);
export const geradeEcken=()=>[[0,0],[1,0],[1,1],[0,1]];
export function abbildung(q){ // Einheitsquadrat → Viereck mit Perspektive, als 3×3 zeilenweise
  const [[a,b],[c,d],[e,f],[g,h]]=q,sx=a-c+e-g,sy=b-d+f-h,x1=c-e,y1=d-f,x2=g-e,y2=h-f,D=x1*y2-x2*y1;if(Math.abs(D)<1e-9) return null;const G=(sx*y2-x2*sy)/D,I=(x1*sy-sx*y1)/D;return [c-a+G*c,g-a+I*g,a,d-b+G*d,h-b+I*h,b,G,I,1];
}
export const gueltig=q=>{for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4],c=q[(i+2)%4];if((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])<.004) return false}return true};
const mal=(M,x,y)=>{const w=M[6]*x+M[7]*y+M[8];return [(M[0]*x+M[1]*y+M[2])/w,(M[3]*x+M[4]*y+M[5])/w]};
export const umkehrung=M=>{const [a,b,c,d,e,f,g,h,i]=M;return [e*i-f*h,c*h-b*i,b*f-c*e,f*g-d*i,a*i-c*g,c*d-a*f,d*h-e*g,b*g-a*h,a*e-b*d]};
export const durch=mal;
export function imNetz(N,u,v){let x=0,y=0;const B=t=>{const s=1-t;return [s*s*s,3*s*s*t,3*s*t*t,t*t*t]},a=B(u),b=B(v);for(let j=0;j<4;j++)for(let i=0;i<4;i++){const g=a[i]*b[j];x+=g*N[j*4+i][0];y+=g*N[j*4+i][1]}return [x,y]}
export function hin(e,hv){const M=e.ecken&&abbildung(e.ecken),F=flaeche(e,hv);return (u,v)=>{const p=F?F(u,v):[u,v];return M?mal(M,...p):p}}
export function her(e,p,hv){ // gezeigter Punkt → Punkt im unverzerrten Rechteck
  const M=e.ecken&&abbildung(e.ecken);if(M) p=mal(umkehrung(M),...p);const f=flaeche(e,hv);if(!f) return p;let b=1e9,q=[.5,.5];for(let j=0;j<=16;j++)for(let i=0;i<=16;i++){const a=f(i/16,j/16),d=(a[0]-p[0])**2+(a[1]-p[1])**2;if(d<b){b=d;q=[i/16,j/16]}}
  for(let n=0;n<8;n++){const [u,v]=q,a=f(u,v),h=1e-3,x=f(u+h,v),y=f(u,v+h),A=(x[0]-a[0])/h,C=(x[1]-a[1])/h,B=(y[0]-a[0])/h,D=(y[1]-a[1])/h,det=A*D-B*C;if(Math.abs(det)<1e-6) break;const ex=p[0]-a[0],ey=p[1]-a[1];q=[u+(D*ex-B*ey)/det,v+(A*ey-C*ex)/det].map(t=>Math.max(-.5,Math.min(1.5,t)))}
  return q;
}
export const NETZE={bogen:['Bogen',(x,y)=>[x+(.5-x)*.12*(1-y),y-.35*Math.sin(Math.PI*x)+.18]],welle:['Welle',(x,y)=>[x,y+.28*Math.sin(x*Math.PI*2)]],bauch:['Wölben',(x,y)=>{const a=x-.5,b=y-.5,innen=Math.abs(a)<.4&&Math.abs(b)<.4;return innen?[x+a*1.1,y+b*1.1]:[x,y]}],saum:['Gerollt',(x,y)=>x>.9&&y>.9?[.72,.78]:x>.9&&y>.6?[1,.7]:x>.6&&y>.9?[.66,1]:[x,y]]};
export const netzAus=f=>geradesNetz().map(([x,y])=>f(x,y).map(v=>+v.toFixed(4)));

let gl;
function bau(){
  const c=document.createElement('canvas'),g=c.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true,preserveDrawingBuffer:true});if(!g) throw new Error('Dieses Gerät bietet kein WebGL 2.');const p=g.createProgram();
  for(const [t,s] of [[g.VERTEX_SHADER,`#version 300 es
in vec2 uv;in vec3 p;out vec2 v;void main(){v=uv;gl_Position=vec4(p.xy,0,p.z);}`],[g.FRAGMENT_SHADER,`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D t;void main(){o=texture(t,v);}`]]){const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS)&&!g.isContextLost()) throw new Error(g.getShaderInfoLog(x));g.attachShader(p,x)}
  g.bindAttribLocation(p,0,'uv');g.bindAttribLocation(p,1,'p');g.linkProgram(p);g.useProgram(p);const n=33,I=[];for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i;I.push(a,a+1,a+n,a+1,a+n+1,a+n)}
  g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.enableVertexAttribArray(0);g.enableVertexAttribArray(1);g.vertexAttribPointer(0,2,g.FLOAT,false,20,0);g.vertexAttribPointer(1,3,g.FLOAT,false,20,8);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),g.STATIC_DRAW);
  g.bindTexture(g.TEXTURE_2D,g.createTexture());for(const [k,v] of [[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]]) g.texParameteri(g.TEXTURE_2D,k,v);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);return {c,g,n,zahl:I.length};
}
// Bild q verzerrt auf x zeichnen; x steht in der Mitte des Rechtecks b×h
export function verzerre(x,q,e,b,h){
  if(!gl||gl.g.isContextLost()) gl=bau();const {c,g,n}=gl,M=e.ecken&&abbildung(e.ecken)||[1,0,0,0,1,0,0,0,1],F=flaeche(e,h/b),P=[];let l=1e9,r=-1e9,o=1e9,u=-1e9;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const s=i/(n-1),t=j/(n-1),[X,Y]=F?F(s,t):[s,t],w=M[6]*X+M[7]*Y+M[8],a=M[0]*X+M[1]*Y+M[2],d=M[3]*X+M[4]*Y+M[5];if(w<.01) return;P.push([s,t,a,d,w]);l=Math.min(l,a/w);r=Math.max(r,a/w);o=Math.min(o,d/w);u=Math.max(u,d/w)}
  const pb=2/b,ph=2/h;l-=pb;r+=pb;o-=ph;u+=ph;const W=(r-l)*b,H=(u-o)*h,z=Math.min(1,4096/Math.max(W,H)),cw=Math.max(1,Math.ceil(W*z)),ch=Math.max(1,Math.ceil(H*z));if(c.width!==cw||c.height!==ch){c.width=cw;c.height=ch}
  const d=new Float32Array(P.length*5);P.forEach(([s,t,X,Y,w],i)=>d.set([s,t,(X-l*w)/(r-l)*2-w,w-(Y-o*w)/(u-o)*2,w],i*5));g.viewport(0,0,cw,ch);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,q);g.generateMipmap(g.TEXTURE_2D);g.bufferData(g.ARRAY_BUFFER,d,g.DYNAMIC_DRAW);g.drawElements(g.TRIANGLES,gl.zahl,g.UNSIGNED_SHORT,0);
  x.drawImage(c,(l-.5)*b,(o-.5)*h,W,H);
}

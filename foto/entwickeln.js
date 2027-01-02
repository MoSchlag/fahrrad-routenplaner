// Nicht-destruktive Entwicklung auf der Grafikkarte (WebGL 2).
import {FARBEN,ZAHLEN,neu,MAXSTELLEN} from './xmp.js';
import {planck} from './datei.js';
import {entpacke} from './auswahl.js';
import {form} from './linien.js';
import {fuerShader} from './objektiv.js';
import {messe,verrechne,messkasten} from './gesicht.js';
import {karten as wegkarten,imKleinen} from './entfernen.js';
export const MAXMASKEN=8, MAXFLECKEN=MAXSTELLEN;
const VS=`#version 300 es
in vec2 p;out vec2 v;void main(){v=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0,1);}`;
const FS=`#version 300 es
precision highp float;precision highp sampler2DArray;
in vec2 v;out vec4 o;
uniform sampler2D uBild,uKarte,uDunst,uKurve;uniform sampler2DArray uMasken;
uniform mat3 uSicht,uGeo,uForm;uniform vec3 uWoelb;uniform bool uGeformt;uniform vec2 uGr;uniform float uLod;uniform bool uRoh,uWarn;uniform int uZeig;
uniform vec3 uWB;uniform float uEV,uKon,uLi,uTi,uWe,uSw,uTex,uKla,uDun,uDyn,uSat;
uniform float uSch,uSchR,uRau,uFRau;uniform vec4 uVig;uniform vec2 uKorn;
uniform bool uSW;uniform vec3 uHSL[8];uniform float uGrau[8];uniform vec3 uTonS,uTonM,uTonL;
uniform sampler2D uMotiv;uniform float uAlt;uniform vec2 uE1,uE2,uNase;uniform bool uAltMaske;uniform int uFrei;uniform int uMZ;uniform vec3 uMA[8],uMB[8],uMC[8],uMF[8];uniform vec4 uMR[8];uniform bool uMBer;
uniform sampler2D uWegOrt,uWegTon;uniform vec2 uWegGr;uniform bool uWegAn,uMTex;uniform float uMD[8];uniform int uFZ;uniform vec4 uFl[48],uFq[48];uniform vec3 uFg[48];
vec2 fo;float fm;vec3 fg;
const vec3 L=vec3(.2126,.7152,.0722);
// Objektiv: Halbdiagonale als Einheit, siehe objektiv.js
uniform bool uObj;uniform vec4 uOA,uOD,uOV;uniform vec3 uOR,uOB;uniform float uOVs;
vec2 objektiv(vec2 u){vec2 s=uGr/(.5*length(uGr)),p=(u-.5)*s*uOA.y;float r=length(p)*uOA.x,q=uOA.z>.5?1.+uOD.x*r*r+uOD.y*r*r*r*r:uOD.x*r*r*r+uOD.y*r*r+uOD.z*r+uOD.w;return p*(1.+(q-1.)*uOA.w)/s+.5;}
vec2 saum(vec2 u,vec3 k){vec2 s=uGr/(.5*length(uGr)),p=(u-.5)*s;float r=length(p)*uOA.x;return p*(k.x*r*r+k.y*r+k.z)/s+.5;}
vec3 hol0(vec2 u){vec3 c=textureLod(uBild,u,uLod).rgb;if(uObj){c.r=textureLod(uBild,saum(u,uOR),uLod).r;c.b=textureLod(uBild,saum(u,uOB),uLod).b;}return uRoh?c*c:c;}
// Entferntes: jede Zelle sagt, von wo im Foto abgeschrieben wird (entfernen.js). An Nähten mischen sich bis zu vier Zellen.
// Gesicht: gemessene Aufhellung in Blendenstufen, siehe gesicht.js
uniform sampler2DArray uGes;uniform int uGN;uniform vec4 uGK[8];uniform vec2 uGT[8];
vec3 hol(vec2 u){if(!uWegAn)return hol0(u);vec4 t=texture(uWegTon,u);if(t.a<.003)return hol0(u);
 vec2 p=u*uWegGr-.5,i=floor(p),f=p-i;vec3 s=vec3(0);float g=0.;ivec2 m=ivec2(uWegGr)-1;vec2 e=vec2(-9);vec3 ec=vec3(0);
 for(int k=0;k<4;k++){vec2 d=vec2(k&1,k>>1);vec2 r=texelFetch(uWegOrt,clamp(ivec2(i+d),ivec2(0),m),0).xy;if(r.x>8.)continue;vec2 b=mix(1.-f,f,d);float w=b.x*b.y+1e-5;if(r!=e){e=r;ec=hol0(u+floor(r*uGr+.5)/uGr);}s+=ec*w;g+=w;}
 return g>0.?mix(hol0(u),s/g*exp2(t.rgb),t.a):hol0(u);}
float gesicht(inout vec3 c,vec2 u){vec3 g=vec3(0);for(int i=0;i<uGN;i++){vec2 t=(u-uGK[i].xy)/uGK[i].zw;if(all(greaterThan(t,vec2(0)))&&all(lessThan(t,vec2(1))))g+=textureLod(uGes,vec3(t*uGT[i],float(i)),0.).rgb;}c*=exp2(g);return dot(g,L);}
vec3 q(vec2 u){vec3 c=hol(u);if(fm>0.)c=mix(c,hol(u+fo)*fg,fm);return c;}
vec3 srgb(vec3 c){c=max(c,0.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
float lg(vec3 c){return log2(dot(c,L)+.002);}
vec3 hsl(vec3 c){float a=max(c.r,max(c.g,c.b)),b=min(c.r,min(c.g,c.b)),d=a-b,h=0.;
 if(d>1e-5){if(a==c.r)h=mod((c.g-c.b)/d,6.);else if(a==c.g)h=(c.b-c.r)/d+2.;else h=(c.r-c.g)/d+4.;}
 float l=(a+b)*.5;return vec3(h*60.,d>1e-5?d/(1.-abs(2.*l-1.)+1e-5):0.,l);}
vec3 rgb(vec3 h){vec3 k=clamp(abs(mod(h.x/60.+vec3(0,4,2),6.)-3.)-1.,0.,1.);return h.z+h.y*(k-.5)*(1.-abs(2.*h.z-1.));}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float rausch(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
// begradigtes Bild → Original, siehe linien.js
vec2 zurueck(vec2 g){if(!uGeformt)return g;vec3 p=uForm*vec3((g-.5)*uWoelb.xy,1);if(p.z<.05)return vec2(-9);vec2 n=p.xy/p.z;n=n*(1.-uWoelb.z*min(dot(n,n),1.6))/uWoelb.xy+.5;return uObj?objektiv(n):n;}
// Bereich einer Maske: 1 Helligkeit von..bis, 2 Ähnlichkeit zu einer Farbe; negativ heißt umgekehrt
float bereich(vec4 r,vec3 f,vec3 c){float w,y=dot(c,L);
 if(abs(r.x)<1.5)w=smoothstep(r.y-r.w,r.y,y)*(1.-smoothstep(r.z,r.z+r.w,y));
 else{float d=length(c/(c.r+c.g+c.b+.12)-f/(f.r+f.g+f.b+.12))*2.2+abs(y-dot(f,L))*.3;w=1.-smoothstep(r.y*.55,r.y,d);}
 return r.x<0.?1.-w:w;}
// Tiergesicht: große Augen und kurze Schnauze beim Jungtier. Alle Maße im Verhältnis zum Augenabstand
vec2 jung(vec2 u){vec2 s=uGr/uGr.x,p=u*s,A=uE1*s,B=uE2*s,N=uNase*s,M=(A+B)*.5;float d=length(A-B),y=max(-uAlt,0.),al=max(uAlt,0.);
 vec2 v=p-N;float t=smoothstep(1.,0.,length(v)/(d*1.45));p+=v*.30*y*t+(N-M)*.17*y*t;
 for(int i=0;i<2;i++){vec2 E=i==0?A:B;v=p-E;t=smoothstep(1.,0.,length(v)/(d*.50));p-=v*(.36*y-.10*al)*t;}
 v=p-(M-(N-M)*.75);t=smoothstep(1.,0.,length(v)/(d*1.5));p-=v*.07*y*t;return p/s;}
vec3 grau(vec3 c,vec2 u){vec2 s=uGr/uGr.x,p=u*s,A=uE1*s,B=uE2*s,N=uNase*s,M=(A+B)*.5;float d=length(A-B),l=max(length(N-M),d*.3);vec2 ax=(N-M)/max(length(N-M),1e-5),q=p-M;float x=dot(q,vec2(ax.y,-ax.x))/d,y=dot(q,ax)/l,al=max(uAlt,0.),ju=max(-uAlt,0.);
 float da=length(p-A)/d,db=length(p-B)/d,au=min(da,db),mu=smoothstep(1.35,.55,length(vec2(x/.66,(y-1.05)/.86))),ri=smoothstep(.62,.26,au)*smoothstep(.11,.20,au),st=smoothstep(1.,.2,length(vec2(x/.34,(y+.35)/1.0)))*.55,w=max(max(mu,ri*.9),st);
 w=max(w,.34*smoothstep(2.6,.8,length(q)/d));float h=dot(c,L),haar=rausch(vec2(dot(p,ax)*42.,dot(p,vec2(ax.y,-ax.x))*300.)/d*.5)*.7+rausch(p*90./d)*.5;w*=smoothstep(.10,.34,h);float m=uAltMaske?smoothstep(.25,.75,texture(uMotiv,u).r):smoothstep(3.0,2.0,length(q)/d);
 float k=clamp(al*w*(.45+haar*1.05),0.,.93)*m;vec3 g=vec3(1.,.985,.955)*clamp(h*.62+.40,0.,1.);c=mix(c,g,k);c=mix(c,vec3(dot(c,L)),al*.22*m);c=mix(c,vec3(.56,.63,.70),al*.19*smoothstep(.13,.05,au));
 float yy=dot(c,L);c=mix(c,yy+(c-yy)*1.16+.018,ju*m*smoothstep(3.,1.,length(q)/d));return clamp(c,0.,1.);}
void main(){
 vec2 a=(uSicht*vec3(v,1)).xy;vec2 u=zurueck((uGeo*vec3(a,1)).xy);
 if(any(lessThan(a,vec2(0)))||any(greaterThan(a,vec2(1)))){o=vec4(0);return;}
 if(any(lessThan(u,vec2(-.0005)))||any(greaterThan(u,vec2(1.0005)))){o=vec4(uFrei==1?0:1);return;}
 if(uAlt!=0.)u=jung(u);
 fm=0.;fo=vec2(0);fg=vec3(1);
 for(int i=0;i<uFZ;i++){float d=length((u-uFl[i].xy)*uGr/uGr.x)/uFl[i].z;if(d<1.){fm=(1.-smoothstep(1.-uFl[i].w,1.,d))*uFq[i].z;fo=uFq[i].xy;fg=uFg[i];}}
 vec2 px=1./uGr;vec3 c=q(u);float fein=exp2(-uLod);
 if(uRau>0.||uFRau>0.){
  vec3 s=sqrt(c),sum=s;float g=1.;vec3 f=s;float fg2=1.;float y0=dot(s,L);
  for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){if(i==0&&j==0)continue;
   vec2 d=vec2(i,j);vec3 n=sqrt(q(u+d*px*1.2));float w=exp(-dot(d,d)*.22-pow((dot(n,L)-y0)/(.015+.09*uRau),2.));sum+=n*w;g+=w;
   vec3 m=sqrt(q(u+d*px*3.));float e=exp(-pow((dot(m,L)-y0)/.15,2.));f+=m*e;fg2+=e;}
  sum/=g;f/=fg2;vec3 r=mix(s,sum,uRau);float y=dot(r,L);vec3 ch=mix(r-y,f-dot(f,L),uFRau);c=max(y+ch,0.);c*=c;
 }
 float l0=lg(c),fd=0.;
 if(uSch>0.){float m=lg(q(u+vec2(px.x,0)*uSchR))+lg(q(u-vec2(px.x,0)*uSchR))+lg(q(u+vec2(0,px.y)*uSchR))+lg(q(u-vec2(0,px.y)*uSchR));
  float d=l0-m*.25;fd+=clamp(d,-1.,1.)*uSch*smoothstep(.01,.05,abs(d));}
 float td=0.;if(uTex!=0.||uMTex){float m=0.;vec2 r=px*max(3.,uGr.x/900.);for(int i=0;i<8;i++){float w=float(i)*.7854;m+=lg(q(u+vec2(cos(w),sin(w))*r));}
  td=clamp(l0-m*.125,-.8,.8);fd+=td*uTex*.9;}
 if(uGN>0)l0+=gesicht(c,u);
 float ev=uEV;if(uOVs>0.){vec2 rp=(u-.5)*uGr/(.5*length(uGr));float r2=dot(rp,rp)*uOV.w;ev-=log2(max(.15,1.+uOVs*r2*(uOV.x+r2*(uOV.y+r2*uOV.z))));}float kon=uKon,li=uLi,ti=uTi,sat=uSat,kla=uKla,dun=uDun,zeig=0.;vec3 wb=uWB;
 vec3 ur=vec3(0);if(uMBer){ur=textureLod(uBild,u,uLod+1.2).rgb;if(uRoh){ur*=ur*1.6;ur=ur*(1.+ur/2.56)/(1.+ur);}ur=srgb(ur);}
 for(int i=0;i<uMZ;i++){float w=texture(uMasken,vec3(u,float(i))).r;if(uMR[i].x!=0.)w*=bereich(uMR[i],uMF[i],ur);if(i==uZeig)zeig=w;
  ev+=uMA[i].x*w;kon+=uMA[i].y*w;li+=uMA[i].z*w;ti+=uMB[i].x*w;sat+=uMB[i].y*w;kla+=uMB[i].z*w;
  fd+=td*uMD[i]*w*.9;float t=uMC[i].x*w,n=uMC[i].y*w;wb*=exp2(vec3(t*.45,-n*.35,-t*.45));dun+=uMC[i].z*w;}
 vec4 k=texture(uKarte,u);float b1=k.x*l0+k.y,b2=k.z*l0+k.w;
 if(dun!=0.){float d=texture(uDunst,u).r;float t=dun>0.?dun*.85*d:dun*.35;c=dun>0.?(c-t)/(1.-t*.9):mix(c,vec3(.75),-t);c=max(c,0.);}
 c*=wb*exp2(ev);
 float p=pow(clamp(exp2(b1+ev),0.,4.),1./2.2);
 float e=li*(li<0.?1.5:.9)*smoothstep(.35,1.,p)+ti*(ti>0.?1.9:1.5)*(1.-smoothstep(.08,.6,p))*smoothstep(-.06,.12,p);
 e+=clamp(l0-b2,-1.5,1.5)*kla*.75*(1.-pow(abs(clamp(p,0.,1.)*2.-1.),3.));
 c*=exp2(e+fd);
 if(uRoh){c*=1.6;c=c*(1.+c/2.56)/(1.+c);}
 else{vec3 m=max(c-.8,0.);c=min(c,.8)+m/(1.+m*max(ev+e,0.)*.8);}
 c=srgb(c);
 if(uRoh)c=mix(c,c*c*(3.-2.*c),.35);
 c+=uWe*.22*smoothstep(.3,1.,c)+uSw*.18*(1.-smoothstep(0.,.55,c))*smoothstep(-.05,.1,c);
 c=clamp(c,0.,1.);
 if(kon!=0.){vec3 s=c*c*(3.-2.*c);c=kon>0.?mix(c,mix(s,s*s*(3.-2.*s),.25),kon*.75):mix(c,mix(vec3(.46),c,.45),-kon);}
 c=vec3(texture(uKurve,vec2((c.r*255.+.5)/256.,.5)).r,texture(uKurve,vec2((c.g*255.+.5)/256.,.5)).g,texture(uKurve,vec2((c.b*255.+.5)/256.,.5)).b);
 c=clamp(c,0.,1.);if(uAlt!=0.)c=grau(c,u);
 vec3 h=hsl(c);float z[9]=float[9](0.,30.,60.,120.,180.,240.,270.,300.,360.);vec3 dh=vec3(0);float gr=0.;
 for(int i=0;i<8;i++){if(h.x>=z[i]&&h.x<=z[i+1]){float t=(h.x-z[i])/(z[i+1]-z[i]);int n=i==7?0:i+1;dh=mix(uHSL[i],uHSL[n],t);gr=mix(uGrau[i],uGrau[n],t);break;}}
 float ch=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
 if(uSW){c=vec3(dot(c,vec3(.299,.587,.114))*(1.+gr*ch*1.1));}
 else{
  h.x=mod(h.x+dh.x*30.+360.,360.);
  float s=1.+dh.y;s*=1.+sat;float haut=exp(-pow((h.x-25.)/22.,2.));
  s*=1.+uDyn*(uDyn>0.?(1.-h.y)*(1.-.6*haut):.8);
  float y=dot(c,L);vec3 n=rgb(vec3(h.x,h.y,h.z));n+=y-dot(n,L);c=y+(n-y)*max(s,0.);
  c*=1.+dh.z*.7*clamp(ch*2.5,0.,1.);}
 c=clamp(c,0.,1.);
 float y=dot(c,L);c+=uTonS*(1.-smoothstep(0.,.6,y))+uTonM*(1.-pow(abs(y*2.-1.),2.))+uTonL*smoothstep(.4,1.,y);
 if(uVig.x!=0.){float r=length((a-.5)*2.)/1.4142;float m=uVig.y,f=max(uVig.z,.02);float w=smoothstep(m-f*.5,m+f*.5+.05,r);c=uVig.x<0.?c*(1.+uVig.x*.9*w):mix(c,vec3(1),uVig.x*.8*w);}
 if(uKorn.x>0.){vec2 g=u*uGr/(uGr.x/3000.)/uKorn.y;float n=rausch(g)+.5*rausch(g*2.1+7.)-.75;c+=n*uKorn.x*.28*(1.-pow(abs(dot(c,L)*2.-1.),2.)*.7);}
 c=clamp(c,0.,1.);
 if(uWarn){if(all(greaterThan(c,vec3(.996))))c=vec3(1,.1,.1);else if(all(lessThan(c,vec3(.004))))c=vec3(.15,.3,1);}
 if(uZeig>=0)c=mix(c,vec3(.95,.12,.1),zeig*.5);
 float mo=uFrei>0?texture(uMotiv,u).r:1.;if(uFrei==2){c=mix(c,vec3(.95,.12,.1),mo*.5);mo=1.;}
 o=vec4(c+(hash(gl_FragCoord.xy)-.5)/255.,mo);
}`;

const mal=(a,b)=>{const r=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++) r[j*3+i]=a[i]*b[j*3]+a[i+3]*b[j*3+1]+a[i+6]*b[j*3+2];return r};
const ORIENT={1:[1,0,0,1,0,0],2:[-1,0,0,1,1,0],3:[-1,0,0,-1,1,1],4:[1,0,0,-1,0,1],5:[0,1,1,0,0,0],6:[0,-1,1,0,0,1],7:[0,-1,-1,0,1,1],8:[0,1,-1,0,1,0]};
// Ausgabefläche (0..1) → ungedrehtes Original (0..1), nach Lightrooms Zuschnittregeln
export function geometrie(crop,W,H,dreh=1){
  const c=crop||{l:0,t:0,r:1,b:1,w:0}, A=c.w*Math.PI/180, C=Math.cos(A), S=Math.sin(A);
  const dx=(c.r-c.l)*W, dy=(c.b-c.t)*H, w=Math.max(8,dx*C+dy*S), h=Math.max(8,dy*C-dx*S), mx=(c.l+c.r)/2*W, my=(c.t+c.b)/2*H;
  const m=[C*w/W,S*w/H,0,-S*h/W,C*h/H,0,(mx-C*w/2+S*h/2)/W,(my-S*w/2-C*h/2)/H,1];
  const o=ORIENT[dreh]||ORIENT[1];
  return {m:mal(m,[o[0],o[1],0,o[2],o[3],0,o[4],o[5],1]),w:dreh>=5?h:w,h:dreh>=5?w:h};
}
export const punkt=(m,x,y)=>[m[0]*x+m[3]*y+m[6],m[1]*x+m[4]*y+m[7]];
export function umkehr(m){const [a,b,,c,d,,e,f]=m,D=a*d-b*c;return [d/D,-b/D,0,-c/D,a/D,0,(c*f-d*e)/D,(b*e-a*f)/D,1]}

export function kurve(punkte){ // glatte, nicht überschwingende Kurve durch die Punkte
  const p=[...punkte].sort((a,b)=>a[0]-b[0]).filter((q,i,a)=>!i||q[0]>a[i-1][0]), n=p.length;
  if(n<2) return x=>x*255;
  const d=[],m=[]; for(let i=0;i<n-1;i++) d[i]=(p[i+1][1]-p[i][1])/(p[i+1][0]-p[i][0]);
  m[0]=d[0];m[n-1]=d[n-2]; for(let i=1;i<n-1;i++) m[i]=d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]);
  return x=>{x*=255;if(x<=p[0][0]) return p[0][1];if(x>=p[n-1][0]) return p[n-1][1];
    let i=0;while(x>p[i+1][0]) i++; const h=p[i+1][0]-p[i][0],t=(x-p[i][0])/h,t2=t*t,t3=t2*t;
    return (2*t3-3*t2+1)*p[i][1]+(t3-2*t2+t)*h*m[i]+(3*t2-2*t3)*p[i+1][1]+(t3-t2)*h*m[i+1]};
}
function parameter(s){
  const a=s.ParametricShadowSplit/100,b=s.ParametricMidtoneSplit/100,c=s.ParametricHighlightSplit/100;
  const z=[a/2,(a+b)/2,(b+c)/2,(1+c)/2], v=[s.ParametricShadows,s.ParametricDarks,s.ParametricLights,s.ParametricHighlights];
  return x=>{let d=0;for(let i=0;i<4;i++){const q=(x-z[i])/.16;d+=v[i]/100*.16*Math.exp(-q*q)}return Math.max(0,Math.min(1,x+d*Math.min(1,x*6,(1-x)*6)))};
}
const farbton=(h,s,l)=>{const k=n=>{const q=(n+h/60)%6;return Math.max(0,Math.min(1,Math.abs(q-3)-1))};const r=[k(0),k(4),k(2)],y=r[0]*.2126+r[1]*.7152+r[2]*.0722;return r.map(x=>(x-y)*s/100*.22+l/100*.15)};

// Was in der Ebenen-Palette ausgeschaltet ist, bleibt gespeichert, wirkt aber nicht. s.ruht: ganze Gruppen {licht,gesicht,masken,retusche,crop,rahmen,effekt}
export function wirksam(s){
  const r=s.ruht||{},W=s.entfernt||[],F=s.flecken||[];if(!s.ruht&&!W.some(e=>e.aus)&&!F.some(f=>f.aus)) return s;const o={...s,entfernt:r.retusche?[]:W.filter(e=>!e.aus),flecken:r.retusche?[]:F.filter(f=>!f.aus)};
  if(r.crop) o.crop=null;if(r.rahmen) o.rahmen=null;if(r.effekt) o.effekt='ohne';if(r.gesicht) o.gesicht=null;if(r.masken) o.masken=[];if(r.licht){const n=neu();for(const k of ['kurven','ConvertToGrayscale','Temperature','Tint',...Object.keys(ZAHLEN)]) o[k]=n[k]}return o;
}
export class Werkbank{
  constructor(){
    this.c=document.createElement('canvas');
    const g=this.g=this.c.getContext('webgl2',{alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
    if(!g) throw new Error('Dieses Gerät bietet kein WebGL 2.');
    this.bau(); this.c.addEventListener('webglcontextlost',e=>e.preventDefault()); this.c.addEventListener('webglcontextrestored',()=>{this.bau();this.neuLaden?.()});
  }
  bau(){
    const g=this.g,p=this.p=g.createProgram();
    for(const [t,s] of [[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,FS]]){const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS)&&!g.isContextLost()) throw new Error(g.getShaderInfoLog(x));g.attachShader(p,x)}
    g.bindAttribLocation(p,0,'p');g.linkProgram(p); if(!g.getProgramParameter(p,g.LINK_STATUS)&&!g.isContextLost()) throw new Error(g.getProgramInfoLog(p)); g.useProgram(p);
    g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
    this.ort={};this.t={};this.maskenstand=this.kurvenstand=this.motivstand=this.wegstand='';this.max=g.getParameter(g.MAX_TEXTURE_SIZE);
  }
  u(n){return this.ort[n]??=this.g.getUniformLocation(this.p,n)}
  tex(name,i,ziel=this.g.TEXTURE_2D){const g=this.g;g.activeTexture(g.TEXTURE0+i);if(this.t[name]) g.deleteTexture(this.t[name]);const t=this.t[name]=g.createTexture();g.bindTexture(ziel,t);
    for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T]) g.texParameteri(ziel,k,g.CLAMP_TO_EDGE);g.texParameteri(ziel,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(ziel,g.TEXTURE_MAG_FILTER,g.LINEAR);g.uniform1i(this.u(name),i)}
  // quelle: Bitmap/Canvas oder {w,h,daten,weiss} aus rohdaten()
  lade(q){
    const g=this.g, roh=!!q.daten, w=this.w=q.w||q.width, h=this.h=q.h||q.height; this.roh=roh; this.weiss=q.weiss||{T:5500,tint:0};
    if(Math.max(w,h)>this.max) throw new Error('Das Bild ist größer, als dieses Gerät verarbeiten kann.');
    this.tex('uBild',0);
    g.pixelStorei(g.UNPACK_ALIGNMENT,4);
    if(roh) g.texImage2D(g.TEXTURE_2D,0,g.RGB10_A2,w,h,0,g.RGBA,g.UNSIGNED_INT_2_10_10_10_REV,q.daten);
    else g.texImage2D(g.TEXTURE_2D,0,g.SRGB8_ALPHA8,g.RGBA,g.UNSIGNED_BYTE,q);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.generateMipmap(g.TEXTURE_2D);
    this.karten(q); this.maskenstand=this.motivstand=this.wegstand=this.gesstand='';this.gemessen=new Map();
  }
  karten(q){
    const g=this.g, f=Math.min(1,512/Math.max(this.w,this.h)), w=Math.max(2,Math.round(this.w*f)), h=Math.max(2,Math.round(this.h*f)), n=w*h, F=new Float32Array(n*3);
    if(q.daten){const st=Math.max(1,Math.floor(1/f/3)); for(let y=0;y<h;y++)for(let x=0;x<w;x++){let r=0,gg=0,b=0,z=0;
      for(let j=0;j<3;j++)for(let i=0;i<3;i++){const X=Math.min(this.w-1,Math.floor(x/f)+i*st),Y=Math.min(this.h-1,Math.floor(y/f)+j*st),v=q.daten[Y*this.w+X],A=(v&1023)/1023,B=(v>>>10&1023)/1023,C=(v>>>20&1023)/1023;r+=A*A;gg+=B*B;b+=C*C;z++}
      F.set([r/z,gg/z,b/z],(y*w+x)*3)}}
    else{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(q,0,0,w,h);const d=x.getImageData(0,0,w,h).data;
      const t=Float32Array.from({length:256},(_,i)=>{i/=255;return i<=.04045?i/12.92:((i+.055)/1.055)**2.4});for(let i=0;i<n;i++){F[i*3]=t[d[i*4]];F[i*3+1]=t[d[i*4+1]];F[i*3+2]=t[d[i*4+2]]}}
    this.urklein={w,h,F};this.ausKlein(this.urklein);
  }
  ausKlein(k){ // Umgebungshelligkeit und Dunst
    const g=this.g,{w,h,F}=this.klein=k,n=w*h;
    const I=new Float32Array(n),D=new Float32Array(n);
    for(let i=0;i<n;i++){const r=F[i*3],G=F[i*3+1],b=F[i*3+2];I[i]=Math.log2(r*.2126+G*.7152+b*.0722+.002);D[i]=Math.min(r,G,b)}
    const box=(a,r)=>{let s=a;for(const quer of [1,0]){const o=new Float32Array(n),A=quer?h:w,B=quer?w:h;for(let i=0;i<A;i++){let sum=0,z=0;const k=j=>quer?i*w+j:j*w+i;
      for(let j=0;j<Math.min(r,B);j++){sum+=s[k(j)];z++}for(let j=0;j<B;j++){if(j+r<B){sum+=s[k(j+r)];z++}if(j-r-1>=0){sum-=s[k(j-r-1)];z--}o[k(j)]=sum/z}}s=o}return s};
    const gef=(r,eps)=>{const m=box(I,r),mm=box(I.map(x=>x*x),r),a=new Float32Array(n),b=new Float32Array(n);for(let i=0;i<n;i++){const v=Math.max(0,mm[i]-m[i]*m[i]);a[i]=v/(v+eps);b[i]=m[i]*(1-a[i])}return [box(a,r),box(b,r)]};
    const [a1,b1]=gef(24,.35),[a2,b2]=gef(12,.9),K=new Float32Array(n*4);for(let i=0;i<n;i++) K.set([a1[i],b1[i],a2[i],b2[i]],i*4);
    this.tex('uKarte',1);g.texImage2D(g.TEXTURE_2D,0,g.RGBA16F,w,h,0,g.RGBA,g.FLOAT,K);
    this.tex('uDunst',2);g.texImage2D(g.TEXTURE_2D,0,g.R16F,w,h,0,g.RED,g.FLOAT,box(D,10));
  }
  auto(){ // Belichtung und Tiefen/Lichter nach Helligkeitsverteilung
    const {F}=this.klein,l=[];for(let i=0;i<F.length;i+=3) l.push(F[i]*.2126+F[i+1]*.7152+F[i+2]*.0722);l.sort((a,b)=>a-b);
    const v=p=>l[Math.floor(p*(l.length-1))],r=this.roh?1.5:1, mitte=Math.log2(v(.5)*r+.004);
    const ev=Math.max(-1.5,Math.min(2,(Math.log2(.17)-mitte)*.45)), hell=v(.98)*r*2**ev, dunkel=v(.05)*r*2**ev;
    const k=x=>Math.round(Math.max(-100,Math.min(100,x)));
    return {Exposure2012:+ev.toFixed(2),Highlights2012:k(-Math.max(0,hell-.5)*70),Shadows2012:k(Math.max(0,.03-dunkel)*1300),Whites2012:k((.95-Math.min(1,hell))*35),Blacks2012:k(-Math.min(.02,dunkel)*800),Contrast2012:6,Vibrance:14};
  }
  weissabgleich(s){
    let t=s.IncrementalTemperature/100,n=s.IncrementalTint/100,w=[1,1,1];
    if(this.roh){if(s.Temperature){const licht=T=>{const [x,y]=planck(T),X=x/y,Z=(1-x-y)/y;return [3.2406*X-1.5372-.4986*Z,-.9689*X+1.8758+.0415*Z,.0557*X-.204+1.057*Z].map(v=>Math.max(v,.02))};
      const a=licht(this.weiss.T),b=licht(s.Temperature);w=a.map((v,i)=>v/b[i]);n+=((s.Tint||0)-this.weiss.tint)/100}}
    w=[w[0]*2**(t*.45),w[1]*2**(-n*.35),w[2]*2**(-t*.45)];const y=w[0]*.2126+w[1]*.7152+w[2]*.0722;return w.map(v=>v/y);
  }
  maskenbild(m){ // Maske als Graustufen in Originallage
    if(m.art==='gruppe'){ // Bausteine nacheinander verrechnen
      let a=null;for(const t of m.teile){const b=this.maskenbild(t);if(!a){a=b;continue}for(let i=0;i<a.length;i++) a[i]=t.modus==='schnitt'?a[i]*b[i]/255:Math.max(a[i],b[i])}if(!a){this.maskenbild({art:'alles'});a=new Uint8Array(this.mw*this.mh)}return m.um?a.map(v=>255-v):a}
    const f=1024/Math.max(this.w,this.h),w=this.mw=Math.round(this.w*f),h=this.mh=Math.round(this.h*f),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});
    x.fillStyle=m.art==='alles'?'#fff':'#000';x.fillRect(0,0,w,h);
    if(m.art==='ki'&&m.ki){const q=entpacke(m.ki),t=document.createElement('canvas');t.width=m.ki.w;t.height=m.ki.h;const I=new ImageData(t.width,t.height);for(let i=0;i<q.length;i++){I.data[i*4]=I.data[i*4+1]=I.data[i*4+2]=q[i];I.data[i*4+3]=255}t.getContext('2d').putImageData(I,0,0);x.imageSmoothingQuality='high';x.drawImage(t,0,0,w,h)}
    const st=(g,um)=>{for(let i=0;i<=16;i++){let t=i/16;t=t*t*(3-2*t);const v=Math.round(255*(um?1-t:t));g.addColorStop(i/16,`rgb(${v},${v},${v})`)}return g};
    if(m.art==='linear'){x.fillStyle=st(x.createLinearGradient(m.x0*w,m.y0*h,m.x1*w,m.y1*h));x.fillRect(0,0,w,h)}
    else if(m.art==='radial'){x.save();x.translate(m.x*w,m.y*h);x.rotate((m.w||0)*Math.PI/180);x.scale(Math.max(.001,m.rx)*w,Math.max(.001,m.ry)*h);x.fillStyle=st(x.createRadialGradient(0,0,Math.max(0,1-m.weich)*.98,0,0,1),true);x.beginPath();x.arc(0,0,1,0,7);x.fill();x.restore()}
    else for(const z of m.striche||[]){ // Pinsel: weiche Tupfer entlang des Strichs
      const r=z.r*(z.lang?Math.max(w,h):w),t=document.createElement('canvas');t.width=w;t.height=h;const y=t.getContext('2d');y.lineCap=y.lineJoin='round';y.strokeStyle='#fff';
      // abgestufte Linienbreiten ergeben einen weichen Rand ohne Filter (Safari kennt ctx.filter nicht)
      const stufen=10;y.globalCompositeOperation='lighter';for(let i=0;i<stufen;i++){y.globalAlpha=1/stufen;y.lineWidth=Math.max(1,2*r*(1-(z.weich??.6)*i/stufen));y.beginPath();z.p.forEach((q,k)=>k?y.lineTo(q[0]*w,q[1]*h):y.moveTo(q[0]*w,q[1]*h));if(z.p.length===1) y.lineTo(z.p[0][0]*w+.01,z.p[0][1]*h);y.stroke()}
      if(z.weg){y.globalCompositeOperation='source-in';y.globalAlpha=1;y.fillStyle='#000';y.fillRect(0,0,w,h)}
      x.drawImage(t,0,0);
    }
    const d=x.getImageData(0,0,w,h).data,a=new Uint8Array(w*h);for(let i=0;i<a.length;i++) a[i]=m.um&&m.art!=='alles'?255-d[i*4]:d[i*4];return a;
  }
  setzeMasken(s){
    const g=this.g,ms=s.masken.slice(0,MAXMASKEN),st=JSON.stringify(ms.map(({werte,name,bereich,aus,...r})=>r))+this.w;
    if(st!==this.maskenstand){
      const alt=this.einzeln||[], neuE=ms.map(({werte,name,bereich,aus,...r})=>{const k=JSON.stringify(r)+this.w+'x'+this.h;return alt.find(e=>e.k===k)||{k,d:this.maskenbild(r)}});this.einzeln=neuE;
      this.tex('uMasken',3,g.TEXTURE_2D_ARRAY);g.pixelStorei(g.UNPACK_ALIGNMENT,1);const w=ms.length?this.mw:1,h=ms.length?this.mh:1;
      g.texImage3D(g.TEXTURE_2D_ARRAY,0,g.R8,w,h,Math.max(1,ms.length),0,g.RED,g.UNSIGNED_BYTE,null);neuE.forEach((e,i)=>g.texSubImage3D(g.TEXTURE_2D_ARRAY,0,0,0,i,w,h,1,g.RED,g.UNSIGNED_BYTE,e.d));g.pixelStorei(g.UNPACK_ALIGNMENT,4);this.maskenstand=st;
    }
    g.uniform1i(this.u('uMZ'),ms.length);if(!ms.length){g.uniform1i(this.u('uMTex'),false);return}
    g.uniform1i(this.u('uMBer'),ms.some(m=>m.bereich));g.uniform4fv(this.u('uMR'),ms.flatMap(({bereich:b,um,art})=>!b?[0,0,0,0]:[(b.art==='hell'?1:2)*(um&&art==='alles'?-1:1),b.art==='hell'?b.a:b.tol,b.art==='hell'?b.b:0,Math.max(.01,b.s||0)]));g.uniform3fv(this.u('uMF'),ms.flatMap(m=>m.bereich?.c||[0,0,0]));
    const k=(m,n)=>(m.werte[n]||0)/100,an=m=>m.aus?0:1;
    g.uniform3fv(this.u('uMA'),ms.flatMap(m=>[(m.werte.Exposure2012||0)*an(m),k(m,'Contrast2012')*an(m),k(m,'Highlights2012')*an(m)]));
    g.uniform3fv(this.u('uMB'),ms.flatMap(m=>[k(m,'Shadows2012')*an(m),k(m,'Saturation')*an(m),k(m,'Clarity2012')*an(m)]));
    g.uniform1i(this.u('uMTex'),ms.some(m=>m.werte.Texture&&!m.aus));g.uniform1fv(this.u('uMD'),ms.map(m=>k(m,'Texture')*an(m)));
    g.uniform3fv(this.u('uMC'),ms.flatMap(m=>[k(m,'Temperature')*an(m),k(m,'Tint')*an(m),k(m,'Dehaze')*an(m)]));
  }
  farbe(x,y){ // Farbe an einer Stelle des Originals, so wie der Farbbereich im Shader sie sieht
    const {w,h,F}=this.klein,s=[0,0,0];for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const X=Math.max(0,Math.min(w-1,Math.floor(x*w)+i)),Y=Math.max(0,Math.min(h-1,Math.floor(y*h)+j));for(let k=0;k<3;k++) s[k]+=F[(Y*w+X)*3+k]/9}
    return s.map(v=>{if(this.roh){v*=1.6;v=v*(1+v/2.56)/(1+v)}return +(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055).toFixed(4)})}
  ring(x,y,r){ // mittlere Farbe am Rand eines Kreises
    const {w,h,F}=this.klein,s=[0,0,0];for(let i=0;i<24;i++){const a=i/24*6.2832,X=Math.max(0,Math.min(w-1,Math.round((x+Math.cos(a)*r)*w))),Y=Math.max(0,Math.min(h-1,Math.round((y+Math.sin(a)*r*this.w/this.h)*h))),o=(Y*w+X)*3;for(let k=0;k<3;k++) s[k]+=F[o+k]/24}return s.map(v=>v+.002);
  }
  setzeMotiv(s){ // freigestelltes Motiv für Ebenen dahinter
    const g=this.g,st=s.motiv?JSON.stringify(s.motiv)+this.w+'x'+this.h:'-';if(st===this.motivstand) return;this.motivstand=st;this.tex('uMotiv',5);g.pixelStorei(g.UNPACK_ALIGNMENT,1);
    if(s.motiv) {const d=this.maskenbild(s.motiv);g.texImage2D(g.TEXTURE_2D,0,g.R8,this.mw,this.mh,0,g.RED,g.UNSIGNED_BYTE,d)}else g.texImage2D(g.TEXTURE_2D,0,g.R8,1,1,0,g.RED,g.UNSIGNED_BYTE,new Uint8Array(1));g.pixelStorei(g.UNPACK_ALIGNMENT,4);
  }
  setzeGesicht(s){ // je Gesicht eine Schicht mit der Verstärkung; gemessen wird am Foto ohne Bearbeitung, aber ohne Entferntes
    const g=this.g,A=s.gesicht,l=A?A.l.filter(f=>!f.aus).slice(0,8):[],N=l.length>3?768:1024;if(this.misst) return g.uniform1i(this.u('uGN'),0);
    const fest=JSON.stringify([(s.entfernt||[]).map(e=>e.id),s.flecken]),st=l.length?JSON.stringify([A.falten,A.haut,A.augen,A.hals,fest,l]):'';
    if(st!==this.gesstand||!this.t.uGes){this.gesstand=st;const M=l.map(f=>{const k=N+fest+f.p.join();let m=this.gemessen.get(k);if(!m){const K=messkasten(f),z=Math.min(1,N/Math.max(K.w*this.w,K.h*this.h)),w=Math.max(8,Math.round(K.w*this.w*z)),h=Math.max(8,Math.round(K.h*this.h*z));this.misst=true;
          try{this.zeichne({...neu(),entfernt:s.entfernt||[],flecken:s.flecken||[]},{breite:w,hoehe:h,sicht:{x:K.x,y:K.y,w:K.w,h:K.h}});const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(this.c,0,0);m={K,...messe(x.getImageData(0,0,w,h),f,K)}}finally{this.misst=false}this.gemessen.set(k,m);while(this.gemessen.size>12) this.gemessen.delete(this.gemessen.keys().next().value)}return m});
      const n=Math.max(1,...M.map(m=>Math.max(m.w,m.h)));this.tex('uGes',8,g.TEXTURE_2D_ARRAY);g.texImage3D(g.TEXTURE_2D_ARRAY,0,g.RGBA16F,n,n,Math.max(1,M.length),0,g.RGBA,g.FLOAT,null);M.forEach((m,i)=>g.texSubImage3D(g.TEXTURE_2D_ARRAY,0,0,0,i,m.w,m.h,1,g.RGBA,g.FLOAT,verrechne(m,{falten:l[i].falten??A.falten,haut:l[i].haut??A.haut,augen:l[i].augen??A.augen,hals:l[i].hals??A.hals})));this.gesorte=M.map(m=>[m.K.x,m.K.y,m.K.w,m.K.h,m.w/n,m.h/n])}
    g.useProgram(this.p);g.uniform1i(this.u('uGN'),l.length);if(l.length){g.uniform4fv(this.u('uGK'),this.gesorte.flatMap(o=>o.slice(0,4)));g.uniform2fv(this.u('uGT'),this.gesorte.flatMap(o=>o.slice(4)))}
  }
  setzeWeg(s){ // entfernte Dinge
    const g=this.g,L=s.entfernt||[],st=L.length?L.map(e=>e.id).join()+this.w+'x'+this.h:'';g.uniform1i(this.u('uWegAn'),!!L.length);
    if(st===this.wegstand&&this.t.uWegOrt) return;const war=this.wegstand;this.wegstand=st;const K=L.length?wegkarten(L):{gw:1,gh:1,ort:new Float32Array(2),ton:new Float32Array(4)};
    this.tex('uWegOrt',6);for(const k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D,k,g.NEAREST);g.texImage2D(g.TEXTURE_2D,0,g.RG32F,K.gw,K.gh,0,g.RG,g.FLOAT,K.ort);
    this.tex('uWegTon',7);g.texImage2D(g.TEXTURE_2D,0,g.RGBA16F,K.gw,K.gh,0,g.RGBA,g.FLOAT,K.ton);g.uniform2f(this.u('uWegGr'),K.gw,K.gh);
    if(L.length) this.ausKlein(imKleinen(this.urklein,K));else if(war) this.ausKlein(this.urklein);
  }
  radius(q){return q.lang?q.r*Math.max(this.w,this.h)/this.w:q.r} // aus Lightroom: Anteil der langen Seite, sonst der Breite
  setzeFlecken(s){
    const g=this.g,f=s.flecken.slice(0,MAXFLECKEN);g.uniform1i(this.u('uFZ'),f.length);if(!f.length) return;
    g.uniform4fv(this.u('uFl'),f.flatMap(q=>[q.x,q.y,this.radius(q),q.weich??.5]));g.uniform4fv(this.u('uFq'),f.flatMap(q=>[q.qx-q.x,q.qy-q.y,q.deck??1,0]));
    g.uniform3fv(this.u('uFg'),f.flatMap(q=>{if(q.art==='kopie') return [1,1,1];const R=this.radius(q)*1.15,a=this.ring(q.x,q.y,R),b=this.ring(q.qx,q.qy,R);return a.map((v,i)=>Math.max(.2,Math.min(5,v/b[i])))}));
  }
  setzeKurve(s){
    const g=this.g,st=JSON.stringify([s.kurven,...['Shadows','Darks','Lights','Highlights','ShadowSplit','MidtoneSplit','HighlightSplit'].map(k=>s['Parametric'+k])]);if(st===this.kurvenstand) return;this.kurvenstand=st;
    const P=parameter(s),M=kurve(s.kurven.rgb),K=['r','g','b'].map(k=>kurve(s.kurven[k])),d=new Float32Array(1024);
    for(let i=0;i<256;i++){const v=Math.max(0,Math.min(1,M(P(i/255))/255));K.forEach((f,k)=>d[i*4+k]=f(v)/255);d[i*4+3]=1}
    this.tex('uKurve',4);g.texImage2D(g.TEXTURE_2D,0,g.RGBA16F,256,1,0,g.RGBA,g.FLOAT,d);
  }
  // sicht: gezeigter Ausschnitt der Ausgabefläche {x,y,w,h}
  zeichne(s,{breite,hoehe,sicht={x:0,y:0,w:1,h:1},dreh=1,zeig=-1,warn=false,geo,frei=0}={}){
    s=wirksam(s);
    const g=this.g,f=(n,v)=>g.uniform1f(this.u(n),v),G=geo||geometrie(s.crop,this.w,this.h,dreh);
    g.useProgram(this.p);this.setzeGesicht(s);if(this.c.width!==breite||this.c.height!==hoehe){this.c.width=breite;this.c.height=hoehe}
    g.viewport(0,0,breite,hoehe);g.useProgram(this.p);this.setzeWeg(s);this.setzeMasken(s);this.setzeMotiv(s);g.uniform1i(this.u('uFrei'),frei);{const A=s.alter;g.uniform1f(this.u('uAlt'),A?A.wert/100:0);if(A){g.uniform2f(this.u('uE1'),...A.l);g.uniform2f(this.u('uE2'),...A.r);g.uniform2f(this.u('uNase'),...A.n);g.uniform1i(this.u('uAltMaske'),!!s.motiv)}}this.setzeFlecken(s);this.setzeKurve(s);
    g.uniformMatrix3fv(this.u('uSicht'),false,[sicht.w,0,0,0,sicht.h,0,sicht.x,sicht.y,1]);g.uniformMatrix3fv(this.u('uGeo'),false,G.m);
    const F=form(s.form,this.w,this.h,s.objektiv),O=s.objektiv&&fuerShader(s.objektiv,F.L.z);g.uniform1i(this.u('uObj'),!!O);f('uOVs',O?.r||0);if(O){g.uniform4f(this.u('uOA'),...O.a);g.uniform4f(this.u('uOD'),...O.d);g.uniform4f(this.u('uOV'),...O.v);g.uniform3f(this.u('uOR'),...O.t.slice(0,3));g.uniform3f(this.u('uOB'),...O.t.slice(3))}g.uniform1i(this.u('uGeformt'),!F.leer);if(!F.leer){const m=F.P;g.uniformMatrix3fv(this.u('uForm'),false,[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]]);g.uniform3f(this.u('uWoelb'),...F.skala,F.k)}
    g.uniform2f(this.u('uGr'),this.w,this.h);f('uLod',Math.max(0,Math.log2(G.w*sicht.w/breite)));g.uniform1i(this.u('uRoh'),this.roh);g.uniform1i(this.u('uWarn'),warn);g.uniform1i(this.u('uZeig'),zeig);
    g.uniform3fv(this.u('uWB'),this.weissabgleich(s));f('uEV',s.Exposure2012);
    for(const [n,k] of [['uKon','Contrast2012'],['uLi','Highlights2012'],['uTi','Shadows2012'],['uWe','Whites2012'],['uSw','Blacks2012'],['uTex','Texture'],['uKla','Clarity2012'],['uDun','Dehaze'],['uDyn','Vibrance'],['uSat','Saturation'],['uSch','Sharpness'],['uRau','LuminanceSmoothing'],['uFRau','ColorNoiseReduction']]) f(n,s[k]/100);
    f('uSchR',s.SharpenRadius);g.uniform4f(this.u('uVig'),s.PostCropVignetteAmount/100,.35+s.PostCropVignetteMidpoint/100*.6,s.PostCropVignetteFeather/100,0);
    g.uniform2f(this.u('uKorn'),s.GrainAmount/100,.8+s.GrainSize/25);g.uniform1i(this.u('uSW'),s.ConvertToGrayscale);
    g.uniform3fv(this.u('uHSL'),FARBEN.flatMap(x=>[s['HueAdjustment'+x]/100,s['SaturationAdjustment'+x]/100,s['LuminanceAdjustment'+x]/100]));
    g.uniform1fv(this.u('uGrau'),FARBEN.map(x=>s['GrayMixer'+x]/100));
    g.uniform3fv(this.u('uTonS'),farbton(s.SplitToningShadowHue,s.SplitToningShadowSaturation,s.ColorGradeShadowLum));g.uniform3fv(this.u('uTonM'),farbton(s.ColorGradeMidtoneHue,s.ColorGradeMidtoneSat,s.ColorGradeMidtoneLum));g.uniform3fv(this.u('uTonL'),farbton(s.SplitToningHighlightHue,s.SplitToningHighlightSaturation,s.ColorGradeHighlightLum));
    g.drawArrays(g.TRIANGLE_STRIP,0,4);return G;
  }
  frei(){this.g.getExtension('WEBGL_lose_context')?.loseContext()}
}
export const ohneBearbeitung=s=>({...neu(),crop:s.crop,form:s.form,objektiv:s.objektiv});

// Farb-Lookup: Tabelle {n, d: Uint8Array n³×3, Rot läuft am schnellsten}. Gespeichert als kleines PNG (n² breit, n hoch).
const klemm=v=>v<0?0:v>1?1:v;
export function lies(text){
  const Z=text.replace(/\r/g,'\n').split('\n').map(z=>z.replace(/#.*/,'').trim()).filter(Boolean);let n3=0,n1=0,min=[0,0,0],max=[1,1,1];const D=[],kopf=[];
  for(const z of Z){const t=z.split(/[\s,]+/);if(/^LUT_3D_SIZE$/i.test(t[0])) n3=+t[1];else if(/^LUT_1D_SIZE$/i.test(t[0])) n1=+t[1];else if(/^DOMAIN_MIN$/i.test(t[0])) min=t.slice(1,4).map(Number);else if(/^DOMAIN_MAX$/i.test(t[0])) max=t.slice(1,4).map(Number);else if(/^LUT_[13]D_INPUT_RANGE$/i.test(t[0])){min=[+t[1],+t[1],+t[1]];max=[+t[2],+t[2],+t[2]]}else if(/^[-+.\d]/.test(z)){const w=t.map(Number);if(w.some(v=>!Number.isFinite(v))) continue;w.length===3?D.push(w):kopf.push(w)}}
  let n,hol;
  if(n3>1&&D.length>=n3**3){n=n3;hol=(r,g,b)=>D[r+g*n+b*n*n]}
  else if(n1>1&&D.length>=n1){ // einfache Kurven: in eine Würfeltabelle umrechnen
    n=33;const an=(v,k)=>{const x=klemm(v)*(n1-1),i=Math.min(n1-2,x|0);return D[i][k]+(D[i+1][k]-D[i][k])*(x-i)};hol=(r,g,b)=>[an(r/(n-1),0),an(g/(n-1),1),an(b/(n-1),2)]}
  else if(kopf.length){ // 3dl: ganze Zahlen, Blau läuft am schnellsten
    const k=kopf.find(k=>k.length>3&&Math.abs(Math.cbrt(D.length)-k.length)<1e-6);if(!k) throw new Error('Diese Tabelle kann die App nicht lesen.');n=k.length;let m=0;for(const w of D) m=Math.max(m,...w);const voll=[255,1023,4095,65535].find(v=>v>=m)||m;min=[0,0,0];max=[1,1,1];hol=(r,g,b)=>D[b+g*n+r*n*n].map(v=>v/voll)}
  else throw new Error('Diese Tabelle kann die App nicht lesen. Es gehen .cube und .3dl.');
  if(n>128) throw new Error('Diese Tabelle ist zu groß.');const roh=new Float32Array(n**3*3);for(let b=0,i=0;b<n;b++)for(let g=0;g<n;g++)for(let r=0;r<n;r++) for(const v of hol(r,g,b)) roh[i++]=v;
  const d=new Uint8Array(roh.length),N=n-1,gleich=min.every(v=>v===0)&&max.every(v=>v===1);
  if(gleich) for(let i=0;i<d.length;i++) d[i]=Math.round(klemm(roh[i])*255);
  else for(let b=0,i=0;b<n;b++)for(let g=0;g<n;g++)for(let r=0;r<n;r++){ // anderer Eingangsbereich: auf 0..1 umrechnen
    const q=[r,g,b].map((v,k)=>klemm((v/N-min[k])/(max[k]-min[k]))*N),a=q.map(v=>Math.min(N-1,v|0)),f=q.map((v,k)=>v-a[k]);for(let k=0;k<3;k++,i++){let s=0;for(let e=0;e<8;e++){const X=a[0]+(e&1),Y=a[1]+(e>>1&1),W=a[2]+(e>>2);s+=roh[(X+Y*n+W*n*n)*3+k]*(e&1?f[0]:1-f[0])*(e>>1&1?f[1]:1-f[1])*(e>>2?f[2]:1-f[2])}d[i]=Math.round(klemm(s)*255)}}
  return {n,d};
}
export function alsBild({n,d}){const c=document.createElement('canvas');c.width=n*n;c.height=n;const I=new ImageData(n*n,n);for(let b=0,i=0;b<n;b++)for(let g=0;g<n;g++)for(let r=0;r<n;r++,i+=3){const o=(g*n*n+b*n+r)*4;I.data[o]=d[i];I.data[o+1]=d[i+1];I.data[o+2]=d[i+2];I.data[o+3]=255}c.getContext('2d').putImageData(I,0,0);return c}
export function ausBild(b){const n=b.height,c=document.createElement('canvas');c.width=b.width;c.height=n;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(b,0,0);const q=x.getImageData(0,0,c.width,n).data,d=new Uint8Array(n**3*4);for(let B=0,i=0;B<n;B++)for(let g=0;g<n;g++)for(let r=0;r<n;r++,i+=4){const o=(g*n*n+B*n+r)*4;d[i]=q[o];d[i+1]=q[o+1];d[i+2]=q[o+2];d[i+3]=255}return {n,d}}
export function alsCube(b,name){const {n,d}=ausBild(b);let t=`TITLE "${(name||'LUT').replace(/["\n]/g,' ')}"\nLUT_3D_SIZE ${n}\n`;for(let i=0;i<d.length;i+=4) t+=`${(d[i]/255).toFixed(6)} ${(d[i+1]/255).toFixed(6)} ${(d[i+2]/255).toFixed(6)}\n`;return t}
// Farb-Lookup aus einem ICC-Profil (abstrakt oder Geräteverknüpfung): Tabelle A2B0 auswerten
export function ausProfil(b){
  const v=new DataView(b.buffer,b.byteOffset,b.byteLength),t=(o,n=4)=>String.fromCharCode(...b.subarray(o,o+n)),art=t(12),ein=t(16),aus=t(20),n0=v.getUint32(128);if(t(36)!=='acsp') throw new Error('kein Farbprofil');let P=0;for(let i=0;i<n0;i++) if(/^A2B0$|^A2B1$/.test(t(132+i*12))&&!P) P=v.getUint32(136+i*12);
  if(!P||!(art==='abst'&&/^Lab|^XYZ/.test(ein)||art==='link'&&ein==='RGB '&&/^(RGB |Lab )$/.test(aus))) throw new Error('Diese Art von Farbprofil kann die App nicht lesen.');if(/XYZ/.test(ein+aus)) throw new Error('Farbprofile in XYZ kann die App nicht lesen.');
  const typ=t(P),linear=(T,x)=>{const q=klemm(x)*(T.length-1),i=Math.min(T.length-2,q|0);return T.length<2?x:T[i]+(T[i+1]-T[i])*(q-i)};
  const wuerfel=(D,g,no)=>p=>{const q=p.map((x,k)=>klemm(x)*(g[k]-1)),a=q.map((x,k)=>Math.min(Math.max(0,g[k]-2),x|0)),f=q.map((x,k)=>x-a[k]),r=Array(no).fill(0);for(let e=0;e<8;e++){let w=1,i=0;for(let k=0;k<3;k++){const o=e>>k&1;w*=o?f[k]:1-f[k];i=i*g[k]+Math.min(g[k]-1,a[k]+o)}if(w) for(let k=0;k<no;k++) r[k]+=D[i*no+k]*w}return r};
  let gang,alt=false;
  if(typ==='mft1'||typ==='mft2'){const ni=b[P+8],no=b[P+9],g=b[P+10],z=typ==='mft2',ne=z?v.getUint16(P+48):256,na=z?v.getUint16(P+50):256,s=z?2:1;let o=P+(z?52:48);if(ni!==3||no!==3) throw new Error('Kanäle');const lies=n=>Array.from({length:n},(_,i)=>z?v.getUint16(o+i*2)/65535:b[o+i]/255),je=n=>{const T=lies(n);o+=n*s;return T},E=[je(ne),je(ne),je(ne)],N=g**3*3,D=lies(N);o+=N*s;const A=[je(na),je(na),je(na)],W=wuerfel(D,[g,g,g],3);alt=z;gang=p=>W(p.map((x,k)=>linear(E[k],x))).map((x,k)=>linear(A[k],x))}
  else if(typ==='mAB '){if(b[P+8]!==3||b[P+9]!==3) throw new Error('Kanäle');const O=[12,16,20,24,28].map(i=>v.getUint32(P+i)),kurven=(o)=>{if(!o) return null;let p=P+o;return [0,1,2].map(()=>{const a=t(p);if(a==='curv'){const n=v.getUint32(p+8),q=p+12;p+=12+Math.ceil(n*2/4)*4;if(!n) return x=>x;if(n===1){const g=v.getUint16(q)/256;return x=>klemm(x)**g}const T=Array.from({length:n},(_,i)=>v.getUint16(q+i*2)/65535);return x=>linear(T,x)}const f=v.getUint16(p+8),c=Array.from({length:[1,3,4,5,7][f]||1},(_,i)=>v.getInt32(p+12+i*4)/65536);p+=12+c.length*4;const [g,A=1,B=0,C=0,d=0,e=0,ff=0]=c;return x=>f===0?klemm(x)**g:f===1?(x>=-B/A?(A*x+B)**g:0):f===2?(x>=-B/A?(A*x+B)**g+C:C):x>=d?(A*x+B)**g+e:C*x+ff})};
    const [oB,oM,oMk,oC,oA]=O,kB=kurven(oB),kM=kurven(oMk),kA=kurven(oA);let W=null;if(oC){const c=P+oC,g=[b[c],b[c+1],b[c+2]],s=b[c+16],N=g[0]*g[1]*g[2]*3;W=wuerfel(Array.from({length:N},(_,i)=>s===2?v.getUint16(c+20+i*2)/65535:b[c+20+i]/255),g,3)}const M=oM?Array.from({length:12},(_,i)=>v.getInt32(P+oM+i*4)/65536):null,mit=(K,p)=>K?p.map((x,k)=>K[k](x)):p;
    gang=p=>{p=mit(kA,p);if(W) p=W(p);p=mit(kM,p);if(M) p=[0,1,2].map(i=>M[i*3]*p[0]+M[i*3+1]*p[1]+M[i*3+2]*p[2]+M[9+i]);return mit(kB,p)}}
  else throw new Error('Diese Tabelle im Farbprofil kann die App nicht lesen.');
  // Lab-Werte sind in den alten 16-Bit-Tabellen anders gepackt
  const loese=([x,y,z])=>alt?[x*65535/652.8,y*65535/256-128,z*65535/256-128]:[x*100,y*255-128,z*255-128],pa=([L,a,c])=>alt?[L*652.8/65535,(a+128)*256/65535,(c+128)*256/65535]:[L/100,(a+128)/255,(c+128)/255];
  const lin=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4,gam=x=>x<=.0031308?12.92*x:1.055*Math.max(x,0)**(1/2.4)-.055,w=[.9642,1,.8249],h=x=>x>216/24389?Math.cbrt(x):(24389/27*x+16)/116,hi=x=>x>6/29?x**3:(116*x-16)*27/24389;
  const nachLab=([r,g,c])=>{[r,g,c]=[lin(r),lin(g),lin(c)];const X=h((.4360747*r+.3850649*g+.1430804*c)/w[0]),Y=h(.2225045*r+.7168786*g+.0606169*c),Z=h((.0139322*r+.0971045*g+.7141733*c)/w[2]);return [116*Y-16,500*(X-Y),200*(Y-Z)]},vonLab=([L,a,c])=>{const y=(L+16)/116,X=hi(y+a/500)*w[0],Y=hi(y),Z=hi(y-c/200)*w[2];return [3.1338561*X-1.6168667*Y-.4906146*Z,-.9787684*X+1.9161415*Y+.033454*Z,.0719453*X-.2289914*Y+1.4052427*Z].map(gam)};
  const n=33,d=new Uint8Array(n**3*3);for(let B=0,i=0;B<n;B++)for(let g=0;g<n;g++)for(let r=0;r<n;r++){const c=[r/32,g/32,B/32];let q=gang(art==='abst'?pa(nachLab(c)):c);if(aus.startsWith('Lab')) q=vonLab(loese(q));for(const x of q) d[i++]=Math.round(klemm(x)*255)}return {n,d};
}

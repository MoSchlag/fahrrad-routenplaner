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

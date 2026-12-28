// Form und Aussehen der Puzzleteile
'use strict';
const RASTER={500:[[25,20]],252:[[18,14],[21,12]],120:[[12,10],[15,8]],48:[[8,6]]};
function raster(n,w,h){                         // das Raster, dessen Teile am ehesten quadratisch sind
  const hoch=h>w, a=hoch?h/w:w/h;
  const [x,y]=RASTER[n].reduce((p,q)=>Math.abs(Math.log(a*q[1]/q[0]))<Math.abs(Math.log(a*p[1]/p[0]))?q:p);
  return hoch?[y,x]:[x,y];
}
function zufall(s){                             // gleiche Startzahl, gleiche Teile
  return ()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
}
class Schnitt{
  constructor(n,seed,w,h){
    const R=zufall(seed),k=()=>({d:R()<.5?1:-1,o:(R()-.5)*.14,z:.9+R()*.2,s:(R()-.5)*.05});
    [this.nx,this.ny]=raster(n,w,h);
    Object.assign(this,{n,w,h,cw:w/this.nx,ch:h/this.ny}); this.m=Math.min(this.cw,this.ch);
    this.waag=Array.from({length:(this.ny+1)*this.nx},k);
    this.senk=Array.from({length:(this.nx+1)*this.ny},k);
    this.pfade=[];
  }
  ort(i){return [i%this.nx,i/this.nx|0]}
  mitte(i){const [x,y]=this.ort(i);return [(x+.5)*this.cw,(y+.5)*this.ch]}
  rand(i){const [x,y]=this.ort(i);return !x||!y||x===this.nx-1||y===this.ny-1}
  nachbarn(i){const [x,y]=this.ort(i),a=[];if(x)a.push(i-1);if(x<this.nx-1)a.push(i+1);if(y)a.push(i-this.nx);if(y<this.ny-1)a.push(i+this.nx);return a}
  kante(P,x0,y0,x1,y1,e,glatt,um){
    if(glatt) return P.lineTo(x1,y1);
    const L=Math.hypot(x1-x0,y1-y0),tx=(x1-x0)/L,ty=(y1-y0)/L,u=this.m*e.z,sg=um?-1:1;
    // t: Anteil der Kante, k: Abstand zur Nasenmitte, q: Höhe (beides in Teilebreiten)
    const p=(t,k,q)=>{const a=L*(um?1-t:t)+k*u*sg,b=q*u*e.d*sg;return [x0+tx*a+ty*b,y0+ty*a-tx*b]};
    const c=.5+e.o,s=e.s,folge=[
      [p(.2,0,s),p(c,-.04,-.06),p(c,-.075,.04)],[p(c,-.09,.08),p(c,-.155,.1),p(c,-.13,.18)],
      [p(c,-.1,.275),p(c,.1,.275),p(c,.13,.18)],[p(c,.155,.1),p(c,.09,.08),p(c,.075,.04)],[p(c,.04,-.06),p(.8,0,-s),p(1,0,0)]];
    if(!um) for(const f of folge) P.bezierCurveTo(...f[0],...f[1],...f[2]);
    else for(let i=4;i>=0;i--) P.bezierCurveTo(...folge[i][1],...folge[i][0],...(i?folge[i-1][2]:p(0,0,0)));
  }
  pfad(i){
    if(this.pfade[i]) return this.pfade[i];
    const P=new Path2D(),{nx,ny,cw,ch}=this,[a,b]=this.ort(i),x=a*cw,y=b*ch,X=x+cw,Y=y+ch;
    P.moveTo(x,y);
    this.kante(P,x,y,X,y,this.waag[b*nx+a],!b);
    this.kante(P,X,y,X,Y,this.senk[b*(nx+1)+a+1],a===nx-1);
    this.kante(P,X,Y,x,Y,this.waag[(b+1)*nx+a],b===ny-1,true);
    this.kante(P,x,Y,x,y,this.senk[b*(nx+1)+a],!a,true);
    P.closePath(); return this.pfade[i]=P;
  }
  // Bildausschnitt mit geprägtem Rand. g steht schon in Bildpunkten des Fotos, s: Leinwandpunkte je Bildpunkt
  gesicht(g,bild,i,s,r,lose){
    const P=this.pfad(i),[mx,my]=this.mitte(i),U=.34*this.m,x=Math.max(0,mx-this.cw/2-U),y=Math.max(0,my-this.ch/2-U);
    const w=Math.min(this.w-x,this.cw+2*U),h=Math.min(this.h-y,this.ch+2*U);
    g.save(); g.clip(P); g.drawImage(bild,x,y,w,h,x,y,w,h);
    const b=Math.max(.8/s,this.m*(lose?.024:.016)),st=lose?1:.72,[c,d]=[[1,1],[1,-1],[-1,-1],[-1,1]][r];
    g.lineJoin='round';
    for(const [vz,f] of [[1,'255,255,255'],[-1,'0,0,0']]) for(const [br,al] of [[2.6,.16],[1.5,.24],[.7,.26]]){
      g.save(); g.translate(vz*c*b*.45,vz*d*b*.45); g.strokeStyle=`rgba(${f},${al*st})`; g.lineWidth=br*b; g.stroke(P); g.restore();
    }
    g.restore();
    if(!lose){g.strokeStyle='rgba(0,0,0,.2)'; g.lineWidth=b*.45; g.stroke(P)}
  }
  // Fertiges Bildchen eines losen Teils; mit oder ohne Pappkante und Schatten
  bildchen(bild,i,s,r,schatten){
    const quer=r%2,W=(quer?this.ch:this.cw)*s,H=(quer?this.cw:this.ch)*s,U=Math.ceil(this.m*s*.42+4);
    const c=Foto.leinwand(Math.ceil(W)+2*U,Math.ceil(H)+2*U),g=Foto.stift(c),[mx,my]=this.mitte(i),k=this.m*s;
    const stell=(o=0)=>{g.setTransform(1,0,0,1,0,0);g.translate(c.width/2+o,c.height/2+o*1.4);g.rotate(r*Math.PI/2);g.scale(s,s);g.translate(-mx,-my)};
    if(schatten){
      g.shadowColor='rgba(0,0,0,.6)'; g.shadowBlur=k*.1; g.shadowOffsetX=k*.03; g.shadowOffsetY=k*.06;
      stell(k*.018); g.fillStyle='#a39277'; g.fill(this.pfad(i)); g.shadowColor='transparent';
    }
    stell(); this.gesicht(g,bild,i,s,r,true);
    return c;
  }
}

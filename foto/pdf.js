// Kleiner PDF-Schreiber: jede Seite ist ein JPEG in Druckauflösung.
export class Pdf{
  constructor(titel){this.teile=[];this.ort=0;this.stellen=[];this.seiten=[];this.titel=titel;this.roh('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n')}
  roh(t){const b=typeof t==='string'?Uint8Array.from(t,c=>c.charCodeAt(0)):t;this.teile.push(b);this.ort+=b.size??b.length}
  objekt(n,...t){this.stellen[n]=this.ort;this.roh(n+' 0 obj\n');t.forEach(x=>this.roh(x));this.roh('\nendobj\n')}
  seite(jpeg,px,py,mmB,mmH){ // jpeg: Blob
    const n=4+this.seiten.length*3,b=(mmB*72/25.4).toFixed(2),h=(mmH*72/25.4).toFixed(2),inhalt=`q ${b} 0 0 ${h} 0 0 cm /B Do Q`;this.seiten.push(n);
    this.objekt(n,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${b} ${h}]/Resources<</XObject<</B ${n+2} 0 R>>>>/Contents ${n+1} 0 R>>`);
    this.objekt(n+1,`<</Length ${inhalt.length}>>\nstream\n${inhalt}\nendstream`);
    this.objekt(n+2,`<</Type/XObject/Subtype/Image/Width ${px}/Height ${py}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpeg.size}>>\nstream\n`,jpeg,'\nendstream');
  }
  fertig(name){
    this.objekt(1,'<</Type/Catalog/Pages 2 0 R>>');this.objekt(2,`<</Type/Pages/Count ${this.seiten.length}/Kids[${this.seiten.map(n=>n+' 0 R').join(' ')}]>>`);
    const t=[...(this.titel||'')].flatMap(c=>c.length>1?[c.charCodeAt(0),c.charCodeAt(1)]:[c.charCodeAt(0)]).map(c=>c.toString(16).padStart(4,'0')).join('');this.objekt(3,`<</Title<FEFF${t}>/Producer(Fotowerkstatt)>>`);
    const x=this.ort,n=this.stellen.length;this.roh(`xref\n0 ${n}\n0000000000 65535 f \n`+this.stellen.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size ${n}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${x}\n%%EOF\n`);
    return new File(this.teile,name,{type:'application/pdf'});
  }
}

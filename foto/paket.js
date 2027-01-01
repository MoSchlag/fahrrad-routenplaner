// Mehrere Dateien zu einem ZIP bündeln (ohne Verdichtung) und sichern oder teilen.
const T=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++) n=n&1?0xedb88320^n>>>1:n>>>1;return n>>>0});
const crc=b=>{let c=~0;for(const x of b) c=T[(c^x)&255]^c>>>8;return ~c>>>0};
export async function zip(dateien){
  const teile=[],verz=[];let ort=0;
  for(const d of dateien){
    const b=new Uint8Array(await d.arrayBuffer()),n=new TextEncoder().encode(d.name),c=crc(b);
    const kopf=(sig,mehr)=>{const v=new DataView(new ArrayBuffer(mehr?46:30));let p=0;const w=(x,l)=>{l===4?v.setUint32(p,x,true):v.setUint16(p,x,true);p+=l};
      w(sig,4);if(mehr) w(20,2);w(20,2);w(0x800,2);w(0,2);w(0,2);w(0x5a21,2);w(c,4);w(b.length,4);w(b.length,4);w(n.length,2);w(0,2);if(mehr){w(0,2);w(0,2);w(0,2);w(0,4);w(ort,4)}return v.buffer};
    teile.push(kopf(0x04034b50),n,b);verz.push(kopf(0x02014b50,1),n);ort+=30+n.length+b.length;
  }
  const l=verz.reduce((s,x)=>s+(x.byteLength??x.length),0),e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true);e.setUint16(8,dateien.length,true);e.setUint16(10,dateien.length,true);e.setUint32(12,l,true);e.setUint32(16,ort,true);
  return new File([...teile,...verz,e.buffer],'fotowerkstatt.zip',{type:'application/zip'});
}
export function sichere(f){const u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000)}

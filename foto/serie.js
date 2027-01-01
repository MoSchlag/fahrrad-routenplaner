// Panorama und HDR: Fragen stellen, Fotos an das Rechenwerk (naht.js) geben, Ergebnis als neues Foto ablegen.
import {el} from './werkzeuge.js';
import {exifBlock} from './datei.js';
const WARUM={'keine gemeinsamen Stellen':'Diese Fotos passen nicht zusammen. Für ein Panorama muss jedes Foto etwa ein Drittel vom nächsten noch einmal zeigen.','verschiedene Ausschnitte':'Diese Fotos zeigen nicht denselben Ausschnitt. Für HDR braucht es mehrere Fotos derselben Stelle, verschieden hell. Für nebeneinander aufgenommene Fotos nimm „Panorama“.','verschiedene Formate':'Die Fotos haben verschiedene Formate. Für HDR müssen alle gleich aufgenommen sein.'};
export class Serie{
  constructor(rufe){this.r=rufe;this.mobil=matchMedia('(pointer:coarse)').matches}
  frage(art,l){
    if(this.laeuft) return this.r.melde('Es wird gerade schon etwas zusammengesetzt.');const fehlt=l.filter(f=>!this.r.da(f)).length;if(fehlt) return this.r.melde('Bitte zuerst den Ordner mit den Originalen verbinden.');
    const max=art==='hdr'?9:this.mobil?12:30;if(l.length>max) return this.r.melde(`Bitte höchstens ${max} Fotos auswählen.`);l=[...l].sort((a,b)=>(a.datum||'')<(b.datum||'')?-1:(a.datum||'')>(b.datum||'')?1:a.name.localeCompare(b.name,'de',{numeric:true}));
    const o={look:art==='hdr',schnitt:true},an=(k,t)=>{const b=el('button',{type:'button',textContent:t,'aria-pressed':o[k],onclick:()=>{o[k]=!o[k];b.setAttribute('aria-pressed',o[k])}});return b},form=el('select',{},...[['auto','Automatisch'],['zylinder','Rundblick'],['flach','Gerade Linien bleiben gerade'],['kugel','Sehr hoch und breit']].map(([v,t])=>el('option',{value:v,textContent:t})));
    this.r.dialog(art==='hdr'?'HDR aus mehreren Belichtungen':'Panorama zusammensetzen',d=>{
      d.append(el('p',{textContent:art==='hdr'?`Aus ${l.length} verschieden hellen Fotos derselben Stelle wird eines, in dem Himmel und Schatten beide gut zu sehen sind.`:`${l.length} Fotos werden zu einem breiten Bild. Jedes sollte etwa ein Drittel vom nächsten noch einmal zeigen.`}));
      if(art!=='hdr') d.append(el('label',{},'Form',form));d.append(el('div',{className:'knoepfe'},...(art==='hdr'?[]:[an('schnitt','Leere Ränder abschneiden')]),an('look','HDR-Look dazu')),el('p',{className:'klein',textContent:'Die Originale bleiben, wie sie sind. Das Ergebnis ist ein neues Foto.'+(art==='hdr'?' Bearbeitungen der einzelnen Fotos zählen dabei nicht.':'')}),
        this.r.stapel([art==='hdr'?'HDR machen':'Zusammensetzen',()=>this.mach(art,l,{...o,projektion:form.value}),'go']))});
  }
  // ---- alle gefundenen Belichtungsreihen zeigen; einzeln oder zusammen verschmelzen
  reihen(l,miniatur){
    if(this.laeuft) return this.r.melde('Es wird gerade schon etwas zusammengesetzt.');if(!l.length) return this.r.melde('In diesen Fotos habe ich keine Belichtungsreihe gefunden. Drei Fotos kurz nacheinander, verschieden hell, müssen es mindestens sein.',7000);
    const wahl=new Set(l.length<=12?l.map((_,i)=>i):[]),o={look:true};let los,alle;const stand=()=>{los.textContent=wahl.size?`${wahl.size===1?'Eine Reihe':wahl.size+' Reihen'} zusammensetzen`:'Bitte Reihen anklicken';los.disabled=!wahl.size;alle.textContent=wahl.size===l.length?'Keine auswählen':'Alle auswählen'};
    const d0=this.r.dialog(l.length===1?'Eine Belichtungsreihe gefunden':`${l.length} Belichtungsreihen gefunden`,d=>{
      const zeilen=l.map((g,i)=>{const b=el('button',{type:'button',className:'reihe','aria-pressed':wahl.has(i),onclick:()=>{wahl.has(i)?wahl.delete(i):wahl.add(i);b.setAttribute('aria-pressed',wahl.has(i));stand()}},el('span',{className:'klein',textContent:`${(g[0].datum||'').replace(/^(\d+):(\d+):(\d+) (\d+:\d+).*/,'$3.$2.$1, $4 Uhr')} · ${g.length} Fotos · ${g[0].name}`}),el('span',{className:'bilder'},...g.slice(0,9).map(f=>{const p=el('i');miniatur(f,p);return p})));return b});
      const look=el('button',{type:'button',textContent:'HDR-Look dazu','aria-pressed':true,onclick:()=>{o.look=!o.look;look.setAttribute('aria-pressed',o.look)}});
      d.append(el('p',{className:'klein',textContent:'Aus jeder Reihe wird ein neues Foto im Ordner „HDR“. Die Originale bleiben, wie sie sind.'}),el('div',{className:'knoepfe'},alle=el('button',{type:'button',onclick:()=>{const an=wahl.size!==l.length;wahl.clear();if(an) l.forEach((_,i)=>wahl.add(i));zeilen.forEach((b,i)=>b.setAttribute('aria-pressed',wahl.has(i)));stand()}}),look),el('div',{className:'reihen'},...zeilen),el('div',{className:'stapel'},los=el('button',{type:'button',className:'go',onclick:()=>{d0.close();this.viele([...wahl].sort((a,b)=>a-b).map(i=>l[i]),o)}})));stand()});
  }
  async viele(l,o){
    let gut=0;const schief=[];for(const [i,g] of l.entries()){const r=await this.mach('hdr',g,{...o,schnitt:true,vor:l.length>1?`Reihe ${i+1} von ${l.length}: `:'',leise:l.length>1,letzte:i===l.length-1});if(r==='aus') break;r===true?gut++:schief.push(g[0].name)}
    if(l.length>1) this.r.melde(`${gut===1?'Ein HDR ist':gut+' HDR sind'} fertig, zu finden im Ordner „HDR“.${schief.length?` Nicht geklappt ab: ${schief.slice(0,4).join(', ')}${schief.length>4?' …':''}.`:''}`,9000);
  }
  async bild(f,art,max){ // ohne Zuschnitt, Rahmen und Effekte; beim HDR ganz ohne Bearbeitung
    const s=this.r.neu();if(art!=='hdr') for(const k in s) if(typeof s[k]==='number'||typeof s[k]==='boolean'||k==='kurven'||k==='Temperature'||k==='Tint') s[k]=f.settings[k];s.PostCropVignetteAmount=0;return this.r.grossbild({...f,settings:s},max);
  }
  async mach(art,l,o){
    const vor=o.vor||'',t=el('span',{role:'status',textContent:vor+'Öffnet die Fotos …'}),b=el('button',{type:'button',textContent:'Abbrechen'}),d=el('div',{className:'druckstand'},t,b);document.body.append(d);let aus=false,w,ab;const halt=new Promise((_,x)=>{ab=x});halt.catch(()=>{});b.onclick=()=>{aus=true;ab(new Error('abgebrochen'))};this.laeuft=true;
    const max=this.mobil?2600:art==='hdr'?5000:4096,pix=(c,m)=>{const z=Math.min(1,m),k=el('canvas',{width:Math.round(c.width*z),height:Math.round(c.height*z)}),x=k.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(c,0,0,k.width,k.height);const g=x.getImageData(0,0,k.width,k.height);k.width=k.height=1;return {w:g.width,h:g.height,d:g.data}};
    try{
      const masse=[],halb=[];for(const [i,f] of l.entries()){t.textContent=`${vor}Öffnet Foto ${i+1} von ${l.length} …`;const c=await Promise.race([this.bild(f,art,max),halt]);masse.push(Math.max(c.width,c.height));halb.push(pix(c,1400/Math.max(c.width,c.height)))}
      // alle im selben Maßstab verkleinern, sonst passen verschieden große Fotos nicht aufeinander
      const lang=Math.max(...masse),z=1000/lang,klein=halb.map((g,i)=>{const c=el('canvas',{width:g.w,height:g.h});c.getContext('2d').putImageData(new ImageData(g.d,g.w,g.h),0,0);return pix(c,z*masse[i]/Math.max(g.w,g.h))});
      w=new Worker(new URL('./naht.js',import.meta.url));const r=await Promise.race([halt,new Promise((ja,nein)=>{w.onerror=e=>nein(new Error(e.message||'Rechenfehler'));w.onmessage=async e=>{const m=e.data;try{if(m.t==='stand') t.textContent=vor+m.text;else if(m.t==='fertig') ja(m);else if(m.t==='fehler') nein(new Error(m.text));else if(m.t==='will'){const g=pix(await this.bild(l[m.i],art,max),1);w.postMessage({t:'bild',i:m.i,...g},[g.d.buffer])}}catch(x){nein(x)}};
        w.postMessage({t:'start',art,klein,gross:lang*Math.max(...klein.map(k=>Math.max(k.w,k.h)))/1000,seite:this.mobil?8000:15000,punkte:art==='hdr'?(this.mobil?5e6:14e6):this.mobil?15e6:42e6,schnitt:o.schnitt,projektion:o.projektion})})]);
      w.terminate();w=null;t.textContent=vor+'Speichert …';const c=el('canvas',{width:r.w,height:r.h}),x=c.getContext('2d');if(!x) throw new Error('zu groß für dieses Gerät');x.putImageData(new ImageData(new Uint8ClampedArray(r.d),r.w,r.h),0,0);if(!o.schnitt){x.globalCompositeOperation='destination-over';x.fillStyle='#fff';x.fillRect(0,0,r.w,r.h)}
      const j=await new Promise(k=>c.toBlob(k,'image/jpeg',.94));c.width=c.height=1;if(!j) throw new Error('zu groß für dieses Gerät');const kopf=new Uint8Array(await j.slice(0,20).arrayBuffer()),n=kopf[3]===0xe0?4+(kopf[4]<<8|kopf[5]):2,i=l[0].info||{},blob=new Blob([j.slice(0,n),exifBlock({...i,drehung:1,datum:i.datum||l[0].datum}),j.slice(n)],{type:'image/jpeg'});
      if(aus) return 'aus';await this.r.ablegen(`${l[0].name.replace(/\.[^.]+$/,'')}-${art==='hdr'?'HDR':'Pano'}.jpg`,blob,art==='hdr'?'HDR':'Panoramen',o.look,o.leise&&!o.letzte);if(o.leise) return true;
      this.r.melde(`${art==='hdr'?'Das HDR':'Das Panorama'} ist fertig: ${r.w} × ${r.h} Punkte.${r.fehlt.length?` ${r.fehlt.length===1?'Ein Foto passte':r.fehlt.length+' Fotos passten'} nicht dazu und ${r.fehlt.length===1?'fehlt':'fehlen'}: ${r.fehlt.slice(0,3).map(i=>l[i].name).join(', ')}${r.fehlt.length>3?' …':''}.`:''}`,9000);return true;
    }catch(e){if(e.message==='abgebrochen'){this.r.melde('Abgebrochen.');return 'aus'}if(o.leise){console.warn(l[0].name,e);return false}if(WARUM[e.message]) this.r.dialog('Das hat nicht geklappt',d=>d.append(el('p',{textContent:WARUM[e.message]})));else this.r.fehler('Das Zusammensetzen klappt nicht.',e)}finally{w?.terminate();d.remove();this.laeuft=false}
  }
}

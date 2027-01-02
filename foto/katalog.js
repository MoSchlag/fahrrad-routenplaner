// Worker: liest einen Lightroom-Katalog (.lrcat, eine SQLite-Datei). Er wird nur gelesen, nie verändert.
'use strict';
importScripts('./vendor/sqljs/sql-wasm-browser.js');
async function text(x){ // XMP liegt als Text oder mit zlib gepackt hinter vier Längenbytes
  if(typeof x==='string') return x;if(!x||!x.length) return '';if(x[0]===60) return new TextDecoder().decode(x);
  for(const ab of [4,0]) try{return await new Response(new Blob([x.subarray(ab)]).stream().pipeThrough(new DecompressionStream('deflate'))).text()}catch{}return '';
}
onmessage=async({data:{f,namen}})=>{try{
  const SQL=await initSqlJs({locateFile:n=>new URL('./vendor/sqljs/'+n,self.location).href});let db;try{db=new SQL.Database(new Uint8Array(await f.arrayBuffer()));db.exec('select count(*) from Adobe_images')}catch(e){console.warn(e);throw new Error('Das ist kein lesbarer Lightroom-Katalog.')}
  const zeilen=function*(q,p){const s=db.prepare(q);try{if(p) s.bind(p);while(s.step()) yield s.getAsObject()}finally{s.free()}},will=new Set(namen),bild=new Map(),meister=new Map();let kopien=0,alle=0;
  for(const r of zeilen(`select i.id_local id, i.masterImage m, i.rating r, i.pick p, i.colorLabels c, i.captureTime t, f.baseName b, f.extension e, d.pathFromRoot d, w.absolutePath w
    from Adobe_images i join AgLibraryFile f on f.id_local=i.rootFile left join AgLibraryFolder d on d.id_local=f.folder left join AgLibraryRootFolder w on w.id_local=d.rootFolder`)){
    if(r.m){kopien++;meister.set(r.id,r);continue}alle++;const name=`${r.b}.${r.e}`;if(!will.has(name.toLowerCase())) continue;bild.set(r.id,{id:r.id,name,pfad:(r.w||'')+(r.d||'')+name,sterne:r.r||0,flagge:Math.sign(r.p||0),farbe:r.c||'',zeit:String(r.t||''),xmp:'',in:[],kopien:[]})}
  const jede=new Map(bild);for(const [id,r] of meister){const o=bild.get(r.m);if(!o) continue;const k={id,sterne:r.r||0,flagge:Math.sign(r.p||0),farbe:r.c||'',xmp:'',in:[]};o.kopien.push(k);jede.set(id,k)}
  const G=new Map();try{for(const r of zeilen('select * from AgLibraryCollection')) G.set(r.id_local,{name:r.name,art:String(r.creationId||''),oben:r.parent,nur:+r.systemOnly>0})}catch(e){console.warn(e)}
  const weg=k=>{const l=[];for(let g=G.get(k),n=0;g&&n<9;g=G.get(g.oben),n++) if(g.name) l.unshift(g.name);return l.join(' / ')},S=new Map();
  for(const [k,g] of G) if(g.name&&!g.nur&&!/group|smart/i.test(g.art)) S.set(k,{name:weg(k),n:0});const kluge=new Map();for(const [k,g] of G) if(g.name&&/smart/i.test(g.art)&&!g.nur) kluge.set(k,{id:k,name:weg(k),lua:''});if(kluge.size) try{for(const r of zeilen("select collection c, content t from AgLibraryCollectionContent where owningModule='ag.library.smart_collection'")){const s=kluge.get(r.c);if(s) s.lua=typeof r.t==='string'?r.t:r.t?new TextDecoder().decode(r.t):''}}catch(e){console.warn(e)}
  try{for(const r of zeilen('select collection c, image i from AgLibraryCollectionImage')){const s=S.get(r.c);if(!s) continue;s.n++;const b=jede.get(r.i);if(b&&!b.in.includes(r.c)) b.in.push(r.c)}}catch(e){console.warn(e)}
  let n=0;const st=(()=>{try{return db.prepare('select xmp from Adobe_AdditionalMetadata where image=?')}catch(e){console.warn(e);return null}})();
  if(st) for(const b of jede.values()){st.bind([b.id]);if(st.step()) b.xmp=await text(st.get()[0]);st.reset();if(++n%100===0) postMessage({t:n/jede.size})}
  postMessage({r:{fotos:[...bild.values()],sammlungen:[...S].map(([id,s])=>({id,...s})),kopien,alle,kluge:[...kluge.values()]}});
}catch(e){postMessage({fehler:e.message})}};

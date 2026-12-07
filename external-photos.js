(()=>{'use strict';
const valid=/^[a-z0-9][a-z0-9_-]{0,79}$/;
const allowed=/^https:\/\/lh[0-9]+\.googleusercontent\.com\/(?:pw\/)?[A-Za-z0-9_-]+$/;
window.booksExternalManifest=async slug=>{if(!valid.test(slug))return null;try{const r=await fetch('https://raw.githubusercontent.com/rebecafotografia/books/main/albums/'+encodeURIComponent(slug)+'/external-photos.json',{cache:'no-store'});return r.ok?await r.json():null}catch{return null}};
window.booksAttachExternal=async album=>{
 const sources=album.externalSources||{};if(!Object.keys(sources).length)return;
 const manifest=await window.booksExternalManifest(album.slug);album.externalStatus=Object.create(null);const known=new Set(album.media.map(x=>x.name));
 for(const [category,link] of Object.entries(sources)){
  if(!(album.categories?.photos||[]).includes(category))continue;
  const entry=manifest?.categories?.find(x=>x.name===category&&x.link===link);
  if(!entry||entry.error){album.externalStatus[category]=entry?.error?'Não foi possível sincronizar o Google Fotos.':'Aguardando sincronização do Google Fotos.';continue}
  for(const item of entry.photos||[]){
   if(!allowed.test(item.url)||!/^[a-f0-9]{32}$/.test(item.id))continue;
   const name='google-'+item.id+'.jpg';if(known.has(name))continue;known.add(name);
   album.media.push({name,type:'photo',external:true,externalCategory:category,url:item.url+'=w'+Math.min(8192,Math.max(1920,Number(item.width)||1920)),thumbnail:item.url+'=w900',size:0,mtime:0})
  }
  if(!entry.photos?.length)album.externalStatus[category]='Nenhuma fotografia encontrada.';
 }
};
})();
/* Rebeca Books — static GitHub Pages adapter, no server required */
(()=>{'use strict';
const OWNER='rebecafotografia',REPO='books',BRANCH='main',API='https://api.github.com/repos/'+OWNER+'/'+REPO;
const token=()=>sessionStorage.getItem('rb_gh_token')||'';
const validSlug=x=>/^[a-z0-9][a-z0-9-_]{0,79}$/.test(x||'');
const extensions=/\.(jpe?g|png|webp|gif|avif|mp4|webm|mov)$/i;
const isVideo=x=>/\.(mp4|webm|mov)$/i.test(x);
const mediaName=x=>x.split('/').pop();
const base=new URL('.',location.href);
let catalogMemo=null,catalogFetchedAt=0;
const media=(slug,name)=>new URL('albums/'+encodeURIComponent(slug)+'/'+encodeURIComponent(name),base).href;
window.booksMedia=media;
const headers=(write=false)=>({'Accept':'application/vnd.github+json',...(token()?{'Authorization':'Bearer '+token()}:{}),...(write?{'Content-Type':'application/json'}:{})});
async function gh(path,options={}){const r=await fetch(API+path,{cache:'no-store',...options,headers:{...headers(!!options.body),...(options.headers||{})}});if(!r.ok){let e={};try{e=await r.json()}catch{}const err=new Error(e.message||('GitHub retornou '+r.status));err.status=r.status;throw err}return r.json()}
async function config(slug){try{const r=await fetch(new URL('albums/'+slug+'/album.json',base),{cache:'no-cache'});if(r.ok)return await r.json()}catch{}return {}}
async function catalog(force=false){if(catalogMemo&&!force&&Date.now()-catalogFetchedAt<45000)return catalogMemo;try{const r=await fetch(new URL('catalog.json',base),{cache:'no-cache'});if(r.ok){const d=await r.json();if(Array.isArray(d.files)&&d.files.length){catalogMemo=d.files;catalogFetchedAt=Date.now();return catalogMemo}}}catch{}if(catalogMemo)return catalogMemo;const tree=await gh('/git/trees/'+BRANCH+'?recursive=1');catalogMemo=(tree.tree||[]).filter(x=>x.type==='blob').map(x=>x.path).filter(p=>p.startsWith('albums/')&&extensions.test(p)).map(path=>({path:'/'.concat(path)}));catalogFetchedAt=Date.now();return catalogMemo}
function groups(files){const groups=new Map();for(const entry of files){const path=entry.path.replace(/^\/+/,'');const m=/^albums\/([a-z0-9_-]+)\/([^/]+)$/.exec(path);if(!m||!validSlug(m[1])||!extensions.test(m[2]))continue;if(!groups.has(m[1]))groups.set(m[1],[]);groups.get(m[1]).push({name:m[2],type:isVideo(m[2])?'video':'photo',size:0,mtime:0})}for(const arr of groups.values())arr.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR',{numeric:true}));return groups}
async function all(){const g=groups(await catalog());const res=[];for(const [slug,files] of g){res.push(await album(slug,files))}if(token()){try{const dirs=await gh('/contents/albums?ref='+BRANCH);for(const entry of dirs){if(entry.type==='dir'&&validSlug(entry.name)&&!res.find(x=>x.slug===entry.name)){let meta={};try{const c=await gh('/contents/albums/'+entry.name+'/album.json?ref='+BRANCH);meta=JSON.parse(decode64(c.content))}catch{}res.push({slug:entry.name,title:meta.title||entry.name.replaceAll('-',' '),subtitle:meta.subtitle||'',font:meta.font||'serif',scale:meta.scale||1,cover:meta.cover||'',videoCover:meta.videoCover||'',private:false,media:[],updated:0,categories:meta.categories||{photos:[],videos:[]},assignments:meta.assignments||{},thumbnails:meta.thumbnails||{},externalSources:meta.externalSources||{}})}}}catch{}}return res}
async function album(slug,provided){if(!validSlug(slug))throw new Error('Álbum inválido');let media=provided||groups(await catalog()).get(slug)||[];let meta=await config(slug);if(token()||!Object.keys(meta).length){try{const file=await gh('/contents/albums/'+slug+'/album.json?ref='+BRANCH);meta=JSON.parse(decode64(file.content))}catch{}}if(!media.length&&!Object.keys(meta).length){const e=new Error('Álbum não encontrado');e.status=404;throw e}if(token()){try{const entries=await gh('/contents/albums/'+slug+'?ref='+BRANCH);media=entries.filter(x=>x.type==='file'&&extensions.test(x.name)).map(x=>({name:x.name,type:isVideo(x.name)?'video':'photo',size:x.size||0,mtime:0})).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR',{numeric:true}))}catch{}}return {slug,title:meta.title||slug.replaceAll('-',' '),subtitle:meta.subtitle||'',font:meta.font||'serif',scale:meta.scale||1,cover:meta.cover||'',videoCover:meta.videoCover||'',private:false,media,updated:0,categories:meta.categories||{photos:[],videos:[]},assignments:meta.assignments||{},thumbnails:meta.thumbnails||{},externalSources:meta.externalSources||{}}}
function encode(bytes){let result='';const chunk=0x4000;for(let i=0;i<bytes.length;i+=chunk)result+=String.fromCharCode(...bytes.subarray(i,i+chunk));return btoa(result)}
function to64(str){return encode(new TextEncoder().encode(str))}
const decode64=value=>new TextDecoder().decode(Uint8Array.from(atob(String(value||'').replace(/\s/g,'')),c=>c.charCodeAt(0)));
async function put(path,content,message){let sha;try{const existing=await gh('/contents/'+path+'?ref='+BRANCH);sha=existing.sha}catch(e){if(e.status!==404)throw e}return gh('/contents/'+path,{method:'PUT',body:JSON.stringify({message,content,branch:BRANCH,...(sha?{sha}:{})})})}
function requireToken(){if(!token())throw Object.assign(new Error('Conecte o GitHub no painel.'),{status:401})}
function err(message,status=400){throw Object.assign(new Error(message),{status})}
window.booksApi=async function(url,options={}){
 const method=options.method||'GET',body=()=>JSON.parse(options.body||'{}');
 if(url==='/api/login'&&method==='POST'){const pass=body().password;if(!/^github_pat_|^ghp_/.test(pass||''))err('Use um token pessoal do GitHub (fine-grained).',401);sessionStorage.setItem('rb_gh_token',pass);try{await gh('/contents?ref=main');return {ok:true}}catch(e){sessionStorage.removeItem('rb_gh_token');throw e}}
 if(url==='/api/admin/albums'){requireToken();return {albums:await all()}}
 if(url==='/api/admin/album'&&method==='POST'){requireToken();const b=body();if(!validSlug(b.slug))err('Identificador inválido');if(b.private)err('Álbuns privados não são possíveis no GitHub Pages com repositório público. Desmarque a proteção por senha.');let previous={};try{const file=await gh('/contents/albums/'+b.slug+'/album.json?ref='+BRANCH);previous=JSON.parse(decode64(file.content))}catch(e){if(e.status!==404)throw e}const clean=xs=>[...new Set((Array.isArray(xs)?xs:[]).map(x=>String(x).trim().slice(0,50)).filter(Boolean))].slice(0,40);const categories=b.categories?{photos:clean(b.categories.photos),videos:clean(b.categories.videos)}:previous.categories||{photos:[],videos:[]};const assignments=b.assignments&&typeof b.assignments==='object'?Object.fromEntries(Object.entries(b.assignments).filter(([name])=>typeof name==='string'&&name.length<250).map(([name,values])=>[name,clean(Array.isArray(values)?values:typeof values==='string'?[values]:[])])):previous.assignments||{};const sourceInput=b.externalSources??previous.externalSources??{};const externalSources=Object.fromEntries(categories.photos.flatMap(name=>{const value=Object.hasOwn(sourceInput,name)?sourceInput[name]:null;if(!value)return [];let u;try{u=new URL(value)}catch{err('Link do Google Fotos inválido.')}if(u.protocol!=='https:'||u.username||u.password||u.port||!((u.hostname==='photos.app.goo.gl'&&/^\/[A-Za-z0-9_-]+\/?$/.test(u.pathname))||(u.hostname==='photos.google.com'&&u.pathname.startsWith('/share/'))))err('Use um link compartilhado do Google Fotos.');return [[name,u.href]]}));const meta={externalSources,syncRequest:b.syncRequest??previous.syncRequest??'',title:b.title||b.slug,subtitle:b.subtitle||'',font:b.font||'serif',scale:b.scale||1,cover:b.cover||'',videoCover:b.videoCover||'',categories,assignments,thumbnails:b.thumbnails||previous.thumbnails||{}};const path='albums/'+b.slug+'/album.json';const commit=await put(path,to64(JSON.stringify(meta,null,2)),'books: atualizar álbum '+b.slug);const persisted=JSON.parse(decode64((await gh('/contents/'+path+'?ref='+BRANCH)).content));if(JSON.stringify(persisted.categories)!==JSON.stringify(meta.categories)||JSON.stringify(persisted.assignments)!==JSON.stringify(meta.assignments)||JSON.stringify(persisted.externalSources)!==JSON.stringify(meta.externalSources))err('O GitHub recebeu o arquivo, mas a confirmação dos dados falhou. Tente novamente.',502);return {ok:true,verified:true,commit:commit.commit?.sha||null,album:{slug:b.slug,...persisted,media:[]}}}

 if(url.startsWith('/api/admin/blob')&&method==='POST'){
  requireToken();const u=new URL(url,location.origin),slug=u.searchParams.get('album'),filename=u.searchParams.get('name'),kind=u.searchParams.get('kind')||'media',blob=options.body;
  if(!validSlug(slug)||!filename||filename.includes('/')||filename.includes('..')||!extensions.test(filename))err('Arquivo ou pasta inválidos');
  if(!(blob instanceof Blob))err('Selecione um arquivo');
  if(blob.size>65*1024*1024)err('O limite por arquivo é 65 MB pela API do GitHub.');
  const name=filename.replace(/[^a-zA-Z0-9_.() -]/g,'_');if(!name)err('Nome inválido');
  if(kind!=='media'&&kind!=='thumbnail')err('Tipo de arquivo inválido');
  if(kind==='thumbnail'&&blob.size>8*1024*1024)err('Miniatura maior que o esperado.');
  const bytes=new Uint8Array(await blob.arrayBuffer());
  const created=await gh('/git/blobs',{method:'POST',body:JSON.stringify({content:encode(bytes),encoding:'base64'})});
  return {name,kind,sha:created.sha,size:blob.size};
 }
 if(url==='/api/admin/commit-upload'&&method==='POST'){
  requireToken();const b=body(),slug=b.slug,files=Array.isArray(b.files)?b.files:[];
  if(!validSlug(slug)||!files.length||files.length>250)err('Lote de arquivos inválido.');
  const paths=new Set(),items=[];
  for(const f of files){
   if(!f||typeof f.name!=='string'||!/^[a-zA-Z0-9_.() -]{1,220}$/.test(f.name)||!/^[a-f0-9]{40}$/i.test(f.sha||''))err('Um arquivo do lote está inválido.');
   let path;
   if(f.kind==='media'){if(!extensions.test(f.name))err('Formato de mídia inválido.');path='albums/'+slug+'/'+f.name}
   else if(f.kind==='thumbnail'){if(!extensions.test(f.name)||isVideo(f.name))err('Miniatura inválida.');path='albums/'+slug+'/thumbs/'+f.name+'.webp'}
   else err('Tipo de arquivo inválido.');
   if(paths.has(path))err('Há nomes repetidos no lote: '+f.name);paths.add(path);items.push({path,mode:'100644',type:'blob',sha:f.sha});
  }
  const metaPath='albums/'+slug+'/album.json';let meta={};
  try{meta=JSON.parse(decode64((await gh('/contents/'+metaPath+'?ref='+BRANCH)).content))}catch(e){if(e.status!==404)throw e}
  const thumbnails={...(meta.thumbnails||{})};
  for(const f of files)if(f.kind==='media')delete thumbnails[f.name];
  for(const f of files)if(f.kind==='thumbnail')thumbnails[f.name]=f.sha;
  meta={...meta,thumbnails};
  const metaBlob=await gh('/git/blobs',{method:'POST',body:JSON.stringify({content:to64(JSON.stringify(meta,null,2)),encoding:'base64'})});
  items.push({path:metaPath,mode:'100644',type:'blob',sha:metaBlob.sha});
  const ref=await gh('/git/ref/heads/'+BRANCH),parent=ref.object.sha,baseCommit=await gh('/git/commits/'+parent);
  const tree=await gh('/git/trees',{method:'POST',body:JSON.stringify({base_tree:baseCommit.tree.sha,tree:items})});
  const mediaCount=files.filter(f=>f.kind==='media').length,thumbCount=files.filter(f=>f.kind==='thumbnail').length;
  const commit=await gh('/git/commits',{method:'POST',body:JSON.stringify({message:'books: enviar '+mediaCount+' mídia(s) e '+thumbCount+' miniatura(s)',tree:tree.sha,parents:[parent]})});
  await gh('/git/refs/heads/'+BRANCH,{method:'PATCH',body:JSON.stringify({sha:commit.sha,force:false})});
  return {ok:true,commit:commit.sha,mediaCount,thumbCount,thumbnails};
 }
 if(url.startsWith('/api/admin/upload')&&method==='POST'){requireToken();const u=new URL(url,location.origin);const slug=u.searchParams.get('album'),filename=u.searchParams.get('name');if(!validSlug(slug)||!filename||filename.includes('/')||filename.includes('..')||!extensions.test(filename))err('Arquivo ou pasta inválidos');const blob=options.body;if(!(blob instanceof Blob))err('Selecione um arquivo');if(blob.size>65*1024*1024)err('O painel aceita até 65 MB por arquivo devido aos limites da API do GitHub. Para arquivos maiores, use armazenamento externo.');let name=filename.replace(/[^a-zA-Z0-9_.() -]/g,'_');if(!name)err('Nome inválido');const bytes=new Uint8Array(await blob.arrayBuffer());await put('albums/'+slug+'/'+encodeURIComponent(name),encode(bytes),'books: enviar '+name);return {name}}
 if(url==='/api/admin/delete'&&method==='POST'){requireToken();const b=body();if(!validSlug(b.slug)||!b.name||b.name.includes('/')||!extensions.test(b.name))err('Arquivo inválido');const path='albums/'+b.slug+'/'+encodeURIComponent(b.name),f=await gh('/contents/'+path+'?ref=main');await gh('/contents/'+path,{method:'DELETE',body:JSON.stringify({message:'books: excluir '+b.name,sha:f.sha,branch:BRANCH})});return {ok:true}}
 const m=/^\/api\/a\/([a-z0-9_-]+)$/.exec(url);if(m)return album(m[1]);
 err('Rota desconhecida',404)
};
function crc32(b){let c=-1;for(const x of b){c^=x;for(let i=0;i<8;i++)c=(c>>>1)^(0xedb88320&-(c&1))}return (c^(-1))>>>0}
window.booksZip=async(slug,names)=>{const parts=[],centers=[];let offset=0;for(const name of names){const response=await fetch(media(slug,name));if(!response.ok)throw Error('Alguma foto ainda não foi publicada pelo GitHub Pages.');const bytes=new Uint8Array(await response.arrayBuffer());const filename=new TextEncoder().encode(name),crc=crc32(bytes),local=new Uint8Array(30),v=new DataView(local.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint32(14,crc,true);v.setUint32(18,bytes.length,true);v.setUint32(22,bytes.length,true);v.setUint16(26,filename.length,true);parts.push(local,filename,bytes);const c=new Uint8Array(46),cv=new DataView(c.buffer);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x800,true);cv.setUint32(16,crc,true);cv.setUint32(20,bytes.length,true);cv.setUint32(24,bytes.length,true);cv.setUint16(28,filename.length,true);cv.setUint32(42,offset,true);centers.push(c,filename);offset+=local.length+filename.length+bytes.length}const start=offset;for(const c of centers){parts.push(c);offset+=c.length}const end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,names.length,true);v.setUint16(10,names.length,true);v.setUint32(12,offset-start,true);v.setUint32(16,start,true);parts.push(end);return new Blob(parts,{type:'application/zip'})};
})();
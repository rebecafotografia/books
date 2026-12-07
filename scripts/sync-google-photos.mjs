import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const allowed=/^https:\/\/lh[0-9]+\.googleusercontent\.com\/(?:pw\/)?[A-Za-z0-9_-]+$/;
export function parseAlbum(html){
 const block=[...html.matchAll(/AF_initDataCallback\(\s*\{([\s\S]*?)\}\s*\);/g)].find(m=>/key:\s*['"]ds:1['"]/.test(m[1]));
 if(!block)throw Error('Página compartilhada não reconhecida.');
 const data=block[1].match(/\bdata:\s*([\s\S]*),\s*sideChannel:\s*[\s\S]*$/);
 if(!data)throw Error('Metadados não encontrados.');
 const parsed=JSON.parse(data[1]);if(!Array.isArray(parsed[1]))throw Error('Lista de fotografias não encontrada.');
 const photos=[];
 for(const row of parsed[1]){
  if(!Array.isArray(row)||typeof row[0]!=='string'||!Array.isArray(row[1]))continue;
  const [url,width,height]=row[1];if(!allowed.test(url)||!Number.isFinite(width)||!Number.isFinite(height))continue;
  photos.push({uid:row[0],url,width,height});
 }
 return {photos,partial:!!parsed[2]};
}
async function getAlbum(link){
 let url=new URL(link);
 for(let i=0;i<6;i++){
  if(url.protocol!=='https:'||url.username||url.password||url.port||!['photos.app.goo.gl','photos.google.com'].includes(url.hostname))throw Error('Link compartilhado inválido.');
  const res=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(30000),headers:{'user-agent':'Mozilla/5.0','accept-language':'en-US,en;q=0.9'}});
  if(res.status>=300&&res.status<400){const next=res.headers.get('location');if(!next)throw Error('Redirecionamento inválido.');url=new URL(next,url);continue}
  if(!res.ok||url.hostname!=='photos.google.com'||!url.pathname.startsWith('/share/'))throw Error('Álbum indisponível. Confira o compartilhamento por link.');
  return parseAlbum(await res.text());
 }
 throw Error('Redirecionamentos demais.');
}
export async function sync(){
 for(const dir of await fs.readdir('albums',{withFileTypes:true})){
  if(!dir.isDirectory()||!/^[a-z0-9][a-z0-9_-]{0,79}$/.test(dir.name))continue;
  const root='albums/'+dir.name;let meta;
  try{meta=JSON.parse(await fs.readFile(root+'/album.json','utf8'))}catch{continue}
  const target=root+'/external-photos.json';let previous={categories:[]};
  try{previous=JSON.parse(await fs.readFile(target,'utf8'))}catch{}
  const categories=[];
  for(const [name,link] of Object.entries(meta.externalSources||{})){
   if(!meta.categories?.photos?.includes(name))continue;
   try{
    const result=await getAlbum(link),seen=new Set();
    const photos=result.photos.flatMap(item=>{const id=createHash('sha256').update(name+'\0'+item.uid).digest('hex').slice(0,32);if(seen.has(id))return [];seen.add(id);return [{id,url:item.url,width:item.width,height:item.height}]});
    if(!photos.length)throw Error('Nenhuma fotografia encontrada ou formato do Google alterado.');
    categories.push({name,link,photos,partial:result.partial});
    if(result.partial)console.warn('Álbum grande: apenas a primeira página foi importada.');
   }catch(e){categories.push({name,link,photos:[],error:'Não foi possível ler o álbum. Confira o link e tente novamente.'});console.warn('Falha ao sincronizar uma categoria:',e.message)}
  }
  if(!categories.length){await fs.rm(target,{force:true});continue}
  const out=JSON.stringify({categories},null,2)+'\n';if(out!==JSON.stringify(previous,null,2)+'\n')await fs.writeFile(target,out);
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await sync();
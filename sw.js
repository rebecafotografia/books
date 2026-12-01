/* Rebeca Fotografia · persistent cache for immutable, versioned thumbnails */
const CACHE_NAME='rebeca-thumbnails-v1';
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith('rebeca-thumbnails-')&&key!==CACHE_NAME).map(key=>caches.delete(key)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin||!url.pathname.includes('/albums/')||!url.pathname.includes('/thumbs/'))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE_NAME);
    const cached=await cache.match(request);
    if(cached)return cached;
    const response=await fetch(request);
    if(response.ok){
      await cache.put(request,response.clone());
      const keys=await cache.keys();
      if(keys.length>400)await cache.delete(keys[0]);
    }
    return response;
  })());
});

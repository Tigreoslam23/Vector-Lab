/* Increase VERSION on every public release. The service worker updates atomically. */
const VERSION='18.2.0';
const CACHE='vector-lab-public-'+VERSION;
const FILES=['./','./index.html','./engine.js','./studio.js','./app.js','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png','./icon-maskable-512.png'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES.map(url=>new Request(url,{cache:'reload'})))))});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith('vector-lab-public-')&&k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim()})())});
self.addEventListener('message',event=>{if(event.data?.type==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==self.location.origin||!u.href.startsWith(self.registration.scope)||u.pathname.endsWith('/version.json')||u.pathname.endsWith('/sw.js'))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  if(req.mode==='navigate'){let html=await cache.match('./index.html');if(html)return html;return fetch(req)}
  const response=await cache.match(req,{ignoreSearch:false});if(response)return response;
  return fetch(req)
 })())
});

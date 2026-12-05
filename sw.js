const VERSION='terraform-generator-0.16.0';
const scopeURL=new URL('./',self.location.href);
const PREFIX=`terraform-generator:${scopeURL.pathname}:`;
const CACHE=`${PREFIX}${VERSION}-shell`;
const FILES=['./','./index.html','./config.js','./manifest.webmanifest','./styles.css?v=0.16.0','./src/app.js?v=0.16.0',
  ...['auth','camera','tap-zoom','renderer','worker','tile-world','tile-view'].map(name=>`./src/${name}.js?v=0.16.0`),
  './assets/tiles/catalog.json?v=0.16.0','./assets/tiles/atlas.webp?v=0.16.0',
  './assets/icon.svg','./assets/icon-192.png','./assets/icon-512.png','./assets/icon-maskable.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES.map(path=>new URL(path,scopeURL).href)))));
// Activate a waiting release only when the user chooses Update now.
self.addEventListener('message',event=>{if(event.data?.type==='ACTIVATE_UPDATE')event.waitUntil(self.skipWaiting());});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const prefix=PREFIX;
  for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==CACHE)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin||!url.pathname.startsWith(scopeURL.pathname))return;
  // Google requests and credentials are never cached. No POST handler or telemetry.
  const known=FILES.some(path=>new URL(path,scopeURL).pathname===url.pathname);
  if(!known&&request.mode!=='navigate')return;
  if(request.mode==='navigate'||url.pathname.endsWith('/config.js')){
    event.respondWith((async()=>{const cache=await caches.open(CACHE);try{const result=await fetch(request);if(result.ok)await cache.put(request,result.clone());return result;}catch{return (await cache.match(request))||(request.mode==='navigate'?await cache.match(new URL('./index.html',scopeURL).href):null)||Response.error();}})());
  }else event.respondWith((async()=>{const cached=await (await caches.open(CACHE)).match(request);if(cached)return cached;const response=await fetch(request);if(response.ok){const cache=await caches.open(CACHE);await cache.put(request,response.clone());}return response;})());
});

const VERSION='terraform-generator-0.14.1';
const scopeURL=new URL('./',self.location.href);
const PREFIX=`terraform-generator:${scopeURL.pathname}:`;
const CACHE=`${PREFIX}${VERSION}-shell`;
const FILES=['./','./index.html','./styles.css?v=0.14.1','./config.js','./manifest.webmanifest','./src/app.js?v=0.14.1','./src/auth.js?v=0.14.1','./src/camera.js?v=0.14.1','./src/tap-zoom.js?v=0.14.1','./src/generator.js?v=0.14.1','./src/renderer.js?v=0.14.1','./src/worker.js?v=0.14.1','./src/blueprint.js?v=0.14.1','./src/level-loader.js?v=0.14.1','./levels/index.json','./levels/8827.v1.json','./levels/1.v6.json','./src/scene-actors.js?v=0.14.1','./src/crossings.js?v=0.14.1','./src/scenery.js?v=0.14.1','./assets/palette/catalog.json?v=0.14.1','./assets/palette/palette-01.webp?v=0.14.1','./assets/palette/palette-02.webp?v=0.14.1','./assets/palette/palette-03.webp?v=0.14.1','./assets/palette/palette-04.webp?v=0.14.1','./assets/palette/palette-05.webp?v=0.14.1','./assets/palette/palette-06.webp?v=0.14.1','./assets/palette/palette-07.webp?v=0.14.1','./assets/icon.svg','./assets/icon-192.png','./assets/icon-512.png','./assets/icon-maskable.png'];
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
  const levelResource=url.pathname.startsWith(new URL('./levels/',scopeURL).pathname)&&/\.json$/.test(url.pathname);
  const landscapes=new URL('./assets/landscapes/',scopeURL).pathname;
  const sceneImage=url.pathname.startsWith(landscapes)&&/\.(?:png|webp)$/.test(url.pathname);
  const known=levelResource||sceneImage||FILES.some(path=>new URL(path,scopeURL).pathname===url.pathname);
  if(!known&&request.mode!=='navigate')return;
  if(request.mode==='navigate'||url.pathname.endsWith('/config.js')||url.pathname.endsWith('/levels/index.json')){
    event.respondWith((async()=>{const cache=await caches.open(CACHE);try{const result=await fetch(request);if(result.ok)await cache.put(request,result.clone());return result;}catch{return (await cache.match(request))||(request.mode==='navigate'?await cache.match(new URL('./index.html',scopeURL).href):null)||Response.error();}})());
  }else event.respondWith((async()=>{const cached=await caches.match(request);if(cached)return cached;const response=await fetch(request);if(response.ok){const cache=await caches.open(CACHE);await cache.put(request,response.clone());}return response;})());
});

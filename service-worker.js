// V32: navigation uses the current deployed HTML, never an old cached page.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.mode==='navigate' && u.origin===self.location.origin && u.href.startsWith(self.registration.scope)){
    e.respondWith(fetch(e.request,{cache:'no-store'}));
  }
});

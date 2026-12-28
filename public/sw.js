const version='air-staging-3'
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(['./', './app.js','./map.js','./wind.js','./manifest.webmanifest','./192.png','./512.png'])).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('air-staging-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope)||e.request.url.endsWith('data.json'))return
 e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)))
}

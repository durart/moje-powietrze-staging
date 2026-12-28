const version='air-staging-8'
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(['./', './advice.js?v=061','./forecast.js?v=061','./app.js?v=061','./map.js?v=061','./wind.js?v=061','./leaflet.js','./leaflet.css','./manifest.webmanifest','./192.png','./512.png'])).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('air-staging-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope)||e.request.url.endsWith('data.json'))return
 e.respondWith(fetch(e.request,{cache:'no-cache'}).catch(()=>caches.match(e.request,{ignoreSearch:true})))
}

// Lets the home screen app open with no wifi. Always tries the network first, so a new version shows as soon as there is a connection;
// the copy kept here is only used when the network fails. Live mode (vivo/) still needs the internet to connect phones.
const C='lgf-1',CORE=['./','shared.js','arbol.js','vendor/qrcode.js','manifest.webmanifest','icon-192.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const bare=r.url.split('?')[0]; // shared.js?v=11 is also kept as plain shared.js
  e.respondWith(fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const a=res.clone(),b=res.clone();caches.open(C).then(c=>{c.put(r,a);if(bare!==r.url)c.put(bare,b)})}return res})
    .catch(()=>caches.match(r).then(m=>m||caches.match(bare)).then(m=>m||(r.mode==='navigate'?caches.match('./'):Response.error()))))});

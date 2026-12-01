/* Sorto : fonctionnement hors connexion (cache de l'appli et des photos déjà vues) */
const V='sorto-v8';
const SHELL=['./','./index.html','./lib.css','./app.css','./europe.js','./geo.js','./lib-qrcode.min.js','./data.js','./photos.js','./desc.js','./art.js','./core.js','./views1.js','./views2.js','./app.js','./features.js','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 if(u.origin===location.origin&&/\.(html|js|css|webmanifest)$|\/$/.test(u.pathname)){
  e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));return res}).catch(()=>caches.match(r)));return}
 if(u.origin===location.origin||/cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com/.test(u.host)){
  e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res})))}
});

self.addEventListener('notificationclick',e=>{e.notification.close();const h=(e.notification.data&&e.notification.data.hash)||'';e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{const base=self.registration.scope;for(const c of cs){if(c.url.startsWith(base)){c.focus();if(h)c.navigate(base+'#'+h);return}}return clients.openWindow(base+(h?'#'+h:''))}))});

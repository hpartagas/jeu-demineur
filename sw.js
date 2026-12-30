// Copie complète du jeu sur le téléphone. Changer VERSION à chaque livraison.
const VERSION='1.0',CACHE='demineur-'+VERSION;
const FICHIERS=['./','index.html','decors.js','jeu.js','manifest.webmanifest','icone-192.png','icone-512.png','icone-masque-512.png',...['eau','rayon0','rayon1','mer-gris','mer-bleue','mine0','mine1','mine2','chaine','mouette'].map(n=>n+'.webp')];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FICHIERS.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>k.startsWith('demineur-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(caches.open(CACHE).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request))))});

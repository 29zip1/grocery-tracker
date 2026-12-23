// Guarda o app no aparelho para abrir sem internet. Atualiza só quando você toca em "Atualizar".
const CACHE='gt-1.1.2';
const ARQUIVOS=['./','index.html','css/app.css?v=4','js/icones.js?v=4','js/leitura.js?v=4','js/app.js?v=4','data/base.json','data/nomes.json','vendor/xlsx.mini.min.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ARQUIVOS.map(u=>new Request(u,{cache:'reload'}))))); });
// cache:'reload' = sempre baixa do site na instalação, nunca usa cópia velha guardada pelo navegador
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener('message',e=>{ if(e.data==='atualizar') self.skipWaiting(); });
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET') return;
  e.respondWith(caches.match(e.request,{ignoreSearch:false}).then(r=>r||caches.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request).catch(()=>caches.match('index.html'))));
});

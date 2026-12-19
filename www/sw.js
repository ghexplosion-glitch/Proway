const VERSION='proway-v1.27.0';
const ASSETS=['./','index.html','app.css','quick-quote.css','app.js','print-parts.js','print-parts-ui.js','quote-presentation.js','platform.js','cloud-config.js','operations.js','lifecycle.js','workflow.js','pricing.js','collaboration-core.js','collaboration.js','presentation-order.js','design-editor.js','extras.js','finance.js','supplier-payments.js','supplier-payments-ui.js','cuts.js','labels.js','design-batch.js','person-order.js','order-designs.js','order-tools.js','delivery-ui.js','quick-quote-totals.js','quick-quote.js','logo.png','manifest.webmanifest','icons/icon-white-v16-192.png','icons/icon-white-v16-512.png','vendor/lucide.min.js','vendor/jspdf.umd.min.js','vendor/jspdf.plugin.autotable.min.js','vendor/exceljs.min.js','vendor/supabase.min.js','designs/rojo-front.png','designs/rojo-back.png','designs/azul-front.png','designs/azul-back.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(VERSION).then(cache=>cache.addAll(ASSETS))));
self.addEventListener('activate',event=>event.waitUntil(Promise.all([caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('proway-v')&&key!==VERSION).map(key=>caches.delete(key)))),self.clients.claim()])));
self.addEventListener('message',event=>{if(event.data?.type==='ACTIVATE_UPDATE')self.skipWaiting();});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
  event.respondWith(caches.open(VERSION).then(async cache=>{
    const cached=await cache.match(event.request,{ignoreSearch:event.request.mode==='navigate'});
    if(cached)return cached;
    if(event.request.mode==='navigate')return cache.match('index.html');
    return fetch(event.request);
  }));
});


/* Le Porré · service worker: solo recibe avisos (push) y abre la app al tocarlos. No guarda nada en caché. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{
  let d={};try{d=e.data.json()}catch(_){}
  e.waitUntil(self.registration.showNotification(d.title||'Le Porré',{body:d.body||'',tag:d.tag||undefined,icon:'apple-touch-icon.png',badge:'apple-touch-icon.png',data:{url:d.url||'./'}}))});
self.addEventListener('notificationclick',e=>{
  e.notification.close();const url=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    for(const c of cs){if(c.url.startsWith(self.registration.scope)){return c.navigate(url).then(w=>(w||c).focus()).catch(()=>c.focus())}}
    return self.clients.openWindow(url)}))});

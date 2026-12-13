'use strict';
const CACHE='ascend-mobile-2.0.0-beta.12',scope=self.registration.scope;
const STATIC=['index.html','offline.html','manifest.webmanifest','assets/ascend-logo.svg','assets/icon.svg','assets/icon-192.png','assets/icon-512.png',...['pose','voice','guided','profile','evolution','media','challenges','coach-chat','body-scan','avatar','layout','notifications','cloud-config','cloud','mobile'].map(n=>n+'.js?v=2.0.0-beta.12')].map(p=>new URL(p,scope).href);
const ROOT=new URL('./',scope).href,INDEX=new URL('index.html',scope).href;
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(STATIC.map(u=>new Request(u,{cache:'reload',credentials:'omit'}))))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('ascend-mobile-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const u=new URL(event.request.url);
 if(event.request.method!=='GET'||u.origin!==self.location.origin)return;
 // No caching of account data, OAuth redirects, camera models, or external SDKs.
 if(event.request.mode==='navigate'&&!u.search&&[ROOT,INDEX].includes(u.href)){event.respondWith(fetch(event.request).catch(()=>caches.open(CACHE).then(c=>c.match(INDEX)).then(r=>r||Response.error())));return;}
 if(u.href.startsWith(new URL('assets/illustrations/',scope).href)&&/\.webp$/.test(u.pathname)&&!u.search){event.respondWith(caches.open(CACHE).then(async cache=>{try{const r=await fetch(event.request);if(r.ok&&r.headers.get('content-type')?.startsWith('image/'))await cache.put(event.request,r.clone());return r;}catch{return await cache.match(event.request)||Response.error();}}));return;}
 if(STATIC.includes(u.href)&&u.href!==INDEX){event.respondWith(fetch(event.request).catch(()=>caches.open(CACHE).then(c=>c.match(u.href)).then(r=>r||Response.error())));}
});
self.addEventListener('push',e=>{let data;try{data=e.data?.json();}catch{return;}if(data?.kind!=='birthday')return;e.waitUntil(self.registration.showNotification('Happy birthday from ASCEND!',{body:'Wishing you a wonderful year of strength and new achievements.',icon:new URL('assets/icon-192.png',scope).href,tag:'ascend-birthday',data:{kind:'birthday'}}));});
self.addEventListener('notificationclick',e=>{if(e.notification.data?.kind!=='birthday')return;e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async list=>{const url=new URL('./#dashboard',scope).href;const client=list.find(c=>c.url.startsWith(scope));if(client){await client.focus();await client.navigate(url);return;}await self.clients.openWindow(url);}));});

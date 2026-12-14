self.addEventListener('install',function(e){e.waitUntil(caches.open('umar-v1').then(function(c){return c.addAll(['./','index.html','manifest.json'])}));self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(clients.claim())});
self.addEventListener('fetch',function(e){var u=new URL(e.request.url);if(u.origin!==location.origin)return;e.respondWith(fetch(e.request).catch(function(){return caches.match(e.request)}))});

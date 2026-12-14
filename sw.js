'use strict';
var VERSION='21';
var CACHE='rheinwetter-shell-v'+VERSION;
var FILES=['./','./index.html','./assets/css/style.css?v='+VERSION,'./assets/js/weather-core.js?v='+VERSION,'./assets/js/city/city-world.js?v='+VERSION,'./assets/js/city/city-renderer.js?v='+VERSION,'./assets/js/city/city-procedural.js?v='+VERSION,'./assets/js/city/city.js?v='+VERSION,'./assets/js/app.js?v='+VERSION,'./assets/icons/icon.svg?v='+VERSION,'./manifest.webmanifest?v='+VERSION];
self.addEventListener('install',function(event){event.waitUntil(caches.open(CACHE).then(function(cache){return cache.addAll(FILES);}).then(function(){return self.skipWaiting();}));});
self.addEventListener('activate',function(event){event.waitUntil(caches.keys().then(function(keys){return Promise.all(keys.filter(function(k){return k.indexOf('rheinwetter-shell-')===0&&k!==CACHE;}).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();}));});
self.addEventListener('fetch',function(event){
  var url=new URL(event.request.url);
  // Forecast data is handled by the timestamped application cache, never by SW.
  if(event.request.method!=='GET'||url.origin!==self.location.origin)return;
  var allowed=FILES.some(function(f){return new URL(f,self.location.href).pathname===url.pathname;});if(!allowed)return;
  event.respondWith(fetch(event.request,{cache:'no-cache'}).then(function(response){if(response.ok&&response.type==='basic'&&!response.redirected){var copy=response.clone();event.waitUntil(caches.open(CACHE).then(function(cache){return cache.put(event.request,copy);}));}return response;}).catch(function(){return caches.match(event.request).then(function(cached){if(cached)return cached;if(event.request.mode==='navigate')return caches.match('./index.html').then(function(page){return page||Response.error();});return Response.error();});}));
});


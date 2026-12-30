const CACHE="horanet-app-shell-v66";
const ASSETS=[
 "./","./index.html","./services.html","./services-catalog.js","./tailwind.css","./design-system.css","./styles.css","./admin.css","./admin.html","./admin.js","./admin-marketplace.html","./admin-marketplace.js","./manifest.webmanifest","./favicon.png",
 "./about.html","./centers.html","./centers.js","./join-centers.html","./join-centers.js",
 "./login.html","./login.js","./register.html","./register.js","./auth.css",
 "./founder.html","./founder.css","./provider.html","./provider.js","./center.html","./center.js",
 "./orders.html","./orders.js","./alerts.html","./alerts.js","./admin-alert-bank.html","./admin-alert-bank.js","./admin-alert-operations.html","./admin-alert-operations.js","./admin-alert-finance.html","./admin-alert-finance.js","./marketplace.css","./assistant-chat.css","./assistant-chat.js","./assistant-widget.css","./shared-nav.js",
 "./home-marketplace.js","./homepage.js","./assets/service-covers/digital.svg","./assets/service-covers/admin.svg","./assets/service-covers/vehicle.svg","./assets/service-covers/tax.svg","./assets/service-covers/insurance.svg","./assets/service-covers/business.svg","./assets/enamad-placeholder.svg","./services/online-cafenet.html","./services/online-cafenet.js"
];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
 if(event.request.method!=="GET")return;
 const url=new URL(event.request.url);
 if(url.origin!==location.origin)return;
 const request=event.request;
 if(request.mode==="navigate"||request.destination==="document"){
  event.respondWith(fetch(request).then(response=>{
   if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(request,copy));}
   return response;
  }).catch(()=>caches.match(request).then(cached=>cached||new Response(
   "<!doctype html><html lang=\"fa\" dir=\"rtl\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>اتصال در دسترس نیست</title><body style=\"font-family:Tahoma,sans-serif;padding:2rem;line-height:2\"><h2>اتصال اینترنت در دسترس نیست</h2><p>برای مشاهده این صفحه دوباره تلاش کنید.</p></body></html>",
   {status:503,headers:{"Content-Type":"text/html; charset=utf-8"}}
  ))));
  return;
 }
 event.respondWith(caches.match(request).then(cached=>{
  const refresh=fetch(request).then(response=>{
   if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(request,copy));}
   return response;
  }).catch(()=>null);
  if(cached){event.waitUntil(refresh);return cached;}
  return refresh.then(response=>response||new Response("Network unavailable",{status:504,headers:{"Content-Type":"text/plain; charset=utf-8"}}));
 }));
});

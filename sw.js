const V='sos-guard-v11';
const FILES=['./','index.html','style.css','app.js','manifest.json','icon.svg','jsQR.js','logo.png'];
self.addEventListener('install',e=>{
 e.waitUntil(caches.open(V).then(c=>Promise.all(FILES.map(f=>c.add(new Request(f,{cache:'reload'})).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{
 e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;
 const u=new URL(r.url);if(u.origin!==location.origin)return;
 e.respondWith(fetch(r.url,{cache:'no-cache'}).then(res=>{
  if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r.url,cp))}
  return res}).catch(()=>caches.match(r.url,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('index.html'):Response.error()))))});

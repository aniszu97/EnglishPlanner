/* Lets the planner open without internet. New files are picked up the next time it is opened online. */
const V='planner-1',FILES=['./','index.html','app.js','docx.js','shim.js','lib-jspdf.js','lib-autotable.js','lib-pdf.js','lib-pdf.worker.js','logo.png','dv.ttf','dvb.ttf','icon-192.png','icon-512.png','icon-mask.png','manifest.webmanifest'];
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)))});
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url),mine=u.origin===location.origin,font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);if(r.method!=='GET'||(!mine&&!font))return;
 const put=x=>{if(x.ok||x.type==='opaque'){const k=x.clone();caches.open(V).then(c=>c.put(r,k))}return x};
 // code: newest first, the saved copy when offline. Large libraries and fonts: the saved copy first
 e.respondWith(/lib-|\.ttf$|\.png$/.test(u.pathname)||font?caches.match(r).then(h=>h||fetch(r).then(put)):fetch(r).then(put).catch(()=>caches.match(r,{ignoreSearch:true}).then(h=>h||caches.match('index.html'))))});

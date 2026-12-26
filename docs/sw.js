/* يحفظ ملفات التطبيق ليعمل دون إنترنت. لا يلمس بيانات المستخدم */
const C='masareef-c9ff0315572b',FILES=['./','manifest.webmanifest','arabic.woff2','latin.woff2','icon-180.png','icon-192.png','icon-512.png'];
addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('masareef-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 e.respondWith(caches.open(C).then(c=>c.match(r.mode==='navigate'?'./':r,{ignoreSearch:true})).then(m=>m||fetch(r)))});

// Luôn lấy bản mới từ mạng trước; mất mạng hoặc mạng quá chậm (5 giây) thì dùng bản đã lưu.
const CACHE = 'blanche-news-1';
const SHELL = ['./', 'app.css', 'app.js', 'manifest.webmanifest', 'icon-192.png'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
});
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  // các app khác trên cùng tên miền github.io dùng chung kho: chỉ xóa kho cũ của chính mình
  for (const k of await caches.keys()) if (k.startsWith('blanche-news-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const net = fetch(e.request, { cache: 'no-cache' }).then(async (r) => { if (r.ok) await cache.put(e.request, r.clone()); return r; });
    e.waitUntil(net.catch(() => {}));
    const old = await cache.match(e.request, { ignoreSearch: true });
    if (!old) return net;
    const r = await Promise.race([net.catch(() => null), new Promise((ok) => setTimeout(ok, 5000))]);
    return r?.ok ? r : old;
  })());
});

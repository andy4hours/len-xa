// Đổi số phiên bản mỗi lần sửa app để máy người dùng tải bản mới.
const APP = 'xa-app-5', HEAVY = 'xa-mp-1';
const CORE = ['./', 'index.html', 'styles.css', 'manifest.webmanifest', 'js/app.js', 'js/rig.js', 'js/body3d.js', 'js/pose3.js', 'js/muscles.js', 'assets/body.json', 'assets/body.bin', 'js/exercises.js', 'js/program.js', 'js/game.js', 'js/bosses.js', 'js/store.js', 'js/camera.js', 'js/coach.js', 'icons/icon-192.png', 'icons/icon-512.png',
  ...['latin', 'vietnamese'].flatMap(s => [...[400, 600, 700].map(w => `fonts/bvp-${s}-${w}.woff2`), `fonts/bc-${s}-700.woff2`])];
self.addEventListener('install', e => e.waitUntil(caches.open(APP).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('xa-') && n !== APP && n !== HEAVY).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const heavy = u.pathname.includes('/vendor/mp/');
  e.respondWith((async () => {
    const c = await caches.open(heavy ? HEAVY : APP), hit = await c.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    try { const r = await fetch(e.request); if (r.status === 200) e.waitUntil(c.put(e.request, r.clone()).catch(() => { })); return r; }
    catch (err) { if (e.request.mode === 'navigate') { const h = await c.match('index.html'); if (h) return h; } throw err; }
  })());
});

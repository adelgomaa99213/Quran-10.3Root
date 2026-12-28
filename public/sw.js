// Service Worker: تخزين صور المصحف والبيانات والتلاوات للاستخدام دون إنترنت.
const SHELL = 'qm-shell-v2', AUDIO = 'qm-audio', API = 'qm-api';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));

async function rangeFrom(req, res) {
  const m = /bytes=(\d+)-(\d*)/.exec(req.headers.get('range') || '');
  if (!m || res.type === 'opaque' || res.status !== 200) return res;
  const buf = await res.arrayBuffer(), start = +m[1], end = m[2] ? +m[2] : buf.byteLength - 1;
  return new Response(buf.slice(start, end + 1), { status: 206, headers: { 'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${start}-${end}/${buf.byteLength}`, 'Content-Length': String(end - start + 1) } });
}
async function networkFirst(req, name) {
  const c = await caches.open(name);
  try { const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r; }
  catch (e) { const m = await c.match(req); if (m) return m; throw e; }
}
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (/everyayah\.com|mp3quran\.net/.test(u.hostname)) {                        // التلاوات: من التخزين أولاً
    e.respondWith((async () => { const c = await caches.open(AUDIO); const m = await c.match(u.href); return m ? rangeFrom(r, m) : fetch(r); })());
  } else if (/api\.quran\.com|cdn\.jsdelivr\.net/.test(u.hostname)) {
    e.respondWith(networkFirst(r, API));
  } else if (u.origin === location.origin) {
    e.respondWith(networkFirst(r, SHELL));
  }
});

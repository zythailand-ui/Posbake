// ระบบออฟไลน์ของ POS: เก็บตัวหน้าเว็บและไลบรารีไว้ในเครื่อง ให้เปิดได้แม้ไม่มีอินเทอร์เน็ต
// (ข้อมูลสินค้าและยอดขายเก็บแยกโดย Firestore ในเครื่องอยู่แล้ว)
const C = 'posbake-v1';
const CORE = ['./', './index.html'];
const FB = 'https://www.gstatic.com/firebasejs/10.14.1/';
const LIBS = [FB + 'firebase-app.js', FB + 'firebase-auth.js', FB + 'firebase-firestore.js'];
const CDN = ['www.gstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

async function precache() {
  const c = await caches.open(C);
  await c.addAll(CORE).catch(() => {});
  await Promise.all(LIBS.map(u => fetch(u, { mode: 'cors' }).then(r => r.ok && c.put(u, r)).catch(() => {})));
}

self.addEventListener('install', e => { e.waitUntil(precache().then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => {
  if (e.data && e.data.type === 'precache') {
    e.waitUntil(precache().then(() => e.ports[0] && e.ports[0].postMessage('ok')));
  }
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (u.origin === location.origin) {
    // ตัวแอป: ใช้ของใหม่จากเน็ตก่อน ถ้าไม่มีเน็ตใช้ที่เก็บไว้
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); }
      return res;
    }).catch(() => caches.match(r, { ignoreSearch: true }).then(h => h || caches.match('./index.html'))));
    return;
  }
  if (CDN.includes(u.hostname)) {
    // ไลบรารีและฟอนต์: ใช้ที่เก็บไว้ก่อน
    e.respondWith(caches.match(r).then(h => h || fetch(r).then(res => {
      if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); }
      return res;
    })));
  }
});

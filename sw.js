// แอพนักเรียน/การบ้าน — เปลี่ยนเลขเวอร์ชันทุกครั้งที่แก้ไฟล์ เพื่อให้มือถือโหลดของใหม่
const CACHE = 'นักเรียน-v11';
const FILES = ['./', 'index.html', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png',
  'icons/apple-touch-icon.png', 'icons/favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('นักเรียน-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;            // คำขอข้อมูล (POST ไป Apps Script) ไม่ผ่านแคช
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // ไฟล์ของแอพ: ลองเน็ตก่อน แต่ถ้าเกิน 3 วินาที (เน็ตมือถืออ่อน) ใช้ของที่เก็บไว้ทันที แล้วอัปเดตแคชเบื้องหลัง
    const net = fetch(req).then(r => {
      if (r && r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return r;
    });
    const fromCache = () => caches.match(req).then(r => r || caches.match('index.html'));
    e.respondWith(new Promise(resolve => {
      let done = false;
      const finish = r => { if (!done && r) { done = true; resolve(r); } };
      const t = setTimeout(() => fromCache().then(r => r && finish(r)), 3000);
      net.then(r => { clearTimeout(t); finish(r); })
        .catch(() => { clearTimeout(t); fromCache().then(r => finish(r || Response.error())); });
    }));
    e.waitUntil(net.catch(() => {}));
  } else if (/(fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net)$/.test(url.hostname)) {
    // ฟอนต์และตัวแสดงสูตรคณิต: เก็บไว้ใช้ซ้ำ
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res;
    })));
  }
});

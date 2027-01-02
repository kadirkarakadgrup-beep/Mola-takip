// Hm uygulaması: internetsiz açılış. Kendi dosyalarımız önce internetten (güncel kalsın), yoksa cihazdan; sabit sürümlü kütüphaneler cihazdan.
const AD = 'hm-v3';
const DOSYA = ["./", "index.html", "gas-shim.js?v=192", "ai-rapor.js"];
const KUTUPHANE = [
  "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js",
  "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage-compat.js",
  "https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js"
];
const CDN = /^https:\/\/(www\.gstatic\.com\/firebasejs|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)/;
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(AD).then(c => Promise.all(DOSYA.map(u => c.add(u).catch(() => {}))
    .concat(KUTUPHANE.map(u => fetch(u, { mode: 'no-cors' }).then(r => c.put(u, r)).catch(() => {}))))));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
async function cevap(req, sabit) {
  const c = await caches.open(AD), kayitli = () => c.match(req).then(r => r || (sabit ? null : c.match(req, { ignoreSearch: true })));
  if (sabit) { const r = await kayitli(); if (r) return r; }
  const ag = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()).catch(() => {}); return r; });
  if (sabit) return ag;
  const sure = new Promise(ok => setTimeout(ok, 4000)).then(kayitli);   // zayıf internette bekletme
  try { return (await Promise.race([ag, sure])) || (await ag); }
  catch (e) { const r = await kayitli(); if (r) return r; throw e; }
}
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (CDN.test(req.url)) e.respondWith(cevap(req, true));
  else if (url.origin === self.location.origin) e.respondWith(cevap(req, false));
});

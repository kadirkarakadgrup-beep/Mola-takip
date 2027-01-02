/* 📸 Instagram: videoyu seç, sıraya ekle ya da hemen paylaş (paylaşımı Google Script yapar) */
(() => {
  const MAX = 30 * 1024 * 1024;
  const owner = () => window.__ADM && window.__ADM.role === 'owner';
  const open = async () => {
    let c = {};
    try { const d = await window.col('cfg').doc('instagram').get(); c = d.exists ? d.data() : {}; } catch (e) { alert('Ayarlar yüklenemedi, tekrar dene'); return; }
    const ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147482500;overflow:auto;background:#111827;color:#fff;padding:16px';
    const inp = 'width:100%;box-sizing:border-box;padding:12px;border-radius:10px;font-size:16px;margin-top:6px';
    const btn = (id, t, bg) => '<button type="button" id="' + id + '" style="width:100%;margin-top:10px;padding:13px;border:0;border-radius:12px;font-weight:800;color:#fff;background:' + (bg || '#2563eb') + '">' + t + '</button>';
    ov.innerHTML = btn('igX', 'Kapat', '#b91c1c') + '<h3>📸 Instagram</h3>'
      + '<input id="igFile" type="file" accept="video/mp4,video/quicktime" style="' + inp + '"><textarea id="igText" rows="3" placeholder="Paylaşım yazısı" style="' + inp + '"></textarea>'
      + btn('igAdd', '🕕 Sıraya ekle (günde 3: 12, 18, 21)') + btn('igNow', '🚀 Hemen paylaş', '#c026d3')
      + '<p id="igMsg" style="font-weight:800"></p><div id="igList"></div>'
      + '<details' + (c.url ? '' : ' open') + ' style="margin-top:16px"><summary style="font-weight:800">⚙️ Bağlantı ayarı</summary><input id="igUrl" placeholder="Google Script adresi (…/exec)" style="' + inp + '"><input id="igKey" placeholder="Anahtar" style="' + inp + '">' + btn('igSave', '💾 Kaydet') + '</details>';
    document.body.appendChild(ov);
    const $ = id => ov.querySelector('#' + id);
    const yon = !!owner();   // personel yalnız sıraya ekler
    if (!yon) { $('igNow').hidden = true; $('igNow').style.display = 'none'; ov.querySelector('details').style.display = 'none'; }
    const say = (t, bad) => { $('igMsg').textContent = t; $('igMsg').style.color = bad ? '#f87171' : '#4ade80'; };
    $('igUrl').value = c.url || ''; $('igKey').value = c.key || '';
    const post = async data => {
      if (!c.url || !c.key) throw new Error(yon ? 'Önce bağlantı ayarını kaydet' : 'Bağlantı kurulmamış, yöneticiye söyle');
      const r = await fetch(c.url, { method: 'POST', body: JSON.stringify(Object.assign({ key: c.key }, data)) });
      const j = await r.json(); if (!j.ok) throw new Error(j.err || 'Olmadı'); return j;
    };
    let busy = false;
    const run = async fn => {
      if (busy) { say('Bekle, işlem sürüyor…'); return; }
      busy = true; try { await fn(); } catch (e) { say(e.message, true); } busy = false;
    };
    const list = async () => {
      const j = await post({ is: 'liste' }), box = $('igList');
      box.innerHTML = '<h4>Sırada ' + j.sira.length + ' video</h4>';
      j.sira.forEach(v => {
        const d = document.createElement('div'); d.style.cssText = 'display:flex;gap:8px;align-items:center;margin:6px 0';
        const s = document.createElement('span'); s.style.cssText = 'flex:1;word-break:break-all'; s.textContent = v.ad.replace(/^\d{8}_\d{6}_/, '') + (v.yazi ? ' — ' + v.yazi : '');
        const x = document.createElement('button'); x.type = 'button'; x.textContent = '🗑'; x.style.cssText = 'width:auto;margin:0;padding:8px 12px';
        x.onclick = () => run(async () => { await post({ is: 'sil', id: v.id }); await list(); say('Sıradan silindi'); });
        if (yon) d.append(s, x); else d.append(s); box.appendChild(d);
      });
    };
    const add = now => run(async () => {
      const f = $('igFile').files[0];
      if (!f) throw new Error('Önce video seç');
      if (f.size > MAX) throw new Error('Video 30 MB’tan büyük, daha kısa ya da düşük çözünürlükte seç');
      say('⏳ Video yükleniyor, ekranı kapatma…');
      const video = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(f); });
      const j = await post({ is: 'ekle', video, ad: f.name, tur: f.type, yazi: $('igText').value.trim() });
      $('igFile').value = ''; $('igText').value = '';
      if (now) { say('⏳ Instagram’a gönderiliyor, birkaç dakika sürebilir…'); await post({ is: 'simdi', id: j.id }); say('✅ Instagram’da paylaşıldı'); }
      else say('✅ Sıraya eklendi');
      await list();
    });
    $('igX').onclick = () => ov.remove();
    $('igAdd').onclick = () => add(false);
    $('igNow').onclick = () => { if ($('igNow').dataset.ok) { delete $('igNow').dataset.ok; $('igNow').textContent = '🚀 Hemen paylaş'; add(true); } else { $('igNow').dataset.ok = '1'; $('igNow').textContent = 'Emin misin? Tekrar dokun'; } };
    $('igSave').onclick = () => run(async () => {
      const v = { url: $('igUrl').value.trim(), key: $('igKey').value.trim() };
      if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(v.url) || !v.key) throw new Error('Adres /exec ile bitmeli, anahtar boş olmamalı');
      await window.col('cfg').doc('instagram').set(v); c = v; await list(); say('Bağlantı tamam ✅');
    });
    if (c.url) run(list);
  };
  const b = document.createElement('button');
  b.id = 'igBtn'; b.type = 'button'; b.textContent = '📸 Instagram'; b.onclick = open; b.hidden = true;
  b.style.cssText = 'position:fixed;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 200px);z-index:900;width:auto;margin:0;border:0;border-radius:999px;padding:11px 15px;background:#c026d3;color:#fff;font-weight:800';
  document.body.appendChild(b);
  const giris = () => owner() || [...document.querySelectorAll('button[data-k="pf"]')].some(x => x.getClientRects().length);   // alt menü görünüyorsa uygulamaya girilmiş
  setInterval(() => { const h = !giris() || document.body.classList.contains('kp-acik'); if (b.hidden !== h) b.hidden = h; }, 1000);
})();

/* ✉️ Rapor maili: uygulamada bir rapor dosyası üretilince kayıtlı adreslere otomatik gönderir */
(() => {
  const blobs = new Map(), sent = new Map();
  let cfg = null;
  const load = async () => {
    try { const d = await window.col('cfg').doc('mail').get(); cfg = d.exists ? d.data() : {}; } catch (e) { cfg = null; }
    return cfg;
  };
  const toast = (t, bad) => {
    const d = document.createElement('div'); d.textContent = t;
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:90px;z-index:2147483600;padding:12px;border-radius:12px;font-weight:800;text-align:center;color:#fff;background:' + (bad ? '#b91c1c' : '#15803d');
    document.body.appendChild(d); setTimeout(() => d.remove(), 5000);
  };
  const post = async (c, data) => {
    const r = await fetch(c.url, { method: 'POST', body: JSON.stringify(Object.assign({ key: c.key, to: c.to }, data)) });
    const j = await r.json(); if (!j.ok) throw new Error(j.err || 'Gönderilemedi');
  };
  const b64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(b); });

  const report = async (blob, name) => {
    const c = cfg || await load();
    if (!c || !c.auto || !c.url || !(c.to || []).length || !/\.(xlsx|xls|pdf)$/i.test(name)) return;
    const words = String(c.only || '').toLocaleLowerCase('tr').split(',').map(x => x.trim()).filter(Boolean);
    if (words.length && !words.some(w => name.toLocaleLowerCase('tr').includes(w))) return;
    const k = name + blob.size; if (Date.now() - (sent.get(k) || 0) < 60000) return; sent.set(k, Date.now());
    try { await post(c, { subject: 'Rapor: ' + name, name: name, mime: blob.type || 'application/octet-stream', file: await b64(blob) }); toast('✉️ Mail gönderildi: ' + name); }
    catch (e) { sent.delete(k); toast('✉️ Mail gönderilemedi: ' + e.message, true); }
  };

  // indirilen dosyaları yakala (indirme aynen devam eder)
  const make = URL.createObjectURL.bind(URL);
  URL.createObjectURL = o => { const u = make(o); if (o instanceof Blob) { blobs.set(u, o); setTimeout(() => blobs.delete(u), 30000); } return u; };
  const seen = a => { const b = a && a.download && blobs.get(a.href); if (b) report(b, a.download); };
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { seen(this); return click.apply(this, arguments); };
  const disp = HTMLAnchorElement.prototype.dispatchEvent;
  HTMLAnchorElement.prototype.dispatchEvent = function (ev) { if (ev && ev.type === 'click') seen(this); return disp.apply(this, arguments); };

  if (navigator.share) {   // "Paylaş" ile giden rapor dosyaları
    const share = navigator.share.bind(navigator);
    navigator.share = d => { const p = share(d); ((d && d.files) || []).forEach(f => report(f, f.name)); return p; };
  }

  const open = async () => {
    const c = await load(); if (!c) return toast('Ayarlar yüklenemedi, tekrar dene', true);
    const ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147482500;overflow:auto;background:#111827;color:#fff;padding:16px';
    const f = (id, label, val, ph) => '<label style="display:block;font-weight:700;margin:12px 0 4px">' + label + '</label><input id="' + id + '" autocomplete="off" style="width:100%;box-sizing:border-box;padding:12px;border-radius:10px;font-size:16px" placeholder="' + ph + '">';
    const btn = (id, t) => '<button type="button" id="' + id + '" style="width:100%;margin-top:10px;padding:13px;border:0;border-radius:12px;font-weight:800;background:#2563eb;color:#fff">' + t + '</button>';
    ov.innerHTML = btn('mlX', 'Kapat') + '<h3>✉️ Rapor maili</h3>' + f('mlUrl', 'Google Script adresi', '', 'https://script.google.com/macros/s/…/exec') + f('mlKey', 'Anahtar', '', 'Script’teki ANAHTAR')
      + '<label style="display:block;font-weight:700;margin:12px 0 4px">Alıcılar (her satıra bir adres)</label><textarea id="mlTo" rows="4" style="width:100%;box-sizing:border-box;padding:12px;border-radius:10px;font-size:16px"></textarea>'
      + f('mlOnly', 'Sadece adında şu geçenler (boşsa hepsi)', '', 'kasa, ciro')
      + '<label style="display:block;margin-top:12px;font-weight:700"><input type="checkbox" id="mlAuto"> Rapor üretilince otomatik gönder</label>' + btn('mlS', '💾 Kaydet') + btn('mlT', '🧪 Test maili gönder');
    document.body.appendChild(ov);
    const $ = id => ov.querySelector('#' + id);
    $('mlUrl').value = c.url || ''; $('mlKey').value = c.key || ''; $('mlTo').value = (c.to || []).join('\n'); $('mlOnly').value = c.only || ''; $('mlAuto').checked = !!c.auto;
    const read = () => {
      const v = { url: $('mlUrl').value.trim(), key: $('mlKey').value.trim(), only: $('mlOnly').value.trim(), auto: $('mlAuto').checked, to: $('mlTo').value.split(/[\s,;]+/).filter(Boolean) };
      if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(v.url)) throw new Error('Script adresi /exec ile bitmeli');
      if (!v.key || !v.to.length || v.to.some(x => !/^[^@]+@[^@]+\.[^@]+$/.test(x))) throw new Error('Anahtarı ve alıcı adreslerini kontrol et');
      return v;
    };
    $('mlX').onclick = () => ov.remove();
    $('mlS').onclick = async () => { try { const v = read(); await window.col('cfg').doc('mail').set(v); cfg = v; toast('Kaydedildi ✅'); } catch (e) { toast(e.message, true); } };
    $('mlT').onclick = async () => { try { await post(read(), { subject: 'Test maili' }); toast('Test maili gönderildi ✅'); } catch (e) { toast(e.message, true); } };
  };

  const btn = document.createElement('button');
  btn.id = 'mlBtn'; btn.type = 'button'; btn.textContent = '✉️ Mail'; btn.onclick = open; btn.hidden = true;
  btn.style.cssText = 'position:fixed;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 148px);z-index:900;width:auto;margin:0;border:0;border-radius:999px;padding:11px 15px;background:#1f2937;color:#fff;font-weight:800';
  document.body.appendChild(btn);
  setInterval(() => {   // yalnız ana yöneticiye, açık pencere yokken görünür
    const h = !(window.__ADM && window.__ADM.role === 'owner') || document.body.classList.contains('kp-acik');
    if (btn.hidden !== h) btn.hidden = h;
    if (!h && !cfg) load();
  }, 1000);
})();

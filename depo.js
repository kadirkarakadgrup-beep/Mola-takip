/* 📦 Depo girişi: etiket fotoğrafı okunur, ürünler listelenir, depo-sablon.xlsx doldurulup indirilir */
(() => {
  const SIFRE = '1234';
  const DEPOLAR = ['Soğuk Depo', 'Kuru Depo', 'Donuk Depo', 'Bar / İçecek'];
  const BIRIM = ['Kg', 'Litre', 'Adet', 'Koli', 'Paket'];

  // ---- Excel: şablonun grafikleri ve renkleri korunur, yalnız satırlar yazılır ----
  const xmlEsc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '');
  const seri = iso => { const [y, m, d] = iso.split('-').map(Number); return (Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000; };
  const doldur = (xml, liste) => {
    const satir = n => (xml.match(new RegExp('<row r="' + n + '"[^>]*>[\\s\\S]*?</row>')) || [])[0] || '';
    const stil = n => { const o = {}; satir(n).replace(/<c r="([A-K])\d+"[^>]*? s="(\d+)"/g, (a, k, s) => { o[k] = s; }); return o; };
    const stiller = [stil(4), stil(5)];
    const toplam = (xml.match(/<row r="(\d+)"[^>]*>(?:(?!<\/row>)[\s\S])*?SUM\(C4:C\d+\)[\s\S]*?<\/row>/) || []);
    if (!toplam[0]) throw new Error('Şablonda toplam satırı bulunamadı');
    const n = liste.length, son = 3 + n;
    const rows = liste.map((u, i) => {
      const r = 4 + i, s = stiller[i % 2];
      const c = (k, ic, t) => '<c r="' + k + r + '" s="' + (s[k] || 0) + '"' + (t ? ' t="' + t + '"' : '') + '>' + ic + '</c>';
      const yazi = (k, v) => c(k, '<is><t xml:space="preserve">' + xmlEsc(v) + '</t></is>', 'inlineStr');
      const sayi = (k, v) => c(k, v === '' || v == null ? '' : '<v>' + (Number(String(v).replace(',', '.')) || 0) + '</v>');
      const f = (k, formul, t) => c(k, '<f>' + xmlEsc(formul) + '</f>', t);
      return '<row r="' + r + '" ht="20.1" customHeight="1">' + yazi('A', u.depo) + yazi('B', u.urun) + sayi('C', u.miktar) + yazi('D', u.birim)
        + c('E', u.skt ? '<v>' + seri(u.skt) + '</v>' : '')
        + f('F', 'IF(E' + r + '="","",E' + r + '-TODAY())') + f('G', 'IF(E' + r + '="","",ROUND((E' + r + '-NOW())*24,1))')
        + f('H', 'IF(E' + r + '="","",IF(G' + r + '<=0,0,MIN(1,G' + r + '/720)))')
        + f('I', 'IF(E' + r + '="","",IF(F' + r + '<0,"SKT GEÇTİ",IF(F' + r + '<=7,"Kritik (Yaklaşıyor)",IF(F' + r + '<=15,"Dikkat (Orta)","Uygun"))))', 'str')
        + sayi('J', u.fazla) + yazi('K', u.not) + '</row>';
    }).join('');
    const yeniToplam = toplam[0].replace(/<row r="\d+"/, '<row r="' + (son + 1) + '"').replace(/<c r="([A-K])\d+"/g, '<c r="$1' + (son + 1) + '"')
      .replace(/([CHJ])4:([CHJ])\d+/g, '$14:$2' + son).replace(/<v>[\s\S]*?<\/v>(?=<\/c>)/g, (v, i, t) => (t.lastIndexOf('<f', i) > t.lastIndexOf('<c ', i) ? '' : v));
    const bas = xml.indexOf('<row r="4"'), bit = xml.indexOf('</sheetData>');
    let out = xml.slice(0, bas) + rows + yeniToplam + xml.slice(bit);
    out = out.replace(/<dimension ref="[^"]*"\/>/, '<dimension ref="A1:K' + (son + 1) + '"/>').replace(/<autoFilter ref="A3:K\d+"/, '<autoFilter ref="A3:K' + son + '"');
    if (son > 99) out = out.replace('sqref="A4:K100"', 'sqref="A4:K2000"');
    return out;
  };
  const excel = async (liste, sablon, JSZip) => {
    const zip = await JSZip.loadAsync(sablon), oku = p => zip.file(p).async('string');
    zip.file('xl/worksheets/sheet1.xml', doldur(await oku('xl/worksheets/sheet1.xml'), liste));
    // eski hesap zinciri ve hazır sonuçlar silinir, Excel açılışta yeniden hesaplar
    zip.remove('xl/calcChain.xml');
    for (const p of ['[Content_Types].xml', 'xl/_rels/workbook.xml.rels']) zip.file(p, (await oku(p)).replace(/<(Override|Relationship)\b[^>]*calcChain[^>]*\/>/g, ''));
    let wb = await oku('xl/workbook.xml');
    wb = /<calcPr/.test(wb) ? wb.replace('<calcPr', '<calcPr fullCalcOnLoad="1"') : wb.replace('</workbook>', '<calcPr fullCalcOnLoad="1"/></workbook>');
    wb = wb.replace(/(_FilterDatabase[^>]*>[^<]*\$K\$)\d+/, '$1' + (3 + liste.length));
    zip.file('xl/workbook.xml', wb);
    let s2 = (await oku('xl/worksheets/sheet2.xml')).replace(/(<\/f>)<v>[^<]*<\/v>/g, '$1');
    if (liste.length > 96) s2 = s2.replace(/\$100\b/g, '$2000');
    zip.file('xl/worksheets/sheet2.xml', s2);
    return zip;
  };
  if (typeof module !== 'undefined') { module.exports = { excel }; return; }

  const jszip = () => window.JSZip ? Promise.resolve(window.JSZip) : new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
    s.onload = () => ok(window.JSZip); s.onerror = () => no(new Error('İnternet bağlantısını kontrol et')); document.head.appendChild(s);
  });

  // ---- fotoğraftan etiket okuma (uygulamadaki Gemini anahtarı) ----
  const anahtar = () => { try { return localStorage.getItem('mola_gemini_key') || ''; } catch (e) { return ''; } };
  const kucult = file => new Promise((ok, no) => {
    const u = URL.createObjectURL(file), i = new Image();
    i.onload = () => { const k = Math.min(1, 1600 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .85).split(',')[1]); };
    i.onerror = () => no(new Error('Fotoğraf açılamadı')); i.src = u;
  });
  const oku = async b64 => {
    const istem = 'Bu bir gıda kolisi/ambalaj etiketi fotoğrafı (ters ya da yan olabilir). Yalnız JSON döndür: {"urun":"ürün adı","skt":"YYYY-MM-DD, yalnız ay-yıl yazıyorsa YYYY-MM, okunmuyorsa boş","miktar":sayı (kolideki toplam net, ör. 4x2,5 kg = 10),"birim":"Kg|Litre|Adet|Koli|Paket","parti":"parti no","depo":"Soğuk Depo|Kuru Depo|Donuk Depo|Bar / İçecek"}. Üretim tarihini SKT sanma. Okuyamadığını uydurma, boş bırak.';
    let son = '';
    for (const m of ['gemini-2.5-flash', 'gemini-flash-latest', 'gemini-2.5-flash-lite']) {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + m + ':generateContent?key=' + encodeURIComponent(anahtar()), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: istem }, { inline_data: { mime_type: 'image/jpeg', data: b64 } }] }], generationConfig: { temperature: 0, responseMimeType: 'application/json' } })
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok) {
        const t = ((((j.candidates || [])[0] || {}).content || {}).parts || []).map(x => x.text || '').join('');
        const o = JSON.parse(t.replace(/^\s*```(?:json)?/i, '').replace(/```\s*$/, ''));
        return Array.isArray(o) ? o[0] : o;
      }
      son = (j.error && j.error.message) || ('HTTP ' + r.status);
      if (![404, 500, 503].includes(r.status)) break;
    }
    throw new Error(son || 'Okunamadı');
  };
  const tarih = s => {   // yalnız ay-yıl yazan etikette ayın son günü alınır
    let m = String(s || '').match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/); if (!m) return '';
    const y = +m[1], a = +m[2], g = m[3] ? +m[3] : new Date(y, a, 0).getDate();
    return a >= 1 && a <= 12 ? y + '-' + String(a).padStart(2, '0') + '-' + String(g).padStart(2, '0') : '';
  };

  // ---- ekran ----
  const ac = () => {
    const ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147482500;overflow:auto;background:#111827;color:#fff;padding:16px';
    const st = 'width:100%;box-sizing:border-box;padding:10px;border-radius:10px;font-size:16px;margin:4px 0 0';
    const btn = (id, t, bg) => '<button type="button" id="' + id + '" style="width:100%;margin-top:10px;padding:13px;border:0;border-radius:12px;font-weight:800;color:#fff;background:' + (bg || '#2563eb') + '">' + t + '</button>';
    ov.innerHTML = btn('dX', 'Kapat', '#b91c1c') + '<h3>📦 Depo</h3><div id="dGir"><input id="dP" type="password" inputmode="numeric" placeholder="Şifre" style="' + st + '">' + btn('dG', 'Giriş') + '</div><div id="dIc" hidden></div><p id="dM" style="font-weight:800"></p><div id="dL"></div>';
    document.body.appendChild(ov);
    const $ = id => ov.querySelector('#' + id);
    const say = (t, k) => { $('dM').textContent = t; $('dM').style.color = k ? '#f87171' : '#4ade80'; };
    let br = 'opt', liste = [], hazir = false, busy = false;
    const ref = () => window.col('cfg').doc('depo_' + br);
    const kaydet = async () => { if (!hazir) return; try { await ref().set({ items: liste, t: Date.now() }); } catch (e) { say('Kaydedilemedi, internetini kontrol et', true); } };
    const ciz = () => {
      const box = $('dL'); box.innerHTML = '<h4>' + liste.length + ' ürün</h4>';
      liste.forEach((u, i) => {
        const d = document.createElement('div'); d.style.cssText = 'border:1px solid #374151;border-radius:12px;padding:10px;margin-top:10px';
        const gun = u.skt ? Math.round((new Date(u.skt + 'T00:00') - new Date().setHours(0, 0, 0, 0)) / 864e5) : null;
        d.style.borderColor = gun == null ? '#fbbf24' : gun <= 7 ? '#ef4444' : gun <= 15 ? '#fbbf24' : '#22c55e';
        const alan = (ad, k, tur, sec) => {
          const l = document.createElement('label'); l.style.cssText = 'display:block;font-size:12px;font-weight:700;margin-top:6px'; l.textContent = ad;
          const e = document.createElement(sec ? 'select' : 'input'); e.style.cssText = st;
          if (sec) sec.forEach(x => e.add(new Option(x, x))); else e.type = tur || 'text';
          e.value = u[k] == null ? '' : u[k]; e.onchange = () => { u[k] = e.value; kaydet(); if (k === 'skt') ciz(); };
          l.appendChild(e); d.appendChild(l);
        };
        alan('Ürün', 'urun'); alan('SKT' + (gun == null ? ' (okunamadı, sen yaz)' : ' · ' + gun + ' gün'), 'skt', 'date'); alan('Miktar', 'miktar', 'number'); alan('Birim', 'birim', '', BIRIM); alan('Depo', 'depo', '', DEPOLAR); alan('Eldeki fazla', 'fazla', 'number'); alan('Not', 'not');
        const x = document.createElement('button'); x.type = 'button'; x.textContent = '🗑 Sil'; x.style.cssText = 'margin-top:8px;padding:8px 14px;border:0;border-radius:10px;background:#4b5563;color:#fff';
        x.onclick = () => { if (x.dataset.ok) { liste.splice(i, 1); kaydet(); ciz(); } else { x.dataset.ok = 1; x.textContent = 'Emin misin? Tekrar dokun'; } };
        d.appendChild(x); box.appendChild(d);
      });
    };
    const yukle = async () => {
      hazir = false; const b = br; $('dL').textContent = 'Yükleniyor…';
      try { const d = await ref().get(); if (b !== br) return; liste = (d.exists && d.data().items) || []; hazir = true; ciz(); }
      catch (e) { $('dL').textContent = 'Liste yüklenemedi, kapatıp tekrar aç.'; }
    };
    const fotolar = async files => {
      if (busy) return say('Bekle, okuma sürüyor…', true);
      if (!hazir) return say('Liste henüz yüklenmedi', true);
      if (!anahtar()) return say('Önce aşağıya Gemini anahtarını yazıp kaydet', true);
      busy = true; let ok = 0; const hata = [];
      for (let i = 0; i < files.length; i++) {
        say('⏳ Okunuyor ' + (i + 1) + '/' + files.length + '…');
        try {
          const o = await oku(await kucult(files[i]));
          if (!o || !o.urun) throw new Error('ürün adı okunamadı');
          liste.unshift({ urun: String(o.urun), skt: tarih(o.skt), miktar: o.miktar == null ? '' : o.miktar, birim: BIRIM.includes(o.birim) ? o.birim : 'Adet', depo: DEPOLAR.includes(o.depo) ? o.depo : 'Kuru Depo', fazla: '', not: o.parti ? 'Parti ' + o.parti : '' });
          ok++; await kaydet(); ciz();
        } catch (e) { hata.push((i + 1) + '. foto: ' + e.message); }
      }
      busy = false; say(ok + ' ürün eklendi, kontrol et.' + (hata.length ? ' ' + hata.join(' · ') : ''), !!hata.length);
    };
    const icEkran = () => {
      $('dGir').remove(); const ic = $('dIc'); ic.hidden = false;
      ic.innerHTML = '<select id="dB" style="' + st + '"><option value="opt">Optimum</option><option value="mavi">Mavi Bahçe</option></select>'
        + btn('dK', '📷 Etiket fotoğrafı çek', '#15803d') + btn('dF', '🖼 Galeriden seç (çoklu)') + '<input id="dC" type="file" accept="image/*" capture="environment" hidden><input id="dS" type="file" accept="image/*" multiple hidden>'
        + btn('dE', '⬇️ Excel indir', '#b45309')
        + '<details' + (anahtar() ? '' : ' open') + ' style="margin-top:10px"><summary style="font-weight:800">🔑 Gemini anahtarı (bu telefon)</summary><input id="dA" type="password" placeholder="aistudio.google.com/apikey" style="' + st + '">' + btn('dAS', 'Anahtarı kaydet') + '</details>';
      $('dB').onchange = () => { if (busy) { $('dB').value = br; return; } br = $('dB').value; yukle(); };
      $('dK').onclick = () => $('dC').click(); $('dF').onclick = () => $('dS').click();
      ['dC', 'dS'].forEach(i => $(i).onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) fotolar(f); });
      $('dAS').onclick = () => { try { localStorage.setItem('mola_gemini_key', $('dA').value.trim()); say('Anahtar kaydedildi ✅'); } catch (e) { say('Kaydedilemedi', true); } };
      $('dE').onclick = async () => {
        if (!liste.length) return say('Listede ürün yok', true);
        try {
          say('⏳ Excel hazırlanıyor…');
          const r = await fetch('depo-sablon.xlsx?v=1'); if (!r.ok) throw new Error('depo-sablon.xlsx sitede bulunamadı');
          const sirali = liste.slice().sort((a, b) => String(a.skt || '9999').localeCompare(String(b.skt || '9999')));
          const zip = await excel(sirali, await r.arrayBuffer(), await jszip());
          const blob = await zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', compression: 'DEFLATE' });
          const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Depo_SKT_' + (br === 'mavi' ? 'MaviBahce' : 'Optimum') + '_' + new Date().toLocaleDateString('tr-TR') + '.xlsx';
          document.body.appendChild(a); a.click(); a.remove(); say('✅ Excel indirildi');
        } catch (e) { say(e.message, true); }
      };
      yukle();
    };
    const gir = () => { if ($('dP').value === SIFRE) { say(''); icEkran(); } else say('Şifre yanlış', true); };
    $('dG').onclick = gir; $('dP').onkeydown = e => { if (e.key === 'Enter') gir(); };
    $('dX').onclick = () => ov.remove();
  };

  // ---- giriş ekranı: Muhasebe Girişi'nin altına aynı görünümde Depo Girişi ----
  const css = document.createElement('style'); css.textContent = 'body.giris-ekrani #hbBtn{display:none!important}'; document.head.appendChild(css);
  const kur = () => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let t, baslik = null; while ((t = w.nextNode())) if (t.nodeValue.trim() === 'Muhasebe Girişi' && !t.parentElement.closest('[data-depo]')) { baslik = t.parentElement; break; }
    document.body.classList.toggle('giris-ekrani', !!(baslik && baslik.getClientRects().length));
    if (!baslik) return;
    let kart = baslik.closest('button,a,[onclick]');
    if (!kart) { kart = baslik; while (kart.parentElement && !kart.parentElement.textContent.includes('Yönetici Girişi')) kart = kart.parentElement; }
    if (kart.parentElement.querySelector('[data-depo]')) return;
    const yeni = kart.cloneNode(true); yeni.dataset.depo = '1'; yeni.removeAttribute('onclick'); yeni.removeAttribute('id'); yeni.querySelectorAll('[id],[onclick]').forEach(e => { e.removeAttribute('id'); e.removeAttribute('onclick'); });
    const tw = document.createTreeWalker(yeni, NodeFilter.SHOW_TEXT); let x;
    while ((x = tw.nextNode())) { const v = x.nodeValue.trim(); if (v === 'Muhasebe Girişi') x.nodeValue = 'Depo Girişi'; else if (v.includes('Luca')) x.nodeValue = 'Stok ve son kullanım tarihi'; }
    const ikon = yeni.querySelector('svg,img');
    if (ikon) { const i = document.createElement('span'); i.textContent = '📦'; const r = (kart.querySelector('svg,img').parentElement); i.style.fontSize = '30px'; ikon.replaceWith(i); }
    yeni.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); ac(); });
    kart.after(yeni);
  };
  setInterval(kur, 600); kur();
})();

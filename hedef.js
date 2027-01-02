/* 🎯 Hedef: geçen yılın aynı ayına göre fiş, ortalama ve ciro hedefi (fiş jurnali verisiyle) */
(() => {
  const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const owner = () => window.__ADM && window.__ADM.role === 'owner';
  const num = s => Number(String(s).replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, '')) || 0;   // 1.234,56
  const tl = (n, d) => (n || 0).toLocaleString('tr-TR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  const topla = (days, ym) => {
    let fis = 0, ciro = 0, gun = 0, son = 0;
    Object.keys(days).filter(k => k.startsWith(ym)).forEach(k => {
      let f = 0, c = 0; Object.values(days[k]).forEach(a => { f += a[0] || 0; c += a[1] || 0; });
      if (f || c) { fis += f; ciro += c; gun++; son = Math.max(son, +k.slice(8)); }
    });
    return { fis, ciro, gun, son };
  };
  const open = async () => {
    const ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147482500;overflow:auto;background:#111827;color:#fff;padding:16px';
    const st = 'width:100%;box-sizing:border-box;padding:10px;border-radius:10px;font-size:16px;margin:4px 0 0';
    const inp = (id, label) => '<label style="flex:1;min-width:0;font-size:13px;font-weight:700">' + label + '<input id="' + id + '" inputmode="decimal" style="' + st + '"></label>';
    const row = h => '<div style="display:flex;gap:8px;margin-top:8px">' + h + '</div>';
    const simdi = new Date();
    ov.innerHTML = '<button type="button" id="hX" style="width:100%;padding:13px;border:0;border-radius:12px;font-weight:800;background:#b91c1c;color:#fff">Kapat</button><h3>🎯 Hedef karşılaştırma</h3>'
      + row('<select id="hB" style="' + st + '"><option value="opt">Optimum</option><option value="mavi">Mavi Bahçe</option></select><select id="hA" style="' + st + '">' + AY.map((a, i) => '<option value="' + i + '">' + a + '</option>').join('') + '</select><select id="hY" style="' + st + '"><option>2027</option><option>2028</option></select>')
      + '<p id="hSrc" style="font-size:13px;color:#9ca3af"></p>' + row(inp('hF', 'Geçen yıl fiş') + inp('hC', 'Geçen yıl ciro (TL)'))
      + row(inp('hPf', 'Fiş artışı %') + inp('hO', 'Hedef ortalama (zam sonrası TL)'))
      + '<button type="button" id="hS" style="width:100%;margin-top:10px;padding:13px;border:0;border-radius:12px;font-weight:800;background:#2563eb;color:#fff">💾 Kaydet</button><div id="hR" style="margin-top:12px"></div>';
    document.body.appendChild(ov);
    const $ = id => ov.querySelector('#' + id);
    $('hA').value = simdi.getMonth(); $('hY').value = String(Math.max(2027, simdi.getFullYear()));
    let days = {}, kayit = {}, hazir = false;
    const mm = () => String(+$('hA').value + 1).padStart(2, '0');
    const key = () => $('hY').value + '-' + mm();
    const hesap = () => {
      const lf = num($('hF').value), lc = num($('hC').value), lo = lf ? lc / lf : 0;
      if (!lf || !lc) { $('hR').innerHTML = '<p style="font-weight:700">Geçen yılın fiş sayısını ve cirosunu yaz.</p>'; return; }
      const hf = Math.round(lf * (1 + num($('hPf').value) / 100)), ho = num($('hO').value) || lo, hc = hf * ho;
      const g = topla(days, key()), go = g.fis ? g.ciro / g.fis : 0, y = +$('hY').value, dim = new Date(y, +$('hA').value + 1, 0).getDate();
      const td = (t, b) => '<td style="padding:8px 4px;border-bottom:1px solid #374151;text-align:right;' + (b ? 'font-weight:800' : '') + '">' + t + '</td>';
      const tr = (ad, a, b, c) => '<tr><td style="padding:8px 4px;border-bottom:1px solid #374151;font-weight:800">' + ad + '</td>' + td(a) + td(b, 1) + td(c) + '</tr>';
      let h = '<table style="width:100%;border-collapse:collapse;font-size:14px"><tr>' + td('') + td(AY[+$('hA').value] + ' ' + (y - 1), 1) + td('Hedef ' + y, 1) + td('Yapılan', 1) + '</tr>'
        + tr('Fiş', tl(lf), tl(hf), tl(g.fis)) + tr('Ortalama', tl(lo, 2), tl(ho, 2), tl(go, 2)) + tr('Ciro', tl(lc), tl(hc), tl(g.ciro)) + '</table>';
      h += '<p style="font-size:13px;color:#9ca3af">Hedef ortalama geçen yıla göre %' + tl((ho / lo - 1) * 100, 1) + ' değişim.</p>';
      if (g.fis && go < ho) h += '<p style="font-weight:800;color:#fbbf24">Şu anki ortalamayla (' + tl(go, 2) + ') aynı ciro için ' + tl(Math.ceil(hc / go)) + ' fiş gerekir.</p>';
      h += '<p style="font-weight:800">Günlük hedef: ' + tl(hf / dim) + ' fiş · ' + tl(hc / dim) + ' TL</p>';
      if (g.gun) {
        const kalan = dim - g.son, fark = g.ciro - hc * g.son / dim;
        h += '<p style="font-weight:800;color:' + (fark >= 0 ? '#4ade80' : '#f87171') + '">Ayın ' + g.son + '’ine kadar ciro hedefin ' + tl(Math.abs(fark)) + ' TL ' + (fark >= 0 ? 'üstündesin' : 'gerisindesin') + '.</p>';
        if (kalan > 0) h += '<p style="font-weight:800">Kalan ' + kalan + ' günde her gün: ' + tl(Math.max(0, hf - g.fis) / kalan) + ' fiş · ' + tl(Math.max(0, hc - g.ciro) / kalan) + ' TL</p>';
        if (g.gun < g.son) h += '<p style="color:#fbbf24">Dikkat: ' + (g.son - g.gun) + ' günün fiş jurnali yüklenmemiş, “yapılan” eksik olabilir.</p>';
      } else h += '<p>Bu ayın fiş jurnali henüz yüklenmemiş.</p>';
      $('hR').innerHTML = h;
    };
    const yukle = async () => {
      hazir = false; $('hR').innerHTML = 'Yükleniyor…';
      const br = $('hB').value, k = key();
      try {
        const [a, b] = await Promise.all([window.col('cfg').doc('gunort_' + br).get(), window.col('cfg').doc('hedef_' + br).get()]);
        if (k !== key() || br !== $('hB').value) return;
        days = (a.exists && a.data().days) || {}; kayit = (b.exists && b.data()[k]) || {};
      } catch (e) { $('hR').textContent = 'Veri yüklenemedi, tekrar dene.'; return; }
      const onceki = (+$('hY').value - 1) + '-' + mm(), l = topla(days, onceki);
      $('hF').value = kayit.f || (l.fis ? String(l.fis) : ''); $('hC').value = kayit.c || (l.ciro ? tl(l.ciro, 2) : '');
      $('hPf').value = kayit.pf || '0'; $('hO').value = kayit.o || ($('hB').value === 'opt' && $('hY').value === '2027' ? '1545' : '');   // Optimum: 1208,96 + %27,83 (TÜİK lokanta, Kasım 2026 yıllık)
      $('hSrc').textContent = kayit.f ? 'Geçen yıl: kaydettiğin rakamlar.' : l.gun ? 'Geçen yıl: fiş jurnalinden ' + l.gun + ' günlük veri.' : 'Geçen yılın jurnali uygulamada yok, rakamları elle yaz.';
      hazir = true; hesap();
    };
    ['hB', 'hA', 'hY'].forEach(i => $(i).onchange = yukle);
    ['hF', 'hC', 'hPf', 'hO'].forEach(i => $(i).oninput = () => hazir && hesap());
    $('hX').onclick = () => ov.remove();
    $('hS').onclick = async () => {
      if (!hazir) return;
      try {
        await window.col('cfg').doc('hedef_' + $('hB').value).set({ [key()]: { f: $('hF').value, c: $('hC').value, pf: $('hPf').value, o: $('hO').value } }, { merge: true });
        $('hSrc').textContent = 'Kaydedildi ✅';
      } catch (e) { $('hSrc').textContent = 'Kaydedilemedi, tekrar dene.'; }
    };
    yukle();
  };
  const b = document.createElement('button');
  b.id = 'hdBtn'; b.type = 'button'; b.textContent = '🎯 Hedef'; b.onclick = open; b.hidden = true;
  b.style.cssText = 'position:fixed;left:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 96px);z-index:900;width:auto;margin:0;border:0;border-radius:999px;padding:11px 15px;background:#15803d;color:#fff;font-weight:800';
  document.body.appendChild(b);
  setInterval(() => { const h = !owner() || document.body.classList.contains('kp-acik'); if (b.hidden !== h) b.hidden = h; }, 1000);
})();

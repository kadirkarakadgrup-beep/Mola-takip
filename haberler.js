/* 📰 Haberler: gazete seç, sayfa çevirerek başlıkları oku; dokununca haber kendi sitesinde açılır */
(() => {
  const G = [
    ['Hürriyet', '#d71920', 'https://www.hurriyet.com.tr/rss/anasayfa', 'hurriyet.com.tr'],
    ['Milliyet', '#0a4ea2', 'https://www.milliyet.com.tr/rss/rssnew/sondakikarss.xml', 'milliyet.com.tr'],
    ['Sözcü', '#c8102e', 'https://www.sozcu.com.tr/feeds-son-dakika', 'sozcu.com.tr'],
    ['Fanatik', '#f2b705', 'https://news.google.com/rss/search?q=site:fanatik.com.tr+when:1d&hl=tr&gl=TR&ceid=TR:tr', 'fanatik.com.tr']
  ];
  const PER = 4, cache = {};
  const esc = s => String(s || '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const css = document.createElement('style');
  css.textContent = `
#hbBtn{position:fixed;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 96px);z-index:900;border:0;border-radius:999px;padding:11px 15px;width:auto;margin:0;background:#1f2937;color:#fff;font-weight:800;font-size:14px;box-shadow:0 4px 14px rgba(0,0,0,.45)}
#hb{position:fixed;inset:0;z-index:2147482000;display:flex;flex-direction:column;background:linear-gradient(160deg,#5b3a2e,#3b2350);color:#fff;padding:calc(env(safe-area-inset-top,0px) + 8px) 10px calc(env(safe-area-inset-bottom,0px) + 8px)}
#hb button{width:auto;margin:0;border:0;border-radius:999px;padding:10px 14px;font-weight:800;font-size:14px;background:rgba(255,255,255,.18);color:#fff}
#hb .tabs{display:flex;gap:6px;flex-wrap:wrap}
#hbStage{flex:1;position:relative;margin:10px 0;perspective:1400px;min-height:0}
#hb .pg{position:absolute;inset:0;background:#fbf8f0;color:#111;border-radius:6px;box-shadow:0 0 22px rgba(255,255,255,.3);overflow:auto;padding:12px;transform-origin:left center;backface-visibility:hidden;transition:transform .6s ease,box-shadow .6s}
#hb .pg.turned{transform:rotateY(-105deg);box-shadow:30px 0 40px rgba(0,0,0,.4)}
#hb a.n{display:flex;gap:10px;padding:10px 0;border-bottom:1px solid #ddd;color:#111;text-decoration:none;font:700 15px/1.35 Georgia,serif}
#hb a.n img{width:92px;height:68px;object-fit:cover;border-radius:4px;flex:none}
#hb .nav{display:flex;justify-content:space-between;align-items:center}`;
  document.head.appendChild(css);

  const feed = async url => {
    const r = await fetch('https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(url));
    const j = await r.json();
    if (j.status !== 'ok' || !j.items || !j.items.length) throw new Error('boş');
    return j.items;
  };
  const load = async i => {
    if (cache[i] && Date.now() - cache[i].t < 6e5) return cache[i].items;
    let items;
    try { items = await feed(G[i][2]); }
    catch (e) { items = await feed('https://news.google.com/rss/search?q=site:' + G[i][3] + '+when:1d&hl=tr&gl=TR&ceid=TR:tr'); }
    cache[i] = { t: Date.now(), items };
    return items;
  };

  let box, cur = 0, page = 0, pages = [];
  const count = () => { box.querySelector('#hbNo').textContent = pages.length ? (page + 1) + ' / ' + pages.length : ''; };
  const turn = d => {
    const n = page + d; if (n < 0 || n >= pages.length) return;
    pages[d > 0 ? page : n].classList.toggle('turned', d > 0);
    page = n; count();
  };
  const open = async i => {
    cur = i; page = 0; pages = []; count();
    const st = box.querySelector('#hbStage'), [name, color] = G[i];
    st.innerHTML = '<div class="pg">Yükleniyor…</div>';
    try {
      const items = await load(i); if (cur !== i || !box) return;
      st.innerHTML = '';
      for (let p = 0; p * PER < items.length; p++) {
        const d = document.createElement('div'); d.className = 'pg'; d.style.zIndex = 100 - p;
        d.innerHTML = '<div style="font:900 30px Georgia,serif;color:' + color + ';border-bottom:3px solid ' + color + '">' + name + '</div>'
          + items.slice(p * PER, p * PER + PER).map(x => {
            const img = x.thumbnail || (x.enclosure && x.enclosure.link) || '';
            const link = /^https?:\/\//.test(x.link) ? x.link : '#';
            return '<a class="n" target="_blank" rel="noopener" href="' + esc(link) + '">' + (/^https:\/\//.test(img) ? '<img src="' + esc(img) + '" alt="" loading="lazy">' : '') + '<span>' + esc(new DOMParser().parseFromString(x.title, 'text/html').body.textContent) + '</span></a>';
          }).join('');
        st.appendChild(d); pages.push(d);
      }
      count();
    } catch (e) {
      if (cur === i && box) st.innerHTML = '<div class="pg">Haberler alınamadı. <a target="_blank" rel="noopener" href="https://www.' + G[i][3] + '">' + name + ' sitesini aç</a></div>';
    }
  };
  const show = () => {
    box = document.createElement('div'); box.id = 'hb';
    box.innerHTML = '<div class="tabs">' + G.map((g, i) => '<button data-g="' + i + '">' + g[0] + '</button>').join('') + '<button data-x style="margin-left:auto">✕</button></div>'
      + '<div id="hbStage"></div><div class="nav"><button data-d="-1">‹ Önceki</button><b id="hbNo"></b><button data-d="1">Sonraki ›</button></div>';
    let x0 = null;
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-x')) { box.remove(); box = null; }
      else if (b.dataset.g) open(+b.dataset.g);
      else if (b.dataset.d) turn(+b.dataset.d);
    });
    box.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', e => { if (x0 === null) return; const d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 50) turn(d < 0 ? 1 : -1); });
    document.body.appendChild(box); open(cur);
  };
  const btn = document.createElement('button'); btn.id = 'hbBtn'; btn.type = 'button'; btn.textContent = '📰 Haberler'; btn.onclick = show;
  document.body.appendChild(btn);
})();

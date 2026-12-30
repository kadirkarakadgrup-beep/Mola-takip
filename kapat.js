/* Kapat butonlarını her ekranda en üste alır (yukarıda sabit kalır) */
(() => {
  const RE = /^\s*(?:[✕✖×]\s*)?Kapat(?:\s*[✕✖×])?\s*$/;
  const css = document.createElement('style');
  css.textContent = `
.kp-ust{position:sticky!important;z-index:50!important;width:100%!important;flex:none!important;margin:0 0 10px!important;align-self:stretch}
.mbt.kp-ust{display:flex;background:inherit;padding:8px 0}
body.kp-acik #hbBtn{display:none}`;
  document.head.appendChild(css);
  const pin = (el, box) => {
    el.classList.add('kp-ust');
    const t = -(parseFloat(getComputedStyle(box).paddingTop) || 0) + 'px';
    if (el.style.top !== t) el.style.top = t;
  };
  const run = () => {
    // ana pencere: alttaki düğme satırı yalnız "Kapat" ise üste taşınır (Tamam/İptal onayları yerinde kalır)
    const ov = document.getElementById('ov'), mo = document.getElementById('mo'), mc = document.getElementById('mc');
    if (ov && mo && mc) {
      const box = ov.querySelector('.mb'), bar = mo.parentElement;
      const only = RE.test(mo.textContent) && mc.style.display === 'none';
      if (only) { if (box.firstElementChild !== bar) box.prepend(bar); pin(bar, box); }
      else if (box.lastElementChild !== bar) { bar.classList.remove('kp-ust'); bar.style.top = ''; box.appendChild(bar); }
    }
    // diğer tüm Kapat düğmeleri
    document.querySelectorAll('button').forEach(b => {
      if (b === mo || b === mc || b.dataset.kp || !RE.test(b.textContent)) return;
      let card = b;
      while (card.parentElement && card.parentElement !== document.body && getComputedStyle(card.parentElement).position !== 'fixed') card = card.parentElement;
      const fixed = card.parentElement;
      if (!fixed || fixed === document.body) return;
      // pencerenin kendisi fixed ise düğme onun en üstüne; karartma zemini ise içindeki kartın en üstüne
      const box = card === b || fixed.children.length > 1 ? fixed : card;
      b.dataset.kp = '1';
      const dup = (box.contains(mo) && mc && mc.style.display === 'none' && RE.test(mo.textContent))
        || [...box.querySelectorAll('button')].some(x => x !== b && x.dataset.kp && RE.test(x.textContent));
      if (dup) { b.style.display = 'none'; return; }   // üstte zaten bir Kapat var
      const br = b.getBoundingClientRect();
      if (br.height && br.top - box.getBoundingClientRect().top < 80) return;   // zaten üstte
      box.prepend(b); pin(b, box);
    });
    const open = (ov && !ov.hidden) || [...document.querySelectorAll('.kp-ust')].some(x => x.offsetParent !== null && !(ov && ov.contains(x)));
    document.body.classList.toggle('kp-acik', !!open);
  };
  let wait = false;
  new MutationObserver(() => { if (wait) return; wait = true; requestAnimationFrame(() => { wait = false; run(); }); })
    .observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'style'], characterData: true });
  run();
})();

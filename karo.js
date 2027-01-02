/* Üstte duran Instagram / Mail / Hedef / Haberler düğmelerini ana sayfada normal buton yapar */
(() => {
  const owner = () => window.__ADM && window.__ADM.role === 'owner';
  const T = [['hbBtn', '📰', 'Haberler', () => true], ['hdBtn', '🎯', 'Hedef', owner], ['mlBtn', '✉️', 'Mail', owner], ['igBtn', '📸', 'Instagram', () => true]];
  const css = document.createElement('style');
  css.textContent = 'body.kr-var #hbBtn,body.kr-var #hdBtn,body.kr-var #mlBtn,body.kr-var #igBtn{display:none!important}';
  document.head.appendChild(css);
  const kur = () => {
    const nv = document.getElementById('nv');
    if (!nv || !(nv.classList.contains('ynv') || nv.classList.contains('pnv'))) return;
    T.forEach(([id, ikon, ad, izin]) => {
      let k = nv.querySelector('[data-kr="' + id + '"]');
      const asil = document.getElementById(id);
      if (!asil || !izin()) { if (k) k.remove(); return; }
      if (!k) {
        k = document.createElement('button'); k.type = 'button'; k.dataset.kr = id;
        k.innerHTML = '<i>' + ikon + '</i>' + ad;
        k.onclick = () => document.getElementById(id).click();
        nv.appendChild(k);
      }
      document.body.classList.add('kr-var');
    });
  };
  setInterval(kur, 700); kur();
})();

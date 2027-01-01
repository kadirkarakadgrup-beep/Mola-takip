// Drive'daki "Instagram Sirasi" klasöründen her gün 1 videoyu Reels olarak paylaşır.
// Proje Ayarları > Komut dosyası özellikleri:  IG_ID  ve  TOKEN  (token'ı kodun içine yazma)
// Sonra kur() fonksiyonunu bir kez çalıştır.
const SAAT = 18;                       // paylaşım saati (yaklaşık)
const API = 'https://graph.facebook.com/v25.0/';

function klasor_(ad) {
  const k = DriveApp.getFoldersByName(ad);
  return k.hasNext() ? k.next() : DriveApp.createFolder(ad);
}

function kur() {
  klasor_('Instagram Sirasi'); klasor_('Instagram Paylasilanlar'); klasor_('Instagram Hatali');
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('paylas').timeBased().everyDays(1).atHour(SAAT).inTimezone('Europe/Istanbul').create();
}

function istek_(url, ayar) {
  const r = UrlFetchApp.fetch(url, Object.assign({ muteHttpExceptions: true }, ayar));
  const j = JSON.parse(r.getContentText());
  if (r.getResponseCode() >= 300 || j.error) throw new Error(r.getContentText());
  return j;
}

function paylas() {
  const kilit = LockService.getScriptLock();
  if (!kilit.tryLock(1000)) return;
  const p = PropertiesService.getScriptProperties(), id = p.getProperty('IG_ID'), token = p.getProperty('TOKEN');
  if (!id || !token) throw new Error('IG_ID ve TOKEN ayarlanmamış');

  // sıradaki video: dosya adına göre ilk (01_..., 02_... diye adlandır)
  const liste = [], it = klasor_('Instagram Sirasi').getFiles();
  while (it.hasNext()) { const f = it.next(); if (/^video\//.test(f.getMimeType())) liste.push(f); }
  if (!liste.length) return;
  const dosya = liste.sort((a, b) => a.getName().localeCompare(b.getName()))[0];

  let yayinDenendi = false;
  try {
    if (dosya.getSize() > 50 * 1024 * 1024) throw new Error('Video 50 MB’tan büyük');
    const auth = { Authorization: 'OAuth ' + token };
    const kap = istek_(API + id + '/media', { method: 'post', headers: auth, payload: {
      media_type: 'REELS', upload_type: 'resumable', caption: dosya.getDescription() || '' } });
    const veri = dosya.getBlob().getBytes();
    istek_(kap.uri, { method: 'post', contentType: 'application/octet-stream', payload: veri,
      headers: { Authorization: 'OAuth ' + token, offset: '0', file_size: String(veri.length) } });
    let durum = '';
    for (let i = 0; i < 24 && durum !== 'FINISHED'; i++) {
      Utilities.sleep(10000);
      durum = istek_(API + kap.id + '?fields=status_code', { headers: auth }).status_code;
      if (durum === 'ERROR' || durum === 'EXPIRED') throw new Error('Instagram videoyu işleyemedi: ' + durum);
    }
    if (durum !== 'FINISHED') throw new Error('İşleme zaman aşımı');
    yayinDenendi = true;
    istek_(API + id + '/media_publish', { method: 'post', headers: auth, payload: { creation_id: kap.id } });
    dosya.moveTo(klasor_('Instagram Paylasilanlar'));
  } catch (e) {
    // yayın isteği gittiyse video tekrar paylaşılmasın diye sıradan çıkar
    dosya.moveTo(klasor_('Instagram Hatali'));
    MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'Instagram paylaşımı olmadı: ' + dosya.getName(),
      (yayinDenendi ? 'Önce Instagram’dan kontrol et, video yayınlanmış olabilir.\n\n' : '') + e);
  }
}

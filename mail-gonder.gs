// script.google.com > Yeni proje > bunu yapıştır > ANAHTAR'ı değiştir
// Dağıt > Yeni dağıtım > Web uygulaması · Şu kullanıcı olarak: Ben · Erişim: Herkes
const ANAHTAR = 'buraya-uzun-bir-sifre-yaz';

function doPost(e) {
  const cevap = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  try {
    const d = JSON.parse(e.postData.contents);
    if (ANAHTAR.indexOf('buraya') === 0 || d.key !== ANAHTAR) return cevap({ ok: false, err: 'Anahtar yanlış ya da değiştirilmemiş' });
    const m = { to: d.to.join(','), subject: d.subject, body: d.body || d.subject };
    if (d.file) m.attachments = [Utilities.newBlob(Utilities.base64Decode(d.file), d.mime, d.name)];
    MailApp.sendEmail(m);
    return cevap({ ok: true });
  } catch (x) { return cevap({ ok: false, err: String(x) }); }
}

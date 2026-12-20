# v3.13.0 GitHub ve ilk aktarım kontrol listesi

## Dağıtım
- [ ] Mevcut JSON yedeği alındı ve önceki GitHub commit/sürümü saklandı.
- [ ] ZIP içeriği, klasör yapısı korunarak mevcut deponun köküne yükleniyor.
- [ ] config.js mevcut haliyle korunuyor; mevcut Firestore/Drive verisi silinmiyor.
- [ ] src/tr-v22-rules.js, src/tr-v22-preflight.js, src/tr-pdf-tables.js, PDF.js src/vendor/pdfjs/, editor/ ve v2.2 XSD'ler eksiksiz.
- [ ] GitHub Pages yayını tamamlandı; Ctrl+Shift+R. Sol menü v3.13.0.
- [ ] Hesap/Drive bağlantısı ve eski mevzuatlar, notlar, eşleştirmeler görünüyor.

## İlk canlı deneme (yazma öncesi)
- [ ] Bir örnek kaynağı seç: kısa GM-2025/1 veya UOD-2026/1.
- [ ] Mevzuat kodu/tam ad/sürüm tarihi ve varsa bilinen yayım/yürürlük tarihini teyit et.
- [ ] Yapı editörünü aç. PDF görüntüsü, sayfaya gitme, madde/ek seçimi, arama ve düzenleme çalışıyor.
- [ ] Gerekirse yanlış sınır/hiyerarşiyi düzelt. Tablo ve kaynak uyarılarını karşılaştır.
- [ ] Uygula ve son onaya geç. Düzenleme kaybolmuyor; tüm onaylar işaretlenmeden bulut kaydı engelleniyor.
- [ ] Önce onaylı XML'i indir; python tools/validate_v22.py dosya.xml ile kontrol et.
- [ ] Sonra yalnız doğru kaynak için yeni sürüm kaydet. Aynı tarihli eski kaydı ve notları silme.
- [ ] Yeni kaydı okuyucuda aç; örneğin UOD EK-1 tablo sütunlarını karşılaştır.

## Regresyon kontrolleri
- [ ] SHT-CAM: EK-2 82–154, EK-3 155–189, toplam 6 ek. MD.A.301 yalnız EK-3.
- [ ] SHT-OPS: 9 ek, EK-9 sayfa 343 içinde başlar.
- [ ] UED: 592 sayfa; içindekiler 10–30; ekler 31–388, 389–591, 592.

## Geri dönüş
Önceki commit'e dönmek arayüz kodunu geri getirir; yeni v2.2 kayıt eski sürüm okuyucusunda açılmayabilir. Eski uygulamaya dönmeden önce yeni kayıtları silmeden XML/JSON kaynaklarını yedekle, eski sürümü etkinleştir. Otomatik veri dönüştürme yapılmaz.

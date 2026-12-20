# v3.12.2 – GitHub ve yeniden aktarım kontrol listesi

1. **JSON yedeği al.** Mevcut SHY-OLAY, SHT-CAM, SHT-OPS sürümleri ile notları silme.
2. **Tam GitHub ZIP'ini** aç ve tüm dosyaları deponun köküne aynı `src/` klasörüyle yükle. Mevcut `config.js` dosyanı aynen bırak. Firebase/Drive ayarlarını değiştirme.
3. GitHub Pages dağıtımı bittiğinde önbelleksiz yenile (`Ctrl + Shift + R`); sol altta **v3.12.2** yazdığını doğrula.
4. Kaynağı buluta kaydetmeden önce orijinal **SHT-CAM Rev.09 PDF'yi yeniden seç**. 1. Ana Mevzuat ekranında **6 ek** görünmeli; 8 bölüm, 31 madde korunmalı.
5. 2. Mevzuat Ekleri ekranında **EK-1 ... EK-6** düğmeleri ayrı ayrı görünmeli. EK-2 PDF 82–154 ve `ML.*`, EK-3 PDF 155–189 ve `MD.*`, EK-4 PDF 190–219 ve `CAMO.*` olmalı.
6. `MD.A.301` yalnızca **EK-3** içinde bulunmalı. EK-6 içinde üç Part (`ML.UAS`, `CAO.UAS`, `AR.UAS`) bulunmalı. **1 ek görüyorsan kaydetme.**
7. Uygun bulursan her eki ayrı onaylayıp yeni işlenmiş sürümü kaydet. Aynı yayım tarihli önceki kayıt için ayrı sürüm oluşturma onayını incele.
8. Sürüm yönetiminden yeni kaydın aktif olduğunu kontrol et. Eski sürüme yazılmış notlar/eşleştirmeler için elle aktarım veya doğrulama gerekebilir.

> Not: XSD doğrulaması XML yapısını denetler, hukukî doğruluğu veya tablonun hücre yerleşimini garanti etmez. Taranmış PDF için OCR yok. Canlı bulut hesabında test yapılmadı.

# v3.12.2 - GitHub kurulum kontrol listesi

- [ ] Mevcut uygulamadan JSON yedegini aldım.
- [ ] ZIP'i kendi bilgisayarimda actim; `src` klasorunu ve `index.html` dosyasini gordum.
- [ ] ZIP **icerigini** GitHub Pages deponun kokune (`easa-xml/`) ayni klasor yapisiyla yukledim.
- [ ] GitHub'daki mevcut `config.js` dosyasini korudum; yeni paketten uzerine yazmadim.
- [ ] `src/tr-annex.js`, `src/tr-import-ui.js`, `src/tr-document-import.js`, `src/tr-parser.js` GitHub'da mevcut.
- [ ] `src/vendor/jszip.min.js`, `src/cloud.js`, `src/clauses.js` GitHub'da mevcut.
- [ ] Pages yayinlama islemi tamamlandi; sayfayi onbelleksiz yeniledim.
- [ ] Sol menude `v3.12.2` gorunuyor; buton ve menuler calisiyor.
- [ ] Eski SHY-OLAY, notlari ve eski TR-EASA eslestirmeleri gorunuyor.
- [ ] Yeni Talimat PDF/Word aktariminda 1. Ana mevzuat > 2. Mevzuat ekleri > 3. Onay ve arsiv asamalari aciliyor.
- [ ] Her eki tek tek kontrol edip onaylamadan buluta kaydetme yapilmiyor.
- [ ] Buluta kaydedilen yeni mevzuat, farkli cihazda da kaynak teknik kodlariyla okunuyor.

Bilgi: `config.js` pakette bulunmaz. Yeni bir Firebase/Google Drive yapilandirmasi gerekmiyor. PDF.js icin internet/CDN erisimi gerekiyor.

## Daha önce yanlış eklerle aktarılmış SHT-CAM

- [ ] Mevcut SHT-CAM sürümünü ve varsa notlarını silmedim.
- [ ] v3.12.2'de özgün PDF'yi yeniden seçtim; EK-1 / EK-2 / EK-3 / EK-4 / EK-5 / EK-6 ayrı görünüyor.
- [ ] EK-2 (Part-ML) sayfaları 82–154 ve ML.* kodlarını içeriyor; MD.A.301 burada bulunmuyor.
- [ ] EK-3 (Part-MD) sayfaları 155–189 ve MD.A.301 içeriyor.
- [ ] Ekin özeti içinde "Kod ailesi" ve uyarılar yer alıyor; "Daha fazla göster" ile sonraki satırları inceledim.
- [ ] Eski tarihli aynı mevzuat için ayrı yeni sürüm oluşturma uyarısını okudum.
- [ ] Eski sürüm notlarının kendiliğinden yeni sürüme taşınmadığını biliyorum.

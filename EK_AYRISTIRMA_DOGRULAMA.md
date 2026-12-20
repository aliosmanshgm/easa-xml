# v3.12.2 – Ek sınırı kök neden ve regresyon testi

## Hata tekrarı

SHT-CAM Rev.09 (325 PDF sayfası) metni, tarayıcıdaki PDF.js satır birleştirme yaklaşımıyla yeniden çıkarıldı. Önceki `v3.12.1` kodunda **yalnızca EK-2** tanındı (82–325); kullanıcı ekranındaki **"1 ek"** ile aynı sonuç alındı. Buna karşılık ayrı satır tutan PDF çıkarma yöntemiyle altı ek görünüyordu; önceki yanlış olumlu testin nedeni buydu.

PDF'de üst bilgi örnekleri:
- S.24: `Sürekli ... (SHT-CAM) EK-1 (Part-M)`
- S.82: `EK-2 (Part-ML)`
- S.155: `Sürekli ... (SHT-CAM) EK-3 (Part-MD)`
- S.190: `Sürekli ... (SHT-CAM) EK-4` ve sonraki satır `(Part-CAMO)`
- S.268: `Sürekli ... (SHT-CAM) EK-6 (Part-ML.UAS /`, devamı iki satır

Yeni algılayıcı yalnızca sayfa üstünde, mevzuatın *tekrarlanan adı* ardından gelen ek numaralarını kabul eder; `bu Talimat Ek-6` gibi hüküm içi atıfları sınır kabul etmez.

## SHT-CAM – yeni doğrulama

| Ek | PDF sayfaları | Teknik kod ailesi | Ayrı gereklilik sayısı (PDF-benzeri satırlar) |
|---|---|---|---:|
| EK-1 | 24–81 | M.* | 30 |
| EK-2 | 82–154 | ML.* | 35 |
| EK-3 | 155–189 | MD.* | 28 |
| EK-4 | 190–219 | CAMO.* | 31 |
| EK-5 | 220–267 | CAO.* | 34 |
| EK-6 | 268–325 | ML.UAS.*, CAO.UAS.*, AR.UAS.* | 74 |

Ana metin 8 bölüm / 31 madde. `ML.A.301`: EK-2, `MD.A.301`: EK-3, `CAMO.A.105`: EK-4. Uygulama okuyucusundaki hüküm kimlikleri, yeni XML'de ait oldukları EK numarasını içeriyor.

## SHT-OPS – regresyon

9 ekin başlangıçları PDF 9, 27, 28, 75, 173, 207, 253, 291 ve 343. EK-9 aynı sayfanın ortasında başlıyor. Ana metin 3 bölüm / 17 madde.

## XML ve güvenlik testleri

- PDF.js satır gruplama mantığıyla **benzeştirilmiş** metin ve ayrı satır koruyan metin için SHT-CAM/SHT-OPS XML üretildi.
- Dört sonuç `TR_Mevzuat_Semasi_v2_1_YeniKayit.xsd` şemasından geçti; tarayıcı yapısal doğrulaması da başarılı.
- EK-1 başlığı test amacıyla tüm sayfalardan kaldırıldığında sistem eksik ek numarasını ve ana gövdedeki `Ekler:` listesiyle uyumsuzluğu bularak **yayımlama engeli** oluşturdu.
- Bu test, canlı GitHub Pages veya kullanıcının Firebase/Google Drive ortamındaki kayıt testinin yerini tutmaz.

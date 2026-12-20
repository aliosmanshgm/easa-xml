# Havacılık Mevzuatı Hub v3.13.0 – Kabul ve regresyon test raporu

**Test tarihi:** 20 Aralık 2026  
**Test ortamı:** yerel HTTP sunucusu, Chromium/Playwright, paket içindeki PDF.js 5.6.205, v2.2 şema ön kontrolü, Python/lxml tam XSD ve anlamsal doğrulama.  
**Kapsam:** kullanıcının sekiz gerçek PDF kaynağı; ayrıca SHT-CAM ve SHT-OPS regresyonu. PDF'ler yüklenmedi, canlı bulut verileri değiştirilmedi. Test üst bilgileri ve sürüm tarihi deneme amaçlıdır; doğrulanmamış hukuki yayım tarihi üretilmemiştir.

## 1. Sekiz kaynak belgenin kabul sonuçları
| Kaynak | PDF s. | Bölüm | Normal madde | Geçici madde | Bağımsız ek | XML / XSD+anlam | UI editör / PDF / onay / indirme |
|---|---:|---:|---:|---:|---:|---|---|
| GM-2025/1 | 3 | 3 | 12 | 0 | 0 | Geçti | Geçti |
| SDED-2026/1 İntibak | 6 | 4 | 14 | 0 | 0 | Geçti | Geçti |
| UOD-2026/1 | 12 | 4 | 20 | 1 | 1 | Geçti | Geçti |
| UED-2026/1 | 592 | 3 | 14 | 0 | 3 | Geçti | Geçti |
| SHT-EĞİTİM/SINAV | 17 | 6 | 39 | 1 | 4 | Geçti | Geçti |
| SHT-KİRALAMA Rev.03 | 23 | 3 | 17* | 0 | 9 | Geçti | Geçti |
| SHT-İHA | 19 | 8 | 32 | 3 | 0 | Geçti | Geçti |
| SHT-6AF | 4 | 4 | 13 | 0 | 0 | Geçti | Geçti |

*16 normal numaralı madde + MADDE 6/A. UOD'da MADDE 19 kaynakta yok; bu numara oluşturulmadı.

## 2. Özel kabul koşulları
- GM-2025/1: 12 madde, bağımsız ek yok. Revizyon işaretlerinin tüm hukuki anlamları otomatik onaylanmadı.
- SDED İntibak: 14 madde. Döndürülmüş metin özgün kaynak bloklarında tutuldu, normatif metin dışında; her filigran sınıflaması kesin kabul edilmedi.
- UOD: EK-1 PDF s.12, çizgili üç sütunlu 16 satırlık müfredat tablosu adayı. 19 numarası kendiliğinden eklenmedi.
- UED: ana gövde s.1–9, içindekiler s.10–30, EK-1 31–388, EK-2 389–591, EK-3 s.592. 518 AMC/GM adayı, 41 çok hedefli AMC/GM kaydı (tüm başlıkların hukuki olarak eksiksiz tespit edildiği anlamına gelmez). EK-3 kaynak bağlantısı. 592 sayfa tek dosyada işlendi.
- SHT-EĞİTİM/SINAV: numarasız geçici fıkra korundu. EK-1 s.15, EK-2 s.16, EK-3 s.16–17, EK-4 s.17. Dört tablo adayı; EK-3 tablosu iki sayfa birleşik.
- SHT-KİRALAMA: EK-1..9 sırasıyla PDF 8,9,10,11,12,13,16,21,23. EK-7 kapsamındaki risk tablosu 16–17 tek beş sütunlu 16 satırlık tablo adayı; birleşik hücreler temsil edildi. EK-9 yedi sütunlu form tablosu adayı, değişiklik işareti korundu.
- SHT-İHA: Satır başına taşmış madde atfı ayrı madde yapılmadı. 31.07.2027 tarihli altı ayrı kapsam için altı tarih adayı; teyit edilmeden nihai tarih olayı sayılmaz.
- SHT-6AF: Finansal Bilgi Seti haricî kaynak atfı ayrı çözülmemiş kaynak; dönemsel ve olaya bağlı süre adayları.

## 3. Eski sürüm regresyonu
| Kaynak | PDF s. | Ana madde (geçici dahil) | Ek | XSD + anlamsal |
|---|---:|---:|---:|---|
| SHT-CAM Rev.09 | 325 | 31 | 6 | Geçti |
| SHT-OPS | 378 | 17 | 9 | Geçti |

CAM EK-2 s.82–154, EK-3 s.155–189, MD.A.301 EK-3; OPS EK-9 s.343–378. Önceki 6 XML örneği (v2.0/v2.1 dahil SHY-OLAY) v3.12.2 ve v3.13.0 okuyucularında karşılaştırıldı: hüküm anahtarları, düz metin ve sürüm parmak izi eşit. XSD uyumluluk ve anlamsal negatif testleri: **30/30 geçti.**

## 4. Arayüz / veri güvenliği
- GM örneğinde seçili hüküm başlığı değiştirildi; geri al/yinele uygulandı. Editörde PDF sayfasının canvas üzerinde çizildiği gözlendi. Düzenlenen başlık, son onay XML'i içinde korundu; ilk onaysız indirme girişimi engellendi.
- Son onayda arşivleme callback'i sahte yerel bağlantıyla çalıştırıldı: indirilen onaylı XML ve arşiv callback'ine teslim edilen XML byte düzeyinde aynı; özgün PDF dosya adı ayrı taşındı. Canlı Drive/Firebase yazımı test edilmedi.
- Tüm sekiz belgede tarayıcıdan gerçek PDF dosyası seçildi, editör açıldı, PDF çizildi; son kontrole geçildi, test onayları işaretlendi, indirilen XML lxml ile doğrulandı. İnsan hukukî onayı yerine yalnız kullanıcı arayüzü akışı sınandı.
- Gerçek uygulama index sayfasında 3.13.0 sürüm ve olay bağlama kontrolü başarılı; config.js pakette yoktur.
- Şema ön kontrolü ve tam XSD doğrulaması farklı şeylerdir. Tarayıcıdaki gramer bu XSD'den türetilmiştir; tam XSD ve anlamsal doğrulamanın referansı Python/lxml aracıdır.

## 5. Sınırlar ve canlıya geçiş
- Tam XSD başarısı, ayrıştırılan her hükmün anlamının/kapsamının doğru olduğunu veya tüm PDF metninin birebir normatif hiyerarşiye katıldığını ispatlamaz. Ham metin blokları ve özgün PDF korunur; kaynakla karşılaştırarak manuel düzeltme gerekir.
- OCR yok. 80 sayfadan uzun PDF'lerde çizgili tablo geometri tespiti uygulanmaz; UED gibi belgelerde görsel/tablo kontrolü manuel. Çizgisiz, karmaşık, birleştirilmiş veya farklı sayfa düzenli tablo/formlar adaydır. Word hücrelerinin görsel geometrisi ve yayın dışa aktarımındaki tablo görünümü için manuel teyit gerekir.
- Haricî form/finansal bilgi seti kendiliğinden indirilip arşivlenmez. Tarih adayları kesin yürürlük/hatırlatma olarak otomatik kullanılmaz.
- Editörde işlem geçmişi saklanır; yeniden üst bilgi/kaynak ayrıştırmaya dönüş onayla mevcut manuel düzenlemeleri sıfırlar. Her yeniden editör girişi son onayları sıfırlar.
- Önce mevcut kullanıcı verilerinin yedeği, sonra GitHub Pages ve gerçek hesapla kısa bir canlı deneme yapılmalı. Mevcut kayıtlar ve notlar otomatik dönüştürülmez; eski sürümlerin notları yeni sürüme kendiliğinden kopyalanmaz.

Ayrıntılı sayısal sonuçlar ve yeniden çalıştırılabilir testler tests/ klasöründedir. Kaynak PDF ve gerçek mevzuat XML çıktıları dağıtıma dahil edilmemiştir.

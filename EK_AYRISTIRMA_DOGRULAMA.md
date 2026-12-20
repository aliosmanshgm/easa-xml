# v3.12.1 – Teknik ek ayrıştırma kontrolü

Bu rapor, kullanıcının sağladığı **SHT-CAM Rev.09 (325 sayfa)** ve **SHT-OPS (378 sayfa)** PDF dosyalarının metin katmanından yapılan testleri özetler. Otomatik sınıflandırma hukuki uygunluk denetimi değildir. Görseller, tablolar, iç ekler ve muhtemel metin kayıpları orijinal PDF üzerinden incelenmelidir.

## SHT-CAM Rev.09 kaynak aralıkları

| Ek | PDF sayfaları (1'den başlar) | İzin verilen asıl teknik kodlar | Kontrol |
|---|---|---|---|
| EK-1 (Part-M) | 24–81 | `M.*` | Başarılı |
| EK-2 (Part-ML) | 82–154 | `ML.*` | `MD.A.301` veya `CAO.A.100` teknik gereklilik olarak **yok** |
| EK-3 (Part-MD) | 155–189 | `MD.*` | `MD.A.301` burada |
| EK-4 (Part-CAMO) | 190–219 | `CAMO.*` | Başka Part'lardaki atıflar yeni hüküm değil |
| EK-5 (Part-CAO) | 220–267 | `CAO.*` | Tablodaki kodlar yeni hüküm değil |
| EK-6 | 268–325 | `ML.UAS.*`, `CAO.UAS.*`, `AR.UAS.*` | Üç ayrı Part korundu; içindekiler sayfaları yeni hüküm değil |

Özellikle EK-2 içindeki bir tablo, başka Part'lara atıf yapan `CAO.A.100` ve `CAO.A.095` gibi kodlar içeriyor. Bunlar yeni, bağımsız hukuki gereklilik olarak eklenmiyor. Kaynak metin ve gerektiğinde ilgili iç ek ayrıca korunur.

## SHT-OPS aralıkları

Dokuz ekin başlangıç sayfaları sırasıyla **9, 27, 28, 75, 173, 207, 253, 291, 343**. EK-9, 343. sayfanın ortasında başlar. EK-2, haricî/ayrıca düzenlenecek ek olarak işaretlenir.

## Kontroller

- 6 CAM eki ve 9 OPS eki, kaynak sayfalarına göre ayrıldı.
- Üretilen her iki XML, `TR_Mevzuat_Semasi_v2_1_YeniKayit.xsd` doğrulamasından geçti.
- `MD.A.301` yalnızca CAM EK-3 teknik maddesi olarak bulundu.
- Eksik EK-3 başlığı simülasyonunda bir sonraki kod ailesinden 7'den fazla bağımsız başlık saptandı ve yayımlama engeli oluşturuldu.
- Masaüstü 1360px ve mobil 390px ön yüz kontrollerinde uygulama başlatması, 16 JavaScript modülü, menü geçişi ve yatay taşma testi başarılı.
- XSD doğrulaması, bazı boş teknik hüküm metni ve bent sırası uyarılarının ayrıca kaynak üzerinden kontrol edilmesi ihtiyacını ortadan kaldırmaz.
- **Canlı Firebase ve Drive hesabında test yapılmadı**; bu nedenle ilk yayın kullanıcı ortamında doğrulanmalıdır.

## Daha önce kaydedilmiş sürüm

GitHub kod güncellemesi, Drive/Firebase'deki daha önce yanlış ayrıştırılmış sürümü kendiliğinden değiştirmez. Önce yedek alın; yeni kodla özgün PDF'yi yeniden aktarın; gerekirse aynı tarihli belge için ayrı yeni kayıt oluşturun. **Önceki sürümü ve notları silmeyin**. Önceki notlar farklı sürüm kimliğine otomatik taşınmaz.

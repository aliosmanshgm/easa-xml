# Havacılık Mevzuatı Hub v3.12.2

## Kritik düzeltme: EK başlıkları PDF tarayıcı aktarımında birleşebiliyor

SHT-CAM Rev.09 dosyasında sayfa üstündeki **"Sürekli ... (SHT-CAM)"** başlığı, PDF.js metin aktarımında **"EK-1 (Part-M)"**, **"EK-3 (Part-MD)"**, **"EK-4 (Part-CAMO)"** ve **"EK-6 (...)"** ile **tek satıra** birleşiyor. Önceki kod yalnızca `EK-3` gibi satır başı başlıkları yakaladığından, **EK-2 / 82-325** şeklinde yanlış sonuç oluşabiliyordu.

v3.12.2, mevzuat adının devamında gelen sayfa-üstü `EK-n` etiketlerini başlık olarak tanır; gövde metnindeki "bu Talimat Ek-6 ..." türü atıfları ise ek sınırı saymaz. EK-6 çoklu Part satırları ve EK-4'ün ayrı yazılmış `(Part-CAMO)` başlığı korunur.

**Yayımlama güvenliği:** Ayrıştırılan ekler 1,2,3... sırasını bozar veya ana metnin `Ekler:` listesindeki numaralar eksik kalırsa XML aktarımı engellenir. Şüpheli ek sınırlarını yalnızca kullanıcı incelemesiyle düzeltin; uygulama eksik hukukî metin uydurmaz.

**Gerçek kaynakta beklenen sonuç:** Ana metin 8 bölüm / 31 madde. SHT-CAM EK-1 24–81, EK-2 82–154, EK-3 155–189, EK-4 190–219, EK-5 220–267, EK-6 268–325 (PDF sayfa numarası). SHT-OPS 9 ek. `MD.A.301`, EK-3 altında olmalıdır.

**Daha önce kaydedilen sürümler:** GitHub kodunu güncellemek daha önce yanlış oluşturulmuş XML veya işlenmiş Drive verisini düzeltmez. Katalog JSON yedeğini aldıktan sonra **orijinal PDF'yi yeni sürümle yeniden aktarın**; aynı tarihli farklı içerik ayrı kayıt olur. Eski kaydı, notları ve eşleştirmeleri silmeyin. Önceki notlar yeni sürüme kendiliğinden taşınmaz.

**Test yöntemi:** Önceki hatayı veren tarayıcı satır birleştirmesini tekrar ürettik: v3.12.1 SHT-CAM'de yalnızca EK-2'yi (82-325) görüyordu; v3.12.2 aynı satırlarla 6 eki doğru sayfalara ayırdı. Ayrıca diğer PDF metin yöntemiyle sonuç karşılaştırıldı, her iki talimatın üretilen XML'i `TR_Mevzuat_Semasi_v2_1_YeniKayit.xsd` ile doğrulandı. Kullanıcının canlı Firebase/Drive hesabında test yapılmadı.

---


## v3.12.2 – EK sınırı ve yanlış hüküm eşleştirmesi düzeltmesi

**SHT-CAM Rev.09 için doğrulanan ek sayfaları (PDF sayfası):** EK-1: 24–81 (Part-M, M.*), EK-2: 82–154 (Part-ML, ML.*), EK-3: 155–189 (Part-MD, MD.*), EK-4: 190–219 (Part-CAMO, CAMO.*), EK-5: 220–267 (Part-CAO, CAO.*), EK-6: 268–325 (ML.UAS / CAO.UAS / AR.UAS). `MD.A.301` yalnızca EK-3'e aittir.

Yeni ayrıştırıcı:
- Eklerin sayfa sınırlarını ve her ekteki **beklenen kod ailesini** ayrı doğrular. `CAO.A.100` veya `CAO.A.095` gibi EK-2'de tablo/atıf olarak geçen kodları bağımsız ML gerekliliğine dönüştürmez.
- EK-6'nın içindekiler sayfalarını gerçek teknik madde sanmaz; aynı ekteki üç Part'ı korur.
- EK-1.1 / EK-2.2 gibi **iç ekleri**, tablo/form içerikleri varsa ayrı kaynak metni olarak tutar; doğrulanmamış içeriği yeni hukuki hüküm diye üretmez.
- Sonraki gerçek ekin başlığı kaybolursa en az yedi farklı yabancı kodlu başlık saptadığında **yayımlamayı durdurur**. Eksik kaynağı kendi kendine düzeltmez.
- EK önizlemesinde PDF kaynak sayfası, kod ailesi, atıf sayısı ve ilk 75 satırdan sonra **Daha fazla göster** bulunur.

**Daha önce v3.12.0 ile yanlış aktarılmış sürüm kendiliğinden düzelmez.** Önce JSON yedeği alıp bu paketle uygulamayı güncelleyin; ardından özgün SHT-CAM PDF'sini yeniden içe aktarın. Tüm ana gövde/ekleri tek tek kontrol edip yeni işlenmiş sürümü **ayrı kayıt** olarak saklayın. Eski sürümü, kaynak dosyasını veya notlarını silmeyin. Eski sürümdeki notlar yeni sürüme otomatik taşınmaz; eşleştirme ve notları geçişten sonra doğrulayın.

SHT-OPS'ta 9 ek yeniden kontrol edilmiştir. Farklı PDF sürümlerinde sayfa sınırları değişebilir; bunlar örnek dosyaların sayfa konumlarıdır.

**Sınırlama:** XSD doğrulaması XML yapısını inceler, metnin hukukî doğruluğunu ve PDF tablosunun hücre yapısını tek başına garanti etmez. Özgün belge ile insan kontrolü şarttır. Firestore/Drive canlı hesabında test yapılmamıştır.

## Surumun amaci

Bu surum, SHGM Talimat/Genelge gibi ulusal duzenlemelerin ana govdesinden farkli olarak duzenlenmis **mevzuat niteligindeki eklerini** (Part, Bolum, Altbolum, kodlu teknik gereklilik, AMC/GM/CS, tanimlar, ic ekler) TR XML v2.1 formatinda, ayri ve aranabilir hukumler olarak destekler.

**Uygulama sifir mevzuatla acilir.** Kaynak SHGM mevzuati ya da EASA XML dosyasi kod paketine gomulu degildir. Mevcut Firebase ve Google Drive kayitlariniz korunur.

## Yukleme akisi

1. GitHub Pages uzerinde **Mevzuat yukle** > tek bir DOCX, metin katmanli PDF veya TXT secin.
2. **1. Ana mevzuat:** Mevzuat adi, kodu, turu, surum/yayim tarihi ve MADDE/fikra/bent/alt bent hiyerarsisini kontrol edin. Kaynak metni gerekirse duzeltip yeniden analiz edin. Ana metni ayrica onaylayin.
3. **2. Mevzuat ekleri:** EK-1, EK-2, vb. secin. Ek turunu (teknik gereklilik, tanimlar, harici duzenleme, diger) ve basligini kontrol edin. Kodlu gerekleri, AMC/GM'leri, alt hukumleri ve orijinal metni karsilastirin. Gerekiyorsa ekin kaynak metnini/isimini/turunu duzenleyip **Bu eki yeniden analiz et** islemini kullanin. **Her ek icin ayri onay** verin.
4. **3. Onay ve arsiv:** Tarayici yapisal kontrol raporunu inceleyin. Tum ekler ve ana metin onaylaninca orijinal belge + yeni TR v2.1 XML + islenmis okuyucu verisi Google Drive'a arsivlenir. Surum bilgisi Firestore'a islenir.

**Not:** Tarayici, XSD'nin secilmis yapisal kurallarini kontrol eder. Hukuki uygunluk, tablolardaki hucrelerin dogru aktarilmasi, degisiklik metinleri ve belge butunlugu mutlaka kaynak PDF/Word ile insan tarafindan kontrol edilmelidir. Resmi XSD doğrulamasi `tools/tr_mevzuat_dogrula_v2_1.py` ile yapilabilir.

## Test edilen iki ulusal talimat

| Belge | PDF sayfa | Ana mevzuat bolumu | Bulunan ek | Ornek kod |
|---|---:|---|---:|---|
| SHT-CAM Rev.09 | 325 | 8 bolum, 31 madde | **6** | EK-1 M.A.201, EK-6 Part-ML.UAS / Part-CAO.UAS / Part-AR.UAS |
| SHT-OPS | 378 | 3 bolum, 17 madde | **9** | EK-3 ORO.GEN.110, EK-9 IAM.GEN.VCA.050 |

SHT-OPS EK-9, bir sayfanin ortasinda baslar ve bu ozel durum icin sinir tespiti eklendi. EK-2 gibi harici/ayrica duzenlenen eklerde uygulama olmayan bir metni uydurmaz. SHT-CAM EK-1.1 vb. ic ekler bagimsiz arama kayitlari olarak ele alinabilir; kaynak tablosu ve formlari gozle denetlenmelidir.

Bu sayilar **metin katmanindan otomatik ayrismanin test sonucudur**, hukukî ve iceriksel uygunluk onayi degildir. Farkli DOCX/PDF duzeninde sonuc degisebilir; her ek icin kontrol bu nedenle zorunludur.

## Kodlu teknik hukumler ve notlar

Yeni XML'de `technicalBody` altindaki `requirement`, `guidance`, `definition`, `unit`, `provision`, `subAnnex` dugumleri ayri tanimlanir. Ornegin:

- `SHT-CAM > EK-1 (Part-M) > M.A.201 > (a) > 1)`
- `SHT-OPS > EK-3 > ORO.GEN.110 > a)`
- `SHT-OPS > EK-9 > IAM.GEN.VCA.050`

Bu hukumler uygulamada bagimsiz kayitlara donusturulur. Hukum ve alt bent bazinda not ve TR-EASA karsilastirma islemleri kullanilabilir. `AMC`/`GM` rehberligi, dogrudan zorunlu teknik gereklilikle ayni hukukî etki varsayilmaz (`legalEffect=undetermined`).

## Kurulum / GitHub Pages

1. Once mevcut uygulamadan **JSON katalog yedegi** alin.
2. ZIP'i acin; ZIP'in **icindeki tum dosya ve `src/` klasorunu** GitHub deponuzun **kokune** ayni yollarla yukleyin. `src/` klasorunu bosaltmayin veya kismi dosyalarla karistirmayin.
3. Halihazirda calisan `config.js` dosyanizi **silmeden ve uzerine yazmadan koruyun**. ZIP'e `config.js` dahil edilmedi. Firebase/Drive'daki mevcut mevzuat dosyalarinizi silmeyin.
4. Dagitimdan sonra `Ctrl+Shift+R` (mobilde tarayici onbellegini yenileme) ile yeni surumu acin. Sol alt `v3.12.2` gorunmeli.
5. Menulerin acildigini, mevcut SHY-OLAY maddeleri ve notlarini, ardindan yeni bir mevzuat yukleme ekraninin 3 asamasini kontrol edin.
6. Word/PDF aktarim modulunde dosya eksik uyarisi gorurseniz `src/tr-annex.js`, `src/tr-import-ui.js`, `src/tr-document-import.js`, `src/tr-schema.js`, `src/tr-parser.js` konumlarini kontrol edin. ZIP bunlarin tamamini icerir.

Bu surum yeni bir Firestore koleksiyonu veya Drive izin kapsami talep etmez. Mevcut kayitlar otomatik yeni semaya cevrilmez; eski SHY-OLAY XML'i v1.0 olarak okunmaya devam eder.

## Sinirlar

- **Taranmis PDF**: OCR yok; goruntu tabanli sayfalardan hukuki metin aktarimi yapilmaz.
- **Word otomatik numaralandirma**: DOCX `numbering.xml` dikkate alinarak gorunur tum numaralar yeniden uretilmez. Metinde eksik numara varsa kullanici duzeltir.
- **Tablolar ve resimler**: Metin aktarilabilir ama tablolarin/sayfa goruntusunun tum ozellikleri yeniden uretilmez. Orijinal dosya Drive arsivinde korunur.
- **Kod tekrarları**: Otomatik ayristirici olasi yinelenen teknik kodlari yeni bagimsiz hukum diye olusturmak yerine metin olarak korur ve kontrol uyarisi verir. Hangi duzenlemenin yasal hukum oldugu kaynakla teyit edilir.
- **Kaynak dosya**: PDF aktarimi PDF.js 3.11.174 CDN baglantisi gerektirir; DOCX icin paketle birlikte JSZip gelir.
- **Surum tarihi**: Kullanici yayim tarihini/surum tarihini doğrular. Tahminler baglayici degildir.

## Teknik dosyalar

- `src/tr-annex.js`: Sayfa-basinda ve sayfa-ortasinda ek tanima; teknik hukuk hiyerarsisi.
- `src/tr-document-import.js`: PDF/DOCX/TXT yukleme, ana mevzuat, v2.1 XML olusturma.
- `src/tr-import-ui.js`: Ana mevzuat > Mevzuat ekleri > Onay ve arsiv akisi.
- `src/tr-schema.js`: Tarayicidaki yapisal kontrol (v1/v2/v2.1).
- `src/tr-parser.js`: Teknik eklerin okuyucu kayitlarina donusumu.
- `TR_Mevzuat_Semasi_v2_1_YeniKayit.xsd`: Yeni XML standardi.
- `TR_Mevzuat_Semasi_v2_1_Uyumlu.xsd`: Eski ve yeni XML kabul eden sema.
- `tools/tr_mevzuat_dogrula_v2_1.py`: Tam XSD + sekil kontrolleri.

Offline dogrulama:

```bash
python tools/tr_mevzuat_dogrula_v2_1.py hazirlanan_mevzuat.xml --schema TR_Mevzuat_Semasi_v2_1_YeniKayit.xsd
```

Bu komut icin Python ve `lxml` kutuphanesi gerekir. Kaynagin butun hukumlerinin dogru aktarildiginin insan tarafindan dogrulanmasi yine zorunludur.

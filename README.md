# Havacılık Mevzuatı Hub v3.13.0

## Bu sürüm
v3.12.2 tabanı üzerine Türkiye mevzuatı XML **v2.2** ve entegre yapı editörü eklenmiştir. EASA XML, mevcut TR XML 1.0/2.0/2.1, kütüphane, karşılaştırma, kişisel not, yayın oluşturma ve Firebase/Drive mimarisi korunur.

### Yeni aktarım akışı
1. **Üst bilgiler ve ayrıştırma:** Word/PDF/TXT kaynağı yerel okunur. Kod, tam ad ve sürüm tarihi kullanıcı tarafından teyit edilir. Yayım tarihi bilinmiyorsa boş bırakılabilir; yürürlük tarihi tahmin edilmez. Ana gövde ve ek sınırları gösterilir.
2. **Yapı editörü:** Hiyerarşi, seçili düğüm ve özgün PDF sayfası yan yana görünür. Düğümler taşınabilir, sıralanabilir; ek ve metin blokları bölünebilir/birleştirilebilir; teknik gereklilik ve rehberlik türü değiştirilebilir. Ek, madde, fıkra, bent, liste, teknik hüküm, tablo, kaynak ve hedef atfı oluşturulabilir. Kimliği değiştirmeden düzenleme, geri al/yinele, yapı değişiklik geçmişi desteklenir. PDF kaynağı yerel PDF.js ile görüntülenir.
3. **Onay ve arşiv:** Uygulanan XML yeniden ayrıştırılmadan muhafaza edilir. Ana mevzuat, her bağımsız ek ve son kaynak karşılaştırması onaylanmadan XML indirme ve bulut kaydı yapılmaz. Tarayıcı şema ön kontrolü, kimlik, iç atıf, aralık ve tablo bütünlüğü kontrolü uygulanır. Özgün dosya, onaylı XML ve işlenmiş veri mevcut mekanizma ile Drive/Firebase'e yeni sürüm olarak kaydedilir.

Editörün kendi **XML taslağını indir** düğmesi inceleme amaçlı taslak verir; bu dosya arşivleme onayı değildir. v2.2 taslak XML'in doğrudan bulut aktarımı engellenir. Son onay ekranı onaylanmış XML'i indirir. Yapı editöründen üst bilgi/kaynak yeniden analizi aşamasına dönüşte eski editör değişiklikleri sıfırlanmadan önce açık onay istenir. Editöre her girişte insan onayları güvenlik için yeniden alınır. Geri al/yinele geçerli editör oturumuna aittir; XML içindeki yapı işlem kaydı taşınır.

### Ayrıştırıcı
- Yerel PDF.js 5.6.205 ve işçisi, fontlar, CMaps, WASM: PDF okumak için harici CDN zorunlu değil. 80 MB kaynak ve 1000 PDF sayfası sınırı vardır. OCR yoktur.
- Satır içi/aynı sayfa ek başlıkları, ek deklarasyon listesi, değişiklik işaretli başlık, noktalı EK.1 biçimi; UED içindekiler bloğu ayrımı.
- PDF'nin ham metin katmanı sayfa/satır aralıklarına sahip kaynak blokları halinde, döndürülmüş metin ayrı aday blok halinde korunur; normatif ağaca otomatik katılmaz. Kaynak PDF'nin kendisi arşivlenir.
- Çizgili tablolarda geometrik aday çıkarımı (en fazla 80 sayfalık PDF'lerde, bağımsız eklerde): sütun, satır, birleşik hücre, aynı ek içinde devam tablosu. Uzun PDF, çizgisiz/karmaşık tablo, görseller, Word tablolarının hücre geometrisi manuel karşılaştırma gerektirir. Bir tablonun sınırı/bağlamı ve birleşimleri otomatik olarak kesin kabul edilmemelidir.
- UED çok hedefli AMC/GM atıfları, haricî kaynak durumu; numaralanmış iç içe liste; tarih/süre ve revizyon göstergeleri aday olarak saklanır. Tarih adayları kendiliğinden doğrulanmış/takvim alarmı sayılmaz.
- Okuyucu yeni tablo birleşimlerini, listeleri ve teknik hükümleri gösterir. XML'de asıl tablo geometrisi ve aday bilgiler korunur; yayın çıktılarında tablo görünümü sadeleşebilir. Eski okuyucu kimlikleri değiştirilmez.

## GitHub kurulumu
1. Mevcut uygulamanın JSON yedeğini al. Mevcut GitHub deposunun önceki sürümünü/commit'ini sakla.
2. ZIP'in **içeriğini** deponun köküne, index.html, src/, editor/, tools/ ve XSD dosyaları aynı yapıda kalacak şekilde yükle. ZIP dosyasının kendisini yüklemek yeterli değildir.
3. **Mevcut config.js dosyasını koru!** Paket kimlik bilgisi, kullanıcı notları, mevzuat kaynak PDF'leri ya da gerçek işlenmiş mevzuat XML'leri içermez. Test klasöründe sentetik XML örnekleri vardır. Firebase/Firestore/Drive ayarları değiştirilmez.
4. GitHub Pages yayını bittikten sonra Ctrl+Shift+R ile yenile ve sol altta v3.13.0 göründüğünü kontrol et.
5. Önceki kayıtları silmeden yeni kaynak üzerinden test et. Aynı tarihli farklı içerik ayrı sürüm olabilir. Eski notlar ve eşleştirmeler otomatik olarak yeni sürüme taşınmaz.

Ayrıntılar: KURULUM_KONTROL_LISTESI.md ve KABUL_TESTI_RAPORU_v3_13_0.md.

## Doğrulama ve test
- python tools/site_kontrol.py: paket bütünlüğü, sürüm ve manifest kontrolü.
- python tools/validate_v22.py dosya.xml: lxml ile gerçek XSD + anlamsal kontrol; eski sürüm için --legacy.
- python tests/test_schema_v22.py: 30 sentetik ve uyumluluk testi. pip install lxml gerektirir.
- python tests/test_pdf_regression.py /kaynak/pdf/klasoru: gerçek PDF testi. pip install lxml playwright, playwright install chromium. İsteğe bağlı CHROMIUM_EXECUTABLE ortam değişkeni. PDF dosyaları pakette yoktur.
- python tests/test_ui_workflow.py /kaynak/pdf/klasoru: yerel tarayıcı ve sahte arşiv callback'i ile uçtan uca onay/indir/yazma testi.
- python tools/generate_browser_rules.py: v2.2 XSD değişirse tarayıcı şema gramerini yeniden oluşturur.
- GitHub Pages veya python -m http.server üzerinden çalıştır; file:// modunda modül/işçi erişimi engellenebilir.

**Sınır:** Tarayıcı ön kontrolü XSD gramerinden üretilmiş, bu şemaya özgü kontrollerdir; genel bir XSD motoru değildir. Tam XSD + anlamsal doğrulama için paket içindeki Python aracı kullanılmalıdır. Kaynak PDF ile karşılaştırma insan sorumluluğudur. Canlı Firebase/Drive hesabı üzerinde yazma veya GitHub'a yayınlama bu çalışmada yapılmadı.

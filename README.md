# Atlas

[Canlı editör](https://akis.zerosixlab.com) · [MIT lisansı](LICENSE) · [Görsel kitaplığı](docs/gallery.png)

Atlas is a Turkish diagram editor with 105 illustrations, local autosave, and JSON and PNG export. Offline editing and Markdown export require no API key. Optional GPT-6.2 Sol suggestions use a private AWS Bedrock gateway.

Türkçe akış editörü. Temren taslağı düzenlenebilir bir örnektir. Gerçek izleme verisi içermez.

![Atlas editöründe örnek Temren akışı](docs/editor.png)

## Kullanım

- Yeni ile boş bir çizim oluşturun. Klasör menüsünden önceki çizimlere dönün veya Temren taslağını yeniden ekleyin.
- Parçayı kitaplıktan tuvale sürükleyin. Kenar noktalarını birbirine bağlayın. Başlık, açıklama veya yönü değiştirmek için parçaya ya da oka tıklayın.
- Tüm görseller ile kitaplığı açın. Türkçe veya İngilizce terimlerle arayın. Örneğin firewall, Bedrock, e-posta ve USB.
- Bağlantıları ve özel başlığı korumak için çizimdeki bir görsele tıklayıp Görseli değiştir seçin.
- Görsel ekle ile bilgisayarınızdan PNG, JPEG veya WebP seçin. Görsel başına üst sınır 5 MB. Panodan yapıştırma da desteklenir.
- Shift ile çoklu seçim, boşluk ile taşıma, F ile sığdırma, Ctrl+D ile çoğaltma, Ctrl+Z ile geri alma, Ctrl+Y ile yineleme.
- Ctrl+S ile düzenlenebilir JSON indirin. PNG yalnızca görüntüdür. Tasarımı Temren geliştirmesinde kullanmak için JSON dosyasını paylaşın.

## Veri ve yedekleme

Çizimler aynı adres ve tarayıcı profilindeki IndexedDB içinde saklanır. Site verilerini silmek veya gizli sekmeyi kapatmak kayıtları kaybettirebilir. Aynı çizimi iki sekmede eşzamanlı düzenlemeyin. Başka cihazda kullanmak için JSON dışa ve içe aktarın. JSON içindeki ekli görseller de paylaşılır. Atlas sunucusunda çizim saklanmaz. Hazır 105 görsel yerleşiktir. İsteğe bağlı GPT çağrıları ücretli olabilir.

## Notlar ve yapay zekâ

**Notlar** ile sistem amacını ve kuralları yazın. Parça üzerinde ayrıntı, ok üzerinde koşul tanımlayın. **Dışa aktar / LLM için Markdown** modelden bağımsız metin, bağlantı yönleri, notlar ve Mermaid üretir. Görsel dosyaları metne girmez. Düzenlenebilir yedek için JSON kullanın.

**Yaz ve çiz** kısa komutları tarayıcıda işler. “Bir ajanımız olacak, ismi Temren. Öncelikle oradan başlayalım.” yazın. Başka bir örnek olarak “Casper adında bir sunucu oluştur” komutunu deneyin. 1,5 saniye duraklayın veya Enter tuşuna basın. “Hafıza ve sunucu ekle” ile son parçadan iki dal çıkarın. Bir sonraki adım son parçaya bağlanır. “Şuradan devam et” menüsüyle başka bir başlangıç seçebilirsiniz. Shift+Enter yeni satır açar. “Doğrudan tuvale ekle” seçimini kaldırırsanız önce öneri gösterilir.

**AI modu** GPT-6.2 Sol için özel AWS Bedrock ağ geçidi kullanır. API anahtarı tarayıcıda tutulmaz. Boş adres aynı sitedeki `/api/atlas/plan` yolunu kullanır. Tailscale üzerinden bağlanırsanız yalnızca kendi güvendiğiniz sunucunun adını girin. Seçilen adres tarayıcıda saklanır. Herkese açık bir editörden özel ağa bağlanırsanız tarayıcı yerel ağ izni isteyebilir.

Yerelde eşleşmeyen bir isteği Enter ile gönderdiğinizde veya otomatik GPT seçeneğini etkinleştirdiğinizde tarifiniz, diyagram başlığı, metinler, notlar ve bağlantılar özel ağ geçidi üzerinden AWS Bedrock Mantle us-east-1 bölgesine gider. Görsel dosyaları gönderilmez. Hassas veri kullanmayın. Otomatik öneri varsayılan olarak kapalıdır. En az 8 karakter yazdıktan sonra 2,5 saniye durduğunuzda istek başlatır. AWS ücretleri geçerlidir.

Başlangıç parçası seçin, akışı tarif edin ve öneriyi inceleyin. Bir öneri en fazla 12 parça ve 24 yeni bağlantı ekler. Önizleme modundaysanız **Tuvale ekle** ile uygulayın. Ctrl+Z ile tüm eklemeyi geri alabilirsiniz. Otomatik testlerde model yanıtı yerel örnektir.

## Çalıştırma

Node.js 24 ve npm ile yerel kurulum

```sh
git clone https://github.com/nickzsche/TemrenAtlas.git
cd TemrenAtlas
npm ci
npm run dev
```

Tarayıcıda [yerel editörü açın](http://127.0.0.1:5218). Üretim için `npm run build` çalıştırın. Oluşan `dist` klasörünü HTTPS üzerinden kök dizinde sunun. [Nginx örneği](nginx.conf) 8080 portunu kullanır.

## Test ve katkı

Microsoft Edge kurulu olmalı. Geliştirme sunucusu açıkken ayrı terminalde `npm test` çalıştırın. Test izole tarayıcı profilinde çizim, görsel değiştirme, bağlantılar, kayıt, JSON, PNG ve mobil görünümü denetler. `URL` ortam değişkeniyle farklı adres seçilebilir.

Yeni parçaları [library.js](library.js) dosyasındaki listenin sonuna ekleyin. Eski çizimler parça numaralarını kullanır. Hata bildirimlerine gerçek kurum verileri içermeyen örnekler ekleyin.

## Lisans

Atlas [MIT](LICENSE) lisanslıdır. Kitaplıktaki 105 çizim yapay zekâyla üretildi. Uygulama çizim sırasında bir model çağırmaz. React Flow, Lucide, Manrope ve diğer bağımlılıkların lisansları [üçüncü taraf bildirimlerinde](public/THIRD_PARTY_NOTICES.txt) bulunur.


## Özel GPT servisi

`gateway.mjs` Node.js 22 veya üstüyle çalışır ve yalnızca 127.0.0.1:13625 dinler. `brief.js`, `library.js` ve `package.json` aynı klasörde olmalıdır. Sunucuda CREDENTIALS_DIRECTORY altında bedrock isimli gizli değer dosyası, ATLAS_OWNER_HASH için Tailscale hesabının LoginName değerinin SHA-256 özeti ve ATLAS_ORIGINS için virgülle ayrılmış izinli HTTPS adresleri gerekir. Anahtarı repoya koymayın.

Servisi güvenilir bir makinede, yalnızca Tailscale Serve arkasında, 3625 HTTPS portundaki /api/atlas yoluyla sunun. Yerel işlemler kimlik üstbilgisi gönderebildiğinden güvenilmeyen kullanıcılarla aynı makineyi paylaşmayın. Servisi doğrudan internete açmayın. UTC gününde 100 çağrı sınırı vardır. Servis yeniden başladığında sayaç sıfırlanır.

Özel kurulumlarda VITE_ATLAS_GATEWAY_HASH alanına izin verilen tam Tailscale sunucu adının SHA-256 özeti verilerek derleme yapılabilir. #atlas= ile gelen sunucu adı bu özetle eşleşirse adres kullanıcıdan yeniden istenmez. Bu kolaylık sunucudaki erişim kontrolünü değiştirmez.

# Atlas

[Canlı editör](https://akis.zerosixlab.com) · [MIT lisansı](LICENSE) · [Görsel kitaplığı](docs/gallery.png)

Atlas is a Turkish diagram editor with 105 illustrations, local autosave, and JSON and PNG export. No account or API key is required.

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

Çizimler aynı adres ve tarayıcı profilindeki IndexedDB içinde saklanır. Site verilerini silmek veya gizli sekmeyi kapatmak kayıtları kaybettirebilir. Aynı çizimi iki sekmede eşzamanlı düzenlemeyin. Başka cihazda kullanmak için JSON dışa ve içe aktarın. JSON içindeki ekli görseller de paylaşılır. Editörün sunucuya çizim yükleyen bir API'si yoktur. Yapay zekâ görselleri önceden üretildi, uygulamada ücretli model çağrısı yoktur.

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

# Atlas

Türkçe akış editörü. Temren taslağı düzenlenebilir bir örnektir. Gerçek izleme verisi içermez.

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

Node.js 24 ile npm ci ve npm run dev çalıştırın. Üretim için npm run build çıktısı dist klasörüdür. HTTPS ile kök dizinden servis edin. Örnek nginx yapılandırması nginx.conf dosyasındadır.

Test için Edge kurulu olmalı. npm run dev -- --host 127.0.0.1 --port 5218 çalışırken ayrı terminalde npm test başlatın. URL ortam değişkeni ile başka adres seçilebilir. Test izole tarayıcı profili kullanır.

React Flow, Lucide ve Manrope kullanır. 105 görsel public klasöründeki 7 PNG dosyasında bulunur. library.js içindeki sıralama mevcut çizimlerle uyumluluk için korunur.

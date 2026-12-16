// Persisted k values are append-only. Each new sheet has 16 cells in row-major order.
export const sheets = [
  [
    'network',
    'Ağ ve altyapı',
    [
      'Modem|wifi wi-fi router yönlendirici kablosuz',
      'İnternet|web dünya wan global',
      'Ağ anahtarı|switch port lan ethernet',
      'Fiber|optik kablo hat',
      'Bulut|cloud aws azure gcp',
      'Sunucu rafı|rack cluster',
      'Yük dağıtıcı|load balancer trafik',
      'Uydu anteni|çanak sinyal',
      'Güvenlik duvarı|firewall ağ',
      'VPN|tünel özel ağ',
      'DNS|domain alan adı sorgu',
      'Bağlantı|connector entegrasyon',
      'Veri merkezi|datacenter kurum',
      'Uydu|satellite gps',
      'Ethernet|rj45 port soket',
      'Baz istasyonu|radyo anten mobil 5g',
    ],
  ],
  [
    'protection',
    'Güvenlik ve denetim',
    [
      'Kilit|parola şifreleme encryption',
      'Anahtar|key secret api erişim',
      'Biyometri|parmak izi kimlik doğrulama',
      'Kimlik kartı|id yetki kullanıcı rol iam',
      'Tarama|scan antivirüs defender',
      'Zararlı yazılım|virüs malware tehdit',
      'Koruma|edr güvenlik',
      'Uyarı|risk alarm hata',
      'Kasa|vault sır gizli',
      'Denetim|audit uyum kontrol',
      'Sertifika|ssl tls imza',
      'Kamera|cctv gözetim',
      'Alarm|olay incident siren',
      'Radar|izleme olay tespit siem',
      'Karantina|izolasyon',
      'Kayıt defteri|log günlük audit',
    ],
  ],
  [
    'intelligence',
    'Yapay zekâ ve veri',
    [
      'Yerel model|llm ai qwen gpu işlemci',
      'Bulut modeli|bedrock aws gpt openai gemini claude sol llm',
      'Asistan|robot bot chatbot',
      'Ajan ekibi|çoklu ajan koordinasyon agents',
      'Sinir ağı|neural yapay zeka',
      'Sohbet|chat mesaj konuşma',
      'Belge analizi|ocr doküman pdf',
      'Bilgi tabanı|rag kütüphane kaynak eğitim',
      'Vektörler|embedding vektör veritabanı',
      'Filtre|maskeleme gizlilik arındırma',
      'Otomasyon|işlem motoru workflow',
      'Eklenti|plugin araç modül mcp',
      'Mikrofon|ses giriş stt',
      'Görü|vision göz tanıma',
      'Resim|görsel üretim fotoğraf image',
      'Ses|audio tts konuşma sentezi',
    ],
  ],
  [
    'hardware',
    'Cihazlar ve depolama',
    [
      'Telefon|mobil android ios smartphone',
      'Tablet|ipad ekran',
      'Masaüstü|pc bilgisayar windows workstation',
      'Akıllı saat|watch',
      'Disk|hdd ssd depolama',
      'USB|bellek taşınabilir',
      'NAS|ağ depolama dosya sunucusu',
      'Yedek|backup kopya',
      'GPU|ekran kartı grafik',
      'RAM|bellek hafıza',
      'Mini PC|raspberry pi devre kartı',
      'Terminal|konsol shell linux laptop',
      'Yazıcı|printer',
      'Sensör|iot akıllı cihaz',
      'Fabrika|üretim endüstri',
      'Robot|depo otomatik taşıma',
    ],
  ],
  [
    'work',
    'İletişim ve iş akışı',
    [
      'E-posta|mail gmail outlook smtp',
      'Arama|telefon çağrı',
      'Takvim|calendar tarih randevu',
      'Zamanlayıcı|alarm saat cron planlayıcı',
      'Kanban|pano proje yönetimi',
      'Görev|task yapılacak iş onay',
      'Faturalar|belge finans',
      'Arşiv|dolap kayıt',
      'Rapor|dashboard panel analiz grafik',
      'İstatistik|metrik veri analiz',
      'Kargo|paket lojistik',
      'Sipariş|sepet e-ticaret',
      'Ekip|insan kullanıcı personel grup',
      'Destek|müşteri yardım çağrı merkezi',
      'Kurum|ofis şirket bina',
      'Ödeme|kart bütçe ücret maliyet',
    ],
  ],
  [
    'developer',
    'Yazılım ve servisler',
    [
      'Komut satırı|terminal shell cli',
      'Kod|api yazılım json script',
      'Ayarlar|yapılandırma konfigürasyon',
      'Sürüm takibi|git github repo branch',
      'Paket|kütüphane modül',
      'Konteyner|docker container kubernetes',
      'Uygulama|arayüz pencere app ui',
      'Adaptör|priz entegrasyon bağlantı',
      'Veri hattı|pipeline etl akış',
      'Mesaj kuyruğu|queue kafka olay',
      'Veritabanı|db sql postgresql redis mysql',
      'Nesne deposu|s3 bucket storage',
      'Geri yükleme|restore rollback kurtarma',
      'Test|bug hata ayıklama',
      'Web sitesi|tarayıcı browser http',
      'Bekleme|süre timeout gecikme',
    ],
  ],
]
export const basics = [
  'Bilgisayar|pc laptop cihaz',
  'Güvenlik|kalkan security',
  'Sunucu|server casper',
  'Yapay zekâ|beyin gpt ai llm',
  'Hafıza|bellek db memory',
  'Ajan|agent bot',
  'Dosyalar|klasör folder',
  'Bildirim|uyarı zil notification',
  'Yönetici|admin operatör insan',
  'İşlem|process kutu',
  'Karar|koşul şart',
  'Başlangıç|bitiş son',
  'Metin|yazı',
  'Not|açıklama',
  'Bölge|grup çerçeve',
  'Görsel',
]
const terms = [...basics, ...sheets.flatMap((s) => s[2])]
export const labels = terms.map((t) => t.split('|')[0])
export const groups = [
  ['Temren kitaplığı', 0, 9],
  ['Şekiller ve notlar', 9, 6],
  ...sheets.map((s, i) => [s[1], 16 + 16 * i, 16]),
]
const fold = (text) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('ı', 'i')
    .replace(/[^a-z0-9]+/g, '')
export function searchLibrary(query) {
  const q = fold(query)
  return groups
    .map(([name, start, count]) => ({
      name,
      start,
      keys: Array.from({ length: count }, (_, i) => start + i).filter(
        (i) => !q || fold(terms[i]).includes(q) || fold(name).includes(q),
      ),
    }))
    .filter((x) => x.keys.length > 0)
}
export function sprite(k) {
  const base = k < 9,
    columns = base ? 3 : 4
  const name = base ? 'objects' : sheets[Math.floor((k - 16) / 16)][0]
  const cell = base ? k : (k - 16) % 16
  return {
    backgroundImage: 'url(/' + name + '.png)',
    backgroundSize: columns * 100 + '% ' + columns * 100 + '%',
    backgroundPosition:
      ((cell % columns) * 100) / (columns - 1) +
      '% ' +
      (Math.floor(cell / columns) * 100) / (columns - 1) +
      '%',
  }
}

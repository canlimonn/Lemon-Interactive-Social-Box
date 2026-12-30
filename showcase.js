/* Lemon Interactive - Social Box
 * Showcase Module (showcase.js):
 * 1) 3-Act 32-bit Modern Pixel Art Cinematic Opening Sequence (#introScreen)
 * 2) 20 Bespoke Zero-Text 32-bit Pixel Art Cover Illustrations (40x24 integer pixel grid)
 * 3) Interactive Illustrated 20-Game Gameplay Guide (#roadmapModal)
 */
(function () {
  'use strict';

  var INTRO_W = 360;
  var INTRO_H = 640;

  // Complete 20-game Turkish Gameplay Guide database matching games/oyun_01..20.js
  var GAME_GUIDES = [
    {
      id: 'limon-sinyali',
      number: '01',
      title: 'Limon Sinyali',
      genre: 'Refleks',
      duration: 40,
      accent: '#FFE600',
      goal: '3x3 neon padlerde parlayan altın ve süper limonları rakiplerden hızlı kap, kırmızı bombalardan uzak dur!',
      controls: 'Tek başparmakla yanan limon karesine doğrudan dokun (Klavye: 1–9 veya QWE/ASD/ZXC).',
      scoring: 'Altın Limon +10 (+seri bonusu), Süper Neon Limon +25, Kırmızı Bomba -15 puan ve seri sıfırlanır.',
      tip: 'Son 10 saniyede tempo hızlanır; bombaların yanındaki süper mavi limonları kollayarak farkı aç!'
    },
    {
      id: 'piksel-kilit',
      number: '02',
      title: 'Piksel Kilit',
      genre: 'Zamanlama',
      duration: 45,
      accent: '#00F0FF',
      goal: 'Rayda hızla kayan neon ibreyi tam merkezdeki yeşil ve altın kilit kuşağındayken yakalayıp kuleni yükselt.',
      controls: 'Dev KİLİTLE! düğmesine veya oyun sahnesine doğru anda dokun (Klavye: Space / Enter).',
      scoring: 'Altın çekirdek KUSURSUZ +25 (+seri bonusu), yeşil bölge İYİ +12, ıska -5 puan ve kısa kilitlenme.',
      tip: '10. kattan sonra ray hızlanır; kenarlara değil merkez geçiş ritmine odaklanarak seriyi koru.'
    },
    {
      id: 'neon-hafiza',
      number: '03',
      title: 'Neon Hafıza',
      genre: 'Hafıza',
      duration: 50,
      accent: '#B366FF',
      goal: '4 büyük renkli arcade tuşta çalan ışık ve nota dizisini aklında tut, sıra sana geçince hatasız tekrarla.',
      controls: 'İZLE! bittiğinde SENDE! uyarısıyla 2x2 renkli padlere aynı sırayla dokun (Klavye: 1–4 / Oklar).',
      scoring: 'Her doğru adım +5, diziyi tamamlamak +(20 + tur×5) bonus; hatalı basış -5 puan ve tekrar gösterim.',
      tip: 'Renkleri ses tonlarıyla veya yönleriyle (Sarı-SolÜst, Mavi-SağÜst) eşleştirmek uzun dizileri kolaylaştırır.'
    },
    {
      id: 'kare-kapmaca',
      number: '04',
      title: 'Kare Kapmaca',
      genre: 'Strateji',
      duration: 45,
      accent: '#00FF9D',
      goal: '4x4 puanlı neon ızgarada rakiplerin seçmeyeceği en yüksek değerli kareyi gizlice kilitle.',
      controls: 'Seçim süresi bitmeden 4x4 ızgaradaki istediğin kareye dokun.',
      scoring: 'Tek başına seçtiğin karenin puanını (5..30 veya Kalkan x2) tam alırsın; 2+ kişi çakışırsa 0 puan! Buz tuzağı -10.',
      tip: 'Herkes 30 puanlık altın limona saldırırken 20 puanlık sakin bir kareyi seçmek çoğu turu kazandırır.'
    },
    {
      id: 'kasa-sifresi',
      number: '05',
      title: 'Kasa Şifresi',
      genre: 'Tahmin',
      duration: 50,
      accent: '#FF3366',
      goal: '0–99 arasındaki gizli kasa kodunu yön (Yüksek/Düşük) ve sıcaklık ipuçlarıyla rakiplerden önce kır!',
      controls: '3x4 piksel tuş takımıyla sayıyı yazıp yeşil GİR tuşuna veya hızlı -1/ORTA/+1 şeridine dokun.',
      scoring: 'Şifreyi ilk bulana +35 puan ve yeni kasa açılışı; her kasada ≤10 farkla ilk yaklaşana +4 yakınlık puanı.',
      tip: 'İlk tahminde 50 girip aralığı her adımda tam ikiye bölmek (50 → 25 → 37) kasayı 4 hamlede açar!'
    },
    {
      id: 'turbo-cekic',
      number: '06',
      title: 'Turbo Çekiç',
      genre: 'Hız',
      duration: 30,
      accent: '#FF9933',
      goal: '30 saniye boyunca dev neon örs düğmesine en yüksek tempoda vurarak güç sütununu çana ulaştır!',
      controls: 'Alt-ortadaki dev çekiç/örs düğmesine art arda hızla dokun (Klavye: Space / Enter).',
      scoring: 'Normal vuruş +5, her 20 vuruşta 3.5 sn boyunca AŞIRI ŞARJ x2 (+10/vuruş), her 100 puanda +20 Çan Bonusu.',
      tip: 'Aşırı Şarj x2 aktifleştiğinde temponu düşürme; 3.5 saniyelik pencerede çan barajını iki kez aşabilirsin!'
    },
    {
      id: 'flas-tepki',
      number: '07',
      title: 'Flaş Tepki',
      genre: 'Refleks',
      duration: 35,
      accent: '#00FF9D',
      goal: 'Kırmızı BEKLE lambası neon yeşile döndüğü salisede tetiğe ilk dokunan ol!',
      controls: 'Yeşil ŞİMDİ DOKUN! yandığı an orta reaktöre veya alt tetik düğmesine dokun (Klavye: Space / Enter).',
      scoring: '1. sıra +30 (<220ms ise +5 Şimşek Bonusu), 2. +18, 3. +10, 4. +4. Kırmızıda erken basan -10 alır ve 1.5 sn kilitlenir!',
      tip: 'Kırmızıda tahminle erken basmak hem puan kaybettirir hem yeşil yandığında kilitli kalmana yol açar.'
    },
    {
      id: 'kule-denge',
      number: '08',
      title: 'Kule Denge',
      genre: 'Zamanlama',
      duration: 45,
      accent: '#00F0FF',
      goal: 'Sağa sola kayan neon blokları alt bloğun tam hizasına bırakarak en yüksek kuleyi dik.',
      controls: 'Kule sahnesine veya alttaki BLOĞU BIRAK! düğmesine dokun (Klavye: Space / Enter).',
      scoring: '≤5px fark KUSURSUZ +25 (+seri×3 ve 3 seride +8px genişleme), kısmi örtüşme +8..+18 (taşan kısım kesilir), ıska -8 ve yeni taban.',
      tip: 'Blok daraldığında panikleme; üst üste 3 kusursuz hiza bloğunu tekrar genişletir!'
    },
    {
      id: 'renk-ayirici',
      number: '09',
      title: 'Renk Ayırıcı',
      genre: 'Hız',
      duration: 40,
      accent: '#FF3366',
      goal: 'Konveyör hattından inen neon kapsülleri sembol ve rengine göre doğru hazneye hızla ayıkla.',
      controls: 'Mavi Elmas (◆) için SOL, Pembe Yıldız (★) için SAĞ dev yön tuşuna dokun (Klavye: Sol/Sağ Ok veya A/D).',
      scoring: 'Doğru hazne +10 (5 hatasız seride x2 BONUS ile +20), Altın Limon Joker her iki yönde +20/+40; hata -10 ve kısa sıkışma.',
      tip: 'Sadece aktif halkadaki kapsüle değil, hemen üstündeki sıradaki kapsüle de göz ucuyla bakarak ritim yakala.'
    },
    {
      id: 'ikiz-kartlar',
      number: '10',
      title: 'İkiz Kartlar',
      genre: 'Hafıza',
      duration: 55,
      accent: '#B366FF',
      goal: '1 saniyelik önizlemeyi yakala ve 4x4 piksel kart tablosundaki 8 simge çiftini art arda eşleştir.',
      controls: '4x4 ızgaradaki kapalı kartlara dokunarak çiftleri aç.',
      scoring: 'Her eşleşme +20 + (kombo×10) puan; 8/8 tabloyu bitirene +35 Tablo Bonusu ve yeni karıştırılmış tablo.',
      tip: 'Yanlış çift açıldığında kapanmasını beklemek zorunda değilsin; 3. karta dokunduğun an yenisi açılır!'
    },
    {
      id: 'bolge-savasi',
      number: '11',
      title: 'Bölge Savaşı',
      genre: 'Strateji',
      duration: 50,
      accent: '#00FF9D',
      goal: '5x5 neon haritada köşe üssünden komşu karelere yayılarak en geniş enerji bölgesini kur.',
      controls: 'Parlayan geçerli komşu kareye veya HIZLI HAMLE SEÇ! bandına dokun (Klavye: Oklar + Space/Enter).',
      scoring: 'Boş kare +10, Kristal +15, Enerji Çekirdeği +20, sıkışınca sınır fethi +12; aynı karede çakışma 0! Harita dolunca 1.+25, 2.+12.',
      tip: 'Merkezdeki +20 çekirdeğe herkes aynı turda yönelebilir; önce açık yan koridorları kapatıp alanı garantile.'
    },
    {
      id: 'saat-bombasi',
      number: '12',
      title: 'Saat Bombası',
      genre: 'Tahmin',
      duration: 40,
      accent: '#FFE600',
      goal: 'Geri sayım kepenkle gizlendikten sonra iç ritmini koru ve bomba 0.00 olmadan en yakın anda durdur!',
      controls: 'Bomba ekranına veya dev KABLOYU KES / DURDUR! düğmesine dokun (Klavye: Space / Enter).',
      scoring: '≤0.25s +40 Kusursuz, ≤0.60s +28, ≤1.20s +18, erken +8; turun sıfıra en yakınına +15 Soğukkanlı Bonusu! Patlama -12.',
      tip: 'Açık sayaç akarken saniye vuruşlarını içinden "bir-ve-iki-ve" diye saymak gizli fazda tam isabet sağlar.'
    },
    {
      id: 'lazer-sicrama',
      number: '13',
      title: 'Lazer Sıçrama',
      genre: 'Refleks',
      duration: 40,
      accent: '#FF3366',
      goal: '3 dikey şeritte lazer uyarısı yanan tehlikeli şeritlerden kaç ve güvenli şeritteki elmasları topla.',
      controls: 'Geçmek istediğin şeride doğrudan dokun veya alttaki ŞERİT SIÇRA düğmesine bas (Klavye: Oklar / A-D / Space).',
      scoring: 'Temiz kaçış +10 (+seri bonusu), Elmas +15, Süper Kristal +25; lazer ışınına yakalanmak -12 puan ve seri sıfırlanır.',
      tip: 'Kendi bulunduğun şeride tekrar dokunsan bile karakterin otomatik olarak güvenli komşu şeride sıçrar!'
    },
    {
      id: 'ritim-nabzi',
      number: '14',
      title: 'Ritim Nabzı',
      genre: 'Zamanlama',
      duration: 45,
      accent: '#B366FF',
      goal: 'Dışarıdan daralan neon halkalar merkezdeki hedef çemberle üst üste bindiği an nabzı yakala!',
      controls: 'Halka hedef çerçeveye oturduğunda sahneye veya NABZI YAKALA! düğmesine dokun (Klavye: Space / Enter).',
      scoring: 'Kusursuz +20×çarpan, İyi +10×çarpan (her 4. Altın Halka 2 kat puan!), kaçırma/erken basış -5. Seri x4 çarpanına kadar çıkar.',
      tip: 'x4 çarpanındayken gelen Altın Nabız Halkası tek vuruşta +160 puan kazandırır; erken basmaktan kaçın!'
    },
    {
      id: 'kod-soken',
      number: '15',
      title: 'Kod Söken',
      genre: 'Hız',
      duration: 45,
      accent: '#00F0FF',
      goal: 'Üst panelde beliren 3–5 adımlık renkli ok şifrelerini yön tuşlarıyla en hızlı ve hatasız çöz.',
      controls: 'Alttaki 4 dev yön tuşuna (▲ ◀ ▶ ▼) sırayla dokun (Klavye: Yön Okları veya WASD).',
      scoring: 'Her doğru ok +4, şifre çözümü +15 + Hız Bonusu (0..15) + Hatasız Seri (+10), her 4. Altın Şifre +15 ek ödül; hata -6.',
      tip: 'Hata yapmak şifreyi başa sardığı için panikle rastgele basmak yerine kusursuz ritimle Seri +10 bonusunu koru.'
    },
    {
      id: 'pikselli-kayip',
      number: '16',
      title: 'Pikselli Kayıp',
      genre: 'Hafıza',
      duration: 50,
      accent: '#B366FF',
      goal: 'Vitrinde kısa süre gösterilen piksel eşyaları ezberle; perde açıldığında kaybolan eşyayı 4 şıktan ilk bul!',
      controls: 'SEÇ! fazında alttaki 2x2 seçenek kartlarından doğru eşyaya dokun (Klavye: 1–4 veya Q/W/A/S).',
      scoring: '1. doğru cevap +30 (+5 hız/seri), 2. +22, 3. +15, 4. +10; yanlış şık -8 puan ve o tur seçim kilitlenir.',
      tip: 'İleri turlarda kalan eşyaların yeri karışır; konumları değil eşyaların renk/isim grubunu aklında tut!'
    },
    {
      id: 'pazarlik-masasi',
      number: '17',
      title: 'Pazarlık Masası',
      genre: 'Strateji',
      duration: 60,
      accent: '#FFE600',
      goal: '8 ihale turunda 100 jetonunu akıllı yönet; en yüksek değil, ORTANCA (medyan) teklife en yakın olan ödülü alır!',
      controls: '-10/-5/-1/+1/+5/+10 veya PAS(0) tuşlarıyla teklifini ayarla ve TEKLİFİ KİLİTLE ✓ düğmesine dokun.',
      scoring: 'Ortancaya en yakın >0 teklif tur ödülünü (+25/+35, 4. ve 8. tur ★ +55) alır; 2. yakın +10. PAS(0) +4 puan ve +3 jeton verir!',
      tip: 'Küçük turlarda PAS geçip jeton biriktirerek 4. ve 8. turdaki +55 Büyük Ödül ihalelerinde ortancayı domine et.'
    },
    {
      id: 'blok-sayaci',
      number: '18',
      title: 'Blok Sayacı',
      genre: 'Tahmin',
      duration: 35,
      accent: '#00F0FF',
      goal: 'Holo-ızgarada 2 saniye parlayıp kaybolan 3B neon piksel küplerin toplam sayısını en doğru tahmin et.',
      controls: '-5, -1, +1, +5 tuşlarıyla sayıyı ayarla ve TAHMİNİ KİLİTLE ✓ düğmesine dokun (Klavye: Oklar + Enter).',
      scoring: 'Tam isabet +35, ±1 fark +24, ±2 fark +16, ±4 fark +8 puan; turun gerçeğe en yakın oyuncusuna +10 ek bonus!',
      tip: 'Küpleri tek tek saymak yerine 3’lü-4’lü kümeler halinde gruplayarak saymak yüksek turlarda çok daha hızlıdır.'
    },
    {
      id: 'sahte-limon',
      number: '19',
      title: 'Sahte Limon',
      genre: 'Refleks',
      duration: 40,
      accent: '#FFE600',
      goal: 'Yukarıdan yağan parlak altın ve süper mavi limonları avla; dikenli kırmızı ve soluk mor sahtelere dokunma!',
      controls: 'Yağmur arenasında düşen gerçek limonların üzerine doğrudan dokun (Klavye: 1–4 sütun kısayolu).',
      scoring: 'Altın Limon +10×çarpan, Süper Elektrik Limonu +20×çarpan (her 4 doğruda x2/x3 çarpan); Dikenli -12, Soluk Sahte -10.',
      tip: 'Şüpheli nesneye basmamak basmaktan iyidir; x3 çarpanını korumak tek bir süper limondan +60 puan getirir!'
    },
    {
      id: 'yorunge-atisi',
      number: '20',
      title: 'Yörünge Atışı',
      genre: 'Zamanlama',
      duration: 45,
      accent: '#00FF9D',
      goal: 'Merkez etrafında hızlanarak dönen neon kapsülü dış çemberdeki hareketli açık kapı aralığından dışarı fırlat.',
      controls: 'Nişan çizgisi açık kapı aralığına geldiği an sahneye veya KAPSÜLÜ FIRLAT! düğmesine dokun (Klavye: Space).',
      scoring: 'Altın yıldızlı tam merkez (±11°) +25 (+seri×3), açık kapı geçişi +15 (+seri×2), kapalı bariyere çarpma -6 puan.',
      tip: 'Her başarılı atıştan sonra dönüş yönü tersine döner! Fırlatır fırlatmaz yeni dönüş yönünü okuyup kapı kaymasını hesaba kat.'
    },
    {
      id: 'kostebek-kim',
      number: '21',
      title: 'Köstebek Kim?',
      genre: 'Blöf',
      duration: 45,
      accent: '#FF3366',
      goal: '3 ajan gizli şifre kelimesini görür, 1 köstebek göremez! İpucu ikonu seç, oylamada köstebeği yakala ya da köstebeksen gizlen.',
      controls: 'İpucu fazında 6 piksel ikondan birine, oylama fazında şüphelendiğin oyuncuya dokun.',
      scoring: 'Köstebeği yakalayan ajanlar +25; yakalanmayan köstebek +40 puan alır.',
      tip: 'Köstebeksen ilk hamlede bekleyip diğerlerinin seçtiği tema yönünü taklit et!'
    },
    {
      id: 'projektor-avi',
      number: '22',
      title: 'Projektör Avı',
      genre: 'Refleks',
      duration: 45,
      accent: '#FFE600',
      goal: 'Asimetrik 1v3: Bekçi projektörle gölgeleri dondurur, 3 Gölge karanlıktan sızıp veri kutularını hackler (yarıda roller değişir).',
      controls: 'Bekçiysen ışığı parmağınla sürükle; Gölgeysen saklanma/terminal noktasına dokun.',
      scoring: 'Bekçi dondurma +18, Gölge veri çalma +22 puan.',
      tip: 'Gölge olarak projektör başka köşeye döndüğü an veri kutusuna koş!'
    },
    {
      id: 'curuk-sandik',
      number: '23',
      title: 'Çürük Sandık',
      genre: 'Strateji',
      duration: 50,
      accent: '#FF9933',
      goal: '1 açık hazine ve 1 gizli lanetli sandık açık artırmada! Değerine göre artır ya da lanet riski büyüyünce çekil.',
      controls: 'ARTIR (+5) veya ÇEKİL (KASADA KAL) butonlarına dokun.',
      scoring: 'Kazanan her iki sandığı alır (+15..+75 veya -25 lanet); çekilen +5 güvenli bonus alır.',
      tip: 'Lanet riski %60 üstündeyse rakibi yüksek teklifte bırakıp çekilmek kazandırır.'
    },
    {
      id: 'piksel-karikatur',
      number: '24',
      title: 'Piksel Karikatür',
      genre: 'Parti',
      duration: 60,
      accent: '#00F0FF',
      goal: 'Çizer gizli kavramı 8x8 piksel tuvalde çizerken diğerleri 6 şıktan en hızlı bilmeye çalışır.',
      controls: 'Çizersen 8x8 piksellere dokunup sürükleyerek boya; tahminciysen alttaki 6 şıktan birini seç.',
      scoring: 'İlk bilen +30, 2. +20, 3. +12; çizer her doğru tahmin için +8 puan kazanır.',
      tip: 'Önce nesnenin ana dış silüetini çizmek rakiplerin çok daha hızlı bilmesini sağlar.'
    },
    {
      id: 'sapan-duellosu',
      number: '25',
      title: 'Sapan Düellosu',
      genre: 'Fizik',
      duration: 45,
      accent: '#00FF9D',
      goal: 'Yüzen piksel adada karakterini sapan gibi çekip fırlat, çarpışmayla rakipleri suya düşür!',
      controls: 'Ekranda geriye doğru sürükleyip bırak (veya hedef yöne dokun).',
      scoring: 'Rakip nakavt +20, altın küre +8, suya düşmek -8 puan.',
      tip: 'Kenara yakın rakipleri çapraz çarpışmayla itip kendi merkeze yakın kal.'
    },
    {
      id: 'kahve-tasmadan',
      number: '26',
      title: 'Kahve Taşmadan!',
      genre: 'Parti',
      duration: 40,
      accent: '#FF9933',
      goal: '5 saniyelik ofis mutfağı krizlerini art arda çöz: kahveyi kapat, tostu yakala, sütü sil, patron gelince ekranı gizle!',
      controls: 'Her 5 sn görevinde ekrandaki büyük piksel komutuna dokun veya sürükle.',
      scoring: 'Başarılı mikro-görev +18 (+hız bonusu), başarısızlık -5 puan.',
      tip: 'Her görev başında üstteki tek kelimelik komutu anında okuyup refleksle tepki ver!'
    },
    {
      id: 'zehirli-ikram',
      number: '27',
      title: 'Zehirli İkram',
      genre: 'Blöf',
      duration: 50,
      accent: '#B366FF',
      goal: 'Rakibe gizlice Tatlı Suşi veya Acı Wasabi sür ve blöf emojisi yolla; önüne gelen tabağı ye ya geri çevir!',
      controls: 'Hazırlıkta tabak + emoji seç; karar fazında YE veya GERİ ÇEVİR düğmesine dokun.',
      scoring: 'Tatlı yersen +20, Acı yersen -15; Acı tabağı geri çevirirsen +12 (gönderene -10).',
      tip: 'Sürekli gülen yüzle acı gönderen rakiplerin tabağını iade edip kendi tuzağına düşür!'
    },
    {
      id: 'kargo-bandi',
      number: '28',
      title: 'Kargo Bandı',
      genre: 'Strateji',
      duration: 45,
      accent: '#00F0FF',
      goal: '2v2 fabrika işbirliği: biri vinçle kargoyu hizalar, partneri mühürler; rakip banda hurda fırlat!',
      controls: 'VİNÇ / MÜHÜR ana düğmesine ve dolduğunda HURDA AT butonuna dokun.',
      scoring: 'Her mühürlenen kargo takımın ikisine de +15 puan; hurda rakibi yavaşlatır.',
      tip: 'Partnerinin ritmini yakalayıp kargo hizalandığı an mühre bas.'
    },
    {
      id: 'balon-sisirme',
      number: '29',
      title: 'Balon Şişirme',
      genre: 'Strateji',
      duration: 35,
      accent: '#FF3366',
      goal: 'Basılı tutarak neon balonu şişirip puanı büyüt; gizli eşikte patlamadan bırakıp kasaya kilitle!',
      controls: 'ŞİŞİR alanına basılı tut, güvenli anda parmağını çek (veya KİLİTLE butonuna bas).',
      scoring: 'Patlamadan kilitlenen balon boyutu kadar (+5..+45) puan; patlarsa 0!',
      tip: 'Balon hızlı titremeye başladığında sınır çok yakındır; hemen puanı kasaya al.'
    },
    {
      id: 'simetri-ustasi',
      number: '30',
      title: 'Simetri Ustası',
      genre: 'Parti',
      duration: 40,
      accent: '#00FF9D',
      goal: '12x12 holo-aynanın sol yarısındaki piksel desenin tam ayna yansımasını sağ tarafa en hızlı boya.',
      controls: 'Sağ 6x12 ızgarada karelere dokunarak veya parmak sürükleyerek boya/sil.',
      scoring: '%100 ayna tamamlayana +30 (+hız bonusu); kısmi doğruluk orantılı puan verir.',
      tip: 'Ayna çizgisine en yakın sütundan dışa doğru boyamak hiza hatasını sıfırlar.'
    },
    {
      id: 'tepsi-dengesi',
      number: '31',
      title: 'Tepsi Dengesi',
      genre: 'Fizik',
      duration: 40,
      accent: '#00F0FF',
      goal: 'Rüzgâr ve sarsıntılara karşı eğim sürgüsüyle sallanan tepsideki 5 neon bardağı devirmeden tut!',
      controls: 'Alt eğim çubuğunda sola/sağa dokun veya sürükle (Klavye: Sol/Sağ Ok).',
      scoring: 'Ayakta kalan her bardak saniyede puan üretir; 5/5 tam denge ekstra +12 bonus verir.',
      tip: 'Tepsi yatmaya başladığı an aşırı değil kısa karşı denge dokunuşları yap.'
    },
    {
      id: 'yazici-sikisti',
      number: '32',
      title: 'Yazıcı Sıkıştı!',
      genre: 'Parti',
      duration: 45,
      accent: '#FFE600',
      goal: '5 saniyelik ofis kaoslarını çöz: sıkışan kâğıdı çek, spam pencereleri kapat, dosyayı yakala, fişi tak!',
      controls: 'Her 5 sn görevinde ilgili nesneye dokun veya yukarı/hedefe sürükle.',
      scoring: 'Tamamlanan ofis krizi +18 (+hız bonusu), başarısızlık -5 puan.',
      tip: 'Spam görevinde sahte "İNDİR" butonlarına değil sadece kırmızı [X] köşelerine bas!'
    },
    {
      id: 'sahte-radar',
      number: '33',
      title: 'Sahte Radar',
      genre: 'Blöf',
      duration: 50,
      accent: '#00FF9D',
      goal: 'Her ekran 4x4 denizaltı haritasının yalnız 1 çeyreğini görür; işaret fişeğiyle yönlendir veya rakipleri mayına çek!',
      controls: 'Önce FİŞEK AT karesini, sonra dalış yapacağın 4x4 kareyi seç.',
      scoring: 'Hazine +25, Mayın -15; senin mayın fişeğine kanan her rakip için +10 tuzak puanı!',
      tip: 'Kendi çeyreğindeki hazineleri sessizce toplarken mayınların üstüne parlak fişek bırak.'
    },
    {
      id: 'dev-meka-limon',
      number: '34',
      title: 'Dev Meka-Limon',
      genre: 'Refleks',
      duration: 50,
      accent: '#FF3366',
      goal: 'Asimetrik 1v3: 1 Dev Boss kollarla ezer; 3 avcı gölge uyarısından kaçıp sırt bataryasına ateş eder (yarıda rol değişir).',
      controls: 'Boss isen 4 bölgeden birine ezme vur; Avcıysan güvenli şeride dokun ve ATEŞ! bas.',
      scoring: 'Boss ezme +18, Avcı batarya isabeti +14 (+25 aşırı yük bonusu).',
      tip: 'Boss yumruğunu indirdikten hemen sonraki 1.5 saniye sırt bataryası tamamen açıktır!'
    },
    {
      id: 'borsa-cokusu',
      number: '35',
      title: 'Borsa Çöküşü',
      genre: 'Strateji',
      duration: 45,
      accent: '#00FF9D',
      goal: 'Canlı dalgalanan 3 piksel hissesini al-sat; kırmızı ÇÖKÜŞ alarmından önce nakde dönerek kârı katla!',
      controls: 'Hisse seçip AL veya NAKDE DÖN (SAT) büyük butonlarına dokun.',
      scoring: 'Her döngüde nakit kârın doğrudan puana dönüşür; çöküşte hissede yakalanan değer kaybeder.',
      tip: 'Grafik dik tırmanıp uyarı ışığı titremeye başladığında açgözlü olma, kârı cebe at!'
    },
    {
      id: 'damga-duvari',
      number: '36',
      title: 'Damga Duvarı',
      genre: 'Parti',
      duration: 45,
      accent: '#B366FF',
      goal: '8x8 piksel çıkartmanı tasarla ve kayan sokak duvarının boş tuğlalarına damgalayarak en geniş alanı kapla!',
      controls: 'Üstteki duvara dokunarak damganı bas; istersen alttaki 8x8 pedden desenini değiştir.',
      scoring: 'Boş duvara damga +15, rakip damgasının üstüne taşma +6 puan.',
      tip: 'Mürekkep dolduğu an duvarın taze gelen boş kenarına damga basarak tam puan al.'
    },
    {
      id: 'cengel-yarisi',
      number: '37',
      title: 'Çengel Yarışı',
      genre: 'Fizik',
      duration: 45,
      accent: '#00F0FF',
      goal: 'Siber kanyonda tavan halkalarına enerji kancası atıp sarkaç fiziğiyle sallanarak kapılardan en hızlı geç!',
      controls: 'Kanca atmak için ekrana basılı tut, yükselme tepe noktasında parmağını bırak (Klavye: Space).',
      scoring: 'Her geçilen enerji kapısı +20 (+hız bonusu), yıldız halkası +10 puan.',
      tip: 'Salınımın en altından değil ileri yukarı ~40° yükselirken bırakmak seni en uzağa fırlatır!'
    },
    {
      id: 'sefin-siparisi',
      number: '38',
      title: 'Şefin Siparişi!',
      genre: 'Parti',
      duration: 45,
      accent: '#FFE600',
      goal: '5 saniyelik burger tezgâhında siparişleri yetiştir: malzemeyi doğra, tavayı çevir, doğru sosu sık ve zile bas!',
      controls: 'Doğramak için kaydır, çevirmek ve sos/zil için büyük piksel butonlara dokun.',
      scoring: 'Tamamlanan her sipariş +22 (+hız bahşişi), yanlış sos -6 puan.',
      tip: 'Sipariş kartındaki sos rengini en başta aklında tut; son saniyede refleksle doğru şişeye bas.'
    },
    {
      id: 'kimlik-kontrolu',
      number: '39',
      title: 'Kimlik Kontrolü',
      genre: 'Blöf',
      duration: 55,
      accent: '#00F0FF',
      goal: 'Gizli pasaportun 2 doğru + 1 şüpheli özelliğini sorgula; sınır kurallarına uymayan kaçakçıyı oyla ya da blöfle sız!',
      controls: 'SORGU AÇ ile özellik incele, oylama fazında kaçakçı şüphelisine dokun.',
      scoring: 'Kaçakçıyı yakalayan müfettişler +25; gişeden sızan kaçakçı +40 puan alır.',
      tip: 'Üstteki Günlük Sınır Bülteni kuralıyla çelişen tek pasaport özelliğini yakala!'
    },
    {
      id: 'kale-kusatmasi',
      number: '40',
      title: 'Kale Kuşatması',
      genre: 'Strateji',
      duration: 50,
      accent: '#FF3366',
      goal: 'Asimetrik 2v2: Saldırganlar mancınıkla kale çekirdeklerini vurur, Savunmacılar enerji kalkanıyla engeller (yarıda rol değişir).',
      controls: 'Saldırgansan hedefe dokunup güç vererek fırlat; Savunmacıysan kalkanı sola/sağa sürükle.',
      scoring: 'Çekirdek isabeti +22, kalkan savunması +14 puan.',
      tip: 'Savunmacı kalkanı bir köşeye kaydığında hemen karşı açıya yüksek eğimli atış yap!'
    },
    {
      id: 'maskeli-balo',
      number: '41',
      title: 'Maskeli Balo',
      genre: 'Blöf',
      duration: 60,
      turnBased: true,
      totalRounds: 4,
      accent: '#FF3366',
      goal: 'Gizli balo dans kuralına uyarak 3 pistten birinde sinyal bırak; kuralı bilmeyen Sahte Maskeyi tespit edip oyla!',
      controls: '1. fazda pist kartına dokunarak dans sinyali ver; 2. fazda şüpheli oyuncunun maskesine dokunup oyla.',
      scoring: 'Doğru oy +25 puan; yakalanmayan Sahte Maske +35 puan alır.',
      tip: 'Üç oyuncunun uyumlu dans pisti örüntüsünü okuyup tek başına sapan sahte maskeyi yakala!'
    },
    {
      id: 'miknatis-kutbu',
      number: '42',
      title: 'Mıknatıs Kutbu',
      genre: 'Fizik',
      duration: 45,
      accent: '#00F0FF',
      goal: 'Manyetik arenada kutbunu KUZEY (Kırmızı) ve GÜNEY (Mavi) arasında anlık çevir; altın enerji kürelerini çek, plazma mayınlarını it!',
      controls: 'Ekrana veya dev KUTUP ÇEVİR düğmesine dokun (Klavye: Space). Zıt kutup çeker, aynı kutup iter!',
      scoring: 'Altın enerji küresi +14 (+kombo), Süper Çekirdek +25; plazma mayını çarpışması -12 puan.',
      tip: 'Küre yaklaşırken zıt kutupta kal, mayın yaklaştığı an tek dokunuşla aynı kutba geçip onu savur!'
    },
    {
      id: 'ses-mikseri',
      number: '43',
      title: 'Ses Mikseri',
      genre: 'Parti',
      duration: 45,
      accent: '#B366FF',
      goal: 'DJ kabininde 3 dikey neon fader sürgüsünü (BAS, SYNTH, TİZ) sahnedeki canlı hedef dalga formuna eşleştirip DROP kilitle!',
      controls: '3 sürgüyü yukarı/aşağı parmakla sürükle, dalga yeşil hizaya oturunca DROP! tuşuna bas.',
      scoring: 'Kusursuz eşleşme +30 (+seri bonusu), yakın eşleşme +15; bozuk drop -6 puan.',
      tip: 'Önce büyük dalga genliği için BAS sürgüsünü, sonra SYNTH ve TİZ ince ayarını oturt!'
    },
    {
      id: 'lazer-aynalari',
      number: '44',
      title: 'Lazer Aynaları',
      genre: 'Strateji',
      duration: 60,
      turnBased: true,
      totalRounds: 5,
      accent: '#00FF9D',
      goal: '5x5 optik ızgaradaki açılı aynaları (/ ve \\) döndürerek lazer ışınını kristallerden sektirip kendi renkli alıcına ulaştır!',
      controls: 'Izgaradaki aynalara dokunarak 90° çevir (tur başına 2 çevirme hakkı) ve ATEŞLE ✓ tuşuna bas.',
      scoring: 'Kendi alıcına isabet +30, yol üstündeki her kristal +10 puan; rakip alıcısına yönlendirirsen rakip kazanır!',
      tip: 'Çıkış lazerinin ilk aynasını değiştirmek ışının tüm rotasını tek hamlede lehine çevirir!'
    },
    {
      id: 'asansor-panik',
      number: '45',
      title: 'Asansör Panik',
      genre: 'Refleks',
      duration: 40,
      accent: '#FFE600',
      goal: 'Hızla inen cam asansörde hedef katta kapı açıldığı salisede in; kopan halat veya aşırı yük alarmında ACİL FREN çek!',
      controls: 'Hedef katta KAPI AÇILDIğında İN! tuşuna, kırmızı halat alarmında ACİL FREN koluna dokun.',
      scoring: 'Hızlı iniş +22 (+refleks bonusu), doğru fren kurtarışı +20; yanlış katta basmak -12 puan.',
      tip: 'Kat rakamı hedefe 2 kala hazırlan ama kırmızı halat ikonu yanarsa önce mutlaka frene bas!'
    },
    {
      id: 'bavul-tartisi',
      number: '46',
      title: 'Bavul Tartısı',
      genre: 'Blöf',
      duration: 60,
      turnBased: true,
      totalRounds: 4,
      accent: '#FF9933',
      goal: 'Havalimanı tartısında gizli kilolu eşyalarını 20 kg limitini aşmadan bavula ekle; sınırın aşılacağını sezersen ALARM çal!',
      controls: 'Gizli elinden bir eşya kartı seçip EKLE veya şüpheleniyorsan ALARM! düğmesine dokun.',
      scoring: 'Limit altında en ağır eşya +25, doğru alarm +25; 20 kg eşiğini patlatan oyuncu -18 puan!',
      tip: 'Önceki oyuncuların rahatça eklediği turlarda küçük ağırlık saklayıp kritik turda alarm pususu kur!'
    },
    {
      id: 'ruzgar-yelkeni',
      number: '47',
      title: 'Rüzgâr Yelkeni',
      genre: 'Fizik',
      duration: 45,
      accent: '#00F0FF',
      goal: 'Takımada parkurunda yelken açısını parmakla döndürerek sürekli yön değiştiren rüzgârı yakala ve şamandıraları ilk dön!',
      controls: 'Alt yelken kadranını sola/sağa sürükleyerek yelkeni yeşil rüzgâr açısına oturt, girdaplardan kaç.',
      scoring: 'Her geçilen deniz feneri şamandırası +22, rüzgâr hız patlaması +8; girdap çarpışı -8 puan.',
      tip: 'Rüzgâr oku yön değiştirmeden 1 saniye önce titreşir; yelkeni şimdiden yeni açıya çevir!'
    },
    {
      id: 'golge-kuklasi',
      number: '48',
      title: 'Gölge Kuklası',
      genre: 'Parti',
      duration: 45,
      accent: '#FFE600',
      goal: 'Projektör perdesindeki hedef hayvan veya eşya gölgesini oluşturmak için 3 eklemli piksel kukla kolunu doğru açılara oturt!',
      controls: 'Sol kol, gövde/baş ve sağ kol düğümlerini parmakla sürükle; %88 üstü eşleşmede otomatik kilitlenir!',
      scoring: 'Her tamamlanan gölge silüeti +28 (+hız bonusu); art arda seri +8 ek puan.',
      tip: 'Perdedeki yarı saydam hedef kılavuzun köşe çıkıntılarına önce iki kolu, sonra baş açısını oturt!'
    },
    {
      id: 'enerji-sebekesi',
      number: '49',
      title: 'Enerji Şebekesi',
      genre: 'Strateji',
      duration: 60,
      turnBased: true,
      totalRounds: 5,
      accent: '#00FF9D',
      goal: '5 turda 4 siber mahalleye gizlice güç dağıt; kapasiteyi aşan mahallede elektrik kesilir, dengeli mahallelerde lider ödülü toplar!',
      controls: 'Mahalle kartlarına dokunarak 10 birimlik enerjini bölüştür ve ŞEBEKEYİ KİLİTLE ✓ tuşuna bas.',
      scoring: 'Dengeli mahallede en yüksek güç +28, 2. +12; aşırı yüklenip çöken mahalledeki tüm oyuncular 0 puan!',
      tip: 'Yüksek ödüllü merkeze herkes yüklenebilir; 2 orta mahalleye dengeli enerji koymak istikrarlı puan getirir!'
    },
    {
      id: 'karanlik-labirent',
      number: '50',
      title: 'Karanlık Labirent',
      genre: 'Refleks',
      duration: 45,
      accent: '#B366FF',
      goal: 'Karanlık sonar mağarasında ses dalgası yayarak 1.2 sn parlayan duvarları oku; sahte yankı tuzaklarından kaçıp gerçek kristale ulaş!',
      controls: 'Hareket için yön/hedef noktaya sürükle; etrafı aydınlatmak için SONAR PİNG düğmesine dokun (Klavye: Oklar + Space).',
      scoring: 'Gerçek enerji kristali +25 (+seri), hızlı keşif +10; sahte kırmızı yankı tuzağı -12 puan.',
      tip: 'Gerçek kristaller sonar dalgasında altın parlar, sahte yankılar kısa kırmızı titreşim verir!'
    }
  ];

  var TURN_BASED_ROUNDS = {
    '04': 6, '17': 6, '21': 4, '23': 5, '24': 4, '27': 4, '33': 4, '39': 4,
    '41': 4, '44': 5, '46': 4, '49': 5
  };
  for (var tbi = 0; tbi < GAME_GUIDES.length; tbi++) {
    var tbRounds = TURN_BASED_ROUNDS[GAME_GUIDES[tbi].number];
    if (tbRounds) {
      GAME_GUIDES[tbi].turnBased = true;
      GAME_GUIDES[tbi].totalRounds = tbRounds;
    }
  }

  // Lookup helpers
  var GUIDE_BY_ID = {};
  var GUIDE_BY_NUM = {};
  for (var gi = 0; gi < GAME_GUIDES.length; gi++) {
    GUIDE_BY_ID[GAME_GUIDES[gi].id] = GAME_GUIDES[gi];
    GUIDE_BY_NUM[GAME_GUIDES[gi].number] = GAME_GUIDES[gi];
  }

  function resolveGameMeta(gameOrId) {
    if (!gameOrId) return GAME_GUIDES[0];
    if (typeof gameOrId === 'string') {
      return GUIDE_BY_ID[gameOrId] || GUIDE_BY_NUM[gameOrId] || GAME_GUIDES[0];
    }
    if (typeof gameOrId === 'object') {
      return GUIDE_BY_ID[gameOrId.id] || GUIDE_BY_NUM[gameOrId.number] || gameOrId;
    }
    return GAME_GUIDES[0];
  }

  // ============================================================================
  // BESPOKE ZERO-TEXT 32-BIT PIXEL ART COVER RENDERER (20 UNIQUE SCENES)
  // Logical pixel grid: 40 x 24 crisp pixels (integer scaled to 80x48 or 240x144)
  // STRICTLY ZERO TEXT / LETTERS / DIGITS INSIDE COVER ART!
  // ============================================================================
  function makeGridPainter(ctx, ox, oy, w, h) {
    var GW = 40;
    var GH = 24;
    var sx = w / GW;
    var sy = h / GH;

    function p(gx, gy, gw, gh, col) {
      if (col) ctx.fillStyle = col;
      var x0 = Math.round(ox + gx * sx);
      var y0 = Math.round(oy + gy * sy);
      var x1 = Math.round(ox + (gx + gw) * sx);
      var y1 = Math.round(oy + (gy + gh) * sy);
      ctx.fillRect(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0));
    }

    function bg(topCol, botCol, gridCol) {
      p(0, 0, 40, 24, topCol);
      p(0, 12, 40, 12, botCol);
      // 32-bit pixel checkerboard dither horizon transition
      for (var dx = 0; dx < 40; dx += 2) {
        p(dx, 10, 1, 1, botCol);
        p(dx + 1, 11, 1, 1, botCol);
        p(dx, 12, 1, 1, topCol);
        p(dx + 1, 13, 1, 1, topCol);
      }
      if (gridCol) {
        for (var x = 4; x < 40; x += 8) p(x, 0, 1, 24, gridCol);
        for (var y = 4; y < 24; y += 6) p(0, y, 40, 1, gridCol);
      }
      // Subtle twinkling ambient dust pixels
      p(2, 2, 1, 1, 'rgba(255,255,255,0.22)');
      p(36, 3, 1, 1, 'rgba(255,255,255,0.18)');
      p(6, 20, 1, 1, 'rgba(255,255,255,0.14)');
      p(33, 19, 1, 1, 'rgba(255,255,255,0.16)');
      p(0, 0, 40, 1, 'rgba(255,255,255,0.11)');
      p(0, 23, 40, 1, 'rgba(0,0,0,0.48)');
    }

    function lemon(gx, gy) {
      p(gx + 2, gy, 4, 1, '#00FF9D');
      p(gx + 1, gy + 1, 6, 5, '#FFE600');
      p(gx, gy + 2, 8, 3, '#FFE600');
      p(gx + 2, gy + 2, 2, 1, '#FFFFFF');
      p(gx + 2, gy + 5, 5, 1, '#CC9900');
    }

    function star(gx, gy, col) {
      p(gx + 2, gy, 1, 5, col);
      p(gx, gy + 2, 5, 1, col);
      p(gx + 1, gy + 1, 3, 3, col);
      p(gx + 2, gy + 2, 1, 1, '#FFFFFF');
    }

    return { p: p, bg: bg, lemon: lemon, star: star };
  }

  function drawCoverArtByNumber(ctx, numStr, ox, oy, w, h) {
    var g = makeGridPainter(ctx, ox, oy, w, h);
    var p = g.p;

    switch (numStr) {
      case '01': { // Limon Sinyali
        g.bg('#131630', '#0D0F22', 'rgba(0,240,255,0.06)');
        for (var r1 = 0; r1 < 3; r1++) {
          for (var c1 = 0; c1 < 3; c1++) {
            var px1 = 7 + c1 * 9;
            var py1 = 2 + r1 * 7;
            var isCenter = r1 === 1 && c1 === 1;
            var isBomb = r1 === 0 && c1 === 2;
            p(px1, py1, 8, 6, isCenter ? '#3D350A' : isBomb ? '#3B1020' : '#1E2347');
            p(px1 + 1, py1 + 1, 6, 4, isCenter ? '#FFE600' : isBomb ? '#FF3366' : '#2A3163');
          }
        }
        p(14, 7, 12, 10, '#FFE600');
        p(15, 8, 10, 8, '#1B1805');
        g.lemon(16, 9);
        p(27, 4, 4, 3, '#120812');
        p(30, 1, 2, 2, '#FF9933');
        p(31, 0, 1, 1, '#FFE600');
        p(11, 11, 2, 1, '#00F0FF');
        p(27, 11, 2, 1, '#00F0FF');
        break;
      }

      case '02': { // Piksel Kilit
        g.bg('#0F1B33', '#0B1124', 'rgba(0,240,255,0.07)');
        p(3, 4, 34, 6, '#090A14');
        p(4, 5, 32, 4, '#1F274D');
        p(13, 5, 14, 4, '#00C97E');
        p(17, 5, 6, 4, '#FFE600');
        p(19, 2, 2, 10, '#FFFFFF');
        p(18, 3, 4, 2, '#00F0FF');
        p(18, 9, 4, 2, '#00F0FF');
        p(10, 20, 20, 3, '#009FB0');
        p(12, 17, 16, 3, '#00F0FF');
        p(14, 14, 12, 3, '#00FF9D');
        g.star(5, 13, '#FFE600');
        g.star(31, 12, '#00F0FF');
        break;
      }

      case '03': { // Neon Hafıza
        g.bg('#1A1133', '#100B22', 'rgba(179,102,255,0.08)');
        p(7, 2, 12, 9, '#FFE600');
        p(8, 3, 10, 7, '#FFF7A8');
        p(12, 4, 2, 2, '#161400');
        p(11, 6, 4, 2, '#161400');
        p(21, 2, 12, 9, '#008B99');
        p(22, 3, 10, 7, '#00F0FF');
        p(26, 5, 2, 3, '#042229');
        p(7, 13, 12, 9, '#9E193E');
        p(8, 14, 10, 7, '#FF3366');
        p(11, 16, 4, 3, '#FFE0E8');
        p(21, 13, 12, 9, '#008F58');
        p(22, 14, 10, 7, '#00FF9D');
        p(26, 16, 2, 3, '#032416');
        p(18, 10, 4, 4, '#FFFFFF');
        p(3, 4, 2, 5, '#FFE600');
        p(35, 15, 2, 5, '#00FF9D');
        break;
      }

      case '04': { // Kare Kapmaca
        g.bg('#0F2126', '#0A141C', 'rgba(0,255,157,0.06)');
        var cols4 = [
          '#1F284D', '#00F0FF', '#1F284D', '#FFE600',
          '#00FF9D', '#FF3366', '#1F284D', '#1F284D',
          '#1F284D', '#1F284D', '#FFE600', '#B366FF',
          '#00F0FF', '#1F284D', '#00FF9D', '#1F284D'
        ];
        for (var r4 = 0; r4 < 4; r4++) {
          for (var c4 = 0; c4 < 4; c4++) {
            var x4 = 8 + c4 * 6;
            var y4 = 2 + r4 * 5;
            var cl4 = cols4[r4 * 4 + c4];
            p(x4, y4, 5, 4, cl4);
            if (cl4 !== '#1F284D') p(x4 + 1, y4 + 1, 3, 2, 'rgba(255,255,255,0.38)');
          }
        }
        p(13, 6, 7, 6, '#FF3366');
        p(14, 7, 2, 2, '#FFFFFF');
        p(17, 7, 2, 2, '#FFFFFF');
        p(15, 9, 3, 2, '#FFE600');
        g.star(20, 11, '#FFFFFF');
        break;
      }

      case '05': { // Kasa Şifresi
        g.bg('#241224', '#130B1A', 'rgba(255,51,102,0.07)');
        p(6, 2, 28, 20, '#090A14');
        p(7, 3, 26, 18, '#3B4573');
        p(9, 5, 22, 14, '#23294A');
        p(7, 6, 3, 2, '#C8D3F5');
        p(7, 15, 3, 2, '#C8D3F5');
        p(14, 6, 12, 12, '#0D1021');
        p(15, 7, 10, 10, '#6473B5');
        p(17, 9, 6, 6, '#FFE600');
        p(19, 11, 2, 2, '#0D1021');
        p(19, 6, 2, 3, '#00FF9D');
        p(30, 5, 2, 4, '#FF3366');
        p(30, 9, 2, 5, '#FF9933');
        p(30, 14, 2, 5, '#00F0FF');
        break;
      }

      case '06': { // Turbo Çekiç
        g.bg('#26170E', '#140D1A', 'rgba(255,153,51,0.08)');
        p(8, 3, 8, 19, '#090A14');
        p(9, 17, 6, 4, '#00FF9D');
        p(9, 13, 6, 4, '#FFE600');
        p(9, 9, 6, 4, '#FF9933');
        p(9, 6, 6, 3, '#FF3366');
        p(9, 1, 6, 5, '#FFE600');
        p(10, 2, 3, 2, '#FFFFFF');
        p(5, 2, 2, 1, '#FFE600');
        p(17, 2, 2, 1, '#FFE600');
        p(21, 17, 13, 4, '#5F71A8');
        p(23, 15, 9, 2, '#C8D3F5');
        p(28, 6, 3, 9, '#A66A38');
        p(22, 5, 11, 6, '#FF9933');
        p(23, 6, 9, 2, '#FFE600');
        p(25, 13, 4, 2, '#FFFFFF');
        break;
      }

      case '07': { // Flaş Tepki
        g.bg('#0B241C', '#0A1220', 'rgba(0,255,157,0.08)');
        p(6, 4, 28, 16, '#090A14');
        p(7, 5, 26, 14, '#1D2342');
        p(9, 7, 8, 10, '#4A1224');
        p(10, 8, 6, 8, '#9E1B40');
        p(19, 6, 12, 12, '#00FF9D');
        p(21, 8, 8, 8, '#B8FFE3');
        p(23, 10, 4, 4, '#FFFFFF');
        p(24, 1, 2, 3, '#FFE600');
        p(34, 7, 4, 2, '#FFE600');
        p(34, 15, 4, 2, '#00FF9D');
        p(24, 20, 2, 3, '#00FF9D');
        break;
      }

      case '08': { // Kule Denge
        g.bg('#0D1836', '#15102E', null);
        p(4, 3, 1, 1, '#FFFFFF');
        p(34, 4, 2, 2, '#FFE600');
        p(7, 10, 1, 1, '#00F0FF');
        p(8, 20, 22, 3, '#7428CC');
        p(9, 17, 20, 3, '#FF3366');
        p(11, 14, 17, 3, '#FF9933');
        p(12, 11, 14, 3, '#FFE600');
        p(13, 8, 12, 3, '#00FF9D');
        p(15, 4, 12, 3, '#00F0FF');
        p(16, 4, 10, 1, '#FFFFFF');
        p(29, 12, 5, 3, '#FF9933');
        p(31, 9, 1, 2, '#FFE600');
        break;
      }

      case '09': { // Renk Ayırıcı
        g.bg('#1B132E', '#101426', 'rgba(255,51,102,0.06)');
        p(16, 0, 8, 11, '#252B52');
        p(18, 2, 4, 3, '#FFE600');
        p(18, 6, 4, 4, '#00F0FF');
        p(2, 14, 11, 9, '#006E80');
        p(3, 15, 9, 7, '#00F0FF');
        p(6, 17, 3, 3, '#FFFFFF');
        p(27, 14, 11, 9, '#8C1435');
        p(28, 15, 9, 7, '#FF3366');
        p(31, 17, 3, 3, '#FFE600');
        p(11, 11, 5, 3, '#00F0FF');
        p(24, 11, 5, 3, '#FF3366');
        p(14, 15, 2, 1, '#A6FBFF');
        p(24, 15, 2, 1, '#FF9AB5');
        break;
      }

      case '10': { // İkiz Kartlar
        g.bg('#191233', '#0E0C20', 'rgba(179,102,255,0.07)');
        p(3, 4, 8, 11, '#272F5E');
        p(4, 5, 6, 9, '#394585');
        p(29, 9, 8, 11, '#272F5E');
        p(30, 10, 6, 9, '#394585');
        p(9, 6, 10, 14, '#FFE600');
        p(10, 7, 8, 12, '#2B1654');
        p(14, 9, 3, 2, '#00F0FF');
        p(12, 11, 4, 2, '#FFFFFF');
        p(11, 13, 3, 3, '#00F0FF');
        p(21, 3, 10, 14, '#FFE600');
        p(22, 4, 8, 12, '#2B1654');
        p(26, 6, 3, 2, '#00F0FF');
        p(24, 8, 4, 2, '#FFFFFF');
        p(23, 10, 3, 3, '#00F0FF');
        g.star(18, 1, '#00FF9D');
        break;
      }

      case '11': { // Bölge Savaşı
        g.bg('#0D1E22', '#0A1020', null);
        p(4, 2, 14, 9, '#C4A000');
        p(5, 3, 12, 7, '#FFE600');
        p(22, 2, 14, 9, '#009FB0');
        p(23, 3, 12, 7, '#00F0FF');
        p(4, 13, 14, 9, '#A81840');
        p(5, 14, 12, 7, '#FF3366');
        p(22, 13, 14, 9, '#009E60');
        p(23, 14, 12, 7, '#00FF9D');
        p(19, 1, 2, 22, '#090A14');
        p(3, 11, 34, 2, '#090A14');
        p(15, 7, 10, 10, '#090A14');
        p(16, 8, 8, 8, '#B366FF');
        p(18, 10, 4, 4, '#FFFFFF');
        break;
      }

      case '12': { // Saat Bombası
        g.bg('#261515', '#120D1E', 'rgba(255,230,0,0.06)');
        p(7, 4, 22, 4, '#CC1B44');
        p(7, 17, 22, 4, '#9E1132');
        p(8, 5, 20, 1, '#FF7A99');
        p(6, 7, 24, 11, '#090A14');
        p(7, 8, 22, 9, '#1B2238');
        p(9, 12, 4, 4, '#FFE600');
        p(15, 12, 4, 4, '#FFE600');
        p(22, 12, 4, 4, '#FF3366');
        p(7, 8, 22, 5, '#5E6B9C');
        p(7, 12, 22, 1, '#C8D3F5');
        p(29, 9, 4, 2, '#D4A853');
        p(32, 6, 2, 3, '#D4A853');
        g.star(33, 3, '#FFE600');
        p(34, 4, 3, 3, '#FF9933');
        break;
      }

      case '13': { // Lazer Sıçrama
        g.bg('#180D28', '#0D1024', null);
        p(13, 0, 1, 24, '#2E3666');
        p(26, 0, 1, 24, '#2E3666');
        p(3, 0, 8, 24, 'rgba(255,51,102,0.45)');
        p(5, 0, 4, 24, '#FF3366');
        p(6, 0, 2, 24, '#FFFFFF');
        p(16, 15, 3, 3, 'rgba(0,240,255,0.45)');
        p(20, 13, 4, 4, 'rgba(0,240,255,0.75)');
        p(31, 4, 4, 4, '#00F0FF');
        p(32, 5, 2, 2, '#FFFFFF');
        p(29, 13, 8, 8, '#FFE600');
        p(30, 14, 6, 6, '#00FF9D');
        p(31, 15, 1, 2, '#090A14');
        p(34, 15, 1, 2, '#090A14');
        break;
      }

      case '14': { // Ritim Nabzı
        g.bg('#1C0E33', '#0D0C22', null);
        p(8, 1, 24, 18, '#FFE600');
        p(10, 2, 20, 16, '#1C0E33');
        p(12, 4, 16, 12, '#B366FF');
        p(14, 5, 12, 10, '#1C0E33');
        p(16, 7, 8, 6, '#00F0FF');
        p(18, 8, 4, 4, '#FFFFFF');
        var eqH = [3, 6, 4, 8, 5, 9, 6, 4, 7, 3];
        for (var e = 0; e < 10; e++) {
          var eh = eqH[e];
          p(3 + e * 3.5, 24 - eh, 2, eh, e % 2 === 0 ? '#00FF9D' : '#FF3366');
        }
        break;
      }

      case '15': { // Kod Söken
        g.bg('#0B1D2E', '#0A1022', 'rgba(0,240,255,0.07)');
        var caps = [
          { x: 2, c: '#FFE600', d: 'up' },
          { x: 11, c: '#00F0FF', d: 'left' },
          { x: 20, c: '#FF3366', d: 'right' },
          { x: 29, c: '#00FF9D', d: 'down' }
        ];
        for (var k = 0; k < 4; k++) {
          var cp = caps[k];
          p(cp.x, 6, 9, 12, '#090A14');
          p(cp.x + 1, 7, 7, 10, cp.c);
          p(cp.x + 2, 8, 5, 8, '#131833');
          if (cp.d === 'up') {
            p(cp.x + 4, 9, 1, 5, cp.c);
            p(cp.x + 3, 10, 3, 2, cp.c);
          } else if (cp.d === 'down') {
            p(cp.x + 4, 9, 1, 5, cp.c);
            p(cp.x + 3, 12, 3, 2, cp.c);
          } else if (cp.d === 'left') {
            p(cp.x + 2, 11, 5, 2, cp.c);
            p(cp.x + 3, 10, 2, 4, cp.c);
          } else {
            p(cp.x + 2, 11, 5, 2, cp.c);
            p(cp.x + 4, 10, 2, 4, cp.c);
          }
        }
        p(4, 2, 32, 2, '#1F2A4D');
        p(4, 2, 24, 2, '#00FF9D');
        break;
      }

      case '16': { // Pikselli Kayıp
        g.bg('#1B1030', '#0F0B1E', null);
        p(15, 0, 10, 19, 'rgba(179,102,255,0.22)');
        p(17, 0, 6, 19, 'rgba(255,230,0,0.18)');
        p(4, 17, 9, 5, '#3E4782');
        p(7, 10, 3, 2, '#C8D3F5');
        p(6, 12, 5, 4, '#FF3366');
        p(27, 17, 9, 5, '#3E4782');
        p(29, 11, 5, 4, '#00F0FF');
        p(30, 10, 3, 6, '#A6FBFF');
        p(15, 16, 10, 6, '#FFE600');
        p(16, 17, 8, 4, '#2A2352');
        p(17, 6, 6, 7, '#B366FF');
        p(18, 7, 4, 5, '#1B1030');
        g.star(18, 7, '#FFE600');
        break;
      }

      case '17': { // Pazarlık Masası
        g.bg('#12241E', '#0D1322', 'rgba(255,230,0,0.06)');
        p(13, 4, 14, 10, '#090A14');
        p(14, 5, 12, 4, '#D47A1E');
        p(14, 9, 12, 4, '#9E5210');
        p(14, 8, 12, 2, '#FFE600');
        p(19, 8, 2, 3, '#FFFFFF');
        for (var cs = 0; cs < 4; cs++) {
          p(5, 13 - cs * 2, 5, 2, cs % 2 === 0 ? '#FFE600' : '#CC9900');
          p(30, 13 - cs * 2, 5, 2, cs % 2 === 0 ? '#FFE600' : '#CC9900');
        }
        p(5, 16, 6, 7, '#343D6E');
        p(13, 15, 6, 8, '#00FF9D');
        p(21, 15, 6, 8, '#FFE600');
        p(29, 16, 6, 7, '#343D6E');
        break;
      }

      case '18': { // Blok Sayacı
        g.bg('#0B1A30', '#090E1E', 'rgba(0,240,255,0.08)');
        var cubes = [
          { x: 7, y: 11, top: '#A6FBFF', l: '#00F0FF', r: '#008B99' },
          { x: 16, y: 13, top: '#FFF7A8', l: '#FFE600', r: '#B39800' },
          { x: 25, y: 10, top: '#FFA3BA', l: '#FF3366', r: '#9E1238' },
          { x: 12, y: 5, top: '#B5FFE0', l: '#00FF9D', r: '#008C56' },
          { x: 21, y: 4, top: '#E0C2FF', l: '#B366FF', r: '#6729A3' }
        ];
        for (var cb = 0; cb < cubes.length; cb++) {
          var q = cubes[cb];
          p(q.x - 1, q.y - 1, 9, 9, '#090A14');
          p(q.x, q.y, 7, 2, q.top);
          p(q.x, q.y + 2, 4, 5, q.l);
          p(q.x + 4, q.y + 2, 3, 5, q.r);
        }
        p(2, 2, 4, 1, '#00F0FF');
        p(2, 2, 1, 4, '#00F0FF');
        p(34, 21, 4, 1, '#00F0FF');
        p(37, 18, 1, 4, '#00F0FF');
        break;
      }

      case '19': { // Sahte Limon
        g.bg('#181936', '#0E1022', null);
        p(10, 1, 1, 5, 'rgba(255,230,0,0.5)');
        p(28, 2, 1, 4, 'rgba(255,51,102,0.5)');
        g.lemon(7, 8);
        g.star(15, 5, '#FFFFFF');
        p(25, 9, 8, 6, '#FF3366');
        p(28, 7, 2, 2, '#FF3366');
        p(28, 15, 2, 2, '#FF3366');
        p(23, 11, 2, 2, '#FF3366');
        p(33, 11, 2, 2, '#FF3366');
        p(27, 11, 1, 1, '#FFE600');
        p(30, 11, 1, 1, '#FFE600');
        p(16, 16, 7, 5, '#4C3D6E');
        p(17, 17, 5, 3, '#6E5A9E');
        break;
      }

      case '20': { // Yörünge Atışı
        g.bg('#091A24', '#0A0E1F', null);
        p(9, 2, 14, 2, '#FF3366');
        p(7, 4, 2, 16, '#FF3366');
        p(9, 20, 20, 2, '#FF3366');
        p(26, 2, 6, 2, '#00FF9D');
        p(31, 4, 2, 8, '#00FF9D');
        p(17, 9, 6, 6, '#B366FF');
        p(18, 10, 4, 4, '#FFFFFF');
        p(22, 9, 2, 2, '#00F0FF');
        p(25, 6, 4, 4, '#00F0FF');
        p(26, 7, 2, 2, '#FFFFFF');
        g.star(33, 1, '#FFE600');
        break;
      }

      case '21': { // Köstebek Kim?: 3 cyan agent silhouettes + 1 red masked mole silhouette
        g.bg('#1E0F24', '#0D0C1C', 'rgba(255,51,102,0.07)');
        var xs21 = [4, 13, 22, 31];
        for (var i21 = 0; i21 < 4; i21++) {
          var isMole = i21 === 2;
          p(xs21[i21], 7, 6, 6, isMole ? '#FF3366' : '#00F0FF');
          p(xs21[i21] - 1, 14, 8, 8, isMole ? '#99153A' : '#1E3A5F');
          p(xs21[i21] + 1, 9, 4, 2, isMole ? '#FFE600' : '#090A14');
        }
        // Spotlight on mole + glowing eyes
        p(21, 2, 8, 3, '#FF3366');
        g.star(23, 1, '#FFE600');
        break;
      }

      case '22': { // Projektör Avı: Rooftop searchlight cone + hiding shadow + cyan data cube
        g.bg('#0B1024', '#070914', null);
        // Diagonal spotlight cone from top-left
        for (var s22 = 0; s22 < 12; s22++) {
          p(4 + s22 * 1.5, 2 + s22 * 1.6, 5 + s22, 2, 'rgba(255,230,0,0.28)');
        }
        p(2, 1, 5, 4, '#FFE600');
        // Cover crate + sneaking purple shadow on right
        p(27, 13, 9, 9, '#2D3566');
        p(28, 14, 7, 7, '#1B2042');
        p(21, 15, 5, 6, '#B366FF');
        p(22, 16, 1, 1, '#FFFFFF');
        p(24, 16, 1, 1, '#FFFFFF');
        // Glowing cyan data cube
        p(31, 5, 5, 5, '#00F0FF');
        p(32, 6, 3, 3, '#FFFFFF');
        break;
      }

      case '23': { // Çürük Sandık: Open gold chest left vs cursed purple-skull chest right
        g.bg('#24160E', '#120D1A', null);
        // Left Golden Treasure Chest
        p(4, 9, 13, 11, '#090A14');
        p(5, 10, 11, 9, '#C47A18');
        p(5, 8, 11, 4, '#FFE600');
        p(7, 6, 7, 3, '#FFF7A8');
        g.star(9, 2, '#FFE600');
        // Right Cursed Mystery Chest with green/purple aura
        p(23, 9, 13, 11, '#090A14');
        p(24, 10, 11, 9, '#4D1A66');
        p(24, 12, 11, 2, '#FF3366');
        p(28, 11, 3, 4, '#00FF9D');
        p(25, 4, 2, 3, '#B366FF');
        p(32, 3, 2, 4, '#00FF9D');
        break;
      }

      case '24': { // Piksel Karikatür: 8x8 pixel easel painting a rocket + color swatches
        g.bg('#101E33', '#0B1122', 'rgba(0,240,255,0.06)');
        // Easel canvas frame
        p(10, 2, 20, 16, '#090A14');
        p(11, 3, 18, 14, '#182242');
        // Mini 8x8 pixel rocket drawn inside
        p(19, 4, 2, 2, '#FF3366');
        p(18, 6, 4, 6, '#F4F6FF');
        p(19, 7, 2, 2, '#00F0FF');
        p(16, 10, 2, 3, '#FF3366');
        p(22, 10, 2, 3, '#FF3366');
        p(18, 12, 4, 3, '#FFE600');
        // 4 neon paint palette swatches at bottom
        p(8, 20, 5, 3, '#FF3366');
        p(15, 20, 5, 3, '#FFE600');
        p(22, 20, 5, 3, '#00F0FF');
        p(29, 20, 5, 3, '#00FF9D');
        break;
      }

      case '25': { // Sapan Düellosu: Floating island + slingshot aim arrow + bumping pucks
        g.bg('#0B2638', '#071A29', null);
        // Water ripples
        p(3, 5, 5, 1, '#00F0FF');
        p(32, 19, 5, 1, '#00F0FF');
        // Floating island platform
        p(8, 4, 24, 16, '#143D36');
        p(10, 5, 20, 14, '#1F5C4E');
        // Yellow hero puck pulling slingshot band
        p(12, 11, 6, 6, '#FFE600');
        p(13, 12, 4, 4, '#FFF7A8');
        // Dotted launch vector toward pink rival near edge
        p(19, 11, 2, 2, '#FFFFFF');
        p(22, 9, 2, 2, '#00FF9D');
        p(25, 7, 6, 6, '#FF3366');
        // Impact splash off edge
        p(33, 5, 3, 3, '#00F0FF');
        break;
      }

      case '26': { // Kahve Taşmadan!: Overflowing pixel espresso pot + flying toast
        g.bg('#261812', '#140F1C', null);
        // Coffee mug / pot bubbling over on left
        p(6, 11, 12, 10, '#C8D3F5');
        p(18, 13, 3, 5, '#C8D3F5');
        p(7, 12, 10, 8, '#4D2B1A');
        p(5, 8, 14, 4, '#FFE600');
        p(8, 5, 4, 3, '#FFFFFF');
        p(14, 6, 3, 3, '#FF9933');
        // Popping toast from toaster on right
        p(23, 13, 13, 8, '#5F71A8');
        p(25, 6, 9, 7, '#FF9933');
        p(26, 7, 7, 5, '#FFE0A3');
        p(29, 2, 2, 3, '#FF3366');
        break;
      }

      case '27': { // Zehirli İkram: Sushi plate with cloche dome, sweet pink vs spicy chili
        g.bg('#21102E', '#120C21', null);
        // Left Sweet Sushi
        p(3, 14, 14, 3, '#C8D3F5');
        p(5, 9, 10, 5, '#FFFFFF');
        p(6, 7, 8, 3, '#FF6B9D');
        g.star(8, 2, '#00FF9D');
        // Right Spicy Chili / Wasabi Trap
        p(23, 14, 14, 3, '#C8D3F5');
        p(25, 9, 10, 5, '#00C97E');
        p(27, 6, 6, 4, '#FF3366');
        p(29, 3, 2, 3, '#FFE600');
        // Center mask divider
        p(19, 3, 2, 18, '#B366FF');
        break;
      }

      case '28': { // Kargo Bandı: Dual factory belts + crane claw + glowing stamp
        g.bg('#101B2E', '#0B1020', 'rgba(0,240,255,0.06)');
        // Top crane claw holding box
        p(17, 0, 2, 6, '#C8D3F5');
        p(13, 5, 10, 2, '#FFE600');
        p(13, 7, 2, 4, '#FFE600');
        p(21, 7, 2, 4, '#FFE600');
        p(15, 7, 6, 6, '#FF9933');
        // Conveyor belt with rollers
        p(2, 15, 36, 5, '#252E54');
        p(4, 17, 3, 2, '#00F0FF');
        p(12, 17, 3, 2, '#00F0FF');
        p(20, 17, 3, 2, '#00F0FF');
        p(28, 17, 3, 2, '#00F0FF');
        // Sealed green crate on right
        p(27, 9, 7, 6, '#00FF9D');
        p(29, 11, 3, 2, '#090A14');
        break;
      }

      case '29': { // Balon Şişirme: Giant trembling red/pink neon balloon + air pump
        g.bg('#241022', '#120C1E', null);
        // Giant inflated neon balloon
        p(13, 2, 14, 13, '#FF3366');
        p(11, 4, 18, 9, '#FF3366');
        p(14, 4, 4, 3, '#FFA3BA');
        p(15, 5, 2, 1, '#FFFFFF');
        // Danger crack sparks around balloon
        p(8, 3, 2, 2, '#FFE600');
        p(30, 5, 2, 2, '#FFE600');
        // Balloon knot & air pump pipe below
        p(19, 15, 2, 4, '#FF8AA8');
        p(14, 19, 12, 4, '#00F0FF');
        p(18, 17, 4, 2, '#FFE600');
        break;
      }

      case '30': { // Simetri Ustası: Center cyan mirror line + symmetric left/right pixel butterfly
        g.bg('#0B1F24', '#0A1220', 'rgba(0,255,157,0.06)');
        // Left pattern (completed solid)
        p(8, 5, 4, 4, '#FFE600');
        p(12, 7, 5, 5, '#00FF9D');
        p(6, 11, 6, 4, '#00F0FF');
        p(11, 15, 5, 4, '#FF3366');
        // Right mirrored reflection
        p(28, 5, 4, 4, '#FFE600');
        p(23, 7, 5, 5, '#00FF9D');
        p(28, 11, 6, 4, '#00F0FF');
        p(24, 15, 5, 4, '#FF3366');
        // Blazing vertical cyan mirror beam
        p(19, 0, 2, 24, '#00F0FF');
        p(19, 10, 2, 4, '#FFFFFF');
        break;
      }

      case '31': { // Tepsi Dengesi: Tilted waiter tray with stacked glowing neon glasses
        g.bg('#0E1B33', '#0B1020', null);
        // Wind streaks left-to-right
        p(2, 5, 8, 1, '#00F0FF');
        p(4, 8, 6, 1, '#A6FBFF');
        // Tilted pixel tray steps
        p(8, 17, 8, 2, '#C8D3F5');
        p(16, 16, 8, 2, '#FFFFFF');
        p(24, 15, 8, 2, '#C8D3F5');
        // Pivot pedestal below
        p(18, 18, 4, 5, '#FFE600');
        // 3 neon glasses balancing on tray
        p(10, 10, 4, 7, '#FF3366');
        p(18, 8, 4, 8, '#00FF9D');
        p(26, 9, 4, 6, '#FFE600');
        p(18, 3, 4, 5, '#00F0FF');
        break;
      }

      case '32': { // Yazıcı Sıkıştı!: Pixel office printer spitting jammed paper + red warning LED
        g.bg('#241F10', '#121224', null);
        // Printer body
        p(8, 10, 24, 11, '#5F71A8');
        p(10, 12, 20, 7, '#2A3359');
        p(27, 12, 3, 3, '#FF3366');
        // Jammed zigzag white paper sticking up!
        p(13, 3, 12, 9, '#F4F6FF');
        p(15, 5, 8, 1, '#98A2D4');
        p(15, 7, 6, 1, '#98A2D4');
        // Red error popup corner
        p(28, 3, 9, 7, '#FF3366');
        p(29, 4, 7, 5, '#1B1020');
        p(31, 5, 3, 3, '#FFE600');
        break;
      }

      case '33': { // Sahte Radar: Submarine 4-quadrant green sonar scope + 1 lit quadrant with gem/mine
        g.bg('#081E1A', '#061116', null);
        // Sonar frame
        p(7, 2, 26, 20, '#090A14');
        p(8, 3, 24, 18, '#0F2E28');
        // Crosshair axes
        p(19, 3, 2, 18, '#00FF9D');
        p(8, 11, 24, 2, '#00FF9D');
        // Lit top-left visible quadrant with diamond + mine
        p(8, 3, 11, 8, '#174A3E');
        p(10, 5, 3, 3, '#00F0FF');
        p(15, 7, 3, 3, '#FF3366');
        // Bright orange bluff flare in bottom-right fogged quadrant
        g.star(25, 14, '#FFE600');
        break;
      }

      case '34': { // Dev Meka-Limon: Giant pixel Mecha-Lemon Boss + 2 smashing fists + tiny hunters
        g.bg('#260D1C', '#100B1C', null);
        // Giant Mecha-Lemon Head in top-center
        p(13, 2, 14, 10, '#FFE600');
        p(15, 1, 10, 2, '#00FF9D');
        p(15, 5, 4, 3, '#FF3366');
        p(21, 5, 4, 3, '#FF3366');
        p(16, 9, 8, 2, '#090A14');
        // Giant smashing mechanical fists left & right
        p(4, 10, 7, 8, '#FF3366');
        p(29, 10, 7, 8, '#FF3366');
        // 3 tiny cyan/mint hunters firing laser up
        p(13, 19, 3, 4, '#00F0FF');
        p(19, 19, 3, 4, '#00FF9D');
        p(25, 19, 3, 4, '#B366FF');
        p(20, 13, 1, 6, '#00F0FF');
        break;
      }

      case '35': { // Borsa Çöküşü: Neon stock rally line peaking then crashing red!
        g.bg('#0B1D1B', '#0A1020', 'rgba(0,255,157,0.06)');
        // Rising green pixel chart steps
        p(3, 18, 4, 2, '#00FF9D');
        p(7, 15, 4, 3, '#00FF9D');
        p(11, 12, 4, 3, '#00FF9D');
        p(15, 8, 4, 4, '#00FF9D');
        p(19, 4, 5, 4, '#FFE600');
        // Sudden red crash plunge!
        p(24, 6, 3, 6, '#FF3366');
        p(27, 12, 3, 6, '#FF3366');
        p(30, 17, 6, 3, '#FF3366');
        g.star(20, 1, '#FFE600');
        break;
      }

      case '36': { // Damga Duvarı: Brick street wall splattered with colorful 8x8 pixel stamps
        g.bg('#201430', '#120D22', null);
        // Brick texture
        for (var br = 0; br < 4; br++) {
          p(0, br * 6, 40, 1, '#2F224A');
          for (var bc = 0; bc < 5; bc++) {
            p(bc * 8 + (br % 2) * 4, br * 6, 1, 6, '#2F224A');
          }
        }
        // 3 colorful pixel stamps splatted onto wall
        p(5, 4, 10, 10, '#FFE600');
        p(7, 6, 6, 6, '#141226');
        p(8, 7, 4, 4, '#FFE600');
        p(23, 3, 11, 10, '#00F0FF');
        p(25, 5, 7, 6, '#091A29');
        p(27, 6, 3, 4, '#00FF9D');
        p(14, 12, 11, 9, '#FF3366');
        p(17, 14, 5, 5, '#FFFFFF');
        break;
      }

      case '37': { // Çengel Yarışı: Ceiling anchor ring, diagonal energy tether & swinging runner
        g.bg('#0A1830', '#0D0C24', null);
        // Ceiling beam + glowing anchor rings
        p(0, 1, 40, 3, '#2D3A6E');
        p(17, 3, 6, 4, '#FFE600');
        p(31, 3, 5, 4, '#00FF9D');
        // Diagonal glowing cyan tether line
        for (var t37 = 0; t37 < 8; t37++) {
          p(19 - t37, 6 + t37, 2, 2, '#00F0FF');
        }
        // Swinging runner + motion arc toward right portal
        p(9, 14, 6, 6, '#FFE600');
        p(17, 17, 3, 2, 'rgba(0,240,255,0.5)');
        p(23, 15, 3, 2, 'rgba(0,240,255,0.7)');
        // Glowing finish portal on right
        p(32, 10, 5, 11, '#B366FF');
        p(34, 12, 2, 7, '#FFFFFF');
        break;
      }

      case '38': { // Şefin Siparişi!: Layered pixel burger + golden service bell
        g.bg('#241910', '#140F20', null);
        // Juicy 32-bit pixel burger on left
        p(6, 5, 16, 4, '#FF9933');
        p(8, 6, 2, 1, '#FFE600');
        p(14, 6, 2, 1, '#FFE600');
        p(5, 9, 18, 2, '#00FF9D');
        p(6, 11, 16, 2, '#FF3366');
        p(5, 13, 18, 3, '#7A3B1E');
        p(6, 16, 16, 3, '#FF9933');
        // Service bell on right with ring sparks
        p(26, 15, 10, 4, '#FFE600');
        p(28, 12, 6, 3, '#FFE600');
        p(30, 10, 2, 2, '#FFFFFF');
        p(25, 19, 12, 2, '#5F71A8');
        g.star(29, 4, '#00F0FF');
        break;
      }

      case '39': { // Kimlik Kontrolü: Cyber passport booklet with photo + green/red stamp
        g.bg('#0D182E', '#090D1C', 'rgba(0,240,255,0.06)');
        // Open cyber passport card
        p(5, 3, 30, 18, '#090A14');
        p(6, 4, 28, 16, '#1E274D');
        // Portrait frame on left
        p(8, 6, 9, 11, '#00F0FF');
        p(9, 7, 7, 9, '#131936');
        p(11, 8, 3, 3, '#FFE600');
        p(10, 12, 5, 4, '#00FF9D');
        // 3 trait bars on right (2 valid green, 1 forged red!)
        p(20, 7, 11, 2, '#00FF9D');
        p(20, 11, 11, 2, '#00FF9D');
        p(20, 15, 11, 2, '#FF3366');
        // Magnifier sparkle
        g.star(29, 13, '#FFE600');
        break;
      }

      case '40':
      default: { // Kale Kuşatması: Pixel castle core + sliding cyan shield + catapult boulder arc
        g.bg('#1E0F26', '#0D0E20', null);
        // Neon Castle fortress on right
        p(27, 5, 10, 17, '#343D6E');
        p(27, 3, 3, 2, '#6471C2');
        p(34, 3, 3, 2, '#6471C2');
        p(30, 11, 5, 5, '#FF3366');
        p(31, 12, 3, 3, '#FFE600');
        // Sliding energy shield defending wall
        p(22, 8, 3, 10, '#00F0FF');
        p(23, 9, 1, 8, '#FFFFFF');
        // Catapult on left + parabolic plasma boulder arc
        p(3, 17, 9, 4, '#FF9933');
        p(6, 13, 3, 4, '#FFE600');
        p(11, 9, 2, 2, '#FFE600');
        p(15, 6, 3, 3, '#FF3366');
        p(20, 5, 2, 2, '#FFE600');
        break;
      }

      case '41': { // Maskeli Balo (Venetian neon masquerade mask + 3 ballroom spotlights)
        g.bg('#240B29', '#12071A', 'rgba(255,51,102,0.09)');
        // 3 ballroom spotlight beams
        p(4, 0, 8, 22, 'rgba(255,230,0,0.10)');
        p(16, 0, 8, 22, 'rgba(0,240,255,0.12)');
        p(28, 0, 8, 22, 'rgba(255,51,102,0.10)');
        // Checker ballroom floor
        for (var fx41 = 0; fx41 < 40; fx41 += 4) {
          p(fx41, 19, 2, 5, '#2E1A42');
          p(fx41 + 2, 19, 2, 5, '#190F29');
        }
        // Ornate pixel masquerade mask
        p(8, 5, 24, 10, '#090A14');
        p(9, 6, 22, 8, '#FF3366');
        p(10, 6, 20, 2, '#FFE600');
        p(11, 8, 6, 4, '#090A14');
        p(23, 8, 6, 4, '#090A14');
        p(13, 9, 2, 2, '#00F0FF');
        p(25, 9, 2, 2, '#00F0FF');
        p(18, 12, 4, 4, '#FFE600');
        // Feather plume on left
        p(5, 2, 5, 3, '#B366FF');
        p(3, 4, 5, 3, '#00F0FF');
        g.star(31, 2, '#FFE600');
        break;
      }

      case '42': { // Mıknatıs Kutbu (Horseshoe magnet N/S + field lines + gold orb + spiky mine)
        g.bg('#0B162C', '#070E1F', 'rgba(0,240,255,0.08)');
        // Magnetic field rings
        p(4, 3, 32, 1, 'rgba(0,240,255,0.22)');
        p(4, 20, 32, 1, 'rgba(255,51,102,0.22)');
        // U-Magnet center-left
        p(9, 5, 14, 14, '#090A14');
        p(10, 6, 12, 4, '#FF3366');
        p(10, 14, 12, 4, '#00F0FF');
        p(10, 9, 4, 6, '#7D8CC4');
        p(18, 6, 4, 4, '#FFFFFF');
        p(18, 14, 4, 4, '#FFFFFF');
        // Attracted gold energy orb top-right
        p(28, 4, 7, 7, '#FFE600');
        p(29, 5, 5, 5, '#FFF9B8');
        p(24, 7, 3, 1, '#FFE600');
        // Repelled spiky plasma mine bottom-right
        p(29, 15, 6, 6, '#FF3366');
        p(30, 16, 4, 4, '#3B0F1F');
        p(31, 17, 2, 2, '#FF9933');
        p(24, 16, 3, 1, '#00F0FF');
        break;
      }

      case '43': { // Ses Mikseri (Neon DJ console with 3 vertical faders + top live waveform)
        g.bg('#180D2E', '#0D081C', 'rgba(179,102,255,0.08)');
        // Top waveform oscilloscope
        p(3, 2, 34, 8, '#090A14');
        p(4, 3, 32, 6, '#121830');
        var waveY43 = [6, 5, 4, 5, 7, 8, 6, 4, 3, 5, 7, 6, 4, 5, 6, 5];
        for (var wx43 = 0; wx43 < waveY43.length; wx43++) {
          p(5 + wx43 * 2, waveY43[wx43], 2, 1, '#00FF9D');
        }
        // 3 vertical fader channels
        var fCols43 = ['#FF3366', '#00F0FF', '#FFE600'];
        var fKnobs43 = [14, 17, 13];
        for (var fi43 = 0; fi43 < 3; fi43++) {
          var fx43 = 7 + fi43 * 11;
          p(fx43, 11, 5, 11, '#090A14');
          p(fx43 + 2, 12, 1, 9, '#3E4782');
          p(fx43 - 1, fKnobs43[fi43], 7, 3, fCols43[fi43]);
          p(fx43, fKnobs43[fi43] + 1, 5, 1, '#FFFFFF');
        }
        break;
      }

      case '44': { // Lazer Aynaları (Optical 5x5 grid with angled mirrors bouncing neon laser)
        g.bg('#0B1D1D', '#071117', 'rgba(0,255,157,0.08)');
        // Laser beam segments (horizontal -> vertical -> horizontal)
        p(2, 6, 12, 2, '#00FF9D');
        p(12, 6, 2, 11, '#00FF9D');
        p(12, 16, 16, 2, '#00FF9D');
        p(26, 8, 2, 10, '#00F0FF');
        p(26, 8, 10, 2, '#00F0FF');
        // Angled pixel mirrors
        p(11, 4, 4, 4, '#FFFFFF');
        p(12, 5, 2, 2, '#FFE600');
        p(11, 15, 4, 4, '#FFFFFF');
        p(12, 16, 2, 2, '#FFE600');
        p(25, 15, 4, 4, '#FFFFFF');
        p(25, 7, 4, 4, '#FFFFFF');
        // Crystal gem along beam & receiver port
        g.star(18, 14, '#FFE600');
        p(34, 6, 5, 6, '#FF3366');
        p(35, 7, 3, 4, '#FFE600');
        break;
      }

      case '45': { // Asansör Panik (Skyscraper glass elevator shaft + cables + open doors + red alarm)
        g.bg('#12152E', '#090B1A', 'rgba(255,230,0,0.06)');
        // Left & right shaft rails
        p(8, 0, 2, 24, '#3E4782');
        p(30, 0, 2, 24, '#3E4782');
        // Tension cable + spark
        p(19, 0, 2, 6, '#98A2D4');
        p(18, 3, 4, 2, '#FF3366');
        // Glass elevator cabin
        p(11, 6, 18, 15, '#090A14');
        p(12, 7, 16, 13, '#253263');
        // Sliding doors half open revealing golden floor glow
        p(13, 9, 4, 10, '#00F0FF');
        p(23, 9, 4, 10, '#00F0FF');
        p(17, 9, 6, 10, '#FFE600');
        p(18, 11, 4, 6, '#FFF9B8');
        // Flashing red emergency brake lamp
        p(33, 5, 5, 5, '#FF3366');
        p(34, 6, 3, 3, '#FFFFFF');
        break;
      }

      case '46': { // Bavul Tartısı (Airport digital scale + neon suitcase + weight bar + alarm)
        g.bg('#1D172B', '#110D1C', 'rgba(255,153,51,0.08)');
        // Scale base platform
        p(6, 18, 28, 4, '#3E4782');
        p(8, 19, 24, 2, '#00F0FF');
        // Colorful hardshell suitcase
        p(15, 4, 10, 3, '#98A2D4');
        p(17, 5, 6, 2, '#1D172B');
        p(10, 7, 20, 11, '#090A14');
        p(11, 8, 18, 9, '#FF9933');
        p(14, 8, 2, 9, '#FFE600');
        p(24, 8, 2, 9, '#FFE600');
        p(18, 11, 4, 3, '#FFFFFF');
        // Weight overload gauge on right
        p(33, 4, 4, 14, '#090A14');
        p(34, 12, 2, 5, '#00FF9D');
        p(34, 8, 2, 4, '#FFE600');
        p(34, 5, 2, 3, '#FF3366');
        break;
      }

      case '47': { // Rüzgâr Yelkeni (Neon sailboat catching wind arrows around lighthouse buoy)
        g.bg('#0A223B', '#071529', 'rgba(0,240,255,0.09)');
        // Ocean wave crests
        p(2, 18, 10, 2, '#00B4D8');
        p(16, 20, 12, 2, '#00F0FF');
        p(30, 17, 8, 2, '#00B4D8');
        // Wind streaks top-left
        p(3, 4, 10, 1, '#FFFFFF');
        p(5, 7, 12, 1, '#00FF9D');
        p(2, 10, 8, 1, '#00F0FF');
        // Pixel Sailboat
        p(13, 15, 14, 4, '#FF3366');
        p(15, 17, 10, 2, '#FFE600');
        p(19, 5, 2, 10, '#F4F6FF');
        p(21, 6, 7, 8, '#FFE600');
        p(21, 7, 5, 6, '#FFF9B8');
        // Lighthouse buoy on right
        p(32, 8, 4, 9, '#FF3366');
        p(32, 11, 4, 2, '#FFFFFF');
        p(33, 6, 2, 2, '#FFE600');
        break;
      }

      case '48': { // Gölge Kuklası (Bright projector screen + dark puppet silhouette + glowing joint dots)
        g.bg('#261E0F', '#141008', 'rgba(255,230,0,0.08)');
        // Illuminated theater screen
        p(5, 2, 30, 19, '#090A14');
        p(6, 3, 28, 17, '#FFE600');
        p(7, 4, 26, 15, '#FFF5A6');
        // Dark shadow puppet bird/rabbit silhouette
        p(16, 5, 3, 6, '#121324');
        p(21, 5, 3, 6, '#121324');
        p(15, 10, 10, 6, '#121324');
        p(10, 12, 6, 3, '#121324');
        p(24, 12, 6, 3, '#121324');
        p(17, 16, 6, 3, '#121324');
        // Glowing cyan articulated control joints
        p(11, 13, 2, 2, '#00F0FF');
        p(19, 11, 2, 2, '#FF3366');
        p(27, 13, 2, 2, '#00FF9D');
        break;
      }

      case '49': { // Enerji Şebekesi (4 cyber city districts connected by neon power conduits)
        g.bg('#0B1B24', '#070E18', 'rgba(0,255,157,0.07)');
        // Central power core + conduits
        p(17, 9, 6, 6, '#FFE600');
        p(19, 11, 2, 2, '#FFFFFF');
        p(9, 11, 8, 2, '#00FF9D');
        p(23, 11, 8, 2, '#00F0FF');
        p(19, 4, 2, 5, '#00FF9D');
        p(19, 15, 2, 5, '#FF3366');
        // 4 corner district blocks
        p(3, 3, 10, 7, '#1B2E44');
        p(4, 4, 8, 5, '#00FF9D');
        p(27, 3, 10, 7, '#1B2E44');
        p(28, 4, 8, 5, '#00F0FF');
        p(3, 14, 10, 7, '#1B2E44');
        p(4, 15, 8, 5, '#FFE600');
        p(27, 14, 10, 7, '#3D1020');
        p(28, 15, 8, 5, '#FF3366');
        break;
      }

      case '50': { // Karanlık Labirent (Dark cave + expanding sonar pulse rings revealing maze walls & gold crystal)
        g.bg('#070712', '#04040A', 'rgba(179,102,255,0.05)');
        // Expanding neon purple/cyan sonar pulse rings
        p(11, 4, 18, 1, '#B366FF');
        p(11, 19, 18, 1, '#B366FF');
        p(10, 5, 1, 14, '#B366FF');
        p(29, 5, 1, 14, '#B366FF');
        p(14, 7, 12, 1, '#00F0FF');
        p(14, 16, 12, 1, '#00F0FF');
        // Illuminated labyrinth walls
        p(4, 3, 6, 2, '#4A5596');
        p(4, 3, 2, 12, '#4A5596');
        p(14, 10, 8, 2, '#00F0FF');
        p(24, 12, 2, 8, '#00F0FF');
        // Explorer ping dot center + glowing target crystal top-right
        p(19, 11, 2, 2, '#FFFFFF');
        g.star(31, 4, '#FFE600');
        p(32, 17, 3, 3, '#FF3366');
        break;
      }
    }
  }

  var coverArtCache = {};

  function getBakedCoverCanvas(numStr) {
    var key = String(numStr || '01').padStart(2, '0');
    if (window.LemonCovers && typeof window.LemonCovers.getBakedCover === 'function') {
      var elite = window.LemonCovers.getBakedCover(key);
      if (elite) return elite;
    }
    if (coverArtCache[key]) return coverArtCache[key];
    if (typeof document === 'undefined' || !document.createElement) return null;
    var cv = document.createElement('canvas');
    cv.width = 160;
    cv.height = 72;
    var c = cv.getContext('2d');
    if (!c) return null;
    c.imageSmoothingEnabled = false;
    drawCoverArtByNumber(c, key, 0, 0, 160, 72);
    coverArtCache[key] = cv;
    return cv;
  }

  function renderTileCover(canvas, gameOrId) {
    if (!canvas) return;
    var meta = resolveGameMeta(gameOrId);
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    var baked = getBakedCoverCanvas(meta.number || '01');
    if (baked) {
      ctx.drawImage(baked, 0, 0, canvas.width, canvas.height);
    } else if (window.LemonCovers && typeof window.LemonCovers.renderCover === 'function') {
      window.LemonCovers.renderCover(ctx, meta.number || '01', 0, 0, canvas.width, canvas.height);
    } else {
      drawCoverArtByNumber(ctx, meta.number || '01', 0, 0, canvas.width, canvas.height);
    }
  }

  function renderHeroCover(canvas, gameOrId) {
    if (!canvas) return;
    var meta = resolveGameMeta(gameOrId);
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var w = Math.round(canvas.width);
    var h = Math.round(canvas.height);
    var accent = (meta && meta.accent) || '#FFD426';
    var PA = window.PixelArt;
    var ps = (PA && PA.PIXEL_SCALE) || 2;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);

    // Blit pre-baked 160x72 elite pixel art cover at crisp integer PIXEL_SCALE = 2 (zero mixels)
    var baked = getBakedCoverCanvas(meta.number || '01');
    if (baked) {
      ctx.drawImage(baked, 0, 0, w, h);
    } else if (window.LemonCovers && typeof window.LemonCovers.renderCover === 'function') {
      window.LemonCovers.renderCover(ctx, meta.number || '01', 0, 0, w, h);
    } else {
      drawCoverArtByNumber(ctx, meta.number || '01', 0, 0, w, h);
    }

    // Crisp notched arcade corner brackets & 1-unit directional bevel (keeps artwork 100% vivid & unobstructed)
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    var br = ps * 5;
    var th = ps;
    var litAcc = (PA && PA.shiftWarmLight) ? PA.shiftWarmLight(accent, 0.28) : '#FFFBE6';
    var darkAcc = (PA && PA.shiftCoolDark) ? PA.shiftCoolDark(accent, 0.45) : '#121024';

    // Top-left warm lit bracket
    ctx.fillStyle = litAcc;
    ctx.fillRect(ps * 2, ps * 2, br, th);
    ctx.fillRect(ps * 2, ps * 2, th, br);
    // Top-right bracket
    ctx.fillStyle = accent;
    ctx.fillRect(w - ps * 2 - br, ps * 2, br, th);
    ctx.fillRect(w - ps * 2 - th, ps * 2, th, br);
    // Bottom-left bracket
    ctx.fillStyle = accent;
    ctx.fillRect(ps * 2, h - ps * 2 - th, br, th);
    ctx.fillRect(ps * 2, h - ps * 2 - br, th, br);
    // Bottom-right cool shaded bracket
    ctx.fillStyle = darkAcc;
    ctx.fillRect(w - ps * 2 - br, h - ps * 2 - th, br, th);
    ctx.fillRect(w - ps * 2 - th, h - ps * 2 - br, th, br);

    // Subtle 1-unit top-left rim & bottom-right crease
    ctx.fillStyle = '#FFFBE6';
    ctx.fillRect(0, 0, w, ps);
    ctx.fillStyle = '#121024';
    ctx.fillRect(0, h - ps, w, ps);
    ctx.restore();
  }

  // ============================================================================
  // 3-ACT 32-BIT MODERN PIXEL ART CINEMATIC OPENING SEQUENCE (#introScreen)
  // ============================================================================
  var introState = {
    running: false,
    rafId: 0,
    startTs: 0,
    elapsed: 0,
    stars: [],
    sparks: [],
    buildings: []
  };

  function initIntroSceneData() {
    if (introState.stars.length) return;
    for (var i = 0; i < 44; i++) {
      introState.stars.push({
        x: (i * 73) % INTRO_W,
        y: 26 + ((i * 41) % 340),
        size: i % 5 === 0 ? 3 : 2,
        speed: 8 + (i % 4) * 6,
        col: i % 7 === 0 ? '#FFE600' : (i % 3 === 0 ? '#00F0FF' : '#B8C4FF'),
        phase: i * 0.7
      });
    }
    var bx = 0;
    var heights = [76, 112, 64, 138, 92, 152, 84, 124, 98, 132, 74];
    for (var b = 0; b < heights.length; b++) {
      var bw = 34;
      introState.buildings.push({
        x: bx,
        w: bw,
        h: heights[b],
        hue: b % 3 === 0 ? '#00F0FF' : (b % 3 === 1 ? '#FF3366' : '#FFE600')
      });
      bx += bw - 1;
    }
  }

  function spawnIntroBurst(x, y, col, count) {
    for (var i = 0; i < count; i++) {
      var ang = (Math.PI * 2 * i) / count + (i % 3) * 0.2;
      var spd = 40 + (i % 5) * 32;
      introState.sparks.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        col: col,
        size: i % 2 === 0 ? 4 : 3,
        life: 0.7 + (i % 4) * 0.18,
        maxLife: 1.3
      });
    }
  }

  var bakedIntroLemon = null;

  function drawBigPixelLemon(ctx, cx, cy, scale) {
    var rows = [
      '.....KKGGK..',
      '....KGGDGK..',
      '..KKKYYYYKK.',
      '.KYYHYYYYYSK',
      'KYHWYYYYYYYK',
      'KYYKYYYYKYYK',
      'KYYKYYYYKYYK',
      'KYRYYKKYYRYK',
      'KYYYYYYYYYSK',
      '.KYYSSSSSSK.',
      '..KKKKKKKK..'
    ];
    var pal = {
      K: '#5C3824',
      Y: '#FFD426',
      H: '#FFF49C',
      W: '#FFFBE6',
      S: '#B86F14',
      G: '#2BE89A',
      D: '#128F6B',
      R: '#F53864'
    };
    var PA = window.PixelArt;
    var s = Math.round(scale || 6);
    var dw = 12 * s;
    var dh = rows.length * s;
    var ox = Math.round(cx - dw / 2);
    var oy = Math.round(cy - dh / 2);
    if (PA && typeof PA.bakeSprite === 'function') {
      if (!bakedIntroLemon) {
        bakedIntroLemon = PA.bakeSprite('intro-mascot-lemon', rows, pal, {
          cellPx: 1,
          outlineKey: 'K',
          selectiveOutlineColor: '#FFD426'
        });
      }
      PA.drawBakedSprite(ctx, bakedIntroLemon, ox, oy, dw, dh, { contactShadow: true });
      return;
    }
    for (var r = 0; r < rows.length; r++) {
      for (var c = 0; c < 12; c++) {
        var ch = rows[r][c];
        if (ch === '.' || !pal[ch]) continue;
        ctx.fillStyle = pal[ch];
        ctx.fillRect(ox + c * s, oy + r * s, s, s);
      }
    }
  }

  function drawArcadeCube(ctx, cx, cy, size, openProgress) {
    var half = Math.round(size / 2);
    var lift = Math.round(openProgress * 26);
    ctx.fillStyle = 'rgba(0, 240, 255, ' + (0.14 + openProgress * 0.18).toFixed(2) + ')';
    ctx.fillRect(cx - half - 8, cy - half - 8 - lift, size + 16, size + 16 + lift);

    ctx.fillStyle = '#090A14';
    ctx.fillRect(cx - half - 3, cy - 4, size + 6, half + 8);
    ctx.fillStyle = '#242A54';
    ctx.fillRect(cx - half, cy - 1, size, half + 2);
    ctx.fillStyle = '#00F0FF';
    ctx.fillRect(cx - half + 4, cy + 4, size - 8, 3);
    ctx.fillStyle = '#FFE600';
    ctx.fillRect(cx - 10, cy + 12, 20, 12);
    ctx.fillStyle = '#090A14';
    ctx.fillRect(cx - 4, cy + 15, 8, 6);

    if (openProgress > 0.05) {
      var bw = Math.round(20 + openProgress * 64);
      ctx.fillStyle = 'rgba(255, 230, 0, 0.26)';
      ctx.fillRect(cx - Math.floor(bw / 2), 68, bw, cy - 68);
      ctx.fillStyle = 'rgba(0, 240, 255, 0.35)';
      ctx.fillRect(cx - Math.floor(bw / 4), 84, Math.floor(bw / 2), cy - 84);
    }

    var lidY = cy - half - lift;
    ctx.fillStyle = '#090A14';
    ctx.fillRect(cx - half - 4, lidY - 3, size + 8, half + 4);
    ctx.fillStyle = '#38417A';
    ctx.fillRect(cx - half - 1, lidY, size + 2, half - 2);
    ctx.fillStyle = '#FFE600';
    ctx.fillRect(cx - half + 2, lidY + 2, size - 4, 4);
  }

  function renderIntroFrame(ts) {
    if (!introState.running) return;
    if (!introState.startTs) introState.startTs = ts;
    var prevElapsed = introState.elapsed;
    var t = (ts - introState.startTs) / 1000;
    var dt = Math.min(0.05, Math.max(0.001, t - prevElapsed));
    introState.elapsed = t;

    if (prevElapsed < 0.55 && t >= 0.55) {
      spawnIntroBurst(180, 236, '#FFE600', 18);
    }
    if (prevElapsed < 1.95 && t >= 1.95) {
      spawnIntroBurst(180, 270, '#00F0FF', 24);
      spawnIntroBurst(180, 250, '#FFE600', 18);
    }

    var cv = document.getElementById('introCanvas');
    if (!cv || !cv.parentElement) return;
    var rect = cv.parentElement.getBoundingClientRect();
    var cssW = Math.max(100, Math.floor(rect.width));
    var cssH = Math.max(100, Math.floor(rect.height));
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (cv.width !== Math.floor(cssW * dpr) || cv.height !== Math.floor(cssH * dpr)) {
      cv.width = Math.floor(cssW * dpr);
      cv.height = Math.floor(cssH * dpr);
    }

    var ctx = cv.getContext('2d');
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#080914';
    ctx.fillRect(0, 0, cssW, cssH);

    var scale = Math.min(cssW / INTRO_W, cssH / INTRO_H);
    var ox = (cssW - INTRO_W * scale) / 2;
    var oy = (cssH - INTRO_H * scale) / 2;
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#0B0D1E';
    ctx.fillRect(0, 0, INTRO_W, INTRO_H);
    ctx.fillStyle = '#121530';
    ctx.fillRect(0, 120, INTRO_W, 220);
    ctx.fillStyle = '#1A1840';
    ctx.fillRect(0, 340, INTRO_W, 180);
    ctx.fillStyle = '#241B4B';
    ctx.fillRect(0, 440, INTRO_W, 110);

    for (var s = 0; s < introState.stars.length; s++) {
      var st = introState.stars[s];
      var blink = Math.sin(t * 4 + st.phase) > -0.3;
      if (!blink) continue;
      var sy = 36 + ((st.y + t * st.speed) % 360);
      ctx.fillStyle = st.col;
      ctx.fillRect(Math.round(st.x), Math.round(sy), st.size, st.size);
    }

    ctx.save();
    var sweep1 = Math.sin(t * 1.3) * 85;
    var sweep2 = Math.cos(t * 1.05) * 90;
    ctx.fillStyle = 'rgba(0, 240, 255, 0.06)';
    for (var sl = 0; sl < 12; sl++) {
      var segY = 60 + sl * 38;
      var segW = 22 + sl * 7;
      ctx.fillRect(Math.round(110 + sweep1 * (1 - sl / 14) - segW / 2), segY, segW, 38);
    }
    ctx.fillStyle = 'rgba(255, 51, 102, 0.06)';
    for (var sr = 0; sr < 12; sr++) {
      var segY2 = 60 + sr * 38;
      var segW2 = 22 + sr * 7;
      ctx.fillRect(Math.round(250 + sweep2 * (1 - sr / 14) - segW2 / 2), segY2, segW2, 38);
    }
    ctx.restore();

    var horizonY = 548;
    for (var b = 0; b < introState.buildings.length; b++) {
      var bd = introState.buildings[b];
      var by = horizonY - bd.h;
      ctx.fillStyle = '#0D1024';
      ctx.fillRect(bd.x, by, bd.w, bd.h);
      ctx.fillStyle = bd.hue;
      ctx.fillRect(bd.x + 2, by, bd.w - 4, 2);
      for (var wy = by + 8; wy < horizonY - 12; wy += 10) {
        for (var wx = bd.x + 5; wx < bd.x + bd.w - 7; wx += 8) {
          if (((wx + wy + b) % 5) === 0) continue;
          ctx.fillStyle = ((wx + wy) % 3 === 0) ? bd.hue : '#2C3566';
          ctx.fillRect(wx, wy, 4, 5);
        }
      }
    }

    ctx.fillStyle = '#090A16';
    ctx.fillRect(0, horizonY, INTRO_W, INTRO_H - horizonY);
    ctx.fillStyle = '#00F0FF';
    ctx.fillRect(0, horizonY, INTRO_W, 2);
    var gridScroll = Math.floor((t * 28) % 14);
    ctx.fillStyle = 'rgba(179, 102, 255, 0.25)';
    for (var gy = horizonY + 6 + gridScroll; gy < 606; gy += 14) {
      ctx.fillRect(0, gy, INTRO_W, 2);
    }
    for (var gx = -2; gx <= 10; gx++) {
      var topX = 180 + (gx - 4) * 26;
      ctx.fillRect(topX, horizonY + 2, 2, 56);
    }

    var drawText = (window.LemonBox && window.LemonBox.drawPixelText)
      ? window.LemonBox.drawPixelText
      : function (c, txt, x, y, sz, col) {
          c.fillStyle = col;
          c.font = '900 ' + sz + 'px monospace';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(txt, x, y);
        };
    var drawBox = window.LemonBox && window.LemonBox.drawPixelBox;
    var drawAvatar = window.LemonBox && window.LemonBox.drawAvatar;

    if (t < 1.65) {
      var dropP = Math.min(1, t / 0.55);
      var easeY = 1 - Math.pow(1 - dropP, 3);
      var lemonY = Math.round(70 + easeY * 165);

      ctx.fillStyle = 'rgba(0, 240, 255, 0.16)';
      ctx.fillRect(136, 36, 88, 260);

      if (drawBox) {
        drawBox(ctx, 126, lemonY - 54, 108, 108, '#1B1E38', '#FFE600', '#090A14');
      }
      drawBigPixelLemon(ctx, 180, lemonY, 7);

      if (t > 0.35) {
        drawText(ctx, 'LEMON INTERACTIVE', 180, 326, 17, '#00F0FF', 'center', '#090A14');
      }
      if (t > 0.8) {
        drawText(ctx, '32-BIT ARCADE STUDIO SUNAR', 180, 354, 11, '#FFE600', 'center', '#090A14');
      }
    } else if (t < 3.4) {
      var a2 = (t - 1.65) / 1.75;
      var openP = Math.max(0, Math.min(1, (t - 1.9) / 0.85));
      var shakeX = (t < 1.95) ? Math.round(Math.sin(t * 75) * 4) : 0;

      drawArcadeCube(ctx, 180 + shakeX, 292, 86, openP);

      if (drawAvatar && openP > 0.08) {
        for (var h = 0; h < 8; h++) {
          var ang = -Math.PI + (Math.PI * (h + 0.5)) / 8;
          var rad = 18 + openP * 116;
          var hx = Math.round(180 + Math.cos(ang) * rad - 16);
          var hy = Math.round(256 + Math.sin(ang) * (rad * 0.72) - 16);
          ctx.fillStyle = '#090A14';
          ctx.fillRect(hx - 2, hy - 2, 36, 36);
          drawAvatar(ctx, h, hx, hy, 32);
        }
      }

      if (a2 > 0.32) {
        drawText(ctx, 'SOCIAL BOX', 180, 108, 34, '#FFE600', 'center', '#090A14');
        drawText(ctx, '50 MİNİ OYUN • 16 KARAKTER', 180, 144, 11, '#00FF9D', 'center', '#090A14');
      }
    } else {
      var bob = Math.round(Math.sin(t * 3.6) * 4);

      if (drawBox) {
        drawBox(ctx, 88, 54, 184, 24, '#142238', '#00F0FF', '#090A14');
      }
      drawText(ctx, 'LEMON INTERACTIVE', 180, 66, 11, '#00F0FF', 'center', '#090A14');

      drawBigPixelLemon(ctx, 180, 126 + bob, 5);
      drawText(ctx, 'SOCIAL', 180, 194, 44, '#FFE600', 'center', '#090A14');
      drawText(ctx, 'BOX', 180, 240, 44, '#F4F6FF', 'center', '#090A14');
      drawText(ctx, '50 PİKSEL PARTİ OYUNU • BOT & ONLİNE', 180, 278, 10, '#00FF9D', 'center', '#090A14');

      var baseIdx = Math.floor(t / 2.2) % GAME_GUIDES.length;
      for (var mc = 0; mc < 4; mc++) {
        var gIdx = (baseIdx + mc * 7) % GAME_GUIDES.length;
        var gMeta = GAME_GUIDES[gIdx];
        var cardX = 18 + mc * 83;
        var cardY = 306 + ((mc % 2 === 0) ? Math.round(Math.sin(t * 3 + mc) * 2) : -Math.round(Math.sin(t * 3 + mc) * 2));
        ctx.fillStyle = '#121024';
        ctx.fillRect(cardX - 2, cardY - 2, 78, 42);
        ctx.fillStyle = gMeta.accent;
        ctx.fillRect(cardX - 1, cardY - 1, 76, 40);
        if (window.LemonCovers && typeof window.LemonCovers.renderCover === 'function') {
          window.LemonCovers.renderCover(ctx, gMeta.number, cardX + 1, cardY + 1, 72, 36);
        } else {
          drawCoverArtByNumber(ctx, gMeta.number, cardX + 1, cardY + 1, 72, 36);
        }
      }

      if (drawAvatar) {
        var totalAvs = (window.LemonBox && window.LemonBox.avatars) ? window.LemonBox.avatars.length : 8;
        var avShift = Math.floor(t / 2.6) % 2;
        var PA3 = window.PixelArt;
        for (var pIdx = 0; pIdx < 8; pIdx++) {
          var hop = Math.round(Math.abs(Math.sin(t * 5.2 + pIdx * 0.75)) * 10);
          var ax = 16 + pIdx * 42;
          var ay = Math.round(506 - hop);
          if (PA3 && typeof PA3.drawContactShadow === 'function') {
            PA3.drawContactShadow(ctx, ax + 16, 540, Math.max(8, 14 - Math.round(hop * 0.4)), 4);
          } else {
            ctx.fillStyle = '#16112E';
            ctx.fillRect(ax + 4, 538, 24, 4);
          }
          ctx.fillStyle = '#1B1936';
          ctx.fillRect(ax - 2, ay - 2, 36, 36);
          drawAvatar(ctx, (pIdx + avShift * 8) % totalAvs, ax, ay, 32, { contactShadow: false });
        }
      }

      if (Math.sin(t * 6.5) > -0.35) {
        drawText(ctx, '★ EKRANA DOKUN VEYA BAŞLA ★', 180, 404, 11, '#FFE600', 'center', '#090A14');
      }
    }

    for (var sp = introState.sparks.length - 1; sp >= 0; sp--) {
      var pt = introState.sparks[sp];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 150 * dt;
      pt.life -= dt;
      if (pt.life <= 0) {
        introState.sparks.splice(sp, 1);
        continue;
      }
      ctx.fillStyle = pt.col;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }

    ctx.fillStyle = '#05060D';
    ctx.fillRect(0, 0, INTRO_W, 32);
    ctx.fillRect(0, INTRO_H - 32, INTRO_W, 32);
    ctx.fillStyle = '#2B3366';
    ctx.fillRect(0, 32, INTRO_W, 2);
    ctx.fillRect(0, INTRO_H - 34, INTRO_W, 2);

    ctx.restore();
    introState.rafId = requestAnimationFrame(renderIntroFrame);
  }

  function startIntro() {
    initIntroSceneData();
    stopIntro();
    introState.running = true;
    introState.startTs = 0;
    introState.elapsed = 0;
    introState.sparks = [];
    if (window.LemonBox && typeof window.LemonBox.showScreen === 'function') {
      window.LemonBox.showScreen('introScreen');
    } else {
      document.querySelectorAll('.screen').forEach(function (el) {
        el.classList.toggle('active', el.id === 'introScreen');
      });
    }
    introState.rafId = requestAnimationFrame(renderIntroFrame);
  }

  function stopIntro() {
    introState.running = false;
    if (introState.rafId) {
      cancelAnimationFrame(introState.rafId);
      introState.rafId = 0;
    }
  }

  function exitIntroToMenu() {
    if (!introState.running) {
      var scr = document.getElementById('introScreen');
      if (!scr || !scr.classList.contains('active')) return;
    }
    stopIntro();
    if (window.LemonBox && typeof window.LemonBox.enterMainMenuFromIntro === 'function') {
      window.LemonBox.enterMainMenuFromIntro();
    } else {
      document.querySelectorAll('.screen').forEach(function (el) {
        el.classList.toggle('active', el.id === 'menuScreen');
      });
    }
  }

  // ============================================================================
  // INTERACTIVE 20-GAME GAMEPLAY GUIDE CONTROLLER (#roadmapModal)
  // ============================================================================
  var guideState = {
    activeGenre: 'TÜMÜ',
    selectedId: 'limon-sinyali'
  };

  var GENRE_FILTERS = ['TÜMÜ', 'Blöf', 'Strateji', 'Fizik', 'Parti', 'Refleks', 'Zamanlama', 'Hız', 'Tahmin', 'Hafıza'];

  function getFilteredGuides() {
    if (guideState.activeGenre === 'TÜMÜ') return GAME_GUIDES;
    return GAME_GUIDES.filter(function (g) { return g.genre === guideState.activeGenre; });
  }

  function renderGuideModal() {
    var filtersEl = document.getElementById('guideFilters');
    var coverCv = document.getElementById('guideCoverCanvas');
    var titleEl = document.getElementById('guideTitle');
    var metaEl = document.getElementById('guideMeta');
    var goalEl = document.getElementById('guideGoal');
    var ctrlEl = document.getElementById('guideControls');
    var scoreEl = document.getElementById('guideScoring');
    var listEl = document.getElementById('roadmapList');

    var list = getFilteredGuides();
    if (!list.length) list = GAME_GUIDES;
    var current = list.find(function (g) { return g.id === guideState.selectedId; });
    if (!current) {
      current = list[0];
      guideState.selectedId = current.id;
    }

    if (filtersEl) {
      filtersEl.innerHTML = '';
      GENRE_FILTERS.forEach(function (gf) {
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'guide-chip' + (guideState.activeGenre === gf ? ' active' : '');
        chip.textContent = gf === 'TÜMÜ' ? ('TÜMÜ (' + GAME_GUIDES.length + ')') : gf;
        chip.addEventListener('click', function () {
          if (window.LemonBox && window.LemonBox.playTap) window.LemonBox.playTap();
          guideState.activeGenre = gf;
          var nextList = getFilteredGuides();
          if (nextList.length && !nextList.some(function (x) { return x.id === guideState.selectedId; })) {
            guideState.selectedId = nextList[0].id;
          }
          renderGuideModal();
        });
        filtersEl.appendChild(chip);
      });
    }

    if (coverCv) {
      renderHeroCover(coverCv, current);
    }
    if (titleEl) {
      titleEl.textContent = '#' + current.number + ' • ' + current.title;
      titleEl.style.color = current.accent || '#FFE600';
    }
    if (metaEl) {
      metaEl.textContent = current.genre.toUpperCase() + ' • ' + (current.turnBased ? ('TUR ESASLI • ' + (current.totalRounds || 4) + ' TUR') : (current.duration + ' SN'));
    }
    if (goalEl) goalEl.textContent = current.goal;
    if (ctrlEl) ctrlEl.textContent = current.controls;
    if (scoreEl) scoreEl.textContent = current.scoring + ' 💡 ' + current.tip;

    if (listEl) {
      listEl.innerHTML = '';
      list.forEach(function (g) {
        var item = document.createElement('button');
        item.type = 'button';
        item.className = 'guide-list-item' + (g.id === current.id ? ' selected' : '');

        var thumb = document.createElement('canvas');
        thumb.width = 160;
        thumb.height = 72;
        thumb.className = 'guide-thumb-canvas';
        renderTileCover(thumb, g);

        var info = document.createElement('div');
        info.className = 'guide-list-info';
        info.innerHTML =
          '<span class="guide-list-title">#' + g.number + ' ' + g.title + '</span>' +
          '<span class="guide-list-sub">' + g.genre + ' • ' + (g.turnBased ? ((g.totalRounds || 4) + ' tur') : (g.duration + ' sn')) + '</span>';

        item.appendChild(thumb);
        item.appendChild(info);
        item.addEventListener('click', function () {
          if (window.LemonBox && window.LemonBox.playTap) window.LemonBox.playTap();
          guideState.selectedId = g.id;
          renderGuideModal();
        });
        listEl.appendChild(item);
      });
    }
  }

  function stepGuide(dir) {
    var list = getFilteredGuides();
    if (!list.length) return;
    var idx = list.findIndex(function (g) { return g.id === guideState.selectedId; });
    if (idx < 0) idx = 0;
    var nextIdx = (idx + dir + list.length) % list.length;
    guideState.selectedId = list[nextIdx].id;
    if (window.LemonBox && window.LemonBox.playTap) window.LemonBox.playTap();
    renderGuideModal();
  }

  function openGuide(gameId) {
    var modal = document.getElementById('roadmapModal');
    if (!modal) return;
    guideState.activeGenre = 'TÜMÜ';
    if (gameId && GUIDE_BY_ID[gameId]) {
      guideState.selectedId = gameId;
    }
    renderGuideModal();
    modal.classList.add('open');
  }

  function closeGuide() {
    var modal = document.getElementById('roadmapModal');
    if (modal) modal.classList.remove('open');
  }

  function bindShowcaseDom() {
    var btnSkip = document.getElementById('btnSkipIntro');
    var btnEnter = document.getElementById('btnEnterMenu');
    var btnReplay = document.getElementById('btnReplayIntro');
    var introCv = document.getElementById('introCanvas');
    var btnLobbyGuide = document.getElementById('btnLobbyGuide');
    var btnPrev = document.getElementById('btnGuidePrev');
    var btnNext = document.getElementById('btnGuideNext');
    var btnSelect = document.getElementById('btnGuideSelect');

    if (btnSkip) btnSkip.addEventListener('click', exitIntroToMenu);
    if (btnEnter) btnEnter.addEventListener('click', exitIntroToMenu);
    if (introCv) {
      introCv.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        exitIntroToMenu();
      });
    }
    if (btnReplay) {
      btnReplay.addEventListener('click', function () {
        if (window.LemonBox && window.LemonBox.playTap) window.LemonBox.playTap();
        startIntro();
      });
    }
    if (btnLobbyGuide) {
      btnLobbyGuide.addEventListener('click', function () {
        if (window.LemonBox && window.LemonBox.playTap) window.LemonBox.playTap();
        var selId = (window.LemonBox && window.LemonBox.getSelectedGameId)
          ? window.LemonBox.getSelectedGameId()
          : guideState.selectedId;
        openGuide(selId);
      });
    }
    if (btnPrev) btnPrev.addEventListener('click', function () { stepGuide(-1); });
    if (btnNext) btnNext.addEventListener('click', function () { stepGuide(1); });
    if (btnSelect) {
      btnSelect.addEventListener('click', function () {
        var chosen = guideState.selectedId;
        closeGuide();
        if (window.LemonBox && typeof window.LemonBox.selectGameFromGuide === 'function') {
          window.LemonBox.selectGameFromGuide(chosen);
        }
      });
    }

    window.addEventListener('keydown', function (e) {
      var introScr = document.getElementById('introScreen');
      if (introScr && introScr.classList.contains('active')) {
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
          e.preventDefault();
          exitIntroToMenu();
        }
        return;
      }
      var modal = document.getElementById('roadmapModal');
      if (modal && modal.classList.contains('open')) {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          stepGuide(-1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          stepGuide(1);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          closeGuide();
        }
      }
    });

    // Re-render lobby tiles now that LemonShowcase is loaded
    if (window.LemonBox && typeof window.LemonBox.refreshGameCovers === 'function') {
      window.LemonBox.refreshGameCovers();
    }

    var introEl = document.getElementById('introScreen');
    if (introEl && introEl.classList.contains('active')) {
      startIntro();
    }
  }

  window.LemonShowcase = {
    guides: GAME_GUIDES,
    getGuide: resolveGameMeta,
    drawCoverArtByNumber: drawCoverArtByNumber,
    renderTileCover: renderTileCover,
    renderHeroCover: renderHeroCover,
    startIntro: startIntro,
    stopIntro: stopIntro,
    exitIntroToMenu: exitIntroToMenu,
    openGuide: openGuide,
    closeGuide: closeGuide
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindShowcaseDom);
  } else {
    bindShowcaseDom();
  }
})();

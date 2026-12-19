# TreeWay Teknik Doküman v1.1

> Herkes aynı kökten başlar, herkes kendi dalında büyür.

TreeWay bir web uygulaması: telefonda ve bilgisayarda tarayıcıdan açılır, kurulum istemez. Temel: **TreeWay - Son Plan v3.3**. Bu doküman onun üstüne tasarımı, profil, rozet ve istatistiği, kesin modül sözleşmelerini ve 5 ajanın iş bölümünü ekler. Teknik konuda çelişki olursa bu doküman geçerlidir. v1.0: 19 Aralık 2026, 15:30. v1.1: aynı gün, 15:50.

> Not: Bu dosya `docs/TreeWay-Teknik-Dokuman1.1.pdf` dosyasından Markdown'a çevrilmiştir. PDF'teki görseller burada *(Görsel: ...)* satırıyla belirtilir; görsellerin kendisi için PDF'e bakın.

## v1.0'a göre değişenler

| Ne | Neden |
|---|---|
| Motor Odası role bağlı. `student` göremez ve 403 alır. `jury`, `stage`, `demo_copy`, `admin` görür | İzlerde yanılgı etiketi ve plan gerekçesi var. Öğrenciye söylenmez, yol sessizce değişir |
| Yeni hesap rolü: `admin` | Takım, sunumda iki öğrencinin izini izleyebilsin |
| Ağaç sayfasının üst çubuğunda Motor Odası düğmesi, yan panel ve çekmece | Jüri ajanın kararlarını ağaçtan çıkmadan görsün |
| Tailwind CSS, shadcn/ui ve Framer Motion | Tasarım kalitesi artsın, iki ajan aynı görünümü üretsin |
| Tema betiği ayrı dosya: `public/theme.js`. CSP'de stil izni açıldı | Eski CSP, sayfaya gömülü betiği ve shadcn'in eklediği stilleri engellerdi |
| Maskot: Fidan, 5 poz | İpucu, geri bildirim ve bekleme daha sıcak olsun |
| Kavram puanı öğrenciye gitmez. Yerine 0-3 yaprak ve durum yazısı | 35 gibi bir puan karne hissi verir |
| `score_changes` yerine `concept_changes`, `score` yerine `leaf_level` | Puan yalnız sunucuda ve Motor Odası'nda kalsın |
| Seri yalnız İlerleme sayfasında. Üst çubukta yalnız XP | Seri 1 günken öne çıkmasın |
| `--primary-strong`, `--success-strong`, `--danger-strong` renkleri | Beyaz yazı en az 4,5:1 kontrast ister. Eski yeşil 3,2, karanlık temadaki mor 3,5 idi. Karanlıkta düğme kenarı da bir ton koyulaştı |
| Klavye kısayolları | Sunumda ve bilgisayarda hızlı kullanım |
| Ses tonu tablosu, bütün metinler `src/copy/tr.ts` içinde | Tek dil, tek yerden düzeltme |
| Yasak söz testi | Etiket adı ya da "yanılgı" sözü öğrenciye sızmasın |
| numpy kuralı `catalog.py` içinde | Runner'da numpy yokken numpy isteyen kavram seçilmesin |
| "Neden bu level?" fikri öğrenciden kaldırıldı (bölüm 18) | Plan gerekçesini öğrenciye açıyordu |
| Arayüz Talha-Claude'da, API Özgür-Claude'da. | Takım kararı. Eski `docs/ajanlar/` klasörü yok |
| Görevler tek dosyada: `GOREVLER.md` | Takım kararı |
| Güvenlik bölümü genişledi, commit denetimi eklendi | |

**Dondurulmuş imzalar:** Bölüm 10'daki fonksiyon imzalarının hiçbiri değişmedi. Değişen yalnız `contracts/schemas.py` alanları. Etkilenenler: Özgür-Claude, Talha-Claude, Öztürk-Codex, Talha-Codex. Tam liste bölüm 20'de.

## 1. Bir sayfada kararlar

| Konu | Karar |
|---|---|
| Çalışma sayfası | Kökten yukarı büyüyen ağaç. Geçmiş level'lar görünür, gelecek level'lar çizilmez |
| Tema | "Kış ormanı": mor ana renk, çam yeşili, altın yıldız |
| Karanlık ve aydınlık | Üç seçenek: Telefon, Açık, Karanlık. Varsayılan: telefonun ayarı |
| Yılbaşı | Tepede yıldız, birkaç sabit kar tanesi, altta kar. Profilden kapanır |
| Oyunlaştırma | XP, 12 rozet, ağacın büyümesi, yapraklar, kısa level sonu kutlaması |
| Maskot | Fidan: ipucunda, geri bildirimde ve beklemede görünür. Ağaç sayfasında yok |
| Motor Odası | Jüri ve ekip görür, öğrenci görmez |
| İstatistik | Level, soru, doğru, süre, XP, seri, kavram başına yaprak. Puan gösterilmez |
| Giriş | Kullanıcı adı ve şifre, "Jüri olarak gir", iki demo düğmesi |
| İş bölümü | 5 ajan, 5 dal, her dosyanın tek sahibi. Görevler `GOREVLER.md` içinde |
| Güvenlik | Bölüm 12. Her maddenin sahibi ve testi var |
| Birleştiren | Özgür (reponun sahibi) |

### v3.3'e göre değişenler

| Ne | Neden |
|---|---|
| `GET /api/me/profile` ve `PATCH /api/me` eklendi | Profil, rozet ve istatistik |
| Rozetler için tablo yok, denemelerden hesaplanır | Demo hesabı kopyalanınca rozetler kendiliğinden doğru olur |
| XP'nin tek kaynağı `attempts`. `users.xp` sütunu yok | İki yerde tutulan sayı birbirinden kopar |
| `attempts.response_json` eklendi, `(user_id, step_id)` benzersiz | Aynı istek ikinci kez gelince ilk yanıt aynen döner |
| `agent_traces.step_id` eklendi | Hangi iz hangi adım bitince açılacak bilinsin |
| `levels.side` ve `levels.note` eklendi | Ağaçta dalın yönü ve kısa açıklaması |
| Sahne hazırlığına bir adım eklendi (bölüm 13) | Eski hâliyle sahne kurallara göre oluşmuyordu |

## 2. Çalışma sayfası: neden ağaç?

Üç seçenek çizildi ve bir Astra ajanına görüntü olarak gösterildi.

*(Görsel: Soldan sağa: A sırayla inen yol, B adım adım açılan kart, C büyüyen ağaç)*

| Ölçüt | A: Sırayla inen | B: Adım adım açılan | C: Büyüyen ağaç |
|---|---|---|---|
| Güzellik | İyi | Sade | Çok iyi |
| Ürün fikrine uyum | Zayıf | İyi | Çok iyi |
| Telefonda kullanım | İyi | Çok iyi | İyi |
| Yan yana sunum | Zayıf | Orta | Çok iyi |
| Yapım kolaylığı | Kolay | Çok kolay | Orta |

**Karar: C.** İkisinin iyi yanını alır: Duolingo gibi bir yol vardır, ama dallar adım adım açılır.

A'yı elememizin asıl nedeni dürüstlük. Duolingo'nun yolu baştan bellidir. Bizde sonraki level henüz yoktur, son cevaba göre tasarlanır. Kilitli 5 durak çizersek jüri "yol zaten hazırmış" der.

## 3. Ağacın kuralları

*(Görsel: Ayşe ve Mehmet aynı gövdeden ayrılıyor; sağda karanlık tema. Üst çubuğun sağındaki simge Motor Odası düğmesi)*

### 3.1 Düğümler

| Düğüm | Görünüm | Dokununca |
|---|---|---|
| Biten level | 56 px, yeşil, tik | Özet: doğru sayısı, XP, tarih (vakit kalırsa) |
| Aktif level | 76 px, mor, oynat simgesi, yanında "Başla" | Level açılır. Satırın tamamı dokunulur |
| Hazırlanan level | Aktif düğüm, oynat yerine dönen halka, "Dalın hazırlanıyor" | Dokunulmaz |
| Sonraki dal | 40 px, kesikli çember | "Sonraki dal cevaplarınla şekillenecek" |
| Hedef | Tepede altın yıldız | Kavram listesi (İlerleme sayfası) |

Biten her düğüm yeşildir. Yanlış yapılan level kırmızı gösterilmez.

### 3.2 Yerleşim

- Kök altta, en yeni level üstte. DOM sırası yeniden eskiye gider, sayfa kaydırmadan aktif level'ı gösterir.
- Her satır 90 px. Düğüm yatayda %32 (sol), %50 (orta) ya da %68 (sağ) konumundadır.
- Gövde, düğümleri birleştiren tek bir SVG eğrisidir. Ağaç kütüphanesi gerekmez.
- Son 4 biten level açık görünür. Eskiler "Önceki 6 level" satırında toplanır, dokununca açılır.
- Ağaç en çok 480 px genişler ve ortalanır.
- 1024 px ve üstü: Solda menü, ortada ağaç, sağda ilerleme ve son rozetler. Altında tek sütun ve alt menü. Sahnedeki yan yana iki pencere tek sütunda kalır.
- Üst çubuk: Simge, ad, XP. Seri yok. Yetkili rollerde bir de Motor Odası simge düğmesi.

### 3.3 Dal hangi yöne gider?

Yönü sunucu belirler (`side`). Arayüz yalnız çizer.

| İlk adımın rolü | Yön | note |
|---|---|---|
| Yeni kavram | Tek sayılı level sol, çift sayılı level sağ | yeni kavram |
| Yanılgı ya da geri adım | Yukarıdakinin tersi | yeni örneklerle |
| Tekrar | Orta | tekrar |

Aynı level'da biri yeni kavrama, öbürü pekiştirmeye gidiyorsa dalları her zaman ters yöne ayrılır. Sol ya da sağ tek başına "kötü" anlamına gelmez, çünkü yön her level'da değişir.

### 3.4 Motor Odası düğmesi

- Yalnız `can_view_trace` true ise çizilir. `student` için sayfada hiç bulunmaz, gizlenmiş de olmaz.
- Bilgisayarda sağdan açılıp kapanan yan panel, telefonda alttan çekmece. Ağaç arkada kalır.
- `/motor` tam sayfası da durur. Yetkisi olmayan `/` sayfasına döner. Asıl koruma sunucudaki 403'tür.
- Cevaplanmamış adımın hassas izi her rolde gizlidir: "Soru cevaplanınca görünür".

## 4. Görsel dil

### 4.1 Renkler

| Değişken | Açık | Karanlık | Kullanım |
|---|---|---|---|
| `--bg` | `#F8F8FC` | `#14132A` | Sayfa zemini |
| `--surface` | `#FFFFFF` | `#1F1D3D` | Kart, çubuk |
| `--surface-2` | `#EFEDFB` | `#2A2750` | Boş çubuk, kapalı rozet |
| `--text` | `#24233B` | `#F1EFFF` | Yazı |
| `--muted` | `#6A6885` | `#C5C5DE` | İkincil yazı |
| `--line` | `#DFDCF0` | `#34315E` | Kenarlık |
| `--primary` | `#7257FF` | `#8B74FF` | Simge, seçili çerçeve, odak halkası |
| `--primary-strong` | `#7257FF` | `#7159F2` | Beyaz yazılı düğme, aktif level |
| `--primary-dark` | `#553BDB` | `#553BDB` | Düğmenin alt kenarı |
| `--success` | `#2FA36B` | `#3DBB7E` | Çubuk, çerçeve, yaprak, simge |
| `--success-strong` | `#1F7F51` | `#1F7F51` | Beyaz yazılı ya da beyaz tikli yeşil zemin, biten level |
| `--error` | `#D94A5E` | `#FF7C8F` | Yanlış şıkkın çerçevesi |
| `--danger-strong` | `#C73A4F` | `#C73A4F` | Beyaz yazılı kırmızı düğme |
| `--gold` | `#FFB938` | `#FFB938` | Yıldız, XP simgesi (yazı için kullanılmaz) |
| `--trunk` | `#B9A58F` | `#A48C7E` | Gövde |

**Kontrast kuralı:** Beyaz yazı yalnız `-strong` ile biten üç renge konur. Ölçülen değerler: mor 4,64 (açık) ve 4,76 (karanlık), yeşil 4,98, kırmızı 5,06. `--success`, `--error` ve `--gold` üstüne beyaz yazı konmaz, bu üç renk yazı rengi de olmaz. "Doğru" ve "Yanlış" bilgisi simge ve çerçeveyle verilir, yazı `--text` kalır.

### 4.2 Yazı, biçim ve Tailwind

- Yazı tipi: Nunito (`@fontsource-variable/nunito`, dışarıdan CDN yok). Kod: `ui-monospace, Consolas`.
- Boyutlar: başlık 24, bölüm 18, gövde 16, ikincil 14. 14'ten küçük yazı yok.
- Düğme tek bileşendir (`components/ui/button.tsx`): 48 px yükseklik, 16 px köşe, altta 4 px koyu kenar. Basınca 4 px iner.

| Varyant | Zemin | Yazı | Nerede |
|---|---|---|---|
| primary | `--primary-strong` | beyaz | Cevapla, Devam, Başla |
| success | `--success-strong` | beyaz | Doğru cevaptan sonra Devam |
| danger | `--danger-strong` | beyaz | Çıkış onayı |
| secondary | `--surface`, `--line` çerçeve | `--text` | İpucu, Bilmiyorum, Demo |
| ghost | yok | `--muted` | Kapat, Motor Odası simgesi |

Tailwind v4. Renkler CSS değişkeni olarak kalır; `tailwind.config.ts` onları ada bağlar: `bg`, `surface`, `surface-2`, `text`, `muted`, `line`, `primary`, `primary-strong`, `primary-dark`, `success`, `success-strong`, `error`, `danger-strong`, `gold`, `trunk`. v4 bu dosyayı kendiliğinden okumaz, CSS'te çağrılır:

```css
@import "tailwindcss";
@config "../../tailwind.config.ts";
@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *));
```

- shadcn/ui bileşenleri `src/components/ui/` içine alınır ve bizim renklerle biçimlenir: Button, Card, Dialog, Sheet, Progress, Tabs, Switch, Sonner. Sayfa içinde sabit renk kodu (`#7257FF` gibi) yazılmaz.
- Framer Motion (`motion` paketi) yalnız kutlama ve geçişte kullanılır. Uygulama `MotionConfig reducedMotion="user"` ile sarılır.
- Simge: `lucide-react`. Emoji kullanılmaz, cihazdan cihaza değişir.
- Durum yalnız renkle anlatılmaz; simge ve yazı da olur.

### 4.3 Tema seçimi

| Anahtar (`localStorage`) | Değerler | Varsayılan |
|---|---|---|
| `tw_theme` | `system`, `light`, `dark` | `system` |
| `tw_winter` | `on`, `off` | `on` |

`system` iken `prefers-color-scheme` izlenir, telefon değişince uygulama da değişir. `index.html`, React'ten önce `public/theme.js` dosyasını çalıştırır. Betik `<html>` üstüne `data-theme="light"` ya da `"dark"` yazar, böylece açılışta beyaz parlama olmaz. Betik ayrı dosyadır, çünkü güvenlik başlığımız sayfaya gömülü betiği engeller. Oturum ise `sessionStorage` içinde kalır, iki pencere karışmaz.

### 4.4 Yılbaşı süsleri

- **Var:** Tepede yıldız, en çok 20 sabit kar tanesi, sayfanın altında kar, giriş ekranında süslü çam.
- **Yok:** Hareketli kar, müzik, kırmızı-yeşil arayüz. Soru ekranında hiç süs olmaz.
- Kapatınca ağaç ve hedef kalır, kar ve süsler gider.

### 4.5 Kutlama

Level bitince mor düğüm 0,9 saniyede yeşile döner. XP ve varsa yeni rozet yanında sabit görünür. `prefers-reduced-motion` açıksa hareket olmaz, son durum görünür. Sonraki level'ın üretimi kutlamayı beklemez.

### 4.6 Maskot: Fidan

Yuvarlak, yeşil, iki yapraklı, büyük gözlü küçük bir fidan. Tek bileşen: `<Mascot pose size />`, düz inline SVG. Bilinen bir karaktere benzetilmez, emoji kullanılmaz.

*(Görsel: Fidan'ın beş pozu ve isteğe bağlı kış atkısı, açık ve karanlık temada)*

| Yer | Poz |
|---|---|
| Giriş ekranı, süslü çamın yanında küçük | `idle` |
| İpucu balonu | `thinking` |
| Doğru cevap | `happy` |
| Yanlış cevap ve "Bilmiyorum" | `encourage` |
| Level sonu | `happy` |
| "Sorun hazırlanıyor" | `growing` |

- Hiçbir pozda üzgün ya da kızgın değildir.
- Ağaç sayfasında yoktur. Soru ekranında yalnız ipucu ve geri bildirimde çıkar.
- Dış kontur temadan gelir: açıkta `#1C5A3C`, karanlıkta `#C9F3DC`. Yüz çizgileri iki temada da koyu kalır.
- Kış süsleri açıksa giriş ve level sonunda atkı takabilir (isteğe bağlı).
- Vakit yetmezse iki poz kalır: `idle` ve `happy`. O durumda yanlış cevapta `idle` görünür.

## 5. Sayfalar

*(Görsel: Giriş, yanlış cevap sonrası geri bildirim ve level sonu)*

| Yol | Sayfa | Veri | Sahibi |
|---|---|---|---|
| `/giris` | Giriş, jüri ve demo düğmeleri | `POST /auth/login`, `/auth/demo` | Talha-Claude |
| `/basla` | Konu ve level uzunluğu | `POST /courses` | Talha-Claude |
| `/yerlestirme` | 4 kısa soru | `POST /courses/{id}/placement` | Talha-Claude |
| `/` | Ağaç | `GET /courses/{id}/state` | Talha-Claude |
| `/level` | Soru, ipucu, açıklama, sonuç | `POST /steps/{id}/answer`, `/hint` | Talha-Claude |
| `/motor` | Motor Odası, yalnız yetkili rol | `GET /trace` | Talha-Claude |
| `/ilerleme` | İstatistik | `GET /me/profile` | Öztürk-Codex |
| `/rozetler` | Rozetler | `GET /me/profile` | Öztürk-Codex |
| `/profil` | Profil ve görünüm | `GET /me/profile`, `PATCH /me` | Öztürk-Codex |

Bütün uçlar `/api` ile başlar. Alt menü: Öğren, İlerleme, Rozetler, Profil. Soru ekranında alt menü gizlenir.

### Level ekranının adımları

1. Açılış kartı varsa gösterilir (yalnız doğrulanmış yanılgıda).
2. Kod ve en az 3 şık. Öğrenci şık seçer, "Cevapla" açılır. İpucu ve "Bilmiyorum" hep görünür. İpucu Fidan'ın balonunda açılır.
3. Cevap gönderilirken düğme kilitlenir. Aynı `request_id` ile yeniden denenebilir.
4. Doğru şık yeşil çerçeve ve tik alır. Yanlışta seçilen şık kırmızı çerçeve alır. Altta Fidan ve açıklama çıkar.
5. Sonraki adım hazırsa açılır. Değilse "Sorun hazırlanıyor" görünür, 2 saniyede bir sorulur.
6. Son adımdan sonra sonuç ekranı, sonra ağaç.

### Level sonu ekranı

Kazanılan XP, "2 / 2" doğru sayısı, kavram satırları, varsa yeni rozet. Puan yazılmaz. Her kavram için:

| Yaprak | Görünen |
|---|---|
| Arttı | "Dalın büyüdü: Fonksiyonlar" ve 1 → 2 yaprak |
| Aynı kaldı | "Bunu birlikte pekiştireceğiz" |
| Azaldı | Yine "Bunu birlikte pekiştireceğiz". Azalma gösterilmez |
| Zaten 3'tü ve 3 kaldı | "Pekişti" |

### Klavye kısayolları (soru ekranı)

| Tuş | İş |
|---|---|
| `1`-`4` | Şık seçer |
| `Enter` | "Cevapla", cevaptan sonra "Devam" |
| `H` | İpucunu açar |
| `Esc` | "Level'dan çıkmak istiyor musun?" onayını açar |

Odak halkası her zaman görünür. Bir pencere açıkken ya da yazı alanındayken kısayollar çalışmaz. `Enter` odaktaki düğmeyi ikinci kez tetiklemez.

### Ses tonu

Bütün arayüz metinleri tek dosyadadır: `src/copy/tr.ts`.

| Durum | Yazılır | Yazılmaz |
|---|---|---|
| Doğru cevap | "Harika!" | "Doğru cevap verdiniz" |
| Yanlış cevap | "Doğru cevap: [1, 2]" ve açıklama | "Yanlış!", "Hata yaptın", "mutable_default yanılgın var" |
| Bilmiyorum | "Sorun değil, işte cevap:" | "Bilemedin" |
| Sonraki level | "Sıradaki dalın cevaplarına göre hazırlanıyor" | "Zayıf olduğun konu" |
| Seviye | "Burada pekişmen gerekiyor" | "Başlangıç seviyesindesin" |

**Yasak söz testi:** Öğrenci ekranlarında ve öğrenciye giden yanıtlarda "yanılgı", "misconception", "hata yaptın" ve `catalog.py` içindeki 17 etiket adı geçmez. Motor Odası bu testin dışındadır. Canlıda üretilen soru, ipucu ve açıklama da aynı listeyle süzülür: Designer, yasak söz bulursa taslağı düzeltir.

### Her sayfada olması gereken durumlar

- **Yükleniyor:** Boş kart iskeleti.
- **Hata:** Ne olduğu ve "Yeniden dene" düğmesi.
- **Oturum bitti (401):** Giriş sayfasına döner.
- **Boş hesap:** Sayaçlar 0, grafik yerine "İlk level'ından sonra gelişimini burada göreceksin".

## 6. Profil, rozet ve istatistik

*(Görsel: İlerleme, rozetler ve profil)*

### 6.1 İstatistikler

| Sayı | Nasıl hesaplanır |
|---|---|
| Tamamlanan level | Bitmiş `levels` satırı |
| Cevaplanan soru | `attempts` satırı (yerleştirme hariç) |
| Doğru cevap | `correct = true` olanlar, "5 / 6" biçiminde |
| Soru çözme süresi | `duration_ms` toplamı. Bir soru en çok 5 dakika sayılır, açık unutulan sekme şişirmesin |
| Toplam XP | Denemelerin XP toplamı |
| Seri | Bugün ya da dün biten, aralıksız çalışılan gün sayısı (Türkiye saati) |
| Görülen kavram | `learning` ya da `review` olanlar, "6 / 9" |
| Kavram durumu | `leaf_level` ve durum yazısı, sayı yok |

Seri 1 günken öne çıkarılmaz, yalnız İlerleme sayfasındadır. Üst çubukta seri yoktur.

**Yaprak doluluğu.** Sunucu puandan türetir (`contracts/schemas.py`, `leaf_level()`):

| Puan (yalnız sunucuda) | Yaprak | Yazı |
|---|---|---|
| Kavram henüz görülmedi | 0 | Henüz açılmadı |
| 40'ın altı | 1 | Öğreniliyor |
| 40-79 | 2 | Öğreniliyor |
| 80 ve üstü | 3 | Pekişti |

Yazı `status` alanından değil yaprak sayısından seçilir. Yoksa 85 puanda yanlış yapan öğrenci 3 yaprağın yanında "Öğreniliyor" görürdü. Puan yalnız sunucuda ve Motor Odası'nda kalır.

### 6.2 Rozetler

| Rozet | Anahtar | Koşul |
|---|---|---|
| İlk Filiz | `ilk_filiz` | 1 soru cevapla |
| İlk Yaprak | `ilk_yaprak` | 1 level tamamla |
| Dört Adım | `dort_adim` | 4 soru cevapla |
| Kök Saldım | `kok_saldim` | 3 level tamamla |
| Dal Verdim | `dal_verdim` | 4 level tamamla |
| Meraklı | `merakli` | 1 soruda ipucunu aç |
| Yeniden Filiz | `yeniden_filiz` | Önce kaçırdığın bir kavramda doğru cevap ver |
| Kâşif | `kasif` | 3 kavram gör |
| Yeni Ufuk | `yeni_ufuk` | 8 kavram gör |
| Kış Ağacı | `kis_agaci` | 15 Aralık - 7 Ocak arasında 1 level tamamla |
| On Yaprak | `on_yaprak` | 10 level tamamla |
| Ulu Çınar | `ulu_cinar` | 50 soru cevapla |

- Kazanılan rozet geri gitmez, çünkü bütün sayaçlar yalnız artar.
- Yanlış cevap ve ipucu rozet kaybettirmez. Hiçbir rozet "yanılgın vardı" demez.
- Yeni rozet = cevaptan sonraki küme eksi cevaptan önceki küme. Aynı veritabanı işleminde hesaplanır.
- Demo kopyasında eski rozetler yeniden kutlanmaz.

### 6.3 Profil sayfası

Simge (6 hazır simgeden), görünen ad (2-24 karakter), hedef, XP, level ve rozet sayısı, görünüm seçimi, kış süsleri, çıkış. Fotoğraf yüklenmez. "Motor Odası" satırı yalnız `can_view_trace` true ise çizilir.

## 7. Mimari

```
React (Talha-Claude, Öztürk-Codex)
       | HTTP /api, JWT
FastAPI + orchestrator (Özgür-Claude) ---- SQLite
       |      |                   \
       |      |                   stats.py: istatistik, rozet (Öztürk-Codex)
       |   planner, learner_model, evaluator (Öztürk-Codex, saf kod)
       |
Designer ajanı (Öztürk-Claude) ---- LLM
       | araçlar: get_learner_state, check_step
Verifier (Talha-Codex)
       | tek istek, bütün kodlar
Runner container (Talha-Codex, internetsiz)
```

**Kim karar verir?** Ne üretileceğini planlayıcı kuralları seçer. Nasıl üretileceğini Designer ajanı tasarlar. Doğru cevabı kodun gerçek çıktısı belirler. LLM öğrenci modelini değiştiremez.

### 7.1 Yığın

| Katman | Seçim |
|---|---|
| Arayüz | React, TypeScript, Vite, react-router-dom, Tailwind CSS v4, shadcn/ui, lucide-react, Framer Motion (`motion`) |
| Sunucu | Python 3.11, FastAPI, Pydantic v2, SQLModel, tek Uvicorn süreci |
| Veritabanı | SQLite, WAL, busy_timeout 5 sn, Docker volume |
| Kimlik | bcrypt, JWT (12 saat), sessionStorage |
| Runner | `python:3.11-slim`, ayrı container. numpy yalnız vakit kalırsa (`RUNNER_NUMPY=1`) |
| Yayın | Docker Compose, nginx (80), `/api` sunucuya, gerisi arayüze |

**numpy:** Şimdiki 9 kavram ve 17 etiketin hiçbiri numpy istemiyor. İleride istenirse adı `catalog.REQUIRES_NUMPY` içine yazılır. `RUNNER_NUMPY=1` değilken harita onları içermez, planlayıcı da seçemez.

### 7.2 Repo

```
contracts/                                              Özgür-Claude
  schemas.py catalog.py examples/*.json
backend/
  requirements.txt                                      Özgür-Claude
  Dockerfile                                            Talha-Codex
  app/
    main.py auth.py db.py models.py orchestrator.py seed/   Özgür-Claude
    api/{auth,courses,steps,trace,health}.py                Özgür-Claude
    api/me.py planner.py learner_model.py evaluator.py stats.py   Öztürk-Codex
    llm.py agents/ fallback/ placement/                     Öztürk-Claude
    verifier.py runner_client.py                            Talha-Codex
  tests/                    her sahip kendi test_*.py dosyasını yazar
runner/                                                 Talha-Codex
frontend/                                               Talha-Claude
  tailwind.config.ts components.json public/theme.js
  src/components/ui/        shadcn bileşenleri ve 3B düğme
  src/components/           Mascot.tsx, Leaves.tsx, TopBar, BottomNav
  src/copy/tr.ts            bütün arayüz metinleri
  src/styles/tokens.css     renk değişkenleri
  src/features/account/     Öztürk-Codex
docker-compose.yml nginx/ .env.example .gitignore .dockerignore   Talha-Codex
README.md                                               Talha-Claude
GOREVLER.md                 bütün ajanların görevleri
AGENTS.md CLAUDE.md docs/   ortak kurallar ve bu doküman
```

## 8. Veri modeli

| Tablo | Alanlar |
|---|---|
| `users` | id, username (benzersiz), password_hash, display_name, avatar, role (student, jury, stage, demo_copy, admin), created_at |
| `courses` | id, user_id, topic, supported, step_count, status (placement, active), created_at |
| `concepts` | id, course_id, key, name, description, prerequisites JSON, order_index, misconception_tags JSON |
| `placement_items` | id, course_id, concept_key, public JSON, secret JSON, answer_option, correct |
| `mastery` | course_id, concept_key, status, score, interval, next_review_level, fail_streak |
| `misconceptions` | course_id, concept_key, tag, evidence_count, status, targeted_levels |
| `levels` | id, course_id, seq, title, plan JSON, side, note, based_on_attempt_id (boş olabilir), status (active, done), xp_earned, finished_at |
| `steps` | id, level_id, idx, role, concept_key, context, public JSON, secret JSON, status (generating, ready, fallback), generating_since, hint_opened_at |
| `attempts` | id, user_id, step_id, concept_key, answer_option, correct, misconception_tag, hint_used, xp, duration_ms, request_id, response_json, created_at |
| `agent_traces` | id, user_id, level_id, step_id (boş olabilir), kind, text, payload JSON, sensitive, created_at |

Benzersiz alanlar: `(course_id, seq)`, `(level_id, idx)`, `(user_id, step_id)`, `(user_id, request_id)`, `(course_id, concept_key)`.

Kimlikler metindir (`uuid4`). Demo kopyası bütün satırları yeni kimliklerle kopyalar ve aradaki bağları (level, adım, deneme) yeni kimliklere çevirir. Zamanlar UTC saklanır.

## 9. API

| Metot ve yol | İstek | Yanıt |
|---|---|---|
| `POST /api/auth/login` | `LoginRequest` | `SessionResponse` |
| `POST /api/auth/demo` | `DemoRequest` | `SessionResponse`, her çağrıda yeni hesap |
| `POST /api/courses` | `CourseRequest` | `StateResponse` |
| `POST /api/courses/{id}/placement` | `PlacementRequest` | `StateResponse` |
| `GET /api/courses/{id}/state` | yok | `StateResponse` |
| `POST /api/steps/{id}/hint` | yok | `HintResponse` |
| `POST /api/steps/{id}/answer` | `AnswerRequest` | `AnswerResponse` |
| `GET /api/trace?since=0` | yok | `list[TraceItem]`. `student` 403 alır |
| `GET /api/trace?user_id=...` | yok | Yalnız `admin`, başka kullanıcının izi (P1) |
| `GET /api/me/profile` | yok | `ProfileResponse` |
| `PATCH /api/me` | `ProfilePatch` | `ProfileResponse` |
| `GET /api/health` | yok | `{"api":"ok","db":"ok","runner":"ok"}` |

**Hatalar:** `{"detail": "Türkçe açıklama"}`. 401 oturum yok, 403 yetki yok, 404 kayıt yok ya da başkasının, 409 adım zaten cevaplandı ya da hazır değil, 422 geçersiz istek.

**Motor Odası yetkisi:** `student` için yanıt 403 ve `{"detail": "Bu bölüm yalnızca jüri ve ekip içindir."}`. Diğer roller yalnız kendi izini görür. `admin` dışında biri `user_id` gönderirse yine 403 alır. `admin` yetkisi yalnız bu uçta geçerlidir; başkasının kursunu ya da adımını açamaz.

Hesap rolü yanıtlarda `role` adıyla gitmez. Arayüz `can_view_trace` alanına bakar.

Kesin şemalar `contracts/schemas.py` içinde hazır. Her yanıtın örneği `contracts/examples/` klasöründe. Arayüz, sunucu hazır olana kadar bu dosyalarla çalışır.

## 10. Modüller arası imzalar

Bu imzalar dondurulmuştur. İçini sahibi yazar, dışını kimse değiştirmez.

| Çağıran | Fonksiyon | Sahibi |
|---|---|---|
| API | `place(graph, answers: list[PlacementResult]) -> LearnerState` | Öztürk-Codex |
| API | `plan(state, step_count: int, seq: int) -> tuple[LevelPlan, LearnerState]` | Öztürk-Codex |
| API | `evaluate(secret: StepSecret, option: str or None, hint_used: bool) -> Evaluation` | Öztürk-Codex |
| API | `apply_answer(state, step: PlanStep, ev: Evaluation, seq: int, level_end: bool) -> LearnerState` | Öztürk-Codex |
| API, api/me.py | `compute_stats(h: History, now: datetime) -> Stats` ve `badges(h: History) -> list[Badge]` | Öztürk-Codex |
| API | `async design_step(spec: PlanStep, state: LearnerState, emit) -> DesignResult` | Öztürk-Claude |
| API | `get_fallback(spec: PlanStep) -> VerifiedStep` | Öztürk-Claude |
| API | `async curriculum(topic: str) -> Graph` | Öztürk-Claude |
| API | `placement_items() -> list[tuple[str, VerifiedStep]]` (kavram, adım) | Öztürk-Claude |
| Designer | `async verify(spec: PlanStep, draft: StepDraft) -> CheckResult` | Talha-Codex |
| Verifier | `async run_batch(codes: list[str]) -> list[RunResult]` | Talha-Codex |
| api/me.py | `current_user`, `get_session`, `load_history(session, user) -> History` | Özgür-Claude |
| Account | `api<T>(path, init?): Promise<T>` ve `useTheme()` | Talha-Claude |
| Router | `ProfilePage`, `ProgressPage`, `BadgesPage` | Öztürk-Codex |

> Çeviri notu: PDF'te "Çağıran" sütunu tablo kırılması yüzünden kaymış görünüyor; satır eşleşmesi içerikten çıkarıldı.

- Planlayıcı fonksiyonları saf: veritabanına dokunmaz, yeni `LearnerState` döndürür. Kaydetmek API'nin işidir.
- `plan()` sayaçları da (hedeflenen level, sıfırlanan seri) dönen state içine yazar.
- `emit(TraceEvent)` her olayda hemen çağrılır. Motor Odası böylece canlı akar.
- LLM istemcisi async olmalı. Tek süreçte senkron çağrı bütün siteyi dondurur.

## 11. Kurallar

### 11.1 Adaptasyon

Puanlar 0-100 tam sayı. Eşitlikte harita sırası geçerli.

1. **Yerleştirme:** Yanlış kavram `unseen` kalır. Doğru kavram, altındaki sorulmuş önkoşullar da doğruysa, bütün önkoşullarıyla `learning` 60 olur.
2. **Puan:** Doğru +20, ipuçlu doğru +10, yanlış -15, Bilmiyorum -10. Yeni kavram 40'tan başlar, sonra ilk cevabı işlenir.
3. **XP:** Doğru 10, ipuçlu doğru 5, diğerleri 0.
4. **Durum:** Puan 80 ve üstü `review`. Herhangi bir yanlış `learning` yapar.
5. **Sınır:** `unseen` olup bütün önkoşulları görülmüş ve en az 60 puanlı kavramlar.
6. **Level'ı doldurma sırası:** yanılgı, geri adım, yeni kavram, tekrar. İlk seçilen rol 1. adım olur.
7. **Yanılgı:** `suspected` ya da `confirmed`, kavramı görülmüş, 3'ten az level hedeflenmiş olanlardan en çok kanıtlısı.
8. **Geri adım:** Başarısızlık serisi 2 olan kavramın en düşük puanlı önkoşulu. Önkoşul yoksa aynı kavram, zorluk 1. Seri yalnız geri adım plana girince sıfırlanır.
9. **Yeni kavram:** Sınırdaki ilk kavram. Level başına en çok bir tane, zorluk 1.
10. **Tekrar:** Zamanı gelmiş ya da `learning` olan en düşük puanlı kavram.
11. **Yer kalırsa:** Önce görülmüş başka kavramlar, en düşük puandan başlayarak. O da yoksa aynı kavramdan farklı bağlamda ikinci adım. İkinci adım ilkinin rolünü taşır; "en çok bir yeni kavram" kuralı adımı değil farklı kavramı sayar.
12. **Zorluk:** 40'ın altı 1, 40-69 arası 2, 70 ve üstü 3.
13. **Tekrar aralığı:** Doğruda 1, 2, 4 level. Yanlışta 1.
14. **Başarısızlık serisi:** Kavramın o level'daki bütün adımları yanlışsa 1 artar, biri doğruysa sıfırlanır.
15. **Yanılgı durumları:** İlk seçim `suspected`, ikinci `confirmed` (açılış kartı gelir), doğru cevap `resolved`. 3 level sonunda çözülmezse `parked`.
16. **Güvenli plan:** Kural bozulursa en düşük puanlı görülmüş kavram, yoksa kök kavram, zorluk 1.

Bu kurallar 9 kavramlık gerçek haritada 20.000 rastgele öğrenciyle 12'şer level oynatıldı. Kural ihlali ve kaybolan geri adım çıkmadı.

### 11.2 Level üretimi

1. Son cevap işlenir: deneme, puan, yanılgı, rozet farkı tek veritabanı işleminde yazılır.
2. Yeni level satırı ve `generating` adımları aynı işlemde açılır. Yanıt hemen döner.
3. Üretim arka planda `asyncio.create_task` ile başlar. LLM beklenirken veritabanı işlemi açık tutulmaz.
4. Designer taslak yazar, `check_step` ile denetler, ret gelirse en çok 2 kez düzeltir. Geçen adım modele bir daha sorulmadan kaydedilir.
5. Kayıt koşulludur: `UPDATE ... WHERE status = 'generating'`. Geç gelen adım yedeği ezmez.
6. 60 saniyeyi geçen adımı `state` isteği yedeğe çevirir. Sunucu yeniden başlasa bile öğrenci takılmaz.
7. Yedek adımda ekranda "hazır soru" etiketi görünür.
8. LLM çağrısı 20 saniyede kesilir. Kullanıcı başına en çok 60 çağrı, sonrası yedek.

### 11.3 Verifier

1. Şema ve plan uyumu. Etiketler o kavramın listesinde, hedef yanılgı varyantlar içinde.
2. Yasak modül yok: `os`, `sys`, `subprocess`, `socket`, `pathlib`, `shutil`, `random`, `time`, `datetime` ve `open`, `eval`, `exec`, `input`, `__import__`. Metin araması değil, `ast` ile bakılır.
3. Kod en çok 8 satır, çıktı boş değil ve en çok 60 karakter.
4. Asıl kod iki kez aynı çıktıyı verir.
5. Aynı çıktıyı veren yanılgılardan biri düşer. Hedef yanılgı düşerse ya da geriye 2'den az yanılgı kalırsa ret.
6. Doğru çıktı ipucunda, soruda ve açılış kartında geçmez. Tek karakterlik çıktılarda yalnız ayrı sözcük olarak aranır.
7. Şıklar karıştırılır. Ret gerekçesi Türkçe ve düzeltilebilir yazılır.

### 11.4 Runner

`POST /run {"codes": [...]}`, en çok 6 kod. Asıl kod iki kez, her yanılgı bir kez. Aynı anda tek iş. Kod başına 3 saniye, 2 KB çıktı. `python -I`, ayrı süreç grubu, ayrı geçici klasör, iş bitince silinir. Container: root değil, salt okunur, `cap_drop: ALL`, `no-new-privileges`, 64 süreç, 512 MB, 0,5 CPU.

**Ağ hiç yok:** `network_mode: none`. API ile konuşma, paylaşılan volume'daki bir Unix soketi üzerinden olur (`uvicorn --uds`, `httpx uds`). İki container aynı kullanıcı numarasıyla çalışır ki soketi açabilsin. 20 dakikada kurulamazsa v3.3'teki `sandbox_net` (`internal: true`) kullanılır.

## 12. Güvenlik

Güvenlik, yarışma puanında altyapı başlığında ve bizim için kesilmeyecek bir iştir. Her satırın bir sahibi ve gerçek bir denemesi var.

### 12.1 Neyi koruyoruz?

| Değerli şey | Nasıl kaybedilir | Önlem |
|---|---|---|
| LLM anahtarı | Repoya gider, logda görünür | `.env`, commit denetimi, log temizliği |
| Sorunun cevabı | Yanıtta ya da Motor Odası'nda sızar | `StepPublic`, gizli iz, otomatik test |
| Öğrencinin puanı ve yanılgısı | Yanıtta ya da izde görünür | `leaf_level`, rol denetimi, yasak söz testi |
| Öğrencinin hesabı | Başkasının kimliği adrese yazılır | Her sorguda sahip denetimi |
| Sunucu | LLM'in yazdığı kod kaçar | Ağsız, yetkisiz, sınırlı runner |
| Sitenin ayakta kalması | Çok istek, sonsuz döngü, LLM limitinin bitmesi | İstek, süre ve çağrı sınırları |

### 12.2 Kontrol listesi

| Alan | Kural | Deneme | Sahibi |
|---|---|---|---|
| Gizli bilgi | Yalnız sunucudaki `.env`, izin 600 | Sahte anahtarlı commit reddediliyor | Talha-Codex |
| Giriş | bcrypt. Yanlış ad ve yanlış şifre aynı mesaj | İki yanıt aynı | Özgür-Claude |
| Oturum | JWT HS256, 12 saat, en az 32 karakterlik gizli değer. Yoksa uygulama açılmaz | Süresi dolmuş, imzası bozuk ve `alg: none` token 401 | Özgür-Claude |
| Yetki | Kayıt başkasınınsa 404 | Ayşe'nin token'ıyla Mehmet'in kursu, adımı, izi | Özgür-Claude |
| Girdi | Pydantic, bilinmeyen alan 422, gövde 16 KB, konu 200 karakter | Uzun, boş ve fazla alanlı istek | Özgür-Claude |
| Cevap sızması | `role`, `option_tags`, `misconception` hiçbir yanıtta yok. `correct_option` yalnız cevap yanıtında | Bütün uçlar taranır | Talha-Codex |
| Puan sızması | `score`, `before`, `after` alanları öğrenci yanıtlarında yok | Alan adı birebir aranır; `leaf_before` serbesttir | Talha-Codex |
| Yasak söz | Öğrenciye giden metinde etiket adı ve yasak sözler yok | Ekran metinleri ve API yanıtları ayrı ayrı taranır | Talha-Claude, Talha-Codex |
| Motor Odası yetkisi | `student` 403. Başkasının izi yalnız `admin` | 5 rolle ayrı ayrı istek | Özgür-Claude |
| Motor Odası içeriği | Hassas iz, adım cevaplanana kadar her rolde gizli | Cevaptan önce ve sonra istek | Özgür-Claude |
| Takım hesabı | `admin` yalnız seed ile açılır, şifresi `.env` içinde, en az 16 karakter | `/auth/demo` ile `admin` istenince 422 | Özgür-Claude |
| Çift gönderim | Aynı istek bir kez işlenir | Aynı anda 10 istek | Özgür-Claude |
| Tarayıcı | Ham HTML basılmaz. CSP: `script-src 'self'`, dış kaynak yok. Stil için `'unsafe-inline'` gerekir (shadcn) | Adına `<script>` yazan kullanıcı | Talha-Claude |
| Runner | Ağ yok, root yok, salt okunur, süre ve bellek sınırı | Sonsuz döngü, bellek şişirme, çok süreç, ağa çıkış | Talha-Codex |
| Kod denetimi | Yasak modüller `ast` ile aranır | `__import__`, `eval`, `open` reddediliyor | Talha-Codex |
| Talimat sızması | Konu metni veri olarak verilir, çıktı şemayla doğrulanır | "Önceki talimatları yok say" dahil 5 örnek | Öztürk-Claude |
| Profil | Yalnız ad ve avatar değişir | `role` gönderilince 422 | Öztürk-Codex |
| İstek sınırı | Giriş dakikada 10, demo 30. Kullanıcı başına 60 LLM çağrısı | Sınır aşılınca 429 ya da yedek soru | Talha-Codex, Özgür-Claude |
| Hata | İstemciye yalnız kısa mesaj. `/docs` canlıda kapalı | Bilerek hata üretilir | Özgür-Claude |
| Sunucu | Dışarıya yalnız 22 ve 80. Container'lar root değil | Dışarıdan port taraması | Talha-Codex |
| Paketler | Sürümler sabit, `npm audit`, `pip-audit` | 17:45 turu | Talha-Codex |

> Çeviri notu: PDF'te bu tablonun sütunları sayfa kırılmasında kaymış; satırlar içerikten eşleştirildi.

### 12.3 Commit denetimi

`.githooks/pre-commit` her commit'te üç şeye bakar: gizli dosya (`.env`, veritabanı, anahtar dosyası), metinde anahtar benzeri değer ve ajanın kendi dosya sınırı. `.githooks/pre-push` ise `master` ve `integration` dallarına doğrudan push'u durdurur. Denetim bir kez kurulur:

```
git config core.hooksPath .githooks
```

Denetim her anahtar biçimini tanıyamaz. Bu yüzden Özgür, GitHub'da Settings, Security altında gizli bilgi taramasını ve push korumasını da açar.

### 12.4 Anahtar yanlışlıkla giderse

1. Anahtarı sağlayıcıda hemen iptal edip yenisini alın.
2. Sunucudaki `.env` dosyasını güncelleyin.
3. Sonra geçmişi temizleyin. Sıra önemli: repo açık olduğu için silinen anahtar yine de görülmüş sayılır.

### 12.5 Dürüst sınırlar

- Yarışma adresi HTTP. Aynı ağdaki biri trafiği görebilir. Bu yüzden giriş ekranında "Başka yerde kullandığın şifreyi yazma" notu olur.
- `sessionStorage` içindeki token, sayfaya zararlı betik girerse okunabilir. CSP ve ham HTML yasağı bunun içindir.
- CSP stillere izin verir, çünkü shadcn bileşenleri sayfaya stil ekler. Betiklere izin verilmez; asıl tehlike onlardır.
- Container, sanal makine kadar güçlü bir duvar değildir. Sunumda "tamamen güvenli" denmez.

## 13. Sahne hazırlığı

v3.3'teki sahne, kurallarla kendiliğinden oluşmuyor. Ortak hesap her şeyi ipucusuz doğru yaparsa 3. level'ın son sorusu Fonksiyonlar değil Döngüler oluyor. Aşağıdaki tarif denendi ve tutuyor. Hızlı mod, 2 soru:

| Aşama | Yapılacak | Sonuç |
|---|---|---|
| Yerleştirme | İşlemler ve Döngüler doğru. Fonksiyonlar ve Tahmin yanlış | İlk üç kavram 60 |
| Level 1 | Listeler doğru, İşlemler doğru | +20 XP |
| Level 2 | Fonksiyonlar ipucuyla doğru, Koşullar doğru | Fonksiyonlar 50, +15 XP |
| Level 3, 1. soru | Sözlükler doğru | +10 XP |
| Level 3, 2. soru | Cevaplanmaz. Hesap burada Ayşe ve Mehmet diye kopyalanır | Soru: Fonksiyonlar |

**Sahnede:**

| | Ayşe | Mehmet |
|---|---|---|
| Cevap | `[2]`, yanlış | `[1, 2]`, doğru |
| Fonksiyonlar | 50 → 35 | 50 → 70 |
| Level 4 | Fonksiyonlar, yeni örnek | Tahmin, yeni kavram |
| Dal | Sol | Sağ |

Bu kurgu daha da güçlü. "Tahmin" kavramı Fonksiyonlar 60 olunca açılır. Mehmet'in doğru cevabı kilidi gerçekten açar, Ayşe'ninki açmaz.

Yerleştirme soruları bu yüzden şu 4 kavramdan olmalı: İşlemler, Döngüler, Fonksiyonlar, Tahmin. Son sorunun çıktısı üretime göre değişir; sahne öncesi doğru ve yanlış şıkkı not edin.

## 14. İş bölümü

| Ajan | Dal | Görevi |
|---|---|---|
| Özgür-Claude | `feat/api` | Sözleşme, veritabanı, giriş, API, üretim akışı, demo kopyası |
| Öztürk-Claude | `feat/ai` | LLM, Designer ajanı, iki araç, yedek ve yerleştirme soruları |
| Öztürk-Codex | `feat/learning` | Planlayıcı, öğrenci modeli, istatistik, rozet; sonra profil ekranları |
| Talha-Claude | `feat/ui` | Arayüz: giriş, ağaç, level, sonuç, Motor Odası, tema, Fidan, ortak bileşenler, metinler. README |
| Talha-Codex | `feat/infra` | Yayın, runner, Verifier, güvenlik testleri |

Bütün görevler repo kökündeki `GOREVLER.md` dosyasında. Her ajan hepsini okur, yalnız kendi bölümünü yapar, her görevden sonra push eder.

En riskli iş Özgür-Claude'da. Veritabanı, giriş, üretim ve kopyalama onda toplanıyor. Geride kalırsa ilk devredilecek iş demo kopyasıdır, Öztürk-Codex alır.

### İnsanların işi

| Kişi | Ajan yönetmek dışında |
|---|---|
| Özgür | Öztürk ve Talha'ya repoda yazma yetkisi verir. GitHub'da gizli bilgi korumasını açar. PR'ları birleştirir |
| Öztürk | LLM anahtarını ve bir çağrının süresini dener. Sahne hesabını oynar |
| Talha | Sunucuya girer, `.env` dosyasını elle yazar, yayını yapar. Sunumu toparlar |

## 15. Git düzeni

- `master` yalnız çalışan sürümdür ve sunucu onu çeker.
- `integration` birleştirme dalıdır. Herkes kendi dalından buraya PR açar, Özgür birleştirir.
- Birleştirme sırası: `infra`, `learning`, `ai`, `api`, `ui`.
- Birleşince testler, arayüz derlemesi ve canlı deneme geçerse `integration`, `master`'a alınır.
- Ajan yalnız kendi dosyalarına yazar. Başkasının dosyasında hata görürse düzeltmez, sahibine söyler.
- Her görevden sonra commit ve push. Commit mesajı görev koduyla başlar: `UI-3: ağaç sayfası`.

**Aynı bilgisayarda iki ajan:** İkisi aynı klasörde çalışmaz. Her birine ayrı klasör açılır:

```
git clone https://github.com/ardaozgur13/TreeA TreeWay
cd TreeWay
git worktree add ../TreeWay-ai -b feat/ai
git worktree add ../TreeWay-learning -b feat/learning
```

Talha için adlar `TreeWay-ui` / `feat/ui` ve `TreeWay-infra` / `feat/infra`. Herkes bir kez `git config core.hooksPath .githooks` çalıştırır.

## 16. Saat planı

| Saat | Talha-Claude | Öztürk-Claude | Öztürk-Codex | Özgür-Claude | Talha-Codex |
|---|---|---|---|---|---|
| 15:40-15:50 | Klasörler | Anahtar denemesi | Klasörler | `contracts/` testi | Sunucu kontrolü |
| 15:50-16:50 | İskelet, tema, giriş, ağaç, soru | `llm.py`, Designer, araçlar | Planlayıcı ve testleri, rozet, istatistik | Tablolar, giriş, `state`, `answer` | Yayın iskeleti, runner, Verifier |
| 16:15 | | | | jury1 girişi | Telefondan `/api/health` |
| 16:50 | 1. birleştirme (Özgür) | | | | |
| 16:50-17:45 | Gerçek API, sonuç, Motor Odası | Yerleştirme, yedekler, 10 deneme | Profil, rozet, ilerleme ekranları | Üretim akışı, ipucu, iz, demo kopyası | Güvenlik testleri, kalıcılık |
| 17:45 | 2. birleştirme (Özgür) | | | | |
| 17:45-18:20 | Telefon ve karanlık tema | Sahne içeriği | Ekran düzeltmeleri | Çift gönderim, sahne yedekleri | Yayın kontrolü |
| 18:20-19:00 | README, prova | Prova, kayıt | Test turu | Jüri hesapları | Gizli bilgi taraması |

> Çeviri notu: PDF'teki saat tablosu sayfa düzeninde kaymış; satırlar içerikten eşleştirildi.

| Kontrol | Tek kanıt | Olmadıysa |
|---|---|---|
| 16:15 | Telefondan site açılıyor, jury1 giriyor | Talha-Codex ve Özgür-Claude birlikte yayına bakar |
| 16:50 | Canlıda gerçek LLM'in yazdığı, Verifier'dan geçen bir soru cevaplanıyor | Araçlar çalışmıyorsa kod sırayla yönetir, "ajan araç çağırıyor" denmez |
| 17:45 | Ayşe ve Mehmet farklı 4. level alıyor | Yeni ekran işi durur, herkes buna bakar |
| 18:20 | Yeni özellik yok | Yarım kalan parça menüden kaldırılır |

### Vakit yetmezse kesme sırası

1. NumPy kavramı
2. Geçmiş level özeti ve eski level'ları toplama
3. Kutlama hareketi
4. Maskot pozları 5'ten 2'ye (`idle`, `happy`)
5. Uzun ve standart level
6. Avatar ve ad düzenleme
7. Serbest konu haritası

**Kesilmez:** gerçek LLM üretimi, Verifier, iki öğrencinin ayrışması, Motor Odası, giriş, ağaç sayfası, temel rozet ve istatistik, Fidan (en az iki poz).

## 17. Bitti demek için

- Yeni jüri hesabı yardımsız 2. level'a ulaşıyor (telefonda)
- Sahne tarifi canlıda bir kez baştan sona oynandı, ekran kaydı var
- Planlayıcı: hep doğru, hep yanlış, takılan ve aynı yanılgıyı seçen öğrenci testleri ve rastgele test geçiyor
- Demo kopyasının istatistiği ve rozetleri aslıyla aynı
- Aynı cevap iki kez gönderilince puan bir kez değişiyor
- Yanıtlarda gizli alan ve kavram puanı yok
- `student` Motor Odası'nda 403 alıyor, ekranında bağlantı yok; jüri düğmeyi görüyor
- Yasak söz testi geçiyor
- Soru ekranı yalnız klavyeyle çözülüyor
- Açık, karanlık ve telefon teması deneniyor, yenileyince beyaz parlama yok
- İki pencere aynı tarayıcıda iki ayrı hesapla çalışıyor
- Sunucu yeniden başlayınca veriler duruyor
- Yedek soru, demo kopyası ve önceden üretilen sorular etiketli
- Repoda ve geçmişinde anahtar yok, repo 19:00'da public
- README şablonu dolu: model adı, ajanlar, kütüphaneler, sınırlar

## 18. Söylemediğiniz ama güzel olur

| Fikir | Neden | Zorluk |
|---|---|---|
| Kayıt ol ekranı | Profil varken jüri "kendi hesabımı açayım" diyebilir. Açılan hesap `student` olur | Kolay |
| Giriş ekranında QR kod | Jüri telefonundan anında dener | Kolay |
| Jüriye canlı üretim aşaması: "Taslak yazıldı, kod çalıştırılıyor" | Bekleme, ürünün en iyi anlatımına dönüşür. Yalnız Motor Odası yetkisi olanlara | Orta |
| Motor Odası'nda "Neden bu level?" kartı | Jüri kararı tek cümlede okur. Plan gerekçesi hazır | Kolay |
| Geçmiş soruları açıklamasıyla görme | Gerçek öğrenci değeri | Orta |
| Öğrenci basamakları: Tohum, Filiz, Genç Ağaç, Ağaç, Orman | XP'ye anlam verir | Kolay |
| Rozeti ağaca süs olarak takma | Yılbaşı temasıyla birebir uyar | Orta |
| Soruyu bildir düğmesi | "AI yanlış sorarsa?" sorusuna iyi cevap | Kolay |
| Telefona ana ekran simgesi | Uygulama gibi görünür. HTTP'de tam PWA çalışmaz, yalnız simge | Kolay |
| Ayşe ve Mehmet'i tek ağaçta gösteren karşılaştırma | Sunumun en güçlü karesi olur | Zor |
| Öğretmen paneli | Sınıfın ortak yanılgılarını gösterir | Zor, vizyon |

**Önerim:** Vakit kalırsa önce "Neden bu level?" kartı, canlı üretim aşaması ve QR kod. Üçü de ajanı görünür yapar ya da jürinin denemesini kolaylaştırır.

## 19. Bilinmeyenler

- LLM sağlayıcısı, limiti ve hızı. `llm.py` bu yüzden tek dosya.
- Sunucunun belleği ve 80 portu.
- Teslim saati 19:00 mı, 20:00 mi. Plan 19:00'a göre.
- Ekranlar çizimdir, kodlanmış arayüz değil. Sözleşme örnekleri şemayla karşılaştırıldı, ama gerçek Pydantic ile henüz çalıştırılmadı.

## 20. Sözleşme değişiklikleri (v1.1)

`contracts/schemas.py`, `catalog.py` ve örnekler güncellendi. Aşağıdaki liste Özgür-Claude'un ilk işidir: dosyaları gerçek Pydantic ile dener, sonra sunucuyu buna göre yazar.

### 20.1 Alanlar

| Yer | v1.0 | v1.1 |
|---|---|---|
| `UserRole`, `TRACE_ROLES` | yok | `student`, `jury`, `stage`, `demo_copy`, `admin`. İzi görenler: son dördü |
| `LeafLevel`, `leaf_level(status, score)` | yok | 0-3 ve onu hesaplayan tek fonksiyon |
| `ConceptView` | `score` | `leaf_level` |
| `ScoreChange` | `concept_name`, `before`, `after` | Adı `ConceptChange`: `concept_name`, `leaf_before`, `leaf_after`, `status` |
| `LevelSummary` | `score_changes` | `concept_changes` |
| `SessionResponse`, `StateResponse`, `ProfileResponse` | yok | `can_view_trace: bool` |
| `catalog.py` | yok | `REQUIRES_NUMPY`, `FORBIDDEN_PHRASES`, `forbidden_in(text)` |
| `.env.example` | yok | `ADMIN_PASSWORD`, `STUDENT_PASSWORD`, `RUNNER_NUMPY` |

`Mastery.score` ve `Evaluation.score_delta` değişmedi; ikisi de yalnız sunucu içindedir.

### 20.2 Yapılacaklar, sırayla

1. `users.role` sütununa `admin` ekle. Seed: bir `admin`, bir `student` hesabı.
2. `can_view_trace = user.role in TRACE_ROLES`. Üç yanıtta da doldur.
3. `GET /api/trace`: rol uygun değilse 403 ve `"Bu bölüm yalnızca jüri ve ekip içindir."`.
4. `state`, `answer` ve `profile` içinde yaprağı yalnız `leaf_level()` ile hesapla.
5. `leaf_before`, kavramın level başındaki yaprağıdır. Yeni kavramda 0'dır. `leaf_after` level bitince hesaplanır. Level'da sorulan her kavram bir satırdır.
6. `attempts.response_json` yeni biçimi saklar. Tekrar gelen istek aynı yanıtı alır.
7. Test: 5 rolle `/api/trace`; öğrenci yanıtlarında `score`, `before`, `after`, `role` alanı yok.
8. P1: `?user_id=` yalnız `admin`. Kullanıcı yoksa 404. `python -m app.seed --list` sahne hesaplarının kimliklerini takıma yazar.

### 20.3 Kim etkileniyor?

| Ajan | Etki |
|---|---|
| Özgür-Claude | Yukarıdaki 8 madde |
| Talha-Claude | `types.ts`, sonuç ekranı, Motor Odası düğmesi |
| Öztürk-Codex | `api/me.py` yanıtı, İlerleme ve Profil ekranları |
| Talha-Codex | Gizli alan ve yasak söz testleri, CSP |
| Öztürk-Claude | Yalnız `forbidden_in()` süzgeci ve numpy kuralı |

## Ek: GÖREVLER

PDF'in son sayfaları `GOREVLER.md` dosyasının bir kopyasıdır. Tekrarı önlemek için burada yer almaz; güncel ve geçerli metin repo kökündeki [`GOREVLER.md`](../GOREVLER.md) dosyasındadır.

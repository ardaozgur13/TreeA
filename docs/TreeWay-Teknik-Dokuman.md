# TreeWay Teknik Doküman

**Herkes aynı kökten başlar, herkes kendi dalında büyür.**

TreeWay bir **web uygulaması**: telefonda ve bilgisayarda tarayıcıdan açılır, kurulum istemez. Temel: `TreeWay - Son Plan v3.3`. Bu doküman onun üstüne tasarımı, profil, rozet ve istatistiği, kesin modül sözleşmelerini ve 5 ajanın iş bölümünü ekler. Teknik konuda çelişki olursa bu doküman geçerlidir. Hazırlanma: 19 Aralık 2026, 15:30.

## 1. Bir sayfada kararlar

| Konu | Karar |
|---|---|
| Çalışma sayfası | Kökten yukarı büyüyen ağaç. Geçmiş level'lar görünür, gelecek level'lar çizilmez |
| Tema | "Kış ormanı": mor ana renk, çam yeşili, altın yıldız |
| Karanlık ve aydınlık | Üç seçenek: Telefon, Açık, Karanlık. Varsayılan: telefonun ayarı |
| Yılbaşı | Tepede yıldız, birkaç sabit kar tanesi, altta kar. Profilden kapanır |
| Oyunlaştırma | XP, 12 rozet, ağacın büyümesi, kısa level sonu kutlaması |
| İstatistik | Level, soru, doğru, süre, XP, seri, kavram puanları |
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
| `score_changes` alanları `before` ve `after` oldu | `from` Python'da ayrılmış sözcük |
| Sahne hazırlığına bir adım eklendi (bölüm 13) | Eski hâliyle sahne kurallara göre oluşmuyordu |

## 2. Çalışma sayfası: neden ağaç?

Üç seçenek çizildi ve bir Astra ajanına görüntü olarak gösterildi.

![Soldan sağa: A sırayla inen yol, B adım adım açılan kart, C büyüyen ağaç](gorseller/1-secenekler.png)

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

![Ayşe ve Mehmet aynı gövdeden ayrılıyor; sağda karanlık tema](gorseller/2-agac.png)

### 3.1 Düğümler

| Düğüm | Görünüm | Dokununca |
|---|---|---|
| Biten level | 56 px, yeşil, tik | Özet: puan, XP, tarih (vakit kalırsa) |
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
- **1024 px ve üstü:** Solda menü, ortada ağaç, sağda ilerleme ve son rozetler. Altında tek sütun ve alt menü. Sahnedeki yan yana iki pencere tek sütunda kalır.

### 3.3 Dal hangi yöne gider?

Yönü sunucu belirler (`side`). Arayüz yalnız çizer.

| İlk adımın rolü | Yön | `note` |
|---|---|---|
| Yeni kavram | Tek sayılı level sol, çift sayılı level sağ | yeni kavram |
| Yanılgı ya da geri adım | Yukarıdakinin tersi | yeni örneklerle |
| Tekrar | Orta | tekrar |

Aynı level'da biri yeni kavrama, öbürü pekiştirmeye gidiyorsa dalları **her zaman** ters yöne ayrılır. Sol ya da sağ tek başına "kötü" anlamına gelmez, çünkü yön her level'da değişir.

## 4. Görsel dil

### 4.1 Renkler

| Değişken | Açık | Karanlık | Kullanım |
|---|---|---|---|
| `--bg` | #F8F8FC | #14132A | Sayfa zemini |
| `--surface` | #FFFFFF | #1F1D3D | Kart, çubuk |
| `--surface-2` | #EFEDFB | #2A2750 | Boş çubuk, kapalı rozet |
| `--text` | #24233B | #F1EFFF | Yazı |
| `--muted` | #6A6885 | #C5C5DE | İkincil yazı |
| `--line` | #DFDCF0 | #34315E | Kenarlık |
| `--primary` | #7257FF | #8B74FF | Düğme, aktif level |
| `--primary-dark` | #553BDB | #6247E0 | Düğmenin alt kenarı |
| `--success` | #2FA36B | #3DBB7E | Biten level, doğru |
| `--error` | #D94A5E | #FF7C8F | Yanlış şık |
| `--gold` | #FFB938 | #FFB938 | Yıldız, XP simgesi (yazı için kullanılmaz) |
| `--trunk` | #B9A58F | #A48C7E | Gövde |

### 4.2 Yazı ve biçim

- Yazı tipi: Nunito (`@fontsource-variable/nunito`, dışarıdan CDN yok). Kod: `ui-monospace, Consolas`.
- Boyutlar: başlık 24, bölüm 18, gövde 16, ikincil 14. 14'ten küçük yazı yok.
- Düğme: 48 px yükseklik, 16 px köşe, altta 4 px koyu kenar. Basınca 4 px iner.
- Simge: `lucide-react`. Emoji kullanılmaz, cihazdan cihaza değişir.
- Durum yalnız renkle anlatılmaz; simge ve yazı da olur.

### 4.3 Tema seçimi

| Anahtar (`localStorage`) | Değerler | Varsayılan |
|---|---|---|
| `tw_theme` | `system`, `light`, `dark` | `system` |
| `tw_winter` | `on`, `off` | `on` |

`system` iken `prefers-color-scheme` izlenir, telefon değişince uygulama da değişir. Tema `index.html` içindeki küçük bir betikle React'ten önce uygulanır; yoksa açılışta beyaz parlama olur. Oturum ise `sessionStorage` içinde kalır, iki pencere karışmaz.

### 4.4 Yılbaşı süsleri

- **Var:** Tepede yıldız, en çok 20 sabit kar tanesi, sayfanın altında kar, giriş ekranında süslü çam.
- **Yok:** Hareketli kar, müzik, kırmızı-yeşil arayüz. Soru ekranında hiç süs olmaz.
- Kapatınca ağaç ve hedef kalır, kar ve süsler gider.

### 4.5 Kutlama

Level bitince mor düğüm 0,9 saniyede yeşile döner. XP ve varsa yeni rozet yanında sabit görünür. `prefers-reduced-motion` açıksa hareket olmaz, son durum görünür. Sonraki level'ın üretimi kutlamayı beklemez.

## 5. Sayfalar

![Giriş, soru ve level sonu](gorseller/3-giris-soru-sonuc.png)

| Yol | Sayfa | Veri | Sahibi |
|---|---|---|---|
| `/giris` | Giriş, jüri ve demo düğmeleri | `POST /auth/login`, `/auth/demo` | Talha-Claude |
| `/basla` | Konu ve level uzunluğu | `POST /courses` | Talha-Claude |
| `/yerlestirme` | 4 kısa soru | `POST /courses/{id}/placement` | Talha-Claude |
| `/` | Ağaç | `GET /courses/{id}/state` | Talha-Claude |
| `/level` | Soru, ipucu, açıklama, sonuç | `POST /steps/{id}/answer`, `/hint` | Talha-Claude |
| `/motor` | Motor Odası | `GET /trace` | Talha-Claude |
| `/ilerleme` | İstatistik | `GET /me/profile` | Öztürk-Codex |
| `/rozetler` | Rozetler | `GET /me/profile` | Öztürk-Codex |
| `/profil` | Profil ve görünüm | `GET /me/profile`, `PATCH /me` | Öztürk-Codex |

Bütün uçlar `/api` ile başlar. Alt menü: Öğren, İlerleme, Rozetler, Profil. Soru ekranında alt menü gizlenir.

### Level ekranının adımları

1. Açılış kartı varsa gösterilir (yalnız doğrulanmış yanılgıda).
2. Kod ve en az 3 şık. Öğrenci şık seçer, "Cevapla" açılır. İpucu ve "Bilmiyorum" hep görünür.
3. Cevap gönderilirken düğme kilitlenir. Aynı `request_id` ile yeniden denenebilir.
4. Doğru şık yeşil olur. Yanlışsa seçilen şık kırmızı çerçeve alır, açıklama çıkar.
5. Sonraki adım hazırsa açılır. Değilse "Sorun hazırlanıyor" görünür, 2 saniyede bir sorulur.
6. Son adımdan sonra sonuç ekranı, sonra ağaç.

### Her sayfada olması gereken durumlar

- **Yükleniyor:** Boş kart iskeleti.
- **Hata:** Ne olduğu ve "Yeniden dene" düğmesi.
- **Oturum bitti (401):** Giriş sayfasına döner.
- **Boş hesap:** Sayaçlar 0, grafik yerine "İlk level'ından sonra gelişimini burada göreceksin".

## 6. Profil, rozet ve istatistik

![İlerleme, rozetler ve profil](gorseller/4-ilerleme-rozet-profil.png)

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
| Kavram puanları | `mastery.score`. Tek grafik budur, yatay çubuk |

Puana "öğrenme yüzdesi" denmez. Seri 1 günken öne çıkarılmaz, yalnız İlerleme sayfasındadır.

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

Simge (6 hazır simgeden), görünen ad (2-24 karakter), hedef, XP, level ve rozet sayısı, görünüm seçimi, kış süsleri, Motor Odası, çıkış. Fotoğraf yüklenmez.

## 7. Mimari

```
 React (Talha-Claude, Öztürk-Codex)
    | HTTP /api, JWT
 FastAPI + orchestrator (Özgür-Claude) ---- SQLite
    |            |               \
    |            |                stats.py: istatistik, rozet (Öztürk-Codex)
    |         planner, learner_model, evaluator (Öztürk-Codex, saf kod)
    |
 Designer ajanı (Öztürk-Claude) ---- LLM
    |  araçlar: get_learner_state, check_step
 Verifier (Talha-Codex)
    |  tek istek, bütün kodlar
 Runner container (Talha-Codex, internetsiz)
```

**Kim karar verir?** Ne öğretileceğini planlayıcı kuralları seçer. Nasıl öğretileceğini Designer ajanı tasarlar. Doğru cevabı kodun gerçek çıktısı belirler. LLM öğrenci modelini değiştiremez.

### 7.1 Yığın

| Katman | Seçim |
|---|---|
| Arayüz | React, TypeScript, Vite, react-router-dom, düz CSS değişkenleri, lucide-react |
| Sunucu | Python 3.11, FastAPI, Pydantic v2, SQLModel, tek Uvicorn süreci |
| Veritabanı | SQLite, WAL, `busy_timeout` 5 sn, Docker volume |
| Kimlik | bcrypt, JWT (12 saat), `sessionStorage` |
| Runner | `python:3.11-slim`, ayrı container. numpy yalnız vakit kalırsa |
| Yayın | Docker Compose, nginx (80), `/api` sunucuya, gerisi arayüze |

### 7.2 Repo

```
contracts/                      Özgür-Claude
  schemas.py  catalog.py  examples/*.json
backend/
  requirements.txt              Özgür-Claude
  Dockerfile                    Talha-Codex
  app/
    main.py auth.py db.py models.py orchestrator.py seed/      Özgür-Claude
    api/{auth,courses,steps,trace,health}.py                   Özgür-Claude
    api/me.py  planner.py  learner_model.py  evaluator.py  stats.py   Öztürk-Codex
    llm.py  agents/  fallback/  placement/                     Öztürk-Claude
    verifier.py  runner_client.py                              Talha-Codex
  tests/                        her sahip kendi test_*.py dosyasını yazar
runner/                         Talha-Codex
frontend/                       Talha-Claude
  src/features/account/         Öztürk-Codex
docker-compose.yml  nginx/  .env.example  .gitignore  .dockerignore   Talha-Codex
README.md                       Talha-Claude
GOREVLER.md                     bütün ajanların görevleri
AGENTS.md  CLAUDE.md  docs/    ortak kurallar ve bu doküman
```

## 8. Veri modeli

| Tablo | Alanlar |
|---|---|
| `users` | id, username (benzersiz), password_hash, display_name, avatar, role (student, jury, stage, demo_copy), created_at |
| `courses` | id, user_id, topic, supported, step_count, status (placement, active), created_at |
| `concepts` | id, course_id, key, name, description, prerequisites JSON, order_index, misconception_tags JSON |
| `placement_items` | id, course_id, concept_key, public JSON, secret JSON, answer_option, correct |
| `mastery` | course_id, concept_key, status, score, interval, next_review_level, fail_streak |
| `misconceptions` | course_id, concept_key, tag, evidence_count, status, targeted_levels |
| `levels` | id, course_id, seq, title, plan JSON, side, note, based_on_attempt_id (boş olabilir), status (active, done), xp_earned, finished_at |
| `steps` | id, level_id, idx, role, concept_key, context, public JSON, secret JSON, status (generating, ready, fallback), generating_since, hint_opened_at |
| `attempts` | id, user_id, step_id, concept_key, answer_option, correct, misconception_tag, hint_used, xp, duration_ms, request_id, response_json, created_at |
| `agent_traces` | id, user_id, level_id, step_id (boş olabilir), kind, text, payload JSON, sensitive, created_at |

**Benzersiz alanlar:** `(course_id, seq)`, `(level_id, idx)`, `(user_id, step_id)`, `(user_id, request_id)`, `(course_id, concept_key)`.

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
| `GET /api/trace?since=0` | yok | `list[TraceItem]` |
| `GET /api/me/profile` | yok | `ProfileResponse` |
| `PATCH /api/me` | `ProfilePatch` | `ProfileResponse` |
| `GET /api/health` | yok | `{"api":"ok","db":"ok","runner":"ok"}` |

**Hatalar:** `{"detail": "Türkçe açıklama"}`. 401 oturum yok, 404 kayıt yok ya da başkasının, 409 adım zaten cevaplandı ya da hazır değil, 422 geçersiz istek.

**Kesin şemalar** `contracts/schemas.py` içinde hazır. Her yanıtın örneği `contracts/examples/` klasöründe. Arayüz, sunucu hazır olana kadar bu dosyalarla çalışır.

## 10. Modüller arası imzalar

Bu imzalar dondurulmuştur. İçini sahibi yazar, dışını kimse değiştirmez.

| Çağıran | Fonksiyon | Sahibi |
|---|---|---|
| API | `place(graph, answers: list[PlacementResult]) -> LearnerState` | Öztürk-Codex |
| API | `plan(state, step_count: int, seq: int) -> tuple[LevelPlan, LearnerState]` | Öztürk-Codex |
| API | `evaluate(secret: StepSecret, option: str or None, hint_used: bool) -> Evaluation` | Öztürk-Codex |
| API | `apply_answer(state, step: PlanStep, ev: Evaluation, seq: int, level_end: bool) -> LearnerState` | Öztürk-Codex |
| API | `compute_stats(h: History, now: datetime) -> Stats` ve `badges(h: History) -> list[Badge]` | Öztürk-Codex |
| API | `async design_step(spec: PlanStep, state: LearnerState, emit) -> DesignResult` | Öztürk-Claude |
| API | `get_fallback(spec: PlanStep) -> VerifiedStep` | Öztürk-Claude |
| API | `async curriculum(topic: str) -> Graph` | Öztürk-Claude |
| API | `placement_items() -> list[tuple[str, VerifiedStep]]` (kavram, adım) | Öztürk-Claude |
| Designer | `async verify(spec: PlanStep, draft: StepDraft) -> CheckResult` | Talha-Codex |
| Verifier | `async run_batch(codes: list[str]) -> list[RunResult]` | Talha-Codex |
| `api/me.py` | `current_user`, `get_session`, `load_history(session, user) -> History` | Özgür-Claude |
| Account | `api<T>(path, init?) : Promise<T>` ve `useTheme()` | Talha-Claude |
| Router | `ProfilePage`, `ProgressPage`, `BadgesPage` | Öztürk-Codex |

- Planlayıcı fonksiyonları **saf**: veritabanına dokunmaz, yeni `LearnerState` döndürür. Kaydetmek API'nin işidir.
- `plan()` sayaçları da (hedeflenen level, sıfırlanan seri) dönen state içine yazar.
- `emit(TraceEvent)` her olayda hemen çağrılır. Motor Odası böylece canlı akar.
- LLM istemcisi **async** olmalı. Tek süreçte senkron çağrı bütün siteyi dondurur.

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
2. Yasak modül yok: `os, sys, subprocess, socket, pathlib, shutil, random, time, datetime` ve `open, eval, exec, input, __import__`. Metin araması değil, `ast` ile bakılır.
3. Kod en çok 8 satır, çıktı boş değil ve en çok 60 karakter.
4. Asıl kod iki kez aynı çıktıyı verir.
5. Aynı çıktıyı veren yanılgılardan biri düşer. Hedef yanılgı düşerse ya da geriye 2'den az yanılgı kalırsa ret.
6. Doğru çıktı ipucunda, soruda ve açılış kartında geçmez. Tek karakterlik çıktılarda yalnız ayrı sözcük olarak aranır.
7. Şıklar karıştırılır. Ret gerekçesi Türkçe ve düzeltilebilir yazılır.

### 11.4 Runner

`POST /run {"codes": [...]}`, en çok 6 kod. Asıl kod iki kez, her yanılgı bir kez. Aynı anda tek iş. Kod başına 3 saniye, 2 KB çıktı. `python -I`, ayrı süreç grubu, ayrı geçici klasör, iş bitince silinir. Container: root değil, salt okunur, `cap_drop: ALL`, `no-new-privileges`, 64 süreç, 512 MB, 0,5 CPU.

**Ağ hiç yok:** `network_mode: none`. API ile konuşma, paylaşılan volume'daki bir Unix soketi üzerinden olur (`uvicorn --uds`, `httpx` `uds`). İki container aynı kullanıcı numarasıyla çalışır ki soketi açabilsin. 20 dakikada kurulamazsa v3.3'teki `sandbox_net` (`internal: true`) kullanılır.

## 12. Güvenlik

Güvenlik, yarışma puanında altyapı başlığında ve bizim için kesilmeyecek bir iştir. Her satırın bir sahibi ve gerçek bir denemesi var.

### 12.1 Neyi koruyoruz?

| Değerli şey | Nasıl kaybedilir | Önlem |
|---|---|---|
| LLM anahtarı | Repoya gider, logda görünür | `.env`, commit denetimi, log temizliği |
| Sorunun cevabı | Yanıtta ya da Motor Odası'nda sızar | `StepPublic`, gizli iz, otomatik test |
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
| Motor Odası | Hassas iz, adım cevaplanana kadar gizli | Cevaptan önce ve sonra istek | Özgür-Claude |
| Çift gönderim | Aynı istek bir kez işlenir | Aynı anda 10 istek | Özgür-Claude |
| Tarayıcı | Ham HTML basılmaz. CSP `default-src 'self'`, dış kaynak yok | Adına `<script>` yazan kullanıcı | Talha-Claude |
| Runner | Ağ yok, root yok, salt okunur, süre ve bellek sınırı | Sonsuz döngü, bellek şişirme, çok süreç, ağa çıkış | Talha-Codex |
| Kod denetimi | Yasak modüller `ast` ile aranır | `__import__`, `eval`, `open` reddediliyor | Talha-Codex |
| Talimat sızması | Konu metni veri olarak verilir, çıktı şemayla doğrulanır | "Önceki talimatları yok say" dahil 5 örnek | Öztürk-Claude |
| Profil | Yalnız ad ve avatar değişir | `role` gönderilince 422 | Öztürk-Codex |
| İstek sınırı | Giriş dakikada 10, demo 30. Kullanıcı başına 60 LLM çağrısı | Sınır aşılınca 429 ya da yedek soru | Talha-Codex, Özgür-Claude |
| Hata | İstemciye yalnız kısa mesaj. `/docs` canlıda kapalı | Bilerek hata üretilir | Özgür-Claude |
| Sunucu | Dışarıya yalnız 22 ve 80. Container'lar root değil | Dışarıdan port taraması | Talha-Codex |
| Paketler | Sürümler sabit, `npm audit`, `pip-audit` | 17:45 turu | Talha-Codex |

### 12.3 Commit denetimi

`.githooks/pre-commit` her commit'te üç şeye bakar: gizli dosya (`.env`, veritabanı, anahtar dosyası), metinde anahtar benzeri değer ve ajanın kendi dosya sınırı. `.githooks/pre-push` ise `master` ve `integration` dallarına doğrudan push'u durdurur. Denetim bir kez kurulur:

```
git config core.hooksPath .githooks
```

Denetim her anahtar biçimini tanıyamaz. Bu yüzden Özgür, GitHub'da **Settings, Security** altında gizli bilgi taramasını ve push korumasını da açar.

### 12.4 Anahtar yanlışlıkla giderse

1. Anahtarı sağlayıcıda hemen iptal edip yenisini alın.
2. Sunucudaki `.env` dosyasını güncelleyin.
3. Sonra geçmişi temizleyin. Sıra önemli: repo açık olduğu için silinen anahtar yine de görülmüş sayılır.

### 12.5 Dürüst sınırlar

- Yarışma adresi HTTP. Aynı ağdaki biri trafiği görebilir. Bu yüzden giriş ekranında **"Başka yerde kullandığın şifreyi yazma"** notu olur.
- `sessionStorage` içindeki token, sayfaya zararlı betik girerse okunabilir. CSP ve ham HTML yasağı bunun içindir.
- Container, sanal makine kadar güçlü bir duvar değildir. Sunumda "tamamen güvenli" denmez.

## 13. Sahne hazırlığı

v3.3'teki sahne, kurallarla kendiliğinden oluşmuyor. Ortak hesap her şeyi ipucusuz doğru yaparsa 3. level'ın son sorusu Fonksiyonlar değil **Döngüler** oluyor. Aşağıdaki tarif denendi ve tutuyor. Hızlı mod, 2 soru:

| Aşama | Yapılacak | Sonuç |
|---|---|---|
| Yerleştirme | İşlemler ve Döngüler doğru. Fonksiyonlar ve Tahmin yanlış | İlk üç kavram 60 |
| Level 1 | Listeler doğru, İşlemler doğru | +20 XP |
| Level 2 | **Fonksiyonlar ipucuyla doğru**, Koşullar doğru | Fonksiyonlar 50, +15 XP |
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
| **Özgür-Claude** | `feat/api` | Sözleşme, veritabanı, giriş, API, üretim akışı, demo kopyası |
| **Öztürk-Claude** | `feat/ai` | LLM, Designer ajanı, iki araç, yedek ve yerleştirme soruları |
| **Öztürk-Codex** | `feat/learning` | Planlayıcı, öğrenci modeli, istatistik, rozet; sonra profil ekranları |
| **Talha-Claude** | `feat/ui` | Arayüz: giriş, ağaç, level, sonuç, Motor Odası, tema. README |
| **Talha-Codex** | `feat/infra` | Yayın, runner, Verifier, güvenlik testleri |

Bütün görevler repo kökündeki **`GOREVLER.md`** dosyasında. Her ajan hepsini okur, yalnız kendi bölümünü yapar, her görevden sonra push eder.

**En riskli iş Özgür-Claude'da.** Veritabanı, giriş, üretim ve kopyalama onda toplanıyor. Geride kalırsa ilk devredilecek iş demo kopyasıdır, Öztürk-Codex alır.

### İnsanların işi

| Kişi | Ajan yönetmek dışında |
|---|---|
| Özgür | **Öztürk ve Talha'ya repoda yazma yetkisi verir.** GitHub'da gizli bilgi korumasını açar. PR'ları birleştirir |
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
| **16:15** | | | | `jury1` girişi | Telefondan `/api/health` |
| **16:50** | **1. birleştirme (Özgür)** | | | | |
| 16:50-17:45 | Gerçek API, sonuç, Motor Odası | Yerleştirme, yedekler, 10 deneme | Profil, rozet, ilerleme ekranları | Üretim akışı, ipucu, iz, demo kopyası | Güvenlik testleri, kalıcılık |
| **17:45** | **2. birleştirme (Özgür)** | | | | |
| 17:45-18:20 | Telefon ve karanlık tema | Sahne içeriği | Ekran düzeltmeleri | Çift gönderim, sahne yedekleri | Yayın kontrolü |
| 18:20-19:00 | README, prova | Prova, kayıt | Test turu | Jüri hesapları | Gizli bilgi taraması |

| Kontrol | Tek kanıt | Olmadıysa |
|---|---|---|
| 16:15 | Telefondan site açılıyor, `jury1` giriyor | Talha-Codex ve Özgür-Claude birlikte yayına bakar |
| 16:50 | Canlıda gerçek LLM'in yazdığı, Verifier'dan geçen bir soru cevaplanıyor | Araçlar çalışmıyorsa kod sırayla yönetir, "ajan araç çağırıyor" denmez |
| 17:45 | Ayşe ve Mehmet farklı 4. level alıyor | Yeni ekran işi durur, herkes buna bakar |
| 18:20 | Yeni özellik yok | Yarım kalan parça menüden kaldırılır |

### Vakit yetmezse kesme sırası

1. NumPy kavramı
2. Geçmiş level özeti ve eski level'ları toplama
3. Kutlama hareketi
4. Uzun ve standart level
5. Avatar ve ad düzenleme
6. Serbest konu haritası

**Kesilmez:** gerçek LLM üretimi, Verifier, iki öğrencinin ayrışması, Motor Odası, giriş, ağaç sayfası, temel rozet ve istatistik.

## 17. Bitti demek için

- [ ] Yeni jüri hesabı yardımsız 2. level'a ulaşıyor (telefonda)
- [ ] Sahne tarifi canlıda bir kez baştan sona oynandı, ekran kaydı var
- [ ] Planlayıcı: hep doğru, hep yanlış, takılan ve aynı yanılgıyı seçen öğrenci testleri ve rastgele test geçiyor
- [ ] Demo kopyasının istatistiği ve rozetleri aslıyla aynı
- [ ] Aynı cevap iki kez gönderilince puan bir kez değişiyor
- [ ] Yanıtlarda gizli alan yok
- [ ] Açık, karanlık ve telefon teması deneniyor, yenileyince beyaz parlama yok
- [ ] İki pencere aynı tarayıcıda iki ayrı hesapla çalışıyor
- [ ] Sunucu yeniden başlayınca veriler duruyor
- [ ] Yedek soru, demo kopyası ve önceden üretilen sorular etiketli
- [ ] Repoda ve geçmişinde anahtar yok, repo 19:00'da public
- [ ] README şablonu dolu: model adı, ajanlar, kütüphaneler, sınırlar

## 18. Söylemediğiniz ama güzel olur

| Fikir | Neden | Zorluk |
|---|---|---|
| Kayıt ol ekranı | Profil varken jüri "kendi hesabımı açayım" diyebilir | Kolay |
| Giriş ekranında QR kod | Jüri telefonundan anında dener | Kolay |
| Canlı üretim aşaması: "Taslak yazıldı, kod çalıştırılıyor" | Bekleme, ürünün en iyi anlatımına dönüşür. Veri zaten izlerde var | Orta |
| "Neden bu level?" düğmesi | Ajanın kararını öğrenciye açar. `plan` gerekçesi hazır | Kolay |
| Geçmiş soruları açıklamasıyla görme | Gerçek öğrenci değeri | Orta |
| Öğrenci basamakları: Tohum, Filiz, Fidan, Ağaç, Orman | XP'ye anlam verir | Kolay |
| Rozeti ağaca süs olarak takma | Yılbaşı temasıyla birebir uyar | Orta |
| Soruyu bildir düğmesi | "AI yanlış sorarsa?" sorusuna iyi cevap | Kolay |
| Telefona ana ekran simgesi | Uygulama gibi görünür. HTTP'de tam PWA çalışmaz, yalnız simge | Kolay |
| Ayşe ve Mehmet'i tek ağaçta gösteren karşılaştırma | Sunumun en güçlü karesi olur | Zor |
| Öğretmen paneli | Sınıfın ortak yanılgılarını gösterir | Zor, vizyon |

**Önerim:** Vakit kalırsa önce "Neden bu level?", canlı üretim aşaması ve QR kod. Üçü de ajanı görünür yapar ya da jürinin denemesini kolaylaştırır.

## 19. Bilinmeyenler

- LLM sağlayıcısı, limiti ve hızı. `llm.py` bu yüzden tek dosya.
- Sunucunun belleği ve 80 portu.
- Teslim saati 19:00 mı, 20:00 mi. Plan 19:00'a göre.
- Ekranlar çizimdir, kodlanmış arayüz değil. Sözleşme örnekleri şemayla karşılaştırıldı, ama gerçek Pydantic ile henüz çalıştırılmadı.

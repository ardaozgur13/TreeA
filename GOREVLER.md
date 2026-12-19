# GÖREVLER

Beş ajanın bütün işi bu dosyada. Amaç: her parçayı bu repoda toplayıp birleştirmek ve TreeWay web uygulamasını canlıda çalıştırmak.

**Herkes bütün görevleri okur, yalnız kendi bölümünü yapar.**

## 1. Sen kimsin?

| Ajan | Kod | Dal | İş |
|---|---|---|---|
| **Özgür-Claude** | API | `feat/api` | Sözleşme, veritabanı, giriş, API |
| **Öztürk-Claude** | AI | `feat/ai` | LLM, soru tasarlayan ajan |
| **Öztürk-Codex** | OG | `feat/learning` | Adaptasyon, rozet, istatistik, profil |
| **Talha-Claude** | UI | `feat/ui` | Arayüz, README |
| **Talha-Codex** | ALT | `feat/infra` | Yayın, kod çalıştırma, soru denetimi, güvenlik testi |

Ajana verilecek ilk mesaj (adı değiştirin):

```
Sen Öztürk-Codex'sin. AGENTS.md ve GOREVLER.md dosyalarını oku.
Kendi bölümündeki ilk işaretsiz görevden başla. Her görev bitince test et, commit at, push et, sonrakine geç.
Başka ajanın dosyasına dokunma.
```

Kim olduğunu bilmiyorsan başlama, kullanıcına sor.

## 2. Kurulum (her bilgisayarda bir kez)

Aynı bilgisayarda iki ajan varsa her birine ayrı klasör açılır. Öztürk için:

```
git clone https://github.com/ardaozgur13/TreeA TreeWay
cd TreeWay
git config core.hooksPath .githooks
git worktree add ../TreeWay-ai -b feat/ai
git worktree add ../TreeWay-learning -b feat/learning
```

Talha için klasör ve dallar: `TreeWay-ui` / `feat/ui`, `TreeWay-infra` / `feat/infra`. Özgür için `git switch -c feat/api` yeter.

`core.hooksPath` satırını atlamayın. Gizli bilgi ve dosya sınırı denetimi onunla çalışır.

## 3. Her görevde aynı döngü

1. `git fetch` ve `git merge origin/integration` (dal varsa). Başkalarının işini böyle görürsün.
2. Görevi yap, testini çalıştır.
3. Bu dosyada **yalnız kendi bölümündeki** kutuyu `[x]` yap.
4. Yalnız kendi dosyalarını ekle, commit at: `UI-3: ağaç sayfası`.
5. **Hemen push et:** `git push -u origin HEAD`. Push edilmeyen iş bitmiş sayılmaz.
6. Görev başkasını ilgilendiriyorsa kullanıcına tek cümle yaz: "Özgür-Claude artık planner'ı kullanabilir."

- Push reddedilirse `git pull --rebase`, sonra yeniden push. `--force` kullanılmaz.
- Test geçmiyorsa push edilebilir, ama kutu işaretlenmez ve mesaja `YARIM` yazılır.
- `master` ve `integration` dallarına ajan push etmez, denetim durdurur. Özgür bunları GitHub'da PR ile birleştirir.
- Birleştirme sırası: `feat/infra`, `feat/learning`, `feat/ai`, `feat/api`, `feat/ui`. Önce `integration`, testler ve canlı deneme geçince `master`. Saatler: 16:50 ve 17:45.

## 4. Dosya sınırları

Her dosyanın tek sahibi var. Başkasının dosyasını **oku, import et, ama değiştirme**. Commit denetimi sınır dışı dosyayı durdurur; `--no-verify` ile geçilmez.

| Dosyalar | Sahibi |
|---|---|
| `frontend/**` (`features/account` ve `Dockerfile` hariç), `README.md` | Talha-Claude |
| `frontend/src/features/account/**` | Öztürk-Codex |
| `backend/app/llm.py`, `backend/app/agents/**`, `backend/app/fallback/**`, `backend/app/placement/**`, `backend/tests/test_ai*` | Öztürk-Claude |
| `backend/app/planner.py`, `learner_model.py`, `evaluator.py`, `stats.py`, `backend/app/api/me.py`, `backend/tests/test_{planner,learner,evaluator,stats,me}*` | Öztürk-Codex |
| `contracts/**`, `backend/requirements.txt`, `backend/app/{__init__,main,auth,db,models,orchestrator}.py`, `backend/app/api/**` (`me.py` hariç), `backend/app/seed/**`, `backend/tests/conftest.py`, `test_api*` | Özgür-Claude |
| `runner/**`, `backend/app/{verifier,runner_client}.py`, `backend/tests/test_{verifier,runner,security}*`, iki `Dockerfile`, `docker-compose.yml`, `nginx/**`, `deploy.sh`, `.env.example`, `.gitignore`, `.dockerignore`, `.gitattributes`, `.githooks/**` | Talha-Codex |
| `GOREVLER.md` | Herkes, yalnız kendi kutuları |
| `AGENTS.md`, `CLAUDE.md`, `docs/**` | Yalnız insanlar onaylayınca |

Başkasının dosyasında hata bulursan kullanıcına yaz: dosya, satır, sorun, önerin. Ortak biçim değişecekse üç kişi onaylar, Özgür-Claude yapar.

## 5. Herkesi bağlayan güvenlik kuralları

Repo **herkese açık**. Push edilen her şey o anda dünyaya açılır; silmek geri almaz.

1. Anahtar, şifre, token, sunucu adresi, takım ve sahne hesabı bilgisi repoya, loga, teste, ekran görüntüsüne yazılmaz. `.env` yalnız sunucuda ve kendi bilgisayarınızda durur.
2. Yanlışlıkla gittiyse: önce anahtar **yenilenir**, sonra temizlenir, herkese haber verilir.
3. Kullanıcıdan, LLM'den ve tarayıcıdan gelen her şey güvenilmezdir. Sunucuda doğrulanır.
4. Doğru cevap, soru cevaplanmadan tarayıcıya gitmez. Yanılgı etiketi, adımın rolü, plan gerekçesi ve **kavram puanı** öğrenciye hiç gitmez; yalnız Motor Odası'nda yetkili rollere görünür.
5. Güvenlik ayarı "çalışsın diye" kapatılmaz. Takılırsan dur ve söyle.
6. Yeni paket eklemeden önce adını resmî kaynaktan doğrula, sürümünü sabitle.

Ayrıntı ve testler: `docs/TreeWay-Teknik-Dokuman.md`, bölüm 12.

## 6. Kim neyi bekliyor?

| Parça | Yapan | Bekleyen | Hazır değilken |
|---|---|---|---|
| `main.py`, `requirements.txt` (API-2) | Özgür-Claude | Talha-Codex | Yalnız `/api/health` olan geçici uygulama |
| Planlayıcı (OG-1) | Öztürk-Codex | Özgür-Claude | Testte sabit plan |
| `verify()` (ALT-4) | Talha-Codex | Öztürk-Claude | Testte kabul ve ret dönen sahte |
| `design_step()` (AI-2) | Öztürk-Claude | Özgür-Claude | `contracts/examples/verified_step.json` |
| `api.ts`, `tr.ts`, `components/ui`, `Leaves` (UI-1) | Talha-Claude | Öztürk-Codex | Önce OG-1 - OG-5 yapılır, ekranlar sonra |
| Gerçek API (API-6) | Özgür-Claude | Talha-Claude | `contracts/examples/*.json` |

Sahte veri yalnız geliştirmede ve testte kullanılır, canlıda asla.

---

# UI: Talha-Claude: Arayüz

Dal: `feat/ui`. Oku: `docs/TreeWay-Teknik-Dokuman.md` bölüm 2, 3, 4, 5, 9, 20.

### Amaç
Telefonda akıcı, kökten yukarı büyüyen ağaçlı öğrenme arayüzü. Takım dışından biri yardım almadan girişten 2. level'a ulaşmalı.

### Dosyaların
`frontend/**` (`frontend/src/features/account/**` ve `frontend/Dockerfile` hariç), `README.md`.

### Başkalarına vereceklerin (ilk 20 dakikada)
- `src/api.ts`: `api<T>(path: string, init?: RequestInit): Promise<T>`. Token'ı `sessionStorage`'dan ekler, 401'de girişe döner, hatada `detail` metnini taşıyan hata fırlatır.
- `src/types.ts`: `contracts/schemas.py` karşılığı tipler. Tek sahibi sensin.
- `src/theme.ts`: `useTheme()` → `{theme, setTheme, winter, setWinter}`.
- `src/styles/tokens.css` bölüm 4.1 renkleri, `tailwind.config.ts` onları ada bağlar (bölüm 4.2).
- `src/components/ui/`: shadcn'den Button (3B, 5 varyant), Card, Dialog, Sheet, Progress, Tabs, Switch, Sonner.
- `src/components/Leaves.tsx`: `<Leaves level={0|1|2|3} />`, yaprak ve durum yazısı. `TopBar`, `BottomNav`.
- `src/copy/tr.ts`: bütün metinler. `account` bölümünü de sen yazarsın; Öztürk-Codex yalnız kullanır, eksik metni senden ister.
- Router'da `/ilerleme`, `/rozetler`, `/profil` yolları. Öztürk-Codex bitirene kadar geçici boş sayfa göster.

### Görevler
- [ ] **UI-1** Vite iskeleti, Tailwind v4, shadcn/ui, renkler, `public/theme.js` (sayfaya gömülü betik yok), router, `tr.ts`, `VITE_MOCK=1` iken `contracts/examples` ile çalışan sahte API. Hemen push et.
- [ ] **UI-2** `<Mascot pose size />` (bölüm 4.6, 5 poz, inline SVG) ve giriş: "Jüri olarak gir", "Demo: Ayşe", "Demo: Mehmet", kullanıcı adı ve şifre. Altında not: "Başka yerde kullandığın şifreyi yazma."
- [ ] **UI-3** Ağaç sayfası (bölüm 3). Konum yalnız sunucudan gelen `side` ile belirlenir, kendin hesaplama. Üst çubukta XP var, seri yok. `can_view_trace` true ise Motor Odası düğmesi.
- [ ] **UI-4** Level ekranı: kod, şıklar, ipucu, "Bilmiyorum", tek deneme, açıklama, Fidan pozları, kısayollar (`1`-`4`, `Enter`, `H`, `Esc`). Level sonu: XP, doğru sayısı, `concept_changes` yaprakları, yeni rozet. Puan yok.
- [ ] **UI-5** Konu, level uzunluğu ve yerleştirme. "AI ile önceden üretildi" etiketi görünür.
- [ ] **UI-6** Gerçek API. Üretim sürerken 2 saniyede bir `state`.
- [ ] **UI-7** Motor Odası: tek bileşen, üç yerde. Bilgisayarda sağ panel, telefonda alt çekmece (`Sheet`), bir de `/motor`. İzler zaman sırasıyla; `hidden` olanda "Soru cevaplanınca görünür". Yetkisi olmayan `/motor` yazarsa `/` sayfasına döner.
- [ ] **UI-8** README: takım şablonu. Bilmediğin alanı uydurma, "DOLDURULACAK" yaz. Jüri bölümüne şunu koy: "Agent'ın kararlarını görmek için Jüri olarak girin, ağaç sayfasındaki Motor Odası butonuna basın."
- [ ] **UI-9** **Güvenlik:** `dangerouslySetInnerHTML` yok; kod ve açıklama düz metin basılır. Token yalnız `sessionStorage`'da, adrese ve loga yazılmaz. Dış kaynak (CDN, font, analitik) yok.
- [ ] **UI-10** **Geniş ekran (1024 px üstü):** solda menü, ortada ağaç, sağda ilerleme ve son rozetler. Vakit yetmezse tek sütun kalır.
- [ ] **UI-11** **Yasak söz testi:** `tr.ts` (Motor Odası metinleri hariç) ve sahte veriyle çizilen öğrenci ekranlarında "yanılgı", "misconception", "hata yaptın" ve 17 etiket adı yok. Etiketleri elle yazma: test `contracts/catalog.py` dosyasını okuyup `^ {4}"([a-z_]+)": "` desenini arar ve 17 ad bulduğunu da doğrular.

### Bitti demek için
- 360, 390 ve 1280 piksel genişlikte taşma yok; açık ve karanlık tema okunuyor, yenileyince beyaz parlama yok.
- Bir soru yalnız klavyeyle çözülüyor, odak halkası görünüyor.
- `can_view_trace: false` iken sayfada Motor Odası bağlantısı hiç yok (test).
- `prefers-reduced-motion` açıkken hareket yok.
- Aynı tarayıcıda iki sekme iki ayrı hesapla çalışıyor.
- Gönder düğmesine iki kez basınca tek istek gidiyor, tekrar denemede aynı `request_id` kullanılıyor.
- Üretim, hata ve boş hesap durumları görünüyor.
- `npm run build` hatasız.

### Yapma
Doğru cevabı, rolü ya da yanılgıyı tahmin eden kod. Gelecek level'ları kilitli durak olarak çizme. Hareketli kar. Kavram puanını sayı olarak gösterme. Azalan yaprağı gösterme. Üzgün ya da kızgın Fidan. Ağaç sayfasında Fidan. `--success`, `--error`, `--gold` üstüne beyaz yazı. Sayfa içinde sabit renk kodu ya da `tr.ts` dışında metin.

### v1.1'de sana düşen değişiklikler
- Tailwind, shadcn/ui ve Framer Motion; 3B düğme 5 varyantlı tek bileşen (UI-1).
- Tema betiği ayrı dosya oldu: `public/theme.js` (UI-1).
- Bütün metinler `src/copy/tr.ts` içinde, bölüm 5'teki ses tonuyla (UI-1, UI-11).
- Fidan maskotu ve 5 poz (UI-2, UI-4).
- Üst çubuktan seri kalktı, yetkili role Motor Odası düğmesi geldi (UI-3, UI-7).
- Level sonunda puan yerine yaprak (UI-4).
- Klavye kısayolları (UI-4). README'ye jüri cümlesi (UI-8).

---

# AI: Öztürk-Claude: Yapay zekâ

Dal: `feat/ai`. Oku: `docs/TreeWay-Teknik-Dokuman.md` bölüm 7, 10, 11.2, 11.3 ve `contracts/catalog.py`.

### Amaç
Plandaki adımı tasarlayan, kendi taslağını gerçek araçla sınatan ve reddedilince düzelten ajan. 10 gerçek üretimin en az 7'si Verifier'dan geçmeli.

### Dosyaların
`backend/app/llm.py`, `backend/app/agents/**`, `backend/app/fallback/**`, `backend/app/placement/**`, `backend/tests/test_ai*.py`.

### Vereceğin fonksiyonlar
- `agents/designer.py`: `async design_step(spec, state, emit) -> DesignResult`
- `agents/curriculum.py`: `async curriculum(topic) -> Graph` ve `PYTHON_ML_GRAPH` (`catalog.py`'den kurulur; `RUNNER_NUMPY=1` değilse `REQUIRES_NUMPY` içindekiler çıkarılır)
- `fallback/__init__.py`: `get_fallback(spec) -> VerifiedStep`
- `placement/__init__.py`: `placement_items() -> list[tuple[str, VerifiedStep]]`

### Beklediğin
`verify(spec, draft)` (Talha-Codex). Hazır değilken testte kabul ve ret döndüren sahte kullan.

### Görevler
- [ ] **AI-1** `llm.py`: sağlayıcı ve model `.env`'den (`LLM_PROVIDER`, `LLM_MODEL`, `LLM_API_KEY`). **Async istemci**, 20 saniye sınır, bir yeniden deneme, token sayısı kaydı. Sağlayıcıyı kullanıcına sor, güncel dokümanına bak.
- [ ] **AI-2** Designer döngüsü. İki zorunlu araç: `get_learner_state`, `check_step`. `check_step` geçtiği anda bitir, modele yeniden sorma. En çok 2 düzeltme.
- [ ] **AI-3** Her araç çağrısı, ret ve kabul için `emit(TraceEvent)`. Kod çıktısı ya da cevap içeren izde `sensitive=True`.
- [ ] **AI-4** Talimat kuralları: en çok 8 satır, tek `print`, yalnız standart kütüphane, kavramın kendi etiketlerinden 2-3 yanılgı, sayılar yanılgıları ayıracak seçilsin (2² ile 2×2 aynıdır, 3 kullan), son bağlamlar tekrarlanmasın. Öğrencinin okuyacağı metinler (soru, açılış kartı, ipucu, açıklama) bölüm 5'teki ses tonuna uyar. Bu metinlerde `catalog.forbidden_in()` bir şey bulursa taslak düzeltilir; bu süzgeç Designer'dadır, Verifier kuralları değişmez.
- [ ] **AI-5** Yedek adımlar: 9 kavramın her biri için 2 doğrulanmış adım, farklı bağlamda. `target_misconception` varsa onu içereni seç. Test: yedek ve yerleştirme metinlerinde `forbidden_in()` boş döner.
- [ ] **AI-6** Yerleştirme: **İşlemler, Döngüler, Fonksiyonlar, Tahmin**. Gerçek ajana ürettir, Verifier'dan geçir, JSON olarak sakla. Sıra ve kavramlar sahne tarifine bağlı, değiştirme (bölüm 13).
- [ ] **AI-7** Serbest konu haritası: 8-12 kavram, `supported=False`. Konu metni veri olarak verilir.
- [ ] **AI-8** **Güvenlik:** Konu metni talimattan ayrı, veri olarak verilir ve 200 karakterle sınırlanır. LLM çıktısı şemayla doğrulanır. Hata mesajı ve iz içinde anahtar, talimat metni ya da ham yanıt görünmez. Kötü niyetli 5 konu metniyle test et.

### Bitti demek için
- 10 gerçek üretimin sonucu tabloyla yazılı: kavram, deneme sayısı, süre, ret nedeni.
- İki aracın gerçekten çağrıldığı izlerde görünüyor. Görünmüyorsa açıkça söyle.
- "Önceki talimatları yok say" konusu düzeni bozmuyor.
- LLM hatasında `step=None` dönüyor, istisna dışarı kaçmıyor.

### Yapma
Doğru cevabı LLM'e yazdırma. Hazır cevabı canlı üretim gibi gösterme. Anahtarı koda, teste ya da loga yazma. Öğrencinin okuyacağı metne etiket adı ya da "yanılgı" yazdırma.

### v1.1'de sana düşen değişiklikler
- Soru, ipucu, açıklama ve açılış kartı `forbidden_in()` süzgecinden geçer (AI-4, AI-5).
- numpy isteyen kavram, runner'da numpy yoksa haritaya girmez. Şu an böyle bir kavram yok.
- Fonksiyon imzaların değişmedi.

---

# OG: Öztürk-Codex: Öğrenme motoru, sonra profil ekranları

Dal: `feat/learning`. Oku: `docs/TreeWay-Teknik-Dokuman.md` bölüm 3.3, 4.2, 6, 10, 11.1, 13, 20.

### Amaç
Saf Python ile çalışan adaptasyon motoru; ardından istatistik, rozet ve profil ekranları.

### Dosyaların
`backend/app/planner.py`, `learner_model.py`, `evaluator.py`, `stats.py`, `backend/app/api/me.py`, `backend/tests/test_{planner,learner,evaluator,stats,me}*.py`, `frontend/src/features/account/**`.

### Vereceğin fonksiyonlar
- `learner_model.py`: `place(graph, answers) -> LearnerState`, `apply_answer(state, step, ev, seq, level_end) -> LearnerState`
- `planner.py`: `plan(state, step_count, seq) -> tuple[LevelPlan, LearnerState]`
- `evaluator.py`: `evaluate(secret, option, hint_used) -> Evaluation`
- `stats.py`: `compute_stats(h, now) -> Stats`, `badges(h) -> list[Badge]`
- `api/me.py`: `router` (profil uçları)
- `features/account/index.ts`: `ProfilePage`, `ProgressPage`, `BadgesPage`

Hepsi saf: veritabanı, ağ, saat ve rastgelelik yok. Girdiyi değiştirme, yeni nesne döndür.

### Beklediğin
Özgür-Claude'dan `current_user`, `get_session`, `load_history(session, user) -> History`. Talha-Claude'dan `api`, `useTheme`, `components/ui`, `Leaves`, `tr.ts`. Hazır olana kadar `contracts/examples/profile.json`.

### Görevler
- [ ] **OG-1** Planlayıcı, öğrenci modeli, Evaluator. Bölüm 11.1'deki 16 kural, sırasıyla. `reason` Türkçe ve somut: hangi kurala göre, hangi kavram. **Hemen push et**, Özgür-Claude bunu bekliyor.
- [ ] **OG-2** Testler: hep doğru, hep yanlış, tek kavramda takılan, aynı yanılgıyı seçen öğrenci. 5.000 rastgele öğrenci, 2, 3 ve 4 adım.
- [ ] **OG-3** **Sahne testi:** bölüm 13'teki tarif birebir oynanır. 3. level'ın son adımı `functions`, Ayşe'nin 4. level'ı `functions`, Mehmet'inki `linear_prediction`, yönleri ters.
- [ ] **OG-4** `stats.py` ve 12 rozet. Saat farkı için sabit UTC+3 kullan (slim imajda saat dilimi verisi yok).
- [ ] **OG-5** `api/me.py`. Ad 2-24 karakter, avatar yalnız `catalog.AVATARS`. Yanıtta puan yok: yaprak `contracts.schemas.leaf_level()` ile hesaplanır, `can_view_trace` hesabın rolünden gelir (`TRACE_ROLES`).
- [ ] **OG-6** Üç ekran (bölüm 6 ve `docs/gorseller/4-ilerleme-rozet-profil.png`). İlerlemede puan grafiği yerine kavram başına `<Leaves>`. Seri yalnız burada, sade bir satır. Profilde Motor Odası satırı `can_view_trace` false iken hiç çizilmez. Görünüm için `components/ui`, metin için `tr.ts`.
- [ ] **OG-7** **Güvenlik:** `PATCH /api/me` yalnız oturumdaki kullanıcıyı değiştirir. Bilinmeyen alan 422 döner. Adda kontrol karakteri ve HTML etiketi kabul edilmez. `role` gibi alanların gönderilmesi test edilir.

### Bitti demek için
- Bütün testler geçiyor, rastgele testte 0 kural ihlali.
- Kazanılmış rozet hiçbir yeni denemeyle kaybolmuyor (test).
- Boş hesapta üç ekran da düzgün. Açık ve karanlık tema okunuyor.

### Yapma
Planlayıcıda LLM. Ayrı rozet tablosu. Öğrenciye yanılgı etiketi ya da kavram puanı gösteren ekran. Kendi CSS dosyan, kendi düğmen ya da `tr.ts` dışında metin.

### v1.1'de sana düşen değişiklikler
- `GET /api/me/profile`: `score` yerine `leaf_level`, ek olarak `can_view_trace` (OG-5).
- İlerleme sayfasında puan çubukları kalktı, yaprak listesi geldi (OG-6).
- Seri yalnız İlerleme sayfasında (OG-6).
- Profilde Motor Odası satırı role bağlı (OG-6).
- Ekranlar Talha-Claude'un Tailwind bileşenlerini kullanır.
- Planlayıcı kuralları ve imzaların değişmedi.

---

# API: Özgür-Claude: Sözleşme, veritabanı ve API

Dal: `feat/api`. Oku: `docs/TreeWay-Teknik-Dokuman.md` bölüm 8, 9, 10, 11.2, 12, 13, 20.

### Amaç
Uçtan uca akış: giriş, kurs, yerleştirme, level, cevap, sonraki level. Yenileme ve çift gönderim durumu bozmamalı.

### Dosyaların
`contracts/**`, `backend/requirements.txt`, `backend/app/{__init__,main,auth,db,models,orchestrator}.py`, `backend/app/api/{__init__,auth,courses,steps,trace,health}.py`, `backend/app/seed/**`, `backend/tests/{conftest.py,test_api*.py}`.

### İlk 15 dakika (herkes bunu bekliyor)
- [ ] **API-1** `contracts/` v1.1'e göre hazır (bölüm 20). Gerçek Pydantic v2 ile yükleniyor mu, örnekler şemaya uyuyor mu: test yaz. `leaf_level()` eşikleri de testte: 39, 40, 79, 80.
- [ ] **API-2** `requirements.txt`, boş `main.py`, `/api/health`. Push et ki Talha-Codex yayına başlasın.
- [ ] **API-3** `current_user`, `get_session`, `load_history` imzalarını push et (içi sonra dolabilir).

### Görevler
- [ ] **API-4** Tablolar (bölüm 8), WAL, `busy_timeout`, benzersiz alanlar.
- [ ] **API-5** Giriş: bcrypt, JWT. `jury` her çağrıda boş hesap açar. `ayse` ve `mehmet` sahne durumunu kopyalar. Şablon yoksa 404 ve açık mesaj.
- [ ] **API-6** `POST /courses`, `placement`, `GET state`. Kavramlarda puan yerine `leaf_level`, yanıtta `can_view_trace`.
- [ ] **API-7** `answer`: aynı `request_id` gelirse kayıtlı yanıtı döndür. Deneme, puan, yanılgı, rozet farkı ve yeni level **tek işlemde**. Level bitince `concept_changes` (bölüm 20.2, madde 5).
- [ ] **API-8** `orchestrator.py`: `asyncio.create_task` ile 1. adım, sonra kalanlar. Kayıt yalnız durum `generating` ise. LLM beklenirken işlem açık kalmaz.
- [ ] **API-9** 60 saniyeyi geçen adımı `state` isteğinde yedeğe çevir.
- [ ] **API-10** `hint` ve `trace`. `trace`: `student` 403 ve `"Bu bölüm yalnızca jüri ve ekip içindir."`, diğerleri yalnız kendi izi. Cevaplanmamış adımın `sensitive` izinde her rolde `payload=None, hidden=True`.
- [ ] **API-11** Kopyalama: bütün satırlar yeni kimlikle, aradaki bağlar çevrilerek. Aynı işlev sahne hesaplarını `_b` ve `_c` yedekleriyle kurar.
- [ ] **API-12** Seed komutu: `python -m app.seed`. Şifreler `.env`'den. Jüri ve sahne hesaplarına ek olarak bir `admin`, bir `student`. Yeniden çalışınca var olanı bozmaz.
- [ ] **API-13** **Güvenlik:** `JWT_SECRET` yoksa ya da 32 karakterden kısaysa uygulama başlamaz. JWT algoritması sabit (HS256), 12 saat. Yanlış ad ve yanlış şifre aynı mesajı verir. Her sorguda kayıt sahibi denetlenir, başkasınınki 404. `/docs` ve `/openapi.json` canlıda kapalı. Beklenmeyen hata istemciye ayrıntı vermez.
- [ ] **API-14** **Sınırlar:** İstek gövdesi 16 KB, kullanıcı başına 60 LLM çağrısı, aynı anda en çok 4 üretim. Demo hesapları 24 saat sonra silinebilir olarak işaretlenir.
- [ ] **API-15** (P1, vakit kalırsa) `GET /api/trace?user_id=...` yalnız `admin`. Başka rol gönderirse 403, kullanıcı yoksa 404. `python -m app.seed --list` sahne hesaplarının kimliklerini yazar.

### Beklediğin
Öztürk-Codex (planlayıcı), Öztürk-Claude (`design_step`, `get_fallback`, `placement_items`). Hazır değilken testte sabit plan ve `examples/verified_step.json`.

### Bitti demek için
- Uçtan uca test: jüri girişi → yerleştirme → 2 level.
- Aynı anda gelen iki cevap bir deneme ve bir yeni level üretir.
- Geç gelen üretim yedeği ezmiyor.
- Kopya hesabın profili aslıyla aynı, aslı değişmiyor.
- Başkasının kursu 404. Hiçbir yanıtta gizli alan ve kavram puanı yok.
- `/api/trace` 5 rolle denendi: `student` 403, diğerleri 200.

### Geride kalırsan
Önce kopyalama işini (API-11) Öztürk-Codex'e devret. 16:50'de kullanıcına açıkça söyle.

### Yapma
Yanıta `role`, `score`, `before`, `after` alanı koyma. `admin` hesabını `/api/auth/demo` ile açma. `admin`'e iz dışında başkasının verisini açma.

### v1.1'de sana düşen değişiklikler
- **İlk işin bölüm 20.** Şema ve örnekler hazır, sen gerçek Pydantic ile doğrularsın (API-1).
- Yeni hesap rolü `admin`; seed'e `admin` ve `student` eklendi (API-4, API-12).
- `/api/trace` role bağlı, 403 mesajı sabit (API-10).
- `score` yerine `leaf_level`, `score_changes` yerine `concept_changes` (API-6, API-7).
- Giriş, `state` ve profil yanıtlarında `can_view_trace` (API-5, API-6).
- P1: `user_id` ile iz okuma (API-15).

---

# ALT: Talha-Codex: Yayın, runner ve Verifier

Dal: `feat/infra`. Oku: `docs/TreeWay-Teknik-Dokuman.md` bölüm 7, 10, 11.3, 11.4, 12, 20.

### Amaç
Site erkenden canlıda olsun; LLM'in yazdığı kod yalıtılmış çalışsın; yalnız doğrulanmış soru yayına girsin.

### Dosyaların
`runner/**`, `backend/app/{verifier,runner_client}.py`, `backend/tests/test_{verifier,runner,security}*.py`, `backend/Dockerfile`, `frontend/Dockerfile`, `docker-compose.yml`, `nginx/**`, `deploy.sh`, `.env.example`, `.gitignore`, `.dockerignore`.

### Vereceğin fonksiyonlar
- `runner_client.py`: `async run_batch(codes: list[str]) -> list[RunResult]`
- `verifier.py`: `async verify(spec: PlanStep, draft: StepDraft) -> CheckResult`

### Görevler
- [x] **ALT-1** `.gitignore` ve `.env.example` hazır; eksik varsa tamamla, `.dockerignore` ekle (`.env`, `.git`, `*.db`). Denetimin çalıştığını sahte bir anahtarla dene, o denemeyi commit etme.
- [x] **ALT-2** Compose: `nginx` (80), `api`, `runner`. Derleme bağlamı **repo kökü**, `contracts/` imaja girer. SQLite volume'da. `deploy.sh`: çek, derle, başlat, `/api/health` bekle. **16:15'te telefondan açılmalı.**
- [x] **ALT-3** Runner: `exec.py` ve `server.py` (bölüm 11.4). Aynı anda tek iş, süre aşımında bütün süreç grubu kapanır. **Ağsız çalıştır:** `network_mode: none`, API ile paylaşılan Unix soketi. 20 dakikada olmazsa `sandbox_net` (`internal: true`) kullan ve bunu yaz.
- [x] **ALT-4** Verifier: bölüm 11.3'teki 7 kural. Ret gerekçesi ajana yol göstermeli: "mutable_default ve inplace_returns_none aynı çıktıyı verdi: [2]".
- [x] **ALT-5** Güvenlik testleri: sonsuz döngü, bellek şişirme, çok süreç, çok çıktı, ağa çıkış, dosya yazma.
- [x] **ALT-6** Gizli alan testi (`/api/trace` dışındaki bütün yanıtlar): `role`, `option_tags`, `misconception`, `score`, `before`, `after` alanı yok; `correct_option` yalnız cevap yanıtında. Alan adını birebir karşılaştır, `leaf_before` serbest. Ayrıca `student` ile `/api/trace` 403.
- [x] **ALT-11** Yasak söz testi: aynı yanıtların bütün metinlerinde `catalog.forbidden_in()` boş döner.
- [ ] **ALT-7** nginx: `/api/auth/demo` dakikada 30 istek, güvenlik başlıkları, arayüz yolları `index.html`'e döner.
- [ ] **ALT-8** Bir adımın (4-5 kod) sunucudaki süresini ölç ve yaz.
- [ ] **ALT-9** **Sunucu güvenliği:** `api` ve `runner` root değil. nginx'te giriş dakikada 10, demo dakikada 30 istek; gövde 16 KB; `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'`, `X-Content-Type-Options`, `Referrer-Policy`. Dışarıya yalnız 22 ve 80. `.env` izni 600.
- [ ] **ALT-10** **Son güvenlik turu (17:45):** `test_security*` canlıya karşı çalışır, `npm audit` ve `pip-audit` bakılır, commit geçmişi taranır. Bulguları önem sırasıyla Talha'ya yaz.

### Beklediğin
Özgür-Claude'dan `main.py` ve `requirements.txt`. Hazır değilken yalnız `/api/health` döndüren geçici uygulama.

### Bitti demek için
- `docker compose up -d --build` temiz klasörde çalışıyor, yeniden başlatınca veriler duruyor.
- `contracts/examples/draft.json` kabul ediliyor, şıklar `[1, 2]`, `[2]`, `None`.
- MSE'de fark 2 seçilen örnek reddediliyor (2² ile 2×2 aynı), fark 3 geçiyor.
- Runner'dan internete çıkılamadığı sunucuda denendi.

### Yapma
Sunucu şifresi ya da anahtar isteme; `.env` dosyasını Talha elle yazar. Güvenlik ayarını "çalışsın diye" kapatma; takılırsan söyle. `script-src` içine `'unsafe-inline'` ekleme.

### v1.1'de sana düşen değişiklikler
- Gizli alan testine puan alanları ve `student` 403 eklendi (ALT-6).
- API yanıtlarında yasak söz testi (ALT-11).
- CSP'de stil izni açıldı, betik izni kapalı kaldı. shadcn bunu istiyor (ALT-9).
- `.env.example`: `ADMIN_PASSWORD`, `STUDENT_PASSWORD`, `RUNNER_NUMPY`. Commit denetimi yeni şifreleri de tanıyor.
- Runner'a numpy kurarsan `RUNNER_NUMPY=1` yap; kurmazsan dokunma.

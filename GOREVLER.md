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

1. Anahtar, şifre, token, sunucu adresi ve sahne hesabı bilgisi repoya, loga, teste, ekran görüntüsüne yazılmaz. `.env` yalnız sunucuda ve kendi bilgisayarınızda durur.
2. Yanlışlıkla gittiyse: önce anahtar **yenilenir**, sonra temizlenir, herkese haber verilir.
3. Kullanıcıdan, LLM'den ve tarayıcıdan gelen her şey güvenilmezdir. Sunucuda doğrulanır.
4. Cevap, yanılgı etiketi ve rol, soru cevaplanmadan tarayıcıya gitmez.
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
| `api.ts`, ortak bileşenler (UI-1) | Talha-Claude | Öztürk-Codex | `contracts/examples/profile.json` |
| Gerçek API (API-6) | Özgür-Claude | Talha-Claude | `contracts/examples/*.json` |

Sahte veri yalnız geliştirmede ve testte kullanılır, canlıda asla.

---

# UI: Talha-Claude: Arayüz

Dal: `feat/ui`. Oku: `docs/TreeWay-Teknik-Dokuman.md` bölüm 2, 3, 4, 5, 9.

### Amaç
Telefonda akıcı, kökten yukarı büyüyen ağaçlı öğrenme arayüzü. Takım dışından biri yardım almadan girişten 2. level'a ulaşmalı.

### Dosyaların
`frontend/**` (`frontend/src/features/account/**` ve `frontend/Dockerfile` hariç), `README.md`.

### Başkalarına vereceklerin (ilk 20 dakikada)
- `src/api.ts`: `api<T>(path: string, init?: RequestInit): Promise<T>`. Token'ı `sessionStorage`'dan ekler, 401'de girişe döner, hatada `detail` metnini taşıyan hata fırlatır.
- `src/types.ts`: `contracts/schemas.py` karşılığı tipler. Tek sahibi sensin.
- `src/theme.ts`: `useTheme()` → `{theme, setTheme, winter, setWinter}`.
- `src/styles/tokens.css`: bölüm 4.1 renkleri. Ortak `Button`, `Card`, `ProgressBar`, `TopBar`, `BottomNav`.
- Router'da `/ilerleme`, `/rozetler`, `/profil` yolları. Öztürk-Codex bitirene kadar geçici boş sayfa göster.

### Görevler
- [ ] **UI-1** Vite iskeleti, renkler, tema betiği, router, `VITE_MOCK=1` iken `contracts/examples` ile çalışan sahte API. Hemen push et.
- [ ] **UI-2** Giriş: "Jüri olarak gir", "Demo: Ayşe", "Demo: Mehmet", kullanıcı adı ve şifre. Altında not: "Başka yerde kullandığın şifreyi yazma."
- [ ] **UI-3** Ağaç sayfası (bölüm 3). Konum yalnız sunucudan gelen `side` ile belirlenir, kendin hesaplama.
- [ ] **UI-4** Level ekranı: kod, şıklar, ipucu, "Bilmiyorum", tek deneme, açıklama, sonuç, yeni rozet.
- [ ] **UI-5** Konu, level uzunluğu ve yerleştirme. "AI ile önceden üretildi" etiketi görünür.
- [ ] **UI-6** Gerçek API. Üretim sürerken 2 saniyede bir `state`.
- [ ] **UI-7** Motor Odası: izleri zaman sırasıyla göster, `hidden` olanda "Soru cevaplanınca görünür" yaz.
- [ ] **UI-8** README: takım şablonu. Bilmediğin alanı uydurma, "DOLDURULACAK" yaz.
- [ ] **UI-9** **Güvenlik:** `dangerouslySetInnerHTML` yok; kod ve açıklama düz metin basılır. Token yalnız `sessionStorage`'da, adrese ve loga yazılmaz. Dış kaynak (CDN, font, analitik) yok.
- [ ] **UI-10** **Geniş ekran (1024 px üstü):** solda menü, ortada ağaç, sağda ilerleme ve son rozetler. Vakit yetmezse tek sütun kalır.

### Bitti demek için
- 360, 390 ve 1280 piksel genişlikte taşma yok; açık ve karanlık tema okunuyor.
- Aynı tarayıcıda iki sekme iki ayrı hesapla çalışıyor.
- Gönder düğmesine iki kez basınca tek istek gidiyor, tekrar denemede aynı `request_id` kullanılıyor.
- Üretim, hata ve boş hesap durumları görünüyor.
- `npm run build` hatasız.

### Yapma
Doğru cevabı, rolü ya da yanılgıyı tahmin eden kod. Gelecek level'ları kilitli durak olarak çizme. Hareketli kar.

---

# AI: Öztürk-Claude: Yapay zekâ

Dal: `feat/ai`. Oku: `docs/TreeWay-Teknik-Dokuman.md` bölüm 7, 10, 11.2, 11.3 ve `contracts/catalog.py`.

### Amaç
Plandaki adımı tasarlayan, kendi taslağını gerçek araçla sınatan ve reddedilince düzelten ajan. 10 gerçek üretimin en az 7'si Verifier'dan geçmeli.

### Dosyaların
`backend/app/llm.py`, `backend/app/agents/**`, `backend/app/fallback/**`, `backend/app/placement/**`, `backend/tests/test_ai*.py`.

### Vereceğin fonksiyonlar
- `agents/designer.py`: `async design_step(spec, state, emit) -> DesignResult`
- `agents/curriculum.py`: `async curriculum(topic) -> Graph` ve `PYTHON_ML_GRAPH` (`catalog.py`'den kurulur)
- `fallback/__init__.py`: `get_fallback(spec) -> VerifiedStep`
- `placement/__init__.py`: `placement_items() -> list[tuple[str, VerifiedStep]]`

### Beklediğin
`verify(spec, draft)` (Talha-Codex). Hazır değilken testte kabul ve ret döndüren sahte kullan.

### Görevler
- [ ] **AI-1** `llm.py`: sağlayıcı ve model `.env`'den (`LLM_PROVIDER`, `LLM_MODEL`, `LLM_API_KEY`). **Async istemci**, 20 saniye sınır, bir yeniden deneme, token sayısı kaydı. Sağlayıcıyı kullanıcına sor, güncel dokümanına bak.
- [ ] **AI-2** Designer döngüsü. İki zorunlu araç: `get_learner_state`, `check_step`. `check_step` geçtiği anda bitir, modele yeniden sorma. En çok 2 düzeltme.
- [ ] **AI-3** Her araç çağrısı, ret ve kabul için `emit(TraceEvent)`. Kod çıktısı ya da cevap içeren izde `sensitive=True`.
- [ ] **AI-4** Talimat kuralları: en çok 8 satır, tek `print`, yalnız standart kütüphane, kavramın kendi etiketlerinden 2-3 yanılgı, sayılar yanılgıları ayıracak seçilsin (2² ile 2×2 aynıdır, 3 kullan), son bağlamlar tekrarlanmasın.
- [ ] **AI-5** Yedek adımlar: 9 kavramın her biri için 2 doğrulanmış adım, farklı bağlamda. `target_misconception` varsa onu içereni seç.
- [ ] **AI-6** Yerleştirme: **İşlemler, Döngüler, Fonksiyonlar, Tahmin**. Gerçek ajana ürettir, Verifier'dan geçir, JSON olarak sakla. Sıra ve kavramlar sahne tarifine bağlı, değiştirme (bölüm 13).
- [ ] **AI-7** Serbest konu haritası: 8-12 kavram, `supported=False`. Konu metni veri olarak verilir.
- [ ] **AI-8** **Güvenlik:** Konu metni talimattan ayrı, veri olarak verilir ve 200 karakterle sınırlanır. LLM çıktısı şemayla doğrulanır. Hata mesajı ve iz içinde anahtar, talimat metni ya da ham yanıt görünmez. Kötü niyetli 5 konu metniyle test et.

### Bitti demek için
- 10 gerçek üretimin sonucu tabloyla yazılı: kavram, deneme sayısı, süre, ret nedeni.
- İki aracın gerçekten çağrıldığı izlerde görünüyor. Görünmüyorsa açıkça söyle.
- "Önceki talimatları yok say" konusu düzeni bozmuyor.
- LLM hatasında `step=None` dönüyor, istisna dışarı kaçmıyor.

### Yapma
Doğru cevabı LLM'e yazdırma. Hazır cevabı canlı üretim gibi gösterme. Anahtarı koda, teste ya da loga yazma.

---

# OG: Öztürk-Codex: Öğrenme motoru, sonra profil ekranları

Dal: `feat/learning`. Oku: `docs/TreeWay-Teknik-Dokuman.md` bölüm 3.3, 6, 10, 11.1, 13.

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
Özgür-Claude'dan `current_user`, `get_session`, `load_history(session, user) -> History`. Talha-Claude'dan `api`, `useTheme`, ortak bileşenler. Hazır olana kadar `contracts/examples/profile.json`.

### Görevler
- [ ] **OG-1** Planlayıcı, öğrenci modeli, Evaluator. Bölüm 11.1'deki 16 kural, sırasıyla. `reason` Türkçe ve somut: hangi kurala göre, hangi kavram. **Hemen push et**, Özgür-Claude bunu bekliyor.
- [ ] **OG-2** Testler: hep doğru, hep yanlış, tek kavramda takılan, aynı yanılgıyı seçen öğrenci. 5.000 rastgele öğrenci, 2, 3 ve 4 adım.
- [ ] **OG-3** **Sahne testi:** bölüm 13'teki tarif birebir oynanır. 3. level'ın son adımı `functions`, Ayşe'nin 4. level'ı `functions`, Mehmet'inki `linear_prediction`, yönleri ters.
- [ ] **OG-4** `stats.py` ve 12 rozet. Saat farkı için sabit UTC+3 kullan (slim imajda saat dilimi verisi yok).
- [ ] **OG-5** `api/me.py`. Ad 2-24 karakter, avatar yalnız `catalog.AVATARS`.
- [ ] **OG-6** Üç ekran (bölüm 6 ve `docs/gorseller/4-ilerleme-rozet-profil.png`).
- [ ] **OG-7** **Güvenlik:** `PATCH /api/me` yalnız oturumdaki kullanıcıyı değiştirir. Bilinmeyen alan 422 döner. Adda kontrol karakteri ve HTML etiketi kabul edilmez. `role` gibi alanların gönderilmesi test edilir.

### Bitti demek için
- Bütün testler geçiyor, rastgele testte 0 kural ihlali.
- Kazanılmış rozet hiçbir yeni denemeyle kaybolmuyor (test).
- Boş hesapta üç ekran da düzgün. Açık ve karanlık tema okunuyor.

### Yapma
Planlayıcıda LLM. Ayrı rozet tablosu. Öğrenciye yanılgı etiketi gösteren ekran.

---

# API: Özgür-Claude: Sözleşme, veritabanı ve API

Dal: `feat/api`. Oku: `docs/TreeWay-Teknik-Dokuman.md` bölüm 8, 9, 10, 11.2, 12, 13.

### Amaç
Uçtan uca akış: giriş, kurs, yerleştirme, level, cevap, sonraki level. Yenileme ve çift gönderim durumu bozmamalı.

### Dosyaların
`contracts/**`, `backend/requirements.txt`, `backend/app/{__init__,main,auth,db,models,orchestrator}.py`, `backend/app/api/{__init__,auth,courses,steps,trace,health}.py`, `backend/app/seed/**`, `backend/tests/{conftest.py,test_api*.py}`.

### İlk 15 dakika (herkes bunu bekliyor)
- [ ] **API-1** `contracts/` gerçek Pydantic v2 ile yükleniyor mu, örnekler şemaya uyuyor mu: test yaz.
- [ ] **API-2** `requirements.txt`, boş `main.py`, `/api/health`. Push et ki Talha-Codex yayına başlasın.
- [ ] **API-3** `current_user`, `get_session`, `load_history` imzalarını push et (içi sonra dolabilir).

### Görevler
- [ ] **API-4** Tablolar (bölüm 8), WAL, `busy_timeout`, benzersiz alanlar.
- [ ] **API-5** Giriş: bcrypt, JWT. `jury` her çağrıda boş hesap açar. `ayse` ve `mehmet` sahne durumunu kopyalar. Şablon yoksa 404 ve açık mesaj.
- [ ] **API-6** `POST /courses`, `placement`, `GET state`.
- [ ] **API-7** `answer`: aynı `request_id` gelirse kayıtlı yanıtı döndür. Deneme, puan, yanılgı, rozet farkı ve yeni level **tek işlemde**.
- [ ] **API-8** `orchestrator.py`: `asyncio.create_task` ile 1. adım, sonra kalanlar. Kayıt yalnız durum `generating` ise. LLM beklenirken işlem açık kalmaz.
- [ ] **API-9** 60 saniyeyi geçen adımı `state` isteğinde yedeğe çevir.
- [ ] **API-10** `hint` ve `trace`. Cevaplanmamış adımın `sensitive` izinde `payload=None, hidden=True`.
- [ ] **API-11** Kopyalama: bütün satırlar yeni kimlikle, aradaki bağlar çevrilerek. Aynı işlev sahne hesaplarını `_b` ve `_c` yedekleriyle kurar.
- [ ] **API-12** Seed komutu: `python -m app.seed`. Şifreler `.env`'den. Yeniden çalışınca var olanı bozmaz.
- [ ] **API-13** **Güvenlik:** `JWT_SECRET` yoksa ya da 32 karakterden kısaysa uygulama başlamaz. JWT algoritması sabit (HS256), 12 saat. Yanlış ad ve yanlış şifre aynı mesajı verir. Her sorguda kayıt sahibi denetlenir, başkasınınki 404. `/docs` ve `/openapi.json` canlıda kapalı. Beklenmeyen hata istemciye ayrıntı vermez.
- [ ] **API-14** **Sınırlar:** İstek gövdesi 16 KB, kullanıcı başına 60 LLM çağrısı, aynı anda en çok 4 üretim. Demo hesapları 24 saat sonra silinebilir olarak işaretlenir.

### Beklediğin
Öztürk-Codex (planlayıcı), Öztürk-Claude (`design_step`, `get_fallback`, `placement_items`). Hazır değilken testte sabit plan ve `examples/verified_step.json`.

### Bitti demek için
- Uçtan uca test: jüri girişi → yerleştirme → 2 level.
- Aynı anda gelen iki cevap bir deneme ve bir yeni level üretir.
- Geç gelen üretim yedeği ezmiyor.
- Kopya hesabın profili aslıyla aynı, aslı değişmiyor.
- Başkasının kursu 404. Hiçbir yanıtta gizli alan yok.

### Geride kalırsan
Önce kopyalama işini (API-11) Öztürk-Codex'e devret. 16:50'de kullanıcına açıkça söyle.

---

# ALT: Talha-Codex: Yayın, runner ve Verifier

Dal: `feat/infra`. Oku: `docs/TreeWay-Teknik-Dokuman.md` bölüm 7, 10, 11.3, 11.4, 12.

### Amaç
Site erkenden canlıda olsun; LLM'in yazdığı kod yalıtılmış çalışsın; yalnız doğrulanmış soru yayına girsin.

### Dosyaların
`runner/**`, `backend/app/{verifier,runner_client}.py`, `backend/tests/test_{verifier,runner,security}*.py`, `backend/Dockerfile`, `frontend/Dockerfile`, `docker-compose.yml`, `nginx/**`, `deploy.sh`, `.env.example`, `.gitignore`, `.dockerignore`.

### Vereceğin fonksiyonlar
- `runner_client.py`: `async run_batch(codes: list[str]) -> list[RunResult]`
- `verifier.py`: `async verify(spec: PlanStep, draft: StepDraft) -> CheckResult`

### Görevler
- [ ] **ALT-1** `.gitignore` ve `.env.example` hazır; eksik varsa tamamla, `.dockerignore` ekle (`.env`, `.git`, `*.db`). Denetimin çalıştığını sahte bir anahtarla dene, o denemeyi commit etme.
- [ ] **ALT-2** Compose: `nginx` (80), `api`, `runner`. Derleme bağlamı **repo kökü**, `contracts/` imaja girer. SQLite volume'da. `deploy.sh`: çek, derle, başlat, `/api/health` bekle. **16:15'te telefondan açılmalı.**
- [ ] **ALT-3** Runner: `exec.py` ve `server.py` (bölüm 11.4). Aynı anda tek iş, süre aşımında bütün süreç grubu kapanır. **Ağsız çalıştır:** `network_mode: none`, API ile paylaşılan Unix soketi. 20 dakikada olmazsa `sandbox_net` (`internal: true`) kullan ve bunu yaz.
- [ ] **ALT-4** Verifier: bölüm 11.3'teki 7 kural. Ret gerekçesi ajana yol göstermeli: "mutable_default ve inplace_returns_none aynı çıktıyı verdi: [2]".
- [ ] **ALT-5** Güvenlik testleri: sonsuz döngü, bellek şişirme, çok süreç, çok çıktı, ağa çıkış, dosya yazma.
- [ ] **ALT-6** Gizli alan testi: bütün API yanıtlarında `role`, `option_tags`, `misconception` yok; `correct_option` yalnız cevap yanıtında.
- [ ] **ALT-7** nginx: `/api/auth/demo` dakikada 30 istek, güvenlik başlıkları, arayüz yolları `index.html`'e döner.
- [ ] **ALT-8** Bir adımın (4-5 kod) sunucudaki süresini ölç ve yaz.
- [ ] **ALT-9** **Sunucu güvenliği:** `api` ve `runner` root değil. nginx'te giriş dakikada 10, demo dakikada 30 istek; gövde 16 KB; `Content-Security-Policy: default-src 'self'`, `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors 'none'`. Dışarıya yalnız 22 ve 80. `.env` izni 600.
- [ ] **ALT-10** **Son güvenlik turu (17:45):** `test_security*` canlıya karşı çalışır, `npm audit` ve `pip-audit` bakılır, commit geçmişi taranır. Bulguları önem sırasıyla Talha'ya yaz.

### Beklediğin
Özgür-Claude'dan `main.py` ve `requirements.txt`. Hazır değilken yalnız `/api/health` döndüren geçici uygulama.

### Bitti demek için
- `docker compose up -d --build` temiz klasörde çalışıyor, yeniden başlatınca veriler duruyor.
- `contracts/examples/draft.json` kabul ediliyor, şıklar `[1, 2]`, `[2]`, `None`.
- MSE'de fark 2 seçilen örnek reddediliyor (2² ile 2×2 aynı), fark 3 geçiyor.
- Runner'dan internete çıkılamadığı sunucuda denendi.

### Yapma
Sunucu şifresi ya da anahtar isteme; `.env` dosyasını Talha elle yazar. Güvenlik ayarını "çalışsın diye" kapatma; takılırsan söyle.

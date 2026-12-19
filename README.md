# TreeWay

**Herkes aynı kökten başlar, herkes kendi dalında büyür.**

- **Takım Numarası:** Group 4
- **Takım Üyeleri:** Arda Özgür, Öztürk, Talha
- **Canlı Uygulama URL:** https://group4.gdgoncampusyu.com
- **Sunum / Slayt Linki (varsa):** Yok

## Test / Demo Hesabı

Giriş ekranındaki **Jüri olarak gir**, **Demo: Ayşe** ve **Demo: Mehmet** düğmeleri ortak bir şifre sorar. Şifre jüriye başvuru formuyla iletilmiştir; repo herkese açık olduğu için burada yazmaz.

- **Kullanıcı adı / E-posta:** Gerekmiyor, düğmelerden birine basın.
- **Şifre:** Başvuru formundaki demo şifresi (üç düğme için aynı).

**Jüri olarak gir** her girişte boş, yeni bir öğrenci hesabı açar. Hazır ilerlemesi olan iki öğrenci de var: **Demo: Ayşe** ve **Demo: Mehmet**. İkisi aynı noktadan başlayıp farklı cevaplar verdiği için farklı dallara ayrılmıştır. Kendi hesabınızı açmak isterseniz girişin altındaki **Kayıt ol** bağlantısını kullanın.

Agent'ın kararlarını görmek için: Jüri olarak girin, bir konu yazıp başlayın, ağaç sayfasındaki **Motor Odası** düğmesine basın. Orada her sorunun nasıl planlandığı, ajanın hangi aracı çağırdığı ve taslağın neden kabul ya da reddedildiği adım adım görünür.

## Problem ve Çözüm

Kodlama öğrenen öğrenciler herkese aynı sırayla, aynı soruları veren içeriklerde ya sıkılıyor ya da takılıp bırakıyor; nerede yanıldıkları da görünmüyor. TreeWay öğrencinin yazdığı konudan bir öğrenme haritası çıkarır, her level bitince son cevaplara bakarak sıradaki level'ı o öğrenci için yeniden tasarlar. Öğrenci ağacının dallandığını görür, doğru cevap ve rozetlerden token kazanır; sorular yalnız gerçek kod çıktısıyla doğrulandıktan sonra önüne gelir.

## Agentic Mimari

Tek prompt ile metin döndürmez. İki ajan ve kurallı kod birlikte çalışır:

- **Kullanılan LLM Sağlayıcı / Model:** Anthropic, Claude Haiku 5.5 (`claude-haiku-5-5`).
- **Agent Araçları (Tools):**
  - `get_learner_state`: öğrencinin kavram durumu, son cevapları ve yanılgıları (ajan her tasarıma bununla başlamak zorundadır).
  - `check_step`: ajanın yazdığı soru taslağını Verifier'a gönderir. Verifier kodu ağsız bir container'da (Runner) gerçekten çalıştırır, çıktıyı şıklarla karşılaştırır ve kabul ya da gerekçeli ret döndürür.
- **Bellek:** Her cevap, kavram puanı ve yanılgı etiketi SQLite'ta saklanır; öğrenci modeli bunlardan her kavramın durumunu hesaplar ve ajan bu durumu araçla okur.
- **Çok Adımlı Akış:**
  1. Öğrenci bir konu yazar → Curriculum ajanı konudan bir öğrenme haritası (kavramlar ve sırası) çıkarır; kısa bir yerleştirme testi başlangıç noktasını belirler.
  2. Her level bitince planlayıcı (saf kod) son cevaplara göre sıradaki level'da hangi kavramın, hangi amaçla (pekiştirme, düzeltme, ilerleme) sorulacağına karar verir.
  3. Designer ajanı `get_learner_state` ile öğrenciyi okur, soruyu yazar, `check_step` ile sınatır; ret gelirse gerekçeye göre düzeltir (en çok 3 deneme).
  4. Sonuç doğrulanır ve kullanıcıya sunulur: yalnız Runner'da gerçek çıktısı doğrulanan soru yayına girer. Ajan başaramazsa önceden doğrulanmış yedek soru gösterilir; öğrenci hiçbir zaman bozuk soru görmez. Doğru cevap, soru cevaplanmadan tarayıcıya gönderilmez.

```
React arayüz  --HTTP /api, JWT-->  FastAPI + orchestrator  ----  SQLite
                                     |        |
                                     |    planlayıcı, öğrenci modeli (saf kod)
                                     |
                         Curriculum ve Designer ajanları  ----  LLM
                                     |
                                   Verifier  -->  Runner (ağsız container)
```

Ayrıntı: [docs/TreeWay-Teknik-Dokuman.md](docs/TreeWay-Teknik-Dokuman.md)

## Teknoloji Yığını ve Sunucu Yayını

- **Frontend:** React, TypeScript, Vite, Tailwind CSS v4, radix-ui, lucide-react, react-router-dom. Telefona web app olarak eklenebilir.
- **Backend:** Python, FastAPI, Pydantic, SQLModel, PyJWT, bcrypt, httpx.
- **Veritabanı:** SQLite (WAL).
- **Deploy Yöntemi:** Docker Compose; Caddy (HTTPS, otomatik sertifika) → nginx (statik dosyalar, istek sınırı) → FastAPI; kod çalıştıran Runner ağsız, salt okunur ve yetkisiz bir container. Adımlar: [DEPLOY.md](DEPLOY.md).
- **Kullanılan Hazır Template / Starter / MCP (varsa):** Hazır starter yok. Arayüz bileşenleri shadcn/ui kalıplarıyla yazıldı; MCP kullanılmadı.

## Kurulum ve Çalıştırma (Lokal)

1. `.env.example` dosyasını `.env` olarak kopyalayıp gerekli anahtarları girin (`LLM_API_KEY`, `JWT_SECRET`, hesap şifreleri; `SITE_ADDRESS=:80` yerelde yalnız HTTP açar).
2. Bağımlılıkları yükleyin ve uygulamayı başlatın:
   - Bütün uygulama: `docker compose up -d --build`, sonra `docker compose exec api python -m app.seed`; adres http://localhost
   - Yalnız arayüz, sahte API ile: `cd frontend && npm ci && npm run dev:mock`
   - Testler: `cd backend && pytest`, `cd frontend && npm test`

## Kullanılan kütüphaneler

**Arayüz:** React, React DOM, TypeScript, Vite, react-router-dom, Tailwind CSS v4 (`@tailwindcss/vite`), shadcn/ui bileşen kalıpları (`radix-ui`, `class-variance-authority`, `clsx`, `tailwind-merge`), `sonner`, `lucide-react`, Framer Motion (`motion`), `@fontsource-variable/nunito`. Test: Vitest, jsdom, Testing Library. Sürümler `frontend/package.json` içinde sabittir.

**Sunucu:** FastAPI, Starlette, Uvicorn, Pydantic, SQLModel, SQLAlchemy, bcrypt, PyJWT, httpx, AnyIO. Test: pytest. Sürümler `backend/requirements.txt` içinde sabittir.

**Runner ve yayın:** Uvicorn, h11, click, Pydantic, libseccomp (`runner/requirements.txt`), Docker Compose, nginx, Caddy (HTTPS).

## Bilinen Kısıtlar (varsa)

- Yeni bir level hazırlanırken ajan soruyu yazıp gerçek kodla doğruladığı için ilk sorunun gelmesi 10-20 saniye sürebilir; bu sırada ekranda bekleme gösterilir.
- Ajan zaman sınırında doğrulanmış bir soru üretemezse önceden doğrulanmış yedek soru gelir; Motor Odası'nda bu durum "yedek" olarak görünür.
- Jüri ve demo girişleri sunucudaki ortak `DEMO_PASSWORD` ile açılır; değer tanımlı değilse canlıda demo girişi kapalıdır. Jüri ve demo hesapları geçicidir; her girişte yeni kopya açılır, yapılan ilerleme ve mağaza alımları sonraki girişe taşınmaz.
- Soru tasarımı LLM'e bağlıdır; her hesabın bir çağrı sınırı vardır, sınıra ulaşan hesap yedek sorularla devam eder.
- LLM'in yazdığı kod ağsız, yetkisiz ve sınırlı bir container'da çalışır. Container bir sanal makine kadar güçlü bir duvar değildir.

## Güvenlik

- Anahtar ve şifreler yalnız sunucudaki `.env` dosyasındadır; repo herkese açıktır ve commit denetimi gizli bilgiyi durdurur.
- Kavram puanı ve yanılgı etiketi öğrenciye gösterilmez; öğrenci yalnız 0-3 yaprak görür.
- Arayüz ham HTML basmaz, dışarıdan betik, font ya da analitik yüklemez. Oturum yalnız `sessionStorage` içinde durur.
- Giriş, kayıt ve demo uçlarında istek sınırı vardır.

## Kodlama ajanları

Proje beş kodlama ajanıyla, her biri kendi dalında ve kendi dosyalarında çalışarak yazıldı (bkz. [GOREVLER.md](GOREVLER.md)).

| Ajan | Araç ve model | İş |
|---|---|---|
| Özgür-Claude | Claude Code, Claude Opus 5.5 | Sözleşme, veritabanı, giriş, API |
| Öztürk-Claude | Claude Code, Claude Opus 5.5 | LLM, soru tasarlayan ajan |
| Öztürk-Codex | Codex CLI, gpt-6.3-astra | Adaptasyon, rozet, istatistik, profil |
| Talha-Claude | Claude Code, Claude Opus 5.5 | Arayüz, README |
| Talha-Codex | Codex CLI, gpt-6.3-astra | Yayın, kod çalıştırma, soru denetimi, güvenlik testi |

**Uygulamanın içindeki ajan (Designer):** Anthropic, Claude Haiku 5.5 (`claude-haiku-5-5`). Ajan iki araç kullanır: `get_learner_state` ve `check_step`. Ne öğretileceğini kurallı planlayıcı seçer, nasıl öğretileceğini ajan tasarlar, doğru cevabı kodun gerçek çıktısı belirler.


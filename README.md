# TreeWay

**Herkes aynı kökten başlar, herkes kendi dalında büyür.**

TreeWay, cevaplarına göre her level'ı yeniden tasarlayan bir öğrenme uygulamasıdır. Telefonda ve bilgisayarda tarayıcıdan açılır, kurulum istemez. Öğrenci kökten başlar; her level bitince sıradaki dal, son cevaplarına göre bir yapay zekâ ajanı tarafından tasarlanır ve yalnız gerçek kod çıktısıyla doğrulanan sorular yayına girer.

## Jüri için

- Canlı adres: DOLDURULACAK
- Giriş ekranındaki **Jüri olarak gir** düğmesi her seferinde boş bir hesap açar. **Demo: Ayşe** ve **Demo: Mehmet** aynı noktadan farklı dallara ayrılan iki hazır öğrencidir.
- Agent'ın kararlarını görmek için Jüri olarak girin, ağaç sayfasındaki Motor Odası butonuna basın.

## Takım

| Kişi | Rol |
|---|---|
| Özgür | DOLDURULACAK |
| Öztürk | DOLDURULACAK |
| Talha | DOLDURULACAK |

## Ajanlar ve modeller

Proje beş kodlama ajanıyla, her biri kendi dalında ve kendi dosyalarında çalışarak yazıldı (bkz. [GOREVLER.md](GOREVLER.md)).

| Ajan | Araç ve model | İş |
|---|---|---|
| Özgür-Claude | DOLDURULACAK | Sözleşme, veritabanı, giriş, API |
| Öztürk-Claude | Claude Code, Claude Opus 5.5 | LLM, soru tasarlayan ajan |
| Öztürk-Codex | Codex CLI, gpt-6.3-astra | Adaptasyon, rozet, istatistik, profil |
| Talha-Claude | Claude Code, Claude Opus 5.5 | Arayüz, README |
| Talha-Codex | Codex CLI, gpt-6.3-astra | Yayın, kod çalıştırma, soru denetimi, güvenlik testi |

**Uygulamanın içindeki ajan (Designer):** Anthropic, Claude Haiku 5.5 (`claude-haiku-5-5`). Ajan iki araç kullanır: `get_learner_state` ve `check_step`. Ne öğretileceğini kurallı planlayıcı seçer, nasıl öğretileceğini ajan tasarlar, doğru cevabı kodun gerçek çıktısı belirler.

## Nasıl çalışır?

```
React arayüz  --HTTP /api, JWT-->  FastAPI + orchestrator  ----  SQLite
                                     |        |
                                     |    planlayıcı, öğrenci modeli (saf kod)
                                     |
                                   Designer ajanı  ----  LLM
                                     |
                                   Verifier  -->  Runner (ağsız container)
```

Ayrıntı: [docs/TreeWay-Teknik-Dokuman.md](docs/TreeWay-Teknik-Dokuman.md)

## Kullanılan kütüphaneler

**Arayüz:** React, React DOM, TypeScript, Vite, react-router-dom, Tailwind CSS v4 (`@tailwindcss/vite`), shadcn/ui bileşen kalıpları (`radix-ui`, `class-variance-authority`, `clsx`, `tailwind-merge`), `sonner`, `lucide-react`, Framer Motion (`motion`), `@fontsource-variable/nunito`. Test: Vitest, jsdom, Testing Library. Sürümler `frontend/package.json` içinde sabittir.

**Sunucu:** FastAPI, Starlette, Uvicorn, Pydantic, SQLModel, SQLAlchemy, bcrypt, PyJWT, httpx, AnyIO. Test: pytest. Sürümler `backend/requirements.txt` içinde sabittir.

**Runner ve yayın:** Uvicorn, h11, click, Pydantic, libseccomp (`runner/requirements.txt`), Docker Compose, nginx, Caddy (HTTPS).

## Yerelde çalıştırma

```
cd frontend
npm ci
npm run dev:mock   # sahte API ile, sunucu gerekmez
npm run dev        # /api isteklerini 127.0.0.1:8000'e yollar
npm test
npm run build
```

Sahte API (`dev:mock`) yalnız geliştirmede ve testte çalışır, canlı derlemeye girmez. Bütün uygulama: `.env.example` dosyasını `.env` olarak kopyalayıp doldurun, sonra `docker compose up -d --build`. Yayın adımları: [DEPLOY.md](DEPLOY.md).

## Güvenlik ve dürüst sınırlar

- Anahtar ve şifreler yalnız sunucudaki `.env` dosyasındadır; repo herkese açıktır ve commit denetimi gizli bilgiyi durdurur.
- Doğru cevap, soru cevaplanmadan tarayıcıya gitmez. Kavram puanı öğrenciye gösterilmez; öğrenci yalnız 0-3 yaprak görür.
- Arayüz ham HTML basmaz, dışarıdan betik, font ya da analitik yüklemez. Oturum yalnız `sessionStorage` içinde durur.
- Site HTTPS ile açılır; sertifikayı Caddy alır ve yeniler. Yine de giriş ekranında "Başka yerde kullandığın şifreyi yazma" notu vardır.
- LLM'in yazdığı kod ağsız, yetkisiz ve sınırlı bir container'da çalışır. Container bir sanal makine kadar güçlü bir duvar değildir.
- DOLDURULACAK: bilinen diğer sınırlar.

## Lisans

DOLDURULACAK

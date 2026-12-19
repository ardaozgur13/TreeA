# TreeWay: Yayın (Deploy) Rehberi

Bu dosya, uygulamayı herhangi bir bilgisayardan sunucuya yayınlamak içindir.

> ⚠️ **Repo herkese açık.** Bu dosyada sunucu adresi, şifre ve anahtar YOKTUR.
> `<SUNUCU>`, `<ALAN_ADI>`, `<SUNUCU_ŞİFRESİ>` gibi yer tutucuların gerçek değerleri takım içinde özelden paylaşılır.
> Gerçek değerleri bu dosyaya yazıp commit etmeyin.

---

## Akış

```
Herkes kendi dalına push (feat/...)
        ↓
Özgür, GitHub'da PR ile feat/* → integration birleştirir
        ↓
Testler ve deneme geçince integration → master
        ↓
Deploy yapan bilgisayar SSH ile sunucuya girer
        ↓
Sunucu master'ı çeker ve Docker ile başlatır
```

- Sunucu **yalnız `master`** dalını çeker.
- Sunucuda kod **değiştirilmez**. Her düzeltme GitHub'dan gelir. Tek istisna: `.env`.
- Birleştirme sırası: `feat/infra` → `feat/learning` → `feat/ai` → `feat/api` → `feat/ui` → `feat/yayin`.
- `feat/yayin` beş dalın birleşik ve denenmiş halidir; tek başına birleştirmek de yeter.

---

## 1. Deploy yapacak bilgisayarda bir kez

### a) Sunucuya bağlanmayı dene (Git Bash ya da PowerShell)

```bash
ssh root@<SUNUCU>
```

İlk bağlantıda `Are you sure you want to continue connecting?` sorusuna **`yes`** yazın (şifreyi değil).
Ardından `<SUNUCU_ŞİFRESİ>` istenir. Yazarken ekranda karakter görünmez, bu normaldir.

### b) (Önerilir) SSH anahtarı ekle, bir daha şifre sorulmasın

**PowerShell:**

```powershell
ssh-keygen -t ed25519 -C "isim-laptop"
type $env:USERPROFILE\.ssh\id_ed25519.pub | ssh root@<SUNUCU> "mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys"
```

**Git Bash:**

```bash
ssh-keygen -t ed25519 -C "isim-laptop"
ssh-copy-id root@<SUNUCU>
```

- `ssh-keygen` soruları: üçünde de **sadece Enter**.
- `already exists. Overwrite (y/n)?` derse **`n`** deyin, mevcut anahtar kullanılır.
- Bu komutları **kendi bilgisayarınızda** çalıştırın. Satır başında `root@...` görüyorsanız sunucudasınız, önce `exit` yazın.

### c) Ağ engeli

Okul Wi-Fi'ı SSH bağlantısını ve yarışma alan adını engelliyor.
Sunucuya bağlanmak ve siteyi açmak için **mobil veri ya da hotspot** kullanın.

---

## 2. Sunucuda bir kez (ilk deploy)

SSH ile girdikten sonra:

```bash
# 1) Sistemdeki nginx'i kapat: 80 ve 443 portlarını Docker içindeki Caddy kullanacak
systemctl disable --now nginx

# 2) Repoyu klonla
cd /opt && rm -rf app && git clone https://github.com/ardaozgur13/TreeA.git app && cd app

# 3) .env dosyasını oluştur
cp .env.example .env
nano .env
chmod 600 .env
```

`nano` kısayolları: kaydet **`Ctrl+O`**, sonra **Enter**; çık **`Ctrl+X`**.

### HTTPS

Sertifika elle alınmaz. Caddy, `.env` içindeki `SITE_ADDRESS` için kendisi alır ve yeniler; `http` adresini `https`'e yönlendirir. Üç koşul var:

1. Alan adının DNS `A` kaydı `<SUNUCU>` adresini göstermeli. Denemek için: `getent hosts <ALAN_ADI>`
2. 80 ve 443 portları dışarıdan açık olmalı. `ufw` kullanılıyorsa: `ufw allow 80/tcp && ufw allow 443/tcp`. Bulut panelinde güvenlik duvarı varsa orada da açılır.
3. `SITE_ADDRESS` yalnız alan adıdır: `https://` ve sondaki `/` yazılmaz.

Alan adı yoksa ya da DNS bize ait değilse, IP'nin noktalarını tire yapıp `.sslip.io` eklemek yeter. Örnek: `203.0.113.7` için `203-0-113-7.sslip.io`. Bu ad kendiliğinden o IP'ye gider, kayıt gerekmez.

### `.env` içinde doldurulacaklar

| Değişken | Ne yazılır |
|---|---|
| `SITE_ADDRESS` | `<ALAN_ADI>` (bkz. HTTPS). Boş kalırsa site yalnız HTTP açılır |
| `LLM_PROVIDER` | `anthropic` |
| `LLM_MODEL` | `claude-haiku-5-5` |
| `LLM_API_KEY` | Anthropic anahtarı (özelden paylaşılır) |
| `JWT_SECRET` | En az 32 karakter, rastgele. Üretmek için: `openssl rand -hex 32` |
| `ADMIN_PASSWORD` | En az 16 karakter, rastgele |
| `STUDENT_PASSWORD`, `JURY_PASSWORD` | Rastgele, en az 8 karakter |
| `STAGE_USER_1`, `STAGE_USER_2`, `STAGE_PASSWORD` | Sahne hesapları. Ad yazıldıysa şifre de yazılmalı (en az 8 karakter) |
| `RUNNER_NUMPY` | `0` (numpy kurulmadıysa) |
| Diğerleri | `.env.example` içindeki açıklamaya göre |

Rastgele şifre üretmek için sunucuda:

```bash
openssl rand -base64 24
```

---

## 3. Her deploy'da (2-5 dakika)

### Önce GitHub'da (Özgür)

1. `feat/*` → `integration` PR'larını sırayla birleştir.
2. Kontrol geçince `integration` → `master` PR'ını birleştir.

GitHub CLI ile:

```bash
gh pr create --base integration --head feat/infra --fill
gh pr merge --merge
# ... diğer dallar ...
gh pr create --base master --head integration --fill
gh pr merge --merge
```

### Sonra deploy yapan bilgisayardan

```bash
ssh root@<SUNUCU>
cd /opt/app
git pull origin master
bash deploy.sh
```

`deploy.sh` sırasıyla kodu çeker, derler, başlatır, sağlığı bekler, takım hesaplarını ve Ayşe/Mehmet şablonunu kurar.
Dışarıdan kontrol:

```bash
docker compose ps
curl -s https://<ALAN_ADI>/api/health
```

Beklenen yanıt: `{"api":"ok","db":"ok","runner":"ok"}`

### Kontrol

- Telefondan, **mobil veriyle**, `https://<ALAN_ADI>` adresini açın. Kilit simgesi görünmeli.
- Jüri girişi → yerleştirme → 1 level çalışıyor mu bakın.
- Ayşe ve Mehmet düğmeleri açılıyor mu bakın.
- Motor Odası'nda "denetimden geçti" yazıyorsa canlı üretim çalışıyor. Hep "hazır soru kullanıldı" yazıyorsa `LLM_*` değerlerine bakın.

---

## 4. Sorun çıkarsa

```bash
docker compose ps                        # hangi container ayakta, hangisi düştü
docker compose logs --tail=50 api        # backend hatası
docker compose logs --tail=50 caddy      # sertifika ya da port hatası
docker compose logs --tail=50 nginx      # 502 hatası
docker compose logs --tail=50 runner     # kod çalıştırma hatası
```

| Belirti | Olası neden | Çözüm |
|---|---|---|
| `port 80 is already allocated` | Sistemdeki nginx açık | `systemctl disable --now nginx` |
| `https` açılmıyor, sertifika hatası | DNS yanlış IP'yi gösteriyor ya da 80/443 kapalı | `docker compose logs caddy`, sonra HTTPS bölümündeki üç koşul |
| 502 Bad Gateway | `api` container'ı düşmüş | `docker compose logs api` |
| `JWT_SECRET` hatası, uygulama açılmıyor | `.env` eksik ya da kısa | `.env`'i kontrol et (en az 32 karakter) |
| LLM cevap vermiyor | Anahtar ya da model adı yanlış | `.env`'deki `LLM_*` değerleri |
| `Connection timed out` (SSH) | Ağ SSH'ı engelliyor | Hotspot'a geç |
| Eski sürüm görünüyor | `master` güncellenmemiş | Önce GitHub'da birleştir, sonra `git pull` |

### Acil geri alma (son çalışan sürüme dön)

```bash
cd /opt/app
git log --oneline -5              # çalışan son commit'i bul
git checkout <COMMIT_KODU>
docker compose up -d --build --remove-orphans
```

Sorun düzelince tekrar `git checkout master && git pull`.

---

## 5. Kurallar

- Sunucuda kod düzenlenmez. Sadece `git pull` ve `.env`.
- `.env` asla commit edilmez, izni `600` kalır.
- Gerçek sunucu adresi, şifre ve anahtar bu dosyaya ya da repoya yazılmaz.
- Güvenlik ayarı "çalışsın diye" kapatılmaz. Takılırsanız durun ve söyleyin.
- **18:45'ten sonra yeni özellik yok.** Sadece hata düzeltme ve son deploy.
- **19:30: teslim formu.** Canlı link ve public repo hazır olmalı.

# TreeWay: bütün ajanlar için ortak kurallar

Önce `GOREVLER.md` dosyasını oku: kim olduğun, dalın, görevlerin ve dosyaların orada. Sonra kendi bölümünün istediği `docs/TreeWay-Teknik-Dokuman.md` kısımlarını oku. Ürün ayrıntısı gerekirse v3.3 planına bakılır; çelişkide teknik doküman geçerlidir.

1. Bütün görevleri gör, yalnız kendi bölümündeki "Dosyaların" listesine yaz. Başka dosyada hata görürsen düzeltme, kullanıcına "şu ajana söyle" diye yaz.
2. `contracts/` dondurulmuştur. Alan eklemek ya da ad değiştirmek gerekiyorsa dur ve sor.
3. Bölüm 10'daki imzaları aynen kullan. Bağımlı olduğun modül hazır değilse `contracts/examples/` ile sahtesini kur; sahte kod yalnız test ve geliştirmede çalışır, canlıda asla sessizce devreye girmez.
4. Anahtar, şifre, sunucu adresi ya da sahne hesabı adı yazma, commit etme. Repo herkese açık.
5. Her parça testiyle gelir. Test çalışmadıysa "çalışıyor" deme; neyi denediğini ve denemediğini yaz.
6. Kendi dalında kal. **Her görev bitince test et, kutunu işaretle, commit at ve hemen push et.** Denetimi `--no-verify` ile geçme. `integration` ve `master` dallarına doğrudan push etme.
7. Arayüz metinleri Türkçe, kısa ve öğrenciyi suçlamayan dilde. Ses tonu doküman bölüm 5'te, metinler `frontend/src/copy/tr.ts` içinde. Yanılgı etiketi, plan gerekçesi ve kavram puanı öğrenciye hiçbir yerde gösterilmez. Kod adları İngilizce.
8. Eski bir projeden kod taşıma. Kullandığın her kütüphaneyi teslim notuna yaz, README'de beyan edilecek.
9. Kütüphane listesi doküman bölüm 7.1'dedir. Listede olmayanı eklemeden önce düz çözümü dene. Kapsam dışı özellik ekleme.
10. Güvenlik özellikten önce gelir. `GOREVLER.md` bölüm 5 ve teknik doküman bölüm 12 herkesi bağlar.

Her görev sonunda şu dört satırı yaz: ne bitti, hangi testler geçti, ne eksik, kim neyi bekliyor.
